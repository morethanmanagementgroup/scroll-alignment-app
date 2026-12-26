// Replies from the owner to people who wrote in, and the "someone wrote" note to the owner.
import 'server-only'
import { emailShell, escapeHtml } from '@/lib/server/email'
import { APP_URL, EMAIL_FROM } from '@/lib/siteConfig'

const paragraphs = (t: string) => t.trim().split(/\n{2,}/).map(p => `<p style="font-size:16px;line-height:1.7;margin:0 0 16px">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('')

async function send(to: string, subject: string, html: string, replyTo?: string, idempotencyKey?: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY
  if (!key) return false
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    })
    if (!res.ok) console.error('[center-mail]', res.status)
    return res.ok
  } catch (e) {
    console.error('[center-mail]', e instanceof Error ? e.message : e)
    return false
  }
}

export const supportEmail = () => process.env.NEXT_PUBLIC_SUPPORT_EMAIL || ''

export function sendReply(to: string, body: string, original: string, key: string) {
  const support = supportEmail()
  return send(to, 'A reply from Scroll Alignment', emailShell(`${paragraphs(body)}
<div style="border-top:1px solid #2A2A35;margin-top:26px;padding-top:16px;color:#B8B0A4"><p style="font-size:13px;margin:0 0 8px">You wrote:</p>${paragraphs(original.slice(0, 2000))}</div>
<p style="font-size:13px;line-height:1.6;color:#B8B0A4">${support ? 'You can answer this email directly.' : `To write back, use <a href="${APP_URL}/contact" style="color:#C9A96E">our contact page</a>.`}</p>`), support || undefined, key)
}

export function notifyOwner(to: string, from: string, topic: string, body: string) {
  return send(to, `New message: ${topic}`, emailShell(`<p style="font-size:14px;color:#B8B0A4;margin:0 0 14px">From ${escapeHtml(from)}</p>${paragraphs(body.slice(0, 2000))}
<p><a href="${APP_URL}/admin/center" style="color:#C9A96E">Open the command center</a></p>`))
}
