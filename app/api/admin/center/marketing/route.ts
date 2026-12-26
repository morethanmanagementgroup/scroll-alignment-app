// Campaigns and planned posts, with the sign-ups and sales each one brought.
import { getAdminClient } from '@/lib/server/auth'
import { APP_URL } from '@/lib/siteConfig'
import { nyLocalToISO } from '@/lib/time/ny'
import { byTag, slug } from '@/lib/center/metrics'
import { dateOnly, loadOrders, loadProfiles, must, oneOf, ownerRoute, Problem, readBody, text, uuid, whole } from '@/lib/center/server'
import { CHANNELS } from '@/lib/center/types'

export const dynamic = 'force-dynamic'
const NONE = { signups: 0, paid: 0, kept: 0 }

export const GET = ownerRoute(async () => {
  const db = getAdminClient()
  const [profiles, orders, campaigns, posts, emails] = await Promise.all([
    loadProfiles(), loadOrders(),
    db.from('cc_campaigns').select('*').order('starts_on', { ascending: false, nullsFirst: false }).limit(200).then(must),
    db.from('cc_posts').select('*').order('post_at', { ascending: true, nullsFirst: false }).limit(1000).then(must),
    db.from('email_broadcasts').select('id, subject, list, sent_at, sent_count, test_sent_at').order('created_at', { ascending: false }).limit(20).then(r => (r.error ? [] : r.data)),
  ])
  const c = byTag(profiles, orders, 'utm_campaign'), p = byTag(profiles, orders, 'utm_content')
  const tagOf = new Map(campaigns.map(x => [x.id, x.tag]))
  return {
    campaigns: campaigns.map(x => ({ ...x, result: c[x.tag] ?? NONE })),
    posts: posts.map(x => ({ ...x, result: p[x.tag] ?? NONE, link: `${APP_URL}/?${new URLSearchParams({ utm_source: x.channel, utm_medium: x.channel === 'email' ? 'email' : 'social', ...(x.campaign_id && tagOf.get(x.campaign_id) ? { utm_campaign: tagOf.get(x.campaign_id)! } : {}), utm_content: x.tag })}` })),
    emails,
  }
})

export const POST = ownerRoute(async req => {
  const b = await readBody(req)
  const db = getAdminClient()
  const table = b.what === 'campaign' ? 'cc_campaigns' : b.what === 'post' ? 'cc_posts' : null
  if (!table) throw new Problem('Unknown item')
  if (b.action === 'delete') {
    must(await db.from(table).delete().eq('id', uuid(b.id)).select('id'))
    return { ok: true }
  }

  const row: Record<string, unknown> = {}
  const name = text(b.name, 120)
  if (!b.id || 'name' in b) {
    if (!name) throw new Problem('Add a name.')
    row[table === 'cc_posts' ? 'title' : 'name'] = name
  }
  if (table === 'cc_campaigns') {
    for (const k of ['starts_on', 'ends_on']) if (k in b) row[k] = dateOnly(b[k])
    if (row.starts_on && row.ends_on && row.ends_on < row.starts_on) throw new Problem('The end date is before the start date.')
    for (const k of ['goal_signups', 'goal_paid']) if (k in b) row[k] = whole(b[k])
    if ('channels' in b) row.channels = text(b.channels, 200)
    if ('status' in b && !(row.status = oneOf(b.status, ['idea', 'planned', 'running', 'done'] as const))) throw new Problem('Unknown status')
  } else {
    if ('caption' in b) row.caption = text(b.caption, 5000)
    if (!b.id || 'channel' in b) if (!(row.channel = oneOf(b.channel, CHANNELS))) throw new Problem('Choose where it goes.')
    if ('post_at' in b) row.post_at = typeof b.post_at === 'string' && b.post_at ? nyLocalToISO(b.post_at) : null
    if ('campaign_id' in b) row.campaign_id = b.campaign_id ? uuid(b.campaign_id) : null
    if ('status' in b && !(row.status = oneOf(b.status, ['draft', 'approved', 'posted'] as const))) throw new Problem('Unknown status')
    // New words need a new yes.
    if (b.id && 'caption' in b && !('status' in b)) row.status = 'draft'
  }

  if (b.id) {
    // The tag never changes, so links already shared keep counting.
    const item = must(await db.from(table).update(row).eq('id', uuid(b.id)).select('*'))[0]
    if (!item) throw new Problem('Not found', 404)
    return { item }
  }
  const base = slug(name!)
  for (let i = 1; i <= 20; i++) {
    const r = await db.from(table).insert({ ...row, tag: i === 1 ? base : `${base}-${i}` }).select('*')
    if (r.error && /duplicate/i.test(r.error.message)) continue
    return { item: must(r)[0] }
  }
  throw new Problem('Choose a different name.')
})
