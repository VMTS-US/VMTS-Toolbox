/**
 * Lightweight email utility for sending invite notifications.
 *
 * Uses the Brevo transactional email API.
 * Set the BREVO_API_KEY environment variable to enable sending.
 *
 * If the API key is not configured, emails are skipped gracefully
 * (the invite profile is still created, just no email goes out).
 */

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email'

interface SendInviteEmailOptions {
  to: string
  employeeName: string
  siteUrl: string
}

export async function sendInviteEmail({ to, employeeName, siteUrl }: SendInviteEmailOptions): Promise<{ success: boolean; error?: string }> {
  const apiKey = process.env.BREVO_API_KEY

  if (!apiKey) {
    console.warn('[Email] BREVO_API_KEY not set — skipping invite email for', to)
    return { success: false, error: 'Email service not configured (BREVO_API_KEY missing)' }
  }

  const fromAddress = process.env.EMAIL_FROM || 'VMTS Toolbox <noreply@vmts.com>'
  const senderMatch = fromAddress.match(/^(.*?)\s*<([^>]+)>$/)
  const sender = senderMatch
    ? { name: senderMatch[1].trim(), email: senderMatch[2].trim() }
    : { email: fromAddress.trim() }
  const loginUrl = `${siteUrl}/login`

  const logoUrl = `${siteUrl}/brand/vmts-wordmark-white.png`
  const hasPublicLogoUrl = /^https:\/\/(?!localhost(?:$|[:/]))/i.test(logoUrl)
  const brandHeader = hasPublicLogoUrl
    ? `<img src="${logoUrl}" alt="Van Marcke Trade Supply" style="height: 36px; width: auto; max-width: 100%; display: block; border: 0;" />`
    : `<div style="color: white; font-size: 22px; line-height: 44px; font-weight: 700;">Van Marcke Trade Supply</div>`

  const htmlBody = `
    <div style="background: #f3f4f6; padding: 32px 16px;">
      <div style="font-family: Roboto, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <div style="background: #00385a; padding: 22px 28px; border-radius: 16px 16px 0 0;">
          ${brandHeader}
        </div>
        <div style="background: #ffffff; border: 1px solid #e5e7eb; border-top: 0; padding: 32px 28px; border-radius: 0 0 16px 16px;">
          <h1 style="color: #00385a; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0 0 12px 0;">
            You&rsquo;re invited to the VMTS Toolbox
          </h1>
          <p style="color: #111827; font-size: 15px; line-height: 1.6; margin: 0 0 12px 0;">
            Hi ${employeeName},
          </p>
          <p style="color: #4b5563; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
            The Toolbox is where you&rsquo;ll find the everyday tools, links and resources you need at VMTS, all in one place.
          </p>
          <a href="${loginUrl}" style="display: inline-block; background: #009de0; color: #ffffff; font-size: 15px; font-weight: 500; padding: 12px 22px; border-radius: 10px; text-decoration: none;">
            Sign in to the Toolbox &rarr;
          </a>
          <p style="color: #6b7280; font-size: 13px; line-height: 1.6; margin: 28px 0 0 0; padding-top: 18px; border-top: 1px solid #e5e7eb;">
            No password needed. Sign in with your <strong style="color: #111827;">@vmts.com</strong> Microsoft 365 account.
          </p>
        </div>
        <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 16px 0 0 0;">
          Van Marcke Trade Supply &middot; Internal use only
        </p>
      </div>
    </div>
  `

  try {
    const response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject: 'You\'ve been invited to the VMTS Toolbox',
        htmlContent: htmlBody,
      }),
    })

    if (!response.ok) {
      const errBody = await response.text()
      console.error('[Email] Brevo API error:', response.status, errBody)
      let detail = errBody
      try {
        const parsed = JSON.parse(errBody)
        detail = parsed.message || errBody
      } catch {
        // Keep raw text
      }
      return { success: false, error: `Email send failed (${response.status}: ${detail})` }
    }

    return { success: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown email error'
    console.error('[Email] Exception sending invite:', message)
    return { success: false, error: message }
  }
}
