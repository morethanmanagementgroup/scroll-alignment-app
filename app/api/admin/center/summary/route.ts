// The Today and Members screens: what needs the owner, how the last 30 days went, who is active.
import { getAdminClient } from '@/lib/server/auth'
import { LAUNCH_AT } from '@/lib/launch/config'
import { addDays, growth, moneySummary, nyDate } from '@/lib/center/metrics'
import { all, isTestMode, loadEverything, must, ownerRoute } from '@/lib/center/server'
import type { Move } from '@/lib/center/types'

export const dynamic = 'force-dynamic'
const DAY = 86400_000

/** Counts only. Returns null when the table or column isn't there yet. */
async function count(q: PromiseLike<{ count: number | null; error: unknown }>): Promise<number | null> {
  const r = await q
  return r.error ? null : r.count
}

export const GET = ownerRoute(async () => {
  const db = getAdminClient()
  const now = Date.now(), today = nyDate(now), weekAgo = new Date(now - 7 * DAY).toISOString()
  const [{ profiles, orders, people }, messages, leads, posts, campaigns, moves] = await Promise.all([
    loadEverything(),
    db.from('cc_messages').select('id, name, email, created_at').eq('status', 'waiting').order('created_at').limit(1000).then(must),
    db.from('cc_leads').select('id, name, stage, value_cents, next_step, next_on').in('stage', ['new', 'talking', 'offer']).limit(1000).then(must),
    db.from('cc_posts').select('id, title, status, post_at').neq('status', 'posted').limit(1000).then(must),
    db.from('cc_campaigns').select('id, name, starts_on').neq('status', 'done').limit(200).then(must),
    db.from('cc_moves').select('id, title, why, area, due_on').is('done_at', null).order('due_on').limit(500).then(must),
  ])

  // Everything that needs the owner, soonest first.
  const list: Move[] = moves.map(m => ({ id: m.id, title: m.title, why: m.why ?? '', area: m.area, due: m.due_on, tab: '', kind: 'move' }))
  if (messages.length) list.push({ id: 'messages', title: messages.length === 1 ? `Reply to ${messages[0].name || messages[0].email}` : `Reply to ${messages.length} messages`, why: `The oldest arrived ${messages[0].created_at.slice(0, 10) === today ? 'today' : `on ${nyDate(messages[0].created_at)}`}.`, area: 'Inbox', due: today, tab: 'inbox', kind: 'auto' })
  const failed = people.filter(p => p.status === 'Payment failed')
  if (failed.length) list.push({ id: 'failed', title: failed.length === 1 ? `Help ${failed[0].name} renew` : `Help ${failed.length} members renew`, why: 'The card was declined. Stripe keeps trying for a while.', area: 'People', due: today, tab: 'people:Payment failed', kind: 'auto' })
  for (const l of leads) if (l.next_on) list.push({ id: l.id, title: l.next_step || `Follow up with ${l.name}`, why: l.next_step ? `Lead: ${l.name}` : 'A follow-up you planned.', area: 'Leads', due: l.next_on, tab: 'leads', kind: 'lead' })
  for (const p of posts) if (p.post_at) {
    const day = nyDate(p.post_at)
    if (p.status === 'draft') list.push({ id: p.id, title: `Approve "${p.title}"`, why: `It is planned for ${day}.`, area: 'Marketing', due: day > today ? addDays(day, -1) : day, tab: 'marketing', kind: 'auto' })
    else list.push({ id: p.id, title: `Post "${p.title}"`, why: 'Approved and ready to go out.', area: 'Marketing', due: day, tab: 'marketing', kind: 'auto' })
  }
  list.sort((a, b) => a.due.localeCompare(b.due))

  // Four weeks ahead. Anything late is counted on today.
  const rows = ['Launch', 'Marketing', 'Leads', 'Members', 'Money']
  const end = addDays(today, 27)
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i))
  const runway = rows.map(area => ({ area, counts: days.map(d => list.filter(m => (m.due < today ? today : m.due) === d && (m.area === area || (area === 'Members' && (m.area === 'People' || m.area === 'Inbox')))).length) }))
  for (const c of campaigns) if (c.starts_on && c.starts_on >= today && c.starts_on <= end) runway[1].counts[days.indexOf(c.starts_on)]++

  // Activity. member_days arrives with the member app; until then use the last time a profile was saved.
  let active: number | null = null, activeIds: Set<string> | null = null
  try {
    const rows = await all<{ user_id: string }>((a, b) => db.from('member_days').select('user_id').gte('day', addDays(today, -6)).order('user_id').order('day').range(a, b))
    activeIds = new Set(rows.map(r => r.user_id))
  } catch { /* table not there yet */ }
  const isActive = (p: { id: string | null; lastActive: string | null }) => !!p.id && ((activeIds?.has(p.id) ?? false) || (p.lastActive ?? '') >= weekAgo)
  const accounts = people.filter(p => p.id)
  active = accounts.filter(isActive).length
  const paying = accounts.filter(p => p.has.length > 0)
  const quiet = paying.filter(p => !isActive(p)).sort((a, b) => (a.lastActive ?? '').localeCompare(b.lastActive ?? ''))

  const base = () => db.from('user_profiles').select('id', { count: 'exact', head: true })
  const [snapshot, journal, showedUp] = await Promise.all([
    count(base().not('snapshot', 'is', null)),
    count(base().not('journals', 'is', null).neq('journals', '[]')),
    count(db.from('member_days').select('user_id', { count: 'exact', head: true }).eq('day', today).eq('lit', true)),
  ])
  const usage: [string, number][] = []
  if (snapshot !== null) usage.push(['Finished the free snapshot', snapshot])
  if (showedUp !== null) usage.push(['Showed up today', showedUp])
  if (journal !== null) usage.push(['Keep a journal', journal])
  usage.push(['Get the daily email', accounts.filter(p => p.dailyEmail).length])
  usage.push(['Brought in a friend', profiles.filter(p => Number(p.referral_count) > 0).length])

  const g = growth(people, now, 30), m = moneySummary(orders, now - 30 * DAY)
  return {
    test: isTestMode(),
    today,
    launch: nyDate(LAUNCH_AT),
    moves: list,
    days,
    runway,
    growth: g,
    kept: m.kept,
    waiting: messages.length,
    toApprove: posts.filter(p => p.status === 'draft').length,
    leads: { open: leads.length, value: leads.reduce((n, l) => n + l.value_cents, 0) },
    members: {
      active, usage, accounts: accounts.length,
      paying: paying.length,
      invited: profiles.reduce((n, p) => n + (Number(p.referral_count) || 0), 0),
      quietCount: quiet.length,
      quiet: quiet.slice(0, 20).map(p => ({ id: p.id, name: p.name, email: p.email, has: p.has, status: p.status, lastActive: p.lastActive })),
    },
  }
})
