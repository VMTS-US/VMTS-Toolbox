import { pageBody } from "@/components/ui/PageHeader";
import { getCurrentUser } from "@/lib/current-user";
import { getUserProfiles } from "./actions";
import UsersManager from "./UsersManager";

export const metadata = { title: "Users" };

export default async function UsersAdminPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, profiles, { profile }] = await Promise.all([searchParams, getUserProfiles(), getCurrentUser()]);

  return (
    <main className={pageBody}>
      <UsersManager initialProfiles={profiles} initialStatus={status} currentProfileId={profile?.id} />
    </main>
  );
}
