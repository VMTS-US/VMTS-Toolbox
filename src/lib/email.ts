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

  const fromAddress = process.env.EMAIL_FROM || 'VMTS Learning Center <noreply@vmts.com>'
  const senderMatch = fromAddress.match(/^(.*?)\s*<([^>]+)>$/)
  const sender = senderMatch
    ? { name: senderMatch[1].trim(), email: senderMatch[2].trim() }
    : { email: fromAddress.trim() }
  const loginUrl = `${siteUrl}/login`

  const logoUrl = `${siteUrl}/images/logo-header.png`
  const hasPublicLogoUrl = /^https:\/\/(?!localhost(?:$|[:/]))/i.test(logoUrl)
  const brandHeader = hasPublicLogoUrl
    ? `<img src="${logoUrl}" alt="Van Marcke Trade Supply" style="height: 44px; width: auto; max-width: 100%; display: block; border: 0;" />`
    : `<div style="color: white; font-size: 22px; line-height: 44px; font-weight: 700;">Van Marcke Trade Supply</div>`

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 0;">
      <div style="background: #00385a; padding: 24px 28px; border-radius: 12px 12px 0 0;">
        ${brandHeader}
      </div>
      <div style="background: white; border: 1px solid #e4e4e7; border-top: 3px solid #009de0; padding: 32px 24px; border-radius: 0 0 12px 12px;">
        <h2 style="color: #00385a; font-size: 18px; font-weight: 900; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">
          You&rsquo;ve Been Invited!
        </h2>
        <p style="color: #404040; font-size: 13px; line-height: 1.6; margin: 0 0 20px 0;">
          Hi ${employeeName},<br><br>
          You have been invited to join the <strong>VMTS Learning Center</strong>.
        </p>
        <p style="color: #404040; font-size: 13px; line-height: 1.6; margin: 0 0 24px 0;">
          The Learning Center is your home for VMTS training, including required learning, role-specific courses, and resources designed to help you build confidence and succeed in your role.
        </p>
        <a href="${loginUrl}" style="display: inline-block; background: #00385a; color: white; font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; padding: 14px 28px; border-radius: 10px; text-decoration: none;">
          Sign In to Learning Center &rarr;
        </a>
        <p style="color: #a1a1aa; font-size: 11px; margin-top: 24px; padding-top: 16px; border-top: 1px solid #f4f4f5;">
          No password needed — just click the button above and sign in with your <strong>@vmts.com</strong> Microsoft account.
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
        subject: 'You\'ve been invited to the VMTS Learning Center',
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
