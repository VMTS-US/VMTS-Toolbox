import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export default async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh session if expired
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const url = request.nextUrl.clone()
  const isCallbackPage = url.pathname.startsWith('/auth')
  const isAuthPage = url.pathname.startsWith('/login')
  const isAdminPage = url.pathname.startsWith('/admin')

  // Allow OAuth callback route to process code exchange without proxy redirection
  if (isCallbackPage) {
    return supabaseResponse
  }

  // If unauthenticated and not on an auth page, redirect to login
  if (!user) {
    if (!isAuthPage) {
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  // Fetch user profile status and role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, account_status, employment_status')
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle()

  // Guard: If profile is archived, disabled, or pending, reject access and sign out.
  // Admins disable people via employment_status (see admin/users/actions.ts); older rows may use account_status.
  if (profile) {
    const statuses = [profile.employment_status, profile.account_status].map((s) => (s || '').toLowerCase())
    if (statuses.includes('disabled') || statuses.includes('archived')) {
      await supabase.auth.signOut()
      url.pathname = '/login'
      url.searchParams.set('error', 'Your account has been deactivated. Please contact your administrator.')
      return NextResponse.redirect(url)
    }

    if (statuses.includes('pending')) {
      await supabase.auth.signOut()
      url.pathname = '/login'
      url.searchParams.set('error', 'Your account is pending administrator approval.')
      return NextResponse.redirect(url)
    }

    // Guard: Admin routes require admin role
    if (isAdminPage && profile.role !== 'admin') {
      url.pathname = '/'
      return NextResponse.redirect(url)
    }
  }

  // If authenticated and active user visits an auth page, redirect to home
  if (isAuthPage) {
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, icon.png, apple-icon.png, icons/ (browser and install icons)
     * - manifest.webmanifest (browsers fetch it without the sign-in cookie)
     * - image files
     */
    '/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|icons/|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}

