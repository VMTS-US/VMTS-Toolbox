'use server'

import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { sendInviteEmail } from '@/lib/email'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { getSiteUrl } from '@/utils/site-url'
import { getUserRequiredCourseIds } from '@/lib/supabase-db'

export interface ProfileRecord {
  id: string
  auth_user_id: string | null
  first_name: string | null
  last_name: string | null
  full_name: string | null
  email: string
  role: string
  department: string | null
  job_title: string | null
  manager: string | null
  location: string | null
  phone: string | null
  employment_status: string
  account_status: string
  is_active: boolean
  last_synced_at: string | null
  last_active_at?: string | null
  created_at: string
  updated_at?: string
}

async function getProfileRoleForUser(user: { id: string; email?: string | null }) {
  const supabase = await createClient()

  const authMatch = await supabase
    .from('profiles')
    .select('role, auth_user_id, email')
    .eq('auth_user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(1)

  if (authMatch.data && authMatch.data.length > 0) {
    return authMatch.data[0].role
  }

  if (user.email) {
    const emailMatch = await supabase
      .from('profiles')
      .select('role, auth_user_id, email')
      .eq('email', user.email.toLowerCase())
      .order('updated_at', { ascending: false })
      .limit(1)

    if (emailMatch.data && emailMatch.data.length > 0) {
      return emailMatch.data[0].role
    }
  }

  const idMatch = await supabase
    .from('profiles')
    .select('role, auth_user_id, email')
    .eq('id', user.id)
    .limit(1)

  if (idMatch.data && idMatch.data.length > 0) {
    return idMatch.data[0].role
  }

  return null
}

async function verifyAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const profileRole = await getProfileRoleForUser(user)

  if (profileRole !== 'admin') throw new Error('Forbidden: Admin authorization required')
  return user
}

/**
 * Fetch profiles from Supabase for the Trainees Directory page with last active activity dates.
 */
export async function getTraineesProfiles(): Promise<ProfileRecord[]> {
  await verifyAdmin()
  const adminClient = createAdminClient()

  const [profilesRes, authUsersRes] = await Promise.all([
    adminClient.from('profiles').select('*').order('full_name', { ascending: true }),
    adminClient.auth.admin.listUsers(),
  ])

  if (profilesRes.error) {
    console.error('Error fetching profiles:', profilesRes.error)
    return []
  }

  const profiles = profilesRes.data || []
  const authUsers = authUsersRes.data?.users || []

  // Auto-heal / provision missing profile records for any Auth users who signed in
  for (const user of authUsers) {
    if (!user.email) continue
    const normEmail = user.email.toLowerCase()

    const existing = profiles.find(
      (p) => (p.email && p.email.toLowerCase() === normEmail) || p.auth_user_id === user.id
    )

    if (!existing) {
      const fullName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        [user.user_metadata?.given_name, user.user_metadata?.family_name].filter(Boolean).join(' ') ||
        normEmail.split('@')[0] ||
        'Employee'

      const newPayload = {
        auth_user_id: user.id,
        first_name: user.user_metadata?.given_name || null,
        last_name: user.user_metadata?.family_name || null,
        full_name: fullName,
        email: normEmail,
        role: 'employee',
        department: user.user_metadata?.department || null,
        job_title: user.user_metadata?.jobTitle || null,
        employment_status: 'Active',
        is_active: true,
        created_at: user.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      const { data: created, error: insertErr } = await adminClient
        .from('profiles')
        .insert(newPayload)
        .select('*')
        .single()

      if (!insertErr && created) {
        profiles.push(created)
      } else if (insertErr) {
        console.error('[getTraineesProfiles] Auto-provision profile failed for:', normEmail, insertErr.message)
      }
    } else if (!existing.auth_user_id) {
      await adminClient
        .from('profiles')
        .update({ auth_user_id: user.id, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
      existing.auth_user_id = user.id
    }
  }

  const lastSignInByUser = new Map<string, string>()
  authUsers.forEach((u) => {
    if (u.id && u.last_sign_in_at) {
      lastSignInByUser.set(u.id, u.last_sign_in_at)
    }
    if (u.email && u.last_sign_in_at) {
      lastSignInByUser.set(u.email.toLowerCase(), u.last_sign_in_at)
    }
  })

  return profiles.map((prof) => {
    const lastActive =
      (prof.auth_user_id ? lastSignInByUser.get(prof.auth_user_id) : null) ||
      (prof.email ? lastSignInByUser.get(prof.email.toLowerCase()) : null) ||
      null

    // Map employment_status (database) to account_status (frontend)
    const effectiveStatus = prof.employment_status || prof.account_status || 'Active'

    return {
      ...prof,
      account_status: effectiveStatus,
      employment_status: effectiveStatus,
      last_active_at: lastActive,
    }
  }) as ProfileRecord[]
}

/**
 * Invite an employee by email — creates a stub profile with "Invited" status
 * and sends them a welcome email to sign in with Microsoft 365.
 */
export async function inviteEmployeeAction(email: string, name?: string) {
  try {
    await verifyAdmin()
    const adminClient = createAdminClient()

    const normalizedEmail = email.toLowerCase().trim()
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' }
    }

    // Check if profile already exists
    const { data: existing } = await adminClient
      .from('profiles')
      .select('id, employment_status, full_name')
      .eq('email', normalizedEmail)
      .maybeSingle()

    if (existing) {
      return {
        success: false,
        error: `${existing.full_name || normalizedEmail} already exists in the directory (Status: ${existing.employment_status || 'Active'}).`,
      }
    }

    // Create stub profile using employment_status
    const displayName = name?.trim() || normalizedEmail.split('@')[0]
    const nameParts = displayName.split(' ')

    const { error: insertError } = await adminClient
      .from('profiles')
      .insert({
        first_name: nameParts[0] || null,
        last_name: nameParts.length > 1 ? nameParts.slice(1).join(' ') : null,
        full_name: displayName,
        email: normalizedEmail,
        role: 'employee',
        employment_status: 'Invited',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

    if (insertError) {
      console.error('[InviteEmployee] Insert error:', insertError)
      return { success: false, error: insertError.message }
    }

    // Send invite email
    const headersList = await headers()
    const siteUrl = getSiteUrl(headersList)

    const emailResult = await sendInviteEmail({
      to: normalizedEmail,
      employeeName: displayName,
      siteUrl,
    })

    revalidatePath('/admin/users')
    revalidatePath('/admin')

    if (emailResult.success) {
      return { success: true, message: `Invitation sent to ${normalizedEmail}!` }
    } else {
      return {
        success: true,
        message: `${displayName} added to the directory. Email notification skipped (${emailResult.error || 'email service not configured'}).`,
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to invite employee'
    return { success: false, error: message }
  }
}

/**
 * Resend an invitation email to an employee with "Invited" status.
 */
export async function resendInviteAction(profileId: string) {
  try {
    await verifyAdmin()
    const adminClient = createAdminClient()

    const { data: profile } = await adminClient
      .from('profiles')
      .select('email, full_name, employment_status')
      .eq('id', profileId)
      .single()

    if (!profile) return { success: false, error: 'Profile not found.' }

    const headersList = await headers()
    const siteUrl = getSiteUrl(headersList)

    const emailResult = await sendInviteEmail({
      to: profile.email,
      employeeName: profile.full_name || profile.email,
      siteUrl,
    })

    if (emailResult.success) {
      return { success: true, message: `Invite resent to ${profile.email}.` }
    } else {
      return { success: false, error: emailResult.error || 'Failed to send email.' }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to resend invite'
    return { success: false, error: message }
  }
}

/**
 * Toggle LMS account status (Active, Disabled).
 */
export async function toggleAccountStatusAction(profileId: string, newStatus: 'Active' | 'Disabled') {
  try {
    await verifyAdmin()
    const adminClient = createAdminClient()

    const { data: profile } = await adminClient
      .from('profiles')
      .select('auth_user_id, email')
      .eq('id', profileId)
      .single()

    if (!profile) return { success: false, error: 'Profile not found' }

    // If setting to Disabled, ban auth user
    if (newStatus === 'Disabled' && profile.auth_user_id) {
      await adminClient.auth.admin.updateUserById(profile.auth_user_id, {
        ban_duration: '876000h',
      })
    } else if (newStatus === 'Active' && profile.auth_user_id) {
      await adminClient.auth.admin.updateUserById(profile.auth_user_id, {
        ban_duration: 'none',
      })
    }

    const { error: updateErr } = await adminClient
      .from('profiles')
      .update({
        employment_status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profileId)

    if (updateErr) return { success: false, error: updateErr.message }

    revalidatePath('/admin/users')
    revalidatePath('/admin')
    return { success: true, message: `Account status updated to ${newStatus}.` }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Status update failed'
    return { success: false, error: message }
  }
}

/**
 * Update user role (employee or admin).
 */
export async function updateUserRoleAction(profileId: string, newRole: 'employee' | 'admin') {
  try {
    await verifyAdmin()
    const adminClient = createAdminClient()

    const { error } = await adminClient
      .from('profiles')
      .update({
        role: newRole,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profileId)

    if (error) return { success: false, error: error.message }

    revalidatePath('/admin/users')
    revalidatePath('/admin')
    return { success: true, message: `User role updated to ${newRole}.` }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Role update failed'
    return { success: false, error: message }
  }
}

export interface TraineeProgressRecord {
  course_id: string
  course_title: string
  status: string
  score: number | null
  updated_at: string | null
  created_at: string | null
}

export interface TraineeCourseDetail {
  course_id: string
  course_title: string
  status: string
  score: number | null
  started_at: string | null
  completed_at: string | null
  updated_at: string | null
  required: boolean
}

export interface TraineeRequiredCourseStatus {
  course_id: string
  course_title: string
  status: 'Completed' | 'In Progress' | 'Not Started'
  score?: number | null
  required: boolean
}

export interface TraineeDetailSummary {
  totalStarted: number
  completed: number
  inProgress: number
  completionRate: number
  totalRequired: number
  requiredCompleted: number
  requiredInProgress: number
  requiredMissing: number
}

export interface TraineeDetailRecord {
  profile: ProfileRecord
  summary: TraineeDetailSummary
  courses: TraineeCourseDetail[]
  requiredCourses: TraineeRequiredCourseStatus[]
}

/**
 * Fetch a single trainee's full admin detail including course activity and required-course compliance.
 */
export async function getTraineeDetailAction(profileId: string): Promise<TraineeDetailRecord | null> {
  await verifyAdmin()
  const adminClient = createAdminClient()

  const { data: profile } = await adminClient
    .from('profiles')
    .select('*')
    .or(`id.eq.${profileId},auth_user_id.eq.${profileId}`)
    .maybeSingle()

  if (!profile) return null

  const userIds = [profile.id, profile.auth_user_id].filter(Boolean) as string[]

  const [progressResult, courseResult, authUsersResult] = await Promise.all([
    adminClient
      .from('user_course_progress')
      .select('*')
      .in('user_id', userIds)
      .order('updated_at', { ascending: false }),
    adminClient
      .from('courses')
      .select('id, title'),
    adminClient.auth.admin.listUsers(),
  ])

  const progressRows = progressResult.data || []
  const courseRows = courseResult.data || []
  const authUsers = authUsersResult.data?.users || []

  const courseTitleMap = new Map<string, string>()
  courseRows.forEach((course) => courseTitleMap.set(course.id, course.title))

  const latestProgressMap = new Map<string, (typeof progressRows)[number]>()
  progressRows.forEach((row) => {
    const current = latestProgressMap.get(row.course_id)
    const newUpdatedAt = row.updated_at ? new Date(row.updated_at).getTime() : 0
    const currentUpdatedAt = current?.updated_at ? new Date(current.updated_at).getTime() : 0

    if (!current || newUpdatedAt >= currentUpdatedAt) {
      latestProgressMap.set(row.course_id, row)
    }
  })

  const requiredCourseIds = await getUserRequiredCourseIds(profile.id)
  const requiredCourseIdsArray = Array.from(requiredCourseIds)
  const requiredCourseTitleMap = new Map<string, string>()
  courseRows.forEach((course) => {
    if (requiredCourseIds.has(course.id)) requiredCourseTitleMap.set(course.id, course.title)
  })

  const courseRecords: TraineeCourseDetail[] = Array.from(latestProgressMap.values()).map((row) => ({
    course_id: row.course_id,
    course_title: courseTitleMap.get(row.course_id) || 'Unknown Course',
    status: row.status || 'Not Started',
    score: row.score ?? null,
    started_at: row.created_at || null,
    completed_at: row.status === 'Completed' ? (row.updated_at || row.created_at) : null,
    updated_at: row.updated_at || row.created_at || null,
    required: requiredCourseIds.has(row.course_id),
  }))

  const requiredCourses: TraineeRequiredCourseStatus[] = requiredCourseIdsArray.map((courseId) => {
    const row = latestProgressMap.get(courseId)
    const status: TraineeRequiredCourseStatus['status'] = row?.status === 'Completed'
      ? 'Completed'
      : row?.status === 'In Progress'
        ? 'In Progress'
        : 'Not Started'

    return {
      course_id: courseId,
      course_title: requiredCourseTitleMap.get(courseId) || courseTitleMap.get(courseId) || 'Unknown Course',
      status,
      score: row?.score ?? null,
      required: true,
    }
  })

  const totalStarted = courseRecords.length
  const completed = courseRecords.filter((course) => course.status === 'Completed').length
  const inProgress = courseRecords.filter((course) => course.status === 'In Progress').length
  const completionRate = totalStarted > 0 ? Math.round((completed / totalStarted) * 100) : 0

  const requiredCompleted = requiredCourses.filter((course) => course.status === 'Completed').length
  const requiredInProgress = requiredCourses.filter((course) => course.status === 'In Progress').length
  const requiredMissing = requiredCourses.filter((course) => course.status === 'Not Started').length

  const authMatch = authUsers.find((user) => user.id === profile.auth_user_id || user.email?.toLowerCase() === profile.email?.toLowerCase())

  const profileRecord: ProfileRecord = {
    ...profile,
    account_status: profile.employment_status || profile.account_status || 'Active',
    employment_status: profile.employment_status || profile.account_status || 'Active',
    last_active_at: authMatch?.last_sign_in_at || null,
  }

  return {
    profile: profileRecord,
    summary: {
      totalStarted,
      completed,
      inProgress,
      completionRate,
      totalRequired: requiredCourses.length,
      requiredCompleted,
      requiredInProgress,
      requiredMissing,
    },
    courses: courseRecords,
    requiredCourses,
  }
}

/**
 * Fetch a specific trainee's course progress for the admin progress modal.
 */
export async function getTraineeProgress(profileId: string): Promise<TraineeProgressRecord[]> {
  await verifyAdmin()
  const adminClient = createAdminClient()

  // Get the profile to find both profile id and auth_user_id
  const { data: profile } = await adminClient
    .from('profiles')
    .select('id, auth_user_id')
    .eq('id', profileId)
    .single()

  if (!profile) return []

  // Query progress using both profile id and auth_user_id
  const userIds = [profile.id, profile.auth_user_id].filter(Boolean) as string[]
  const { data: progressRows, error: progressErr } = await adminClient
    .from('user_course_progress')
    .select('course_id, status, score, updated_at, created_at')
    .in('user_id', userIds)
    .order('updated_at', { ascending: false })

  if (progressErr || !progressRows || progressRows.length === 0) return []

  // Fetch course titles for all courses in progress
  const courseIds = [...new Set(progressRows.map((r) => r.course_id))]
  const { data: courses } = await adminClient
    .from('courses')
    .select('id, title')
    .in('id', courseIds)

  const courseMap = new Map<string, string>()
  ;(courses || []).forEach((c) => courseMap.set(c.id, c.title))

  return progressRows.map((row) => ({
    course_id: row.course_id,
    course_title: courseMap.get(row.course_id) || 'Unknown Course',
    status: row.status,
    score: row.score,
    updated_at: row.updated_at,
    created_at: row.created_at,
  }))
}

