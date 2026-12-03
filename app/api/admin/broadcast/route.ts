// Launch & announcement emails to the waitlists. OWNER ONLY.
// Safety rules:
//  • Goes only to signups who ticked the marketing consent box and haven't unsubscribed.
//  • A test copy must be sent to the owner first; editing the email clears that test.
//  • The real send needs { confirm: "SEND" } and can only happen once per email.
//  • Every message carries its own one-click unsubscribe link and headers.
//  • Nothing here posts to social media.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/auth'
import { requireAdmin } from '@/lib/server/admin'
import { emailShell, escapeHtml, sendEmail, unsubscribeHeaders, unsubscribeUrl } from '@/lib/server/email'
import { EMAIL_FROM } from '@/lib/siteConfig'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const LISTS = ['scroll', 'brainz', 'brainz365', 'brainz-merch', 'all'] as const
type List = typeof LISTS[number]

/** The admin writes plain text; blank lines become paragraphs. No raw HTML is accepted. */
function render(text: string, list: string, unsub: string) {
  const paras = text.trim().split(/\n{2,}/).map(p => `<p style="font-size:16px;line-height:1.75;margin:0 0 18px">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('')
  const brand = list.startsWith('brainz') ? 'BEYOND THE BRAINZ' : 'SCROLL ALIGNMENT'
  return emailShell(paras, {
    brand,
    footer: `<p style="font-size:12px;line-height:1.6;color:#7A7468;margin-top:36px">You’re receiving this because you joined a list at scrollalignment.com and agreed to updates. <a href="${unsub}" style="color:#7A7468">Unsubscribe</a>.${process.env.MAILING_ADDRESS ? `<br>${escapeHtml(process.env.MAILING_ADDRESS)}` : ''}</p>`,
  })
}

async function recipients(list: List) {
  let q = getAdminClient().from('waitlist_signups').select('id, email, list')
    .eq('marketing_consent', true).is('unsubscribed_at', null).limit(20000)
  if (list !== 'all') q = q.eq('list', list)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  const seen = new Set<string>()
  return (data ?? []).filter(r => !seen.has(r.email) && seen.add(r.email))
}

export async function GET(req: NextRequest) {
  // Admins can see history and counts; only the owner can save, test or send.
  const a = await requireAdmin(req, 'admin')
  if (!a.ok) return a.response
  const db = getAdminClient()
  const { data, error } = await db.from('email_broadcasts').select('*').order('created_at', { ascending: false }).limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const counts: Record<string, number> = {}
  for (const l of LISTS) counts[l] = (await recipients(l).catch(() => [])).length
  return NextResponse.json({ broadcasts: data, counts })
}

export async function POST(req: NextRequest) {
  const a = await requireAdmin(req, 'owner')
  if (!a.ok) return a.response
  const b = await req.json().catch(() => ({}))
  const db = getAdminClient()

  if (b.action === 'save') {
    const list = String(b.list) as List
    if (!LISTS.includes(list)) return NextResponse.json({ error: 'Pick a list' }, { status: 400 })
    const subject = String(b.subject ?? '').trim().slice(0, 150)
    const body = String(b.body ?? '').trim().slice(0, 20000)
    if (!subject || !body) return NextResponse.json({ error: 'Subject and message are required' }, { status: 400 })
    const row = { list, subject, body_html: body, test_sent_at: null, test_sent_to: null }
    if (typeof b.id === 'string') {
      const { data: cur } = await db.from('email_broadcasts').select('sent_at').eq('id', b.id).maybeSingle()
      if (!cur) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      if (cur.sent_at) return NextResponse.json({ error: 'Already sent; create a new email instead' }, { status: 400 })
      const { data, error } = await db.from('email_broadcasts').update(row).eq('id', b.id).select('*').single()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ broadcast: data })
    }
    const { data, error } = await db.from('email_broadcasts').insert({ ...row, created_by: a.user.email }).select('*').single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ broadcast: data })
  }

  if (typeof b.id !== 'string') return NextResponse.json({ error: 'id required' }, { status: 400 })
  const { data: bc } = await db.from('email_broadcasts').select('*').eq('id', b.id).maybeSingle()
  if (!bc) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  if (b.action === 'test') {
    const ok = await sendEmail({ to: a.user.email, subject: `[TEST] ${bc.subject}`, html: render(bc.body_html, bc.list, '#'), tags: [{ name: 'type', value: 'broadcast_test' }] })
    if (!ok) return NextResponse.json({ error: 'Test email failed. Check RESEND_API_KEY.' }, { status: 502 })
    await db.from('email_broadcasts').update({ test_sent_at: new Date().toISOString(), test_sent_to: a.user.email }).eq('id', bc.id)
    return NextResponse.json({ ok: true, sentTo: a.user.email })
  }

  if (b.action === 'send') {
    if (b.confirm !== 'SEND') return NextResponse.json({ error: 'Type SEND to confirm' }, { status: 400 })
    if (!bc.test_sent_at) return NextResponse.json({ error: 'Send yourself a test first' }, { status: 400 })
    // CAN-SPAM: marketing email must show a valid postal address.
    if (!process.env.MAILING_ADDRESS) return NextResponse.json({ error: 'Add the business mailing address (MAILING_ADDRESS in Vercel) before sending marketing email' }, { status: 400 })
    // Claim the send atomically so a double click can't send twice.
    const { data: claimed } = await db.from('email_broadcasts').update({ sent_at: new Date().toISOString() }).eq('id', bc.id).is('sent_at', null).select('id')
    if (!claimed?.length) return NextResponse.json({ error: 'Already sent' }, { status: 400 })

    const to = await recipients(bc.list as List)
    const key = process.env.RESEND_API_KEY
    let sent = 0
    for (let i = 0; key && i < to.length; i += 100) {
      const batch = to.slice(i, i + 100).map(r => {
        const unsub = unsubscribeUrl('list', r.id)
        return { from: EMAIL_FROM, to: [r.email], subject: bc.subject, html: render(bc.body_html, bc.list, unsub), headers: unsubscribeHeaders(unsub), tags: [{ name: 'type', value: 'broadcast' }] }
      })
      const res = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(batch) })
      if (res.ok) sent += batch.length
      else console.error('[broadcast] batch failed', res.status)
    }
    await db.from('email_broadcasts').update({ sent_count: sent }).eq('id', bc.id)
    return NextResponse.json({ ok: true, sent, of: to.length })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
