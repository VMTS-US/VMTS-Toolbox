import Image from 'next/image'
import { CheckCircleIcon, LifebuoyIcon, LockSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react/dist/ssr'
import { MicrosoftSignInButton } from '@/components/auth/MicrosoftSignInButton'
import appIcon from '@/app/icon.png'

const IT_HELPDESK_URL = 'http://10.200.100.77:3000/it-helpdesk.html'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedSearchParams = await searchParams
  const error = resolvedSearchParams.error as string | undefined
  const message = resolvedSearchParams.message as string | undefined

  return (
    <div className="flex min-h-screen flex-col bg-vmts-background lg:flex-row">
      {/* Brand panel (desktop) / brand bar (mobile) */}
      <div className="relative isolate overflow-hidden bg-vmts-primary text-white lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:p-12">
        <div aria-hidden className="vmts-dot-grid pointer-events-none absolute inset-0 -z-10 hidden lg:block" />
        <Image
          src="/brand/vmts-seahorse-white.png"
          alt=""
          width={699}
          height={1548}
          loading="eager"
          className="pointer-events-none absolute -bottom-24 -right-16 -z-10 hidden h-[30rem] w-auto opacity-[0.06] lg:block"
        />
        <div className="flex h-16 items-center px-4 sm:px-6 lg:h-auto lg:px-0">
          <Image src="/brand/vmts-wordmark-white.png" alt="Van Marcke" width={1252} height={388} className="h-8 w-auto lg:h-10" priority />
        </div>
        <div className="hidden max-w-sm lg:block">
          <p className="text-4xl font-bold leading-tight tracking-tight">VMTS Toolbox</p>
          <p className="mt-3 text-lg font-light leading-relaxed text-white/75">
            The tools and links you use every day, in one place.
          </p>
        </div>
        <p className="hidden text-xs text-white/50 lg:block">
          © {new Date().getFullYear()} Van Marcke Trade Supply · Internal use only
        </p>
      </div>

      {/* Sign-in */}
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-vmts-border bg-white p-8 shadow-card">
            <Image src={appIcon} alt="" className="size-12 rounded-xl" />
            <h1 className="mt-6 text-2xl font-bold tracking-tight text-vmts-primary">Sign in</h1>
            <p className="mt-1.5 text-sm text-vmts-text-muted">
              Use your VMTS Microsoft 365 account. No separate password needed.
            </p>

            <div className="mt-7 space-y-4">
              {message && (
                <p role="status" className="flex items-start gap-2 rounded-lg bg-vmts-accent/10 px-3.5 py-3 text-sm text-vmts-primary">
                  <CheckCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0 text-vmts-accent" />
                  {message}
                </p>
              )}
              {error && (
                <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-700">
                  <WarningCircleIcon size={18} aria-hidden className="mt-0.5 shrink-0" />
                  {error}
                </p>
              )}

              <MicrosoftSignInButton />
            </div>

            <p className="mt-6 flex items-center gap-1.5 text-xs text-vmts-text-muted">
              <LockSimpleIcon size={14} aria-hidden />
              Secure single sign-on through Microsoft 365
            </p>
          </div>

          <a
            href={IT_HELPDESK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto mt-6 flex w-fit items-center gap-1.5 rounded text-sm text-vmts-text-muted transition-colors hover:text-vmts-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
          >
            <LifebuoyIcon size={16} aria-hidden />
            Trouble signing in? Contact the IT Helpdesk
          </a>
        </div>
      </main>
    </div>
  )
}
