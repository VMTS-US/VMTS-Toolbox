import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/utils/supabase/server";
import { logout } from "@/app/(login)/actions";

async function getCurrentUserRole(supabase: Awaited<ReturnType<typeof createClient>>, user: { id: string; email?: string | null }) {
  const exactAuthMatch = await supabase
    .from('profiles')
    .select('role, auth_user_id, email')
    .eq('auth_user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(1);

  if (exactAuthMatch.data && exactAuthMatch.data.length > 0) {
    return exactAuthMatch.data[0].role;
  }

  if (user.email) {
    const exactEmailMatch = await supabase
      .from('profiles')
      .select('role, auth_user_id, email')
      .eq('email', user.email.toLowerCase())
      .order('updated_at', { ascending: false })
      .limit(1);

    if (exactEmailMatch.data && exactEmailMatch.data.length > 0) {
      return exactEmailMatch.data[0].role;
    }
  }

  const exactIdMatch = await supabase
    .from('profiles')
    .select('role, auth_user_id, email')
    .eq('id', user.id)
    .limit(1);

  if (exactIdMatch.data && exactIdMatch.data.length > 0) {
    return exactIdMatch.data[0].role;
  }

  return null;
}

export default async function Header() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const currentRole = await getCurrentUserRole(supabase, user);
    isAdmin = currentRole === 'admin';
  }


  return (
    <header className="sticky top-0 z-50 w-full bg-[#00385a] text-white shadow-md shrink-0">
      <div className="container mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-2">
        {/* Logo */}
        <Link href="/" className="flex items-center group py-2">
          <Image
            src="/images/logo-header.png"
            alt="VMTS Learning Center"
            width={260}
            height={65}
            className="h-10 sm:h-11 md:h-12 w-auto object-contain transition-transform group-hover:scale-105"
            priority
          />
        </Link>

        {/* Nav */}
        <nav className="hidden md:flex gap-1 items-center">
          <Link
            href="/"
            className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:text-white hover:bg-white/10 rounded-sm"
          >
            Home
          </Link>
          <Link
            href="/courses"
            className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:text-white hover:bg-white/10 rounded-sm"
          >
            All Courses
          </Link>
          {user && (
            <Link
              href="/profile"
              className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:text-white hover:bg-white/10 rounded-sm"
            >
              My Profile
            </Link>
          )}
        </nav>

        {/* USER ACCOUNT INFO */}
        {user ? (
          <div className="hidden sm:flex items-center gap-3">
            <Link
              href="/profile"
              className="flex items-center gap-1.5 rounded-sm hover:opacity-80 transition-opacity"
              title="View My Profile"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">
                {user.email}
              </span>
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 h-7 px-3 border border-white/20 hover:border-[#009de0] hover:bg-[#009de0]/10 text-[10px] font-black uppercase tracking-widest text-zinc-300 hover:text-[#009de0] rounded-sm transition-all"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
                Admin
              </Link>
            )}
            <form action={logout}>
              <button
                type="submit"
                className="text-[10px] font-bold uppercase tracking-widest text-[#009de0] hover:text-[#007bb5] transition-colors cursor-pointer bg-transparent border-none p-0 focus:outline-none"
              >
                Sign Out
              </button>
            </form>
          </div>
        ) : (
          <Link
            href="/login"
            className="text-[10px] font-bold uppercase tracking-widest text-[#009de0] hover:text-[#007bb5] transition-colors"
          >
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}
