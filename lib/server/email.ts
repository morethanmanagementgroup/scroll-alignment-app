// Email helpers: Resend sending and signed one-click unsubscribe links.
import 'server-only'
import { createHmac, timingSafeEqual } from 'crypto'
import { APP_URL, EMAIL_FROM } from '@/lib/siteConfig'

function secret(): string {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (!s) throw new Error('No signing secret configured')
  return s
}

/** kind: 'daily' (Daily Scroll emails for a user id) or 'list' (a waitlist signup id). */
export function unsubscribeToken(kind: 'daily' | 'list', id: string): string {
  return createHmac('sha256', secret()).update(`${kind}:${id}`).digest('base64url').slice(0, 32)
}

export function verifyUnsubscribeToken(kind: 'daily' | 'list', id: string, token: string): boolean {
  try {
    const a = Buffer.from(unsubscribeToken(kind, id))
    const b = Buffer.from(token || '')
    return a.length === b.length && timingSafeEqual(a, b)
  } catch {
    return false
  }
}

export function unsubscribeUrl(kind: 'daily' | 'list', id: string): string {
  return `${APP_URL}/api/email/unsubscribe?k=${kind}&id=${encodeURIComponent(id)}&t=${unsubscribeToken(kind, id)}`
}

/** RFC 8058 one-click unsubscribe headers (Gmail/Yahoo bulk-sender requirement). */
export function unsubscribeHeaders(url: string): Record<string, string> {
  return { 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
}

export async function sendEmail(opts: {
  to: string
  subject: string
  html: string
  headers?: Record<string, string>
  tags?: { name: string; value: string }[]
  from?: string
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return false
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: opts.from ?? EMAIL_FROM, to: [opts.to], subject: opts.subject, html: opts.html, headers: opts.headers, tags: opts.tags }),
    })
    return res.ok
  } catch {
    return false
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

/** Shared dark, minimal email layout used by transactional and launch emails. */
export function emailShell(inner: string, opts: { brand?: string; footer?: string } = {}): string {
  return `<!doctype html><html><body style="margin:0;background:#07070C;padding:40px 20px;font-family:Georgia,serif;color:#F0EBE1">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto"><tr><td>
<p style="letter-spacing:.3em;font-size:11px;color:#C9A96E;margin:0 0 28px">${opts.brand ?? 'SCROLL ALIGNMENT'}</p>
${inner}
${opts.footer ?? ''}
</td></tr></table></body></html>`
}
