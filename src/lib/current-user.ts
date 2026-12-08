import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { getProfileDisplayName, getUserProfile, type Profile } from "@/lib/supabase-db";

export interface CurrentUser {
  user: User;
  profile: Profile | null;
  displayName: string;
  firstName: string;
  email: string;
  isAdmin: boolean;
}

/**
 * The signed-in user and their profile, loaded once per request
 * (layout, header and page can all call this without extra queries).
 * Redirects to /login if there is no session.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getUserProfile(user.id);
  const displayName = getProfileDisplayName(profile, user.user_metadata?.full_name || user.email);

  return {
    user,
    profile,
    displayName,
    firstName: profile?.first_name || displayName.split(" ")[0],
    email: profile?.email || user.email || "",
    isAdmin: profile?.role === "admin",
  };
});
