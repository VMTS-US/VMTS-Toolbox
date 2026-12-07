import { MicrosoftSignInButton } from '@/components/auth/MicrosoftSignInButton'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedSearchParams = await searchParams
  const error = resolvedSearchParams.error as string | undefined
  const message = resolvedSearchParams.message as string | undefined

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa]">
      {/* Header — matches the site header */}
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

      {/* Login Card */}
      <main className="flex-1 flex items-start justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-xl overflow-hidden">
            {/* Card Header Accent */}
            <div className="h-1.5 w-full bg-[#009de0]" />

            <div className="p-8 space-y-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#009de0]">
                  Single Sign-On Authentication
                </span>
                <h2 className="text-xl font-black tracking-tight text-[#00385a] uppercase mt-1">
                  Employee Portal
                </h2>
                <p className="text-xs text-zinc-500 font-medium mt-1">
                  Sign in using your VMTS corporate Microsoft 365 account.
                </p>
              </div>

              {message && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                  <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">Notice</p>
                  <p className="text-xs text-emerald-700 font-medium">{message}</p>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-4">
                  <p className="text-xs font-bold text-red-800 uppercase tracking-wider mb-1">Authentication Notice</p>
                  <p className="text-xs text-red-700 font-medium">{error}</p>
                </div>
              )}

              {/* Microsoft Single Sign-On Action */}
              <div className="pt-2">
                <MicrosoftSignInButton />
              </div>

              <div className="pt-2 border-t border-zinc-100 flex items-center justify-center gap-2 text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Protected by Microsoft 365 & Enterprise Identity
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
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
