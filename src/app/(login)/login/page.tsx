import Image from 'next/image'
import { CheckCircleIcon, LifebuoyIcon, LockSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react/dist/ssr'
import { MicrosoftSignInButton } from '@/components/auth/MicrosoftSignInButton'
import { IT_HELPDESK_URL } from '@/lib/links'
import appIcon from '@/app/icon.png'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedSearchParams = await searchParams
  const error = resolvedSearchParams.error as string | undefined
  const message = resolvedSearchParams.message as string | undefined

  return (
    <div className="flex min-h-dvh flex-col bg-vmts-background lg:flex-row">
      {/* Brand panel: a short navy band on phones and tablets, the left half on large screens */}
      <div className="vmts-hero relative isolate overflow-hidden pt-safe text-white lg:flex lg:w-[46%] lg:max-w-3xl lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div aria-hidden className="vmts-dot-grid pointer-events-none absolute inset-0 -z-10 opacity-70" />
        <Image
          src="/brand/vmts-seahorse-white.png"
          alt=""
          width={699}
          height={1548}
          loading="eager"
          className="pointer-events-none absolute -bottom-10 right-4 -z-10 h-40 w-auto opacity-[0.08] lg:-bottom-24 lg:-right-16 lg:h-[32rem]"
        />
        <div className="vmts-container py-6 lg:mx-0 lg:w-auto lg:p-0">
          <Image src="/brand/vmts-wordmark-white.png" alt="Van Marcke" width={1252} height={388} className="h-8 w-auto lg:h-10" priority />
          <div className="mt-8 max-w-md pb-4 lg:hidden">
            <p className="text-2xl font-bold tracking-tight">VMTS Toolbox</p>
            <p className="mt-1 text-sm text-white/75">The tools and links you use every day, in one place.</p>
          </div>
        </div>
        <div className="hidden max-w-md lg:block">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-200/90">Van Marcke Trade Supply</p>
          <p className="mt-3 text-4xl font-bold leading-tight tracking-tight xl:text-5xl">VMTS Toolbox</p>
          <p className="mt-4 text-lg font-light leading-relaxed text-white/75">
            The tools and links you use every day, in one place. On your desk, laptop, tablet or phone.
          </p>
        </div>
        <p className="hidden text-xs text-white/50 lg:block">
          © {new Date().getFullYear()} Van Marcke Trade Supply · Internal use only
        </p>
      </div>

      {/* Sign-in */}
      <main className="relative -mt-4 flex flex-1 items-start justify-center px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:items-center sm:px-6 lg:mt-0 lg:py-12">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-vmts-border bg-white p-6 shadow-pop sm:p-8 lg:shadow-card">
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
            className="mx-auto mt-6 flex min-h-11 w-fit items-center gap-1.5 rounded px-2 text-sm text-vmts-text-muted transition-colors hover:text-vmts-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
          >
            <LifebuoyIcon size={16} aria-hidden />
            Trouble signing in? Contact the IT Helpdesk
          </a>
          <p className="mt-2 text-center text-xs text-vmts-text-muted lg:hidden">
            © {new Date().getFullYear()} Van Marcke Trade Supply · Internal use only
          </p>
        </div>
      </main>
    </div>
  )
}
