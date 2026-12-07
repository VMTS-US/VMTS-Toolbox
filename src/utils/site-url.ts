/**
 * Utility to resolve the canonical site base URL across local dev, Netlify, Vercel, and production.
 */
export function getSiteUrl(headersList?: Headers): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '')
  }
  if (process.env.URL) {
    const url = process.env.URL.trim()
    return (url.startsWith('http') ? url : `https://${url}`).replace(/\/+$/, '')
  }
  if (headersList) {
    const host = headersList.get('x-forwarded-host') || headersList.get('host')
    if (host) {
      const protocol = headersList.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https')
      return `${protocol}://${host}`
    }
  }
  return 'http://localhost:3000'
}
