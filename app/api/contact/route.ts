// POST /api/contact — a message from the contact page into the owner's inbox.
import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_EMAIL, getAdminClient } from '@/lib/server/auth'
import { notifyOwner } from '@/lib/center/mail'
import { EMAIL_RE, oneOf, text } from '@/lib/center/server'
import { TOPICS } from '@/lib/center/types'

export const dynamic = 'force-dynamic'
const THANKS = { ok: true, message: 'Your message is in. We will reply by email.' }

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null)
  if (!b || typeof b !== 'object') return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  // Honeypot: bots fill hidden fields. Pretend success, store nothing.
  if (text(b.company, 10)) return NextResponse.json(THANKS)

  const email = (text(b.email, 200) ?? '').toLowerCase()
  const body = text(b.message, 5000)
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  if (!body || body.length < 5) return NextResponse.json({ error: 'Please write a short message.' }, { status: 400 })
  const topic = oneOf(b.topic, TOPICS) ?? 'other', name = text(b.name, 80)

  try {
    const db = getAdminClient()
    const hourAgo = new Date(Date.now() - 3600_000).toISOString()
    const recent = () => db.from('cc_messages').select('id', { count: 'exact', head: true }).gte('created_at', hourAgo)
    const [mine, everyone] = await Promise.all([recent().eq('email', email), recent()])
    if (mine.error || everyone.error) throw new Error((mine.error ?? everyone.error)!.message)
    if ((mine.count ?? 0) >= 5 || (everyone.count ?? 0) >= 100) return NextResponse.json({ error: 'We have received several messages just now. Please try again in an hour.' }, { status: 429 })
    const { error } = await db.from('cc_messages').insert({ name, email, topic, body })
    if (error) throw new Error(error.message)
    // A burst of messages sends the owner a few emails, not a hundred.
    if ((everyone.count ?? 0) < 10) await notifyOwner(ADMIN_EMAIL, name ? `${name} (${email})` : email, TOPICS[topic], body)
    return NextResponse.json(THANKS)
  } catch (e) {
    console.error('[contact]', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'We could not save your message just now. Please try again shortly.' }, { status: 503 })
  }
}
