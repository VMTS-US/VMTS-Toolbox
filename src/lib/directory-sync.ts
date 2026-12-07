import { createAdminClient } from '@/utils/supabase/admin'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Shape we expect from the Employee Directory API response */
interface DirectoryEmployee {
  first_name?: string
  last_name?: string
  full_name?: string
  email: string
  department?: string
  job_title?: string
  manager?: string
  location?: string
  phone?: string
  active?: boolean
  status?: string
}

/** Result returned after a sync run completes */
export interface DirectorySyncResult {
  logId: string
  status: 'completed' | 'failed'
  totalFetched: number
  createdCount: number
  updatedCount: number
  archivedCount: number
  errorMessage?: string
  startedAt: string
  completedAt: string
}

// ---------------------------------------------------------------------------
// Sync Engine
// ---------------------------------------------------------------------------

/**
 * Runs a full employee directory sync:
 *   1. Fetch all employees from the internal Directory API
 *   2. Upsert each into the `profiles` table
 *   3. Archive profiles that no longer appear in the directory
 *   4. Log the run to `directory_sync_log`
 *
 * Uses the service-role Supabase client to bypass RLS.
 */
export async function runDirectorySync(
  triggeredBy: 'cron' | 'manual' = 'cron'
): Promise<DirectorySyncResult> {
  const supabase = createAdminClient()

  // --- Create log entry ---------------------------------------------------
  const { data: logEntry, error: logError } = await supabase
    .from('directory_sync_log')
    .insert({ triggered_by: triggeredBy, status: 'running' })
    .select('id, started_at')
    .single()

  if (logError || !logEntry) {
    throw new Error(`Failed to create sync log entry: ${logError?.message}`)
  }

  const logId = logEntry.id as string
  let createdCount = 0
  let updatedCount = 0
  let archivedCount = 0
  let totalFetched = 0

  try {
    // --- Fetch from Employee Directory API ---------------------------------
    const apiUrl = process.env.EMPLOYEE_API_URL
    const apiKey = process.env.EMPLOYEE_API_KEY

    if (!apiUrl) {
      throw new Error('EMPLOYEE_API_URL environment variable is not set')
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`
      headers['X-API-Key'] = apiKey
    }

    const response = await fetch(apiUrl, { headers, cache: 'no-store' })

    if (!response.ok) {
      throw new Error(
        `Employee Directory API returned ${response.status}: ${response.statusText}`
      )
    }

    const rawData = await response.json()

    // Support both `{ employees: [...] }` and `[...]` response shapes
    const employees: DirectoryEmployee[] = Array.isArray(rawData)
      ? rawData
      : rawData.employees ?? rawData.data ?? []

    totalFetched = employees.length

    if (totalFetched === 0) {
      throw new Error(
        'Employee Directory API returned 0 employees — aborting to prevent accidental mass-archive'
      )
    }

    // --- Upsert each employee into profiles --------------------------------
    const syncedEmails = new Set<string>()

    for (const emp of employees) {
      if (!emp.email) continue

      const normalizedEmail = emp.email.toLowerCase().trim()
      syncedEmails.add(normalizedEmail)

      const fullName =
        emp.full_name ||
        [emp.first_name, emp.last_name].filter(Boolean).join(' ') ||
        normalizedEmail

      const profilePayload = {
        first_name: emp.first_name?.trim() || null,
        last_name: emp.last_name?.trim() || null,
        full_name: fullName.trim(),
        email: normalizedEmail,
        department: emp.department?.trim() || null,
        job_title: emp.job_title?.trim() || null,
        manager: emp.manager?.trim() || null,
        location: emp.location?.trim() || null,
        phone: emp.phone?.trim() || null,
        employment_status: 'Active',
        is_active: true,
        last_synced_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      // Check if profile already exists
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', normalizedEmail)
        .maybeSingle()

      if (existing) {
        // Update existing profile (preserve auth_user_id, role, account_status)
        const { error: updateError } = await supabase
          .from('profiles')
          .update(profilePayload)
          .eq('id', existing.id)

        if (updateError) {
          console.error(
            `[DirectorySync] Failed to update ${normalizedEmail}:`,
            updateError.message
          )
        } else {
          updatedCount++
        }
      } else {
        // Create new profile with Pending account status
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            ...profilePayload,
            role: 'employee',
            account_status: 'Active',
            created_at: new Date().toISOString(),
          })

        if (insertError) {
          console.error(
            `[DirectorySync] Failed to create ${normalizedEmail}:`,
            insertError.message
          )
        } else {
          createdCount++
        }
      }
    }

    // --- Archive employees no longer in the directory ----------------------
    const { data: allProfiles } = await supabase
      .from('profiles')
      .select('id, email, auth_user_id')
      .eq('employment_status', 'Active')

    if (allProfiles) {
      for (const profile of allProfiles) {
        if (!syncedEmails.has(profile.email?.toLowerCase())) {
          const { error: archiveError } = await supabase
            .from('profiles')
            .update({
              employment_status: 'Archived',
              account_status: 'Archived',
              is_active: false,
              last_synced_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', profile.id)

          if (!archiveError) {
            archivedCount++

            // Disable corresponding auth user if auth_user_id is linked
            if (profile.auth_user_id) {
              try {
                await supabase.auth.admin.updateUserById(profile.auth_user_id, {
                  ban_duration: '876000h',
                })
              } catch (banErr) {
                console.error(`[DirectorySync] Failed to ban auth user ${profile.auth_user_id}:`, banErr)
              }
            }
          }
        }
      }
    }

    // --- Finalize log entry ------------------------------------------------
    const completedAt = new Date().toISOString()
    await supabase
      .from('directory_sync_log')
      .update({
        status: 'completed',
        completed_at: completedAt,
        total_fetched: totalFetched,
        created_count: createdCount,
        updated_count: updatedCount,
        archived_count: archivedCount,
      })
      .eq('id', logId)

    return {
      logId,
      status: 'completed',
      totalFetched,
      createdCount,
      updatedCount,
      archivedCount,
      startedAt: logEntry.started_at as string,
      completedAt,
    }
  } catch (error) {
    // --- Record failure ----------------------------------------------------
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error'
    const completedAt = new Date().toISOString()

    await supabase
      .from('directory_sync_log')
      .update({
        status: 'failed',
        completed_at: completedAt,
        total_fetched: totalFetched,
        created_count: createdCount,
        updated_count: updatedCount,
        archived_count: archivedCount,
        error_message: errorMessage,
      })
      .eq('id', logId)

    console.error('[DirectorySync] Sync failed:', errorMessage)

    return {
      logId,
      status: 'failed',
      totalFetched,
      createdCount,
      updatedCount,
      archivedCount,
      errorMessage,
      startedAt: logEntry.started_at as string,
      completedAt,
    }
  }
}
