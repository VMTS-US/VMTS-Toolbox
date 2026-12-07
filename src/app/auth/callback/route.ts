import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const adminClient = createAdminClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('OAuth exchange error:', error)
      return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error.message)}`)
    }

    const session = data?.session
    const user = data?.user ?? session?.user

    console.log('[Auth Callback] Code exchange completed. user:', !!user, 'session:', !!session)

    if (user) {
      // ---------------------------------------------------------------
      // Microsoft Graph API Fetch for Job Title & Department
      // ---------------------------------------------------------------
      let msJobTitle = user.user_metadata?.jobTitle || user.user_metadata?.job_title || null
      let msDepartment = user.user_metadata?.department || null
      let msLocation = user.user_metadata?.officeLocation || user.user_metadata?.location || null
      let msPhone = user.user_metadata?.mobilePhone || user.user_metadata?.phone || null
      let msFirstName = user.user_metadata?.given_name || null
      let msLastName = user.user_metadata?.family_name || null
      let msFullName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        [msFirstName, msLastName].filter(Boolean).join(' ') ||
        user.email?.split('@')[0] ||
        'Employee'

      console.log('[Auth Callback] user_metadata keys:', Object.keys(user.user_metadata || {}))

      if (session?.provider_token) {
        try {
          console.log('[Auth Callback] Calling Microsoft Graph API...')
          const graphRes = await fetch(
            'https://graph.microsoft.com/v1.0/me?$select=displayName,givenName,surname,mail,userPrincipalName,jobTitle,department,officeLocation,mobilePhone',
            {
              headers: {
                Authorization: `Bearer ${session.provider_token}`,
              },
            }
          )
          console.log('[Auth Callback] Graph API status:', graphRes.status)
          if (graphRes.ok) {
            const graphData = await graphRes.json()
            console.log('[Auth Callback] Graph API response:', JSON.stringify(graphData))
            if (graphData.jobTitle) msJobTitle = graphData.jobTitle
            if (graphData.department) msDepartment = graphData.department
            if (graphData.officeLocation) msLocation = graphData.officeLocation
            if (graphData.mobilePhone) msPhone = graphData.mobilePhone
            if (graphData.givenName) msFirstName = graphData.givenName
            if (graphData.surname) msLastName = graphData.surname
            if (graphData.displayName) msFullName = graphData.displayName
          } else {
            const errText = await graphRes.text()
            console.error('[Auth Callback] Graph API error response:', errText)
          }
        } catch (graphErr) {
          console.error('[Microsoft Graph Fetch Error]:', graphErr)
        }
      } else {
        console.warn('[Auth Callback] No provider_token available — cannot call Microsoft Graph API')
      }

      console.log('[Auth Callback] Final values - jobTitle:', msJobTitle, 'department:', msDepartment, 'name:', msFullName)

      // Find the exact linked profile first, then fall back to email match.
      // This avoids selecting a stale duplicate row when a user has been invited
      // and later re-provisioned or had a prior profile record created.
      let profile: {
        id: string
        auth_user_id: string | null
        employment_status: string | null
        job_title: string | null
        department: string | null
        email: string | null
        role: string | null
      } | null = null

      const authMatch = await adminClient
        .from('profiles')
        .select('id, auth_user_id, employment_status, job_title, department, email, role')
        .eq('auth_user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1)

      if (authMatch.data && authMatch.data.length > 0) {
        profile = authMatch.data[0]
      } else if (user.email) {
        const emailMatch = await adminClient
          .from('profiles')
          .select('id, auth_user_id, employment_status, job_title, department, email, role')
          .eq('email', user.email.toLowerCase())
          .order('updated_at', { ascending: false })
          .limit(1)

        if (emailMatch.data && emailMatch.data.length > 0) {
          profile = emailMatch.data[0]
        }
      }

      if (profile) {
        const empStatus = (profile.employment_status || '').toLowerCase()

        if (empStatus === 'archived' || empStatus === 'disabled') {
          await supabase.auth.signOut()
          return NextResponse.redirect(
            `${origin}/login?error=${encodeURIComponent('Your account has been deactivated. Please contact your administrator.')}`
          )
        }

        // Always update Microsoft metadata (job_title, department, location, phone) on sign-in
        const updatePayload: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        }
        if (!profile.auth_user_id && user.id) updatePayload.auth_user_id = user.id
        if (profile.employment_status === 'Invited' || profile.employment_status === 'Disabled') {
          updatePayload.employment_status = 'Active'
        }
        if (msJobTitle) updatePayload.job_title = msJobTitle
        if (msDepartment) updatePayload.department = msDepartment
        if (msLocation) updatePayload.location = msLocation
        if (msPhone) updatePayload.phone = msPhone
        if (msFirstName) updatePayload.first_name = msFirstName
        if (msLastName) updatePayload.last_name = msLastName
        if (msFullName) updatePayload.full_name = msFullName

        await adminClient
          .from('profiles')
          .update(updatePayload)
          .eq('id', profile.id)
      } else {
        // ---------------------------------------------------------------
        // JIT PROVISIONING: Create profile with Microsoft Graph metadata
        // ---------------------------------------------------------------
        const { error: insertError } = await adminClient
          .from('profiles')
          .insert({
            auth_user_id: user.id,
            first_name: msFirstName,
            last_name: msLastName,
            full_name: msFullName,
            email: user.email?.toLowerCase() || '',
            role: 'employee',
            department: msDepartment,
            job_title: msJobTitle,
            location: msLocation,
            phone: msPhone,
            employment_status: 'Active',
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })

        if (insertError) {
          console.error('[JIT Provisioning] Failed to create profile:', insertError)
        }
      }

      // Successful SSO authentication
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Fallback if no code present
  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent('Authentication request failed.')}`)
}

