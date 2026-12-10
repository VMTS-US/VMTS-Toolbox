import { createClient } from "@/utils/supabase/server";

export interface Profile {
  id: string;
  auth_user_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  email: string;
  role: string;
  department?: string | null;
  job_title?: string | null;
  manager?: string | null;
  location?: string | null;
  phone?: string | null;
  employment_status?: string;
  account_status?: string;
  is_active?: boolean;
  last_synced_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export async function getUserProfile(userId: string): Promise<Profile | null> {
  if (!userId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .or(`auth_user_id.eq.${userId},id.eq.${userId}`)
    .maybeSingle();

  if (error) {
    console.error("Error fetching user profile:", error);
    return null;
  }

  return data as Profile | null;
}

export function getProfileDisplayName(profile: Profile | null, fallback?: string | null): string {
  return (
    profile?.full_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    fallback ||
    "Team Member"
  );
}
