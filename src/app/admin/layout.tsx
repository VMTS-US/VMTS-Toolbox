import AdminNav from "@/components/admin/AdminNav";
import { createClient } from "@/utils/supabase/server";
import { logout } from "@/app/(login)/actions";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Guard: fetch role and redirect non-admins
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .or(`auth_user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  if (profile?.role !== 'admin') redirect('/');

  return (
    <div className="h-screen w-screen flex bg-[#fafafa] overflow-hidden">
      {/* Sidebar Panel */}
      <aside className="w-64 bg-[#00385a] text-white flex flex-col shrink-0 border-r border-[#009de0]/20">
        {/* Brand Header */}
        <Link href="/" className="h-16 flex items-center px-6 border-b border-white/10 gap-3 group transition-colors hover:bg-white/5">
          <img
            src="/images/logo-mark.png"
            alt="VMTS Logo Mark"
            className="h-7 w-7 object-contain shrink-0 transition-transform group-hover:scale-105"
          />
          <div>
            <span className="font-black tracking-wider uppercase text-xs block group-hover:text-[#009de0] transition-colors">
              VMTS <span className="text-[#009de0]">ADMIN</span>
            </span>
            <span className="text-[8px] uppercase tracking-widest text-zinc-400 font-bold block">
              Learning Dashboard
            </span>
          </div>
        </Link>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto">
          <AdminNav />
        </div>

        {/* Sidebar Footer / Profile */}
        <div className="p-4 border-t border-white/10 bg-black/10">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 truncate max-w-[170px]" title={user?.email}>
                {user?.email ?? "Admin User"}
              </span>
            </div>
            <form action={logout}>
              <button
                type="submit"
                className="w-full text-center py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-black uppercase tracking-wider text-zinc-300 hover:text-white cursor-pointer transition-all"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-xs font-black tracking-widest uppercase text-[#00385a]">
              Admin Control Panel
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-xs font-bold uppercase tracking-widest text-zinc-500 hover:text-[#009de0] inline-flex items-center gap-1.5 transition-colors"
            >
              View Learning Center
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </Link>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
