// POST /api/waitlist — join a prelaunch list (Scroll, Brainz, Brainz 365, Brainz merch).
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/auth'
import { escapeHtml, sendEmail, unsubscribeHeaders, unsubscribeUrl } from '@/lib/server/email'
import { APP_URL } from '@/lib/siteConfig'

export const dynamic = 'force-dynamic'

const LISTS = {
  scroll: { name: 'Scroll Alignment', subject: 'You’re on the Scroll Alignment list', line: 'We’ll let you know about the launch and early access.' },
  brainz: { name: 'Beyond the Brainz', subject: 'Signal received: you’re on the Brainz list', line: 'We’ll let you know when Brainz begins transmitting, plus early access and updates.' },
  brainz365: { name: 'Brainz 365', subject: 'Your place on the Brainz 365 list', line: 'We’ll let you know when Brainz 365 opens, and share previews before launch.' },
  'brainz-merch': { name: 'Brainz merchandise', subject: 'You’re on the Brainz drop list', line: 'We’ll let you know when the first Brainz collection is released.' },
} as const
type ListId = keyof typeof LISTS

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function clean(v: unknown, max: number): string | null {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // Honeypot: bots fill hidden fields. Pretend success, store nothing.
  if (typeof body.company === 'string' && body.company.trim()) {
    return NextResponse.json({ ok: true, message: 'You’re on the list.' })
  }

  const email = (clean(body.email, 200) ?? '').toLowerCase()
  const list = String(body.list ?? '') as ListId
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  if (!(list in LISTS)) return NextResponse.json({ error: 'Unknown list.' }, { status: 400 })

  const attribution = body.attribution && typeof body.attribution === 'object' ? body.attribution as Record<string, unknown> : {}
  const marketing = body.marketingConsent === true
  const row = {
    email,
    list,
    first_name: clean(body.firstName, 60),
    marketing_consent: marketing,
    consent_text: marketing ? 'Also send me occasional updates, product news and offers. Unsubscribe any time.' : null,
    consent_at: marketing ? new Date().toISOString() : null,
    source_path: clean(body.sourcePath, 200),
    utm_source: clean(attribution.utm_source, 120),
    utm_medium: clean(attribution.utm_medium, 120),
    utm_campaign: clean(attribution.utm_campaign, 120),
    utm_content: clean(attribution.utm_content, 120),
    referrer_code: clean(attribution.ref, 40),
    user_agent: clean(req.headers.get('user-agent'), 300),
  }

  try {
    const db = getAdminClient()
    const { data: existing, error: selErr } = await db
      .from('waitlist_signups').select('id, marketing_consent, unsubscribed_at').eq('email', email).eq('list', list).maybeSingle()
    if (selErr) throw selErr

    let id: string
    let isNew = false
    if (existing) {
      id = existing.id
      // Re-joining re-subscribes; never downgrade consent that was given before.
      await db.from('waitlist_signups').update({
        unsubscribed_at: null,
        first_name: row.first_name ?? undefined,
        ...(marketing && !existing.marketing_consent ? { marketing_consent: true, consent_text: row.consent_text, consent_at: row.consent_at } : {}),
      }).eq('id', id)
    } else {
      const { data, error } = await db.from('waitlist_signups').insert(row).select('id').single()
      if (error) throw error
      id = data.id
      isNew = true
    }

    if (isNew || existing?.unsubscribed_at) {
      const l = LISTS[list]
      const unsub = unsubscribeUrl('list', id)
      const hi = row.first_name ? `Hi ${escapeHtml(row.first_name)},` : 'Hello,'
      await sendEmail({
        to: email,
        subject: l.subject,
        headers: unsubscribeHeaders(unsub),
        tags: [{ name: 'type', value: 'waitlist' }, { name: 'list', value: list.replace(/[^a-z0-9_-]/gi, '') }],
        html: `<!doctype html><html><body style="margin:0;background:#07070C;padding:40px 20px;font-family:Georgia,serif;color:#F0EBE1">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto"><tr><td>
<p style="letter-spacing:.3em;font-size:11px;color:#C9A96E;margin:0 0 28px">${l.name.toUpperCase()}</p>
<p style="font-size:16px;line-height:1.7;color:#F0EBE1">${hi}</p>
<p style="font-size:16px;line-height:1.7;color:#B8B0A4">Thank you for joining the ${l.name} list. ${l.line}</p>
<p style="font-size:16px;line-height:1.7;color:#B8B0A4"><a href="${APP_URL}" style="color:#C9A96E">${APP_URL.replace(/^https?:\/\//, '')}</a></p>
<p style="font-size:12px;line-height:1.6;color:#8F8A99;margin-top:40px">You received this because this address was entered on our site. <a href="${unsub}" style="color:#8F8A99">Unsubscribe</a>.</p>
</td></tr></table></body></html>`,
      })
    }

    return NextResponse.json({ ok: true, message: existing && !existing.unsubscribed_at ? 'You’re already on the list.' : 'You’re on the list.' })
  } catch (err) {
    console.error('[waitlist]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'We couldn’t save your signup just now. Please try again shortly.' }, { status: 503 })
  }
}
