import "server-only";
import { getCurrentUser, type CurrentUser } from "@/lib/current-user";
import type { Profile } from "@/lib/supabase-db";

export type SignedInUser = CurrentUser & { profile: Profile };

/** The signed-in person with a profile row. Use at the top of every server action. */
export async function requireUser(): Promise<SignedInUser> {
  const current = await getCurrentUser(); // redirects to /login when signed out
  if (!current.profile) throw new Error("Your profile isn't set up yet. Sign out and back in.");
  return current as SignedInUser;
}

/** Same as requireUser, and the person must be a Toolbox admin. */
export async function requireAdmin(): Promise<SignedInUser> {
  const current = await requireUser();
  if (!current.isAdmin) throw new Error("Only Toolbox admins can do that.");
  return current;
}
