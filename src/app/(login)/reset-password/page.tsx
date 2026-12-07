import Link from 'next/link'

export default async function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa]">
      <header className="w-full bg-[#00385a] text-white shadow-md border-b-4 border-[#009de0] shrink-0">
        <div className="container mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#009de0]">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
            <span className="font-black tracking-widest uppercase text-base">
              VMTS <span className="text-[#009de0]">LEARNING CENTER</span>
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xl overflow-hidden text-center p-8 space-y-6">
            <div className="h-1.5 w-full bg-[#009de0] -mt-8 -mx-8 mb-4" />
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#009de0]/10 text-[#009de0] mx-auto">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>

            <div>
              <h2 className="text-xl font-black tracking-tight text-[#00385a] uppercase">
                Managed by Microsoft 365
              </h2>
              <p className="text-xs text-zinc-500 font-medium mt-2 leading-relaxed">
                Authentication and passwords for VMTS Learning Center are managed directly through your corporate Microsoft 365 account.
              </p>
            </div>

            <div className="pt-2">
              <a
                href="https://mysignins.microsoft.com"
                target="_blank"
                rel="noreferrer"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#00385a] text-white text-xs font-black uppercase tracking-wider transition-all hover:bg-[#002740]"
              >
                Manage Microsoft 365 Account &rarr;
              </a>
            </div>

            <div>
              <Link href="/login" className="text-xs font-bold text-[#009de0] hover:underline uppercase tracking-wider">
                &larr; Return to Sign In
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-6 border-t border-zinc-200 bg-white">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
            Van Marcke Trade Supply © {new Date().getFullYear()} | All Rights Reserved
          </p>
        </div>
      </footer>
    </div>
  )
}
