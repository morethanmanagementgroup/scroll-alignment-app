// Messages from the contact page, replies by email, and who asked for email.
import { randomUUID } from 'crypto'
import { getAdminClient } from '@/lib/server/auth'
import { sendReply, supportEmail } from '@/lib/center/mail'
import { all, audit, must, oneOf, ownerRoute, Problem, readBody, text, uuid } from '@/lib/center/server'
import { TOPICS } from '@/lib/center/types'

export const dynamic = 'force-dynamic'

export const GET = ownerRoute(async () => {
  const db = getAdminClient()
  const [messages, list] = await Promise.all([
    db.from('cc_messages').select('id, name, email, topic, body, status, created_at, cc_replies(id, body, created_at)').order('created_at', { ascending: false }).limit(300).then(must),
    all<{ list: string; marketing_consent: boolean; unsubscribed_at: string | null }>((a, b) => db.from('waitlist_signups').select('list, marketing_consent, unsubscribed_at').order('id').range(a, b)),
  ])
  const lists: Record<string, { total: number; agreed: number }> = {}
  let left = 0
  for (const w of list) {
    if (w.unsubscribed_at) { left++; continue }
    const r = (lists[w.list] ??= { total: 0, agreed: 0 })
    r.total++; if (w.marketing_consent) r.agreed++
  }
  // Waiting first, oldest at the top; then the rest, newest first.
  const waiting = messages.filter(m => m.status === 'waiting').reverse()
  return { messages: [...waiting, ...messages.filter(m => m.status !== 'waiting')], lists, left, replyFrom: supportEmail() }
})

export const POST = ownerRoute(async req => {
  const b = await readBody(req)
  const db = getAdminClient()
  const id = uuid(b.id)
  const m = must(await db.from('cc_messages').select('*').eq('id', id).limit(1))[0]
  if (!m) throw new Problem('Not found', 404)

  if (b.action === 'reply') {
    const body = text(b.body, 10000)
    if (!body) throw new Problem('Write a reply first.')
    // The same reply sent twice (a double click) is one email.
    const key = typeof b.key === 'string' && /^[\w-]{8,64}$/.test(b.key) ? b.key : randomUUID()
    if (!(await sendReply(m.email, body, m.body, `cc-reply-${key}`))) throw new Problem('The reply could not be sent, so it is not marked as answered. Check the email connection and try again.', 502)
    must(await db.from('cc_replies').insert({ message_id: id, body }).select('id'))
    must(await db.from('cc_messages').update({ status: 'replied' }).eq('id', id).select('id'))
    await audit('message.replied', { message_id: id })
    return { ok: true }
  }
  if (b.action === 'status') {
    const status = oneOf(b.status, ['waiting', 'closed'] as const)
    if (!status) throw new Problem('Unknown status')
    must(await db.from('cc_messages').update({ status }).eq('id', id).select('id'))
    return { ok: true }
  }
  if (b.action === 'lead') {
    const has = must(await db.from('cc_leads').select('id').eq('message_id', id).limit(1))
    if (has.length) throw new Problem('This message is already a lead.')
    must(await db.from('cc_leads').insert({ name: m.name || m.email, email: m.email, about: String(m.body).slice(0, 300), source: `Contact page, ${TOPICS[m.topic as keyof typeof TOPICS] ?? 'other'}`, message_id: id }).select('id'))
    return { ok: true }
  }
  throw new Problem('Unknown action')
})
