// People, groups and creators on the way to paying.
import { getAdminClient } from '@/lib/server/auth'
import { dateOnly, EMAIL_RE, must, oneOf, ownerRoute, Problem, readBody, text, uuid } from '@/lib/center/server'

export const dynamic = 'force-dynamic'
const ALL_STAGES = ['new', 'talking', 'offer', 'won', 'lost'] as const

export const GET = ownerRoute(async () => ({
  leads: must(await getAdminClient().from('cc_leads').select('*').neq('stage', 'lost').order('next_on', { nullsFirst: false }).order('created_at', { ascending: false }).limit(1000)),
}))

export const POST = ownerRoute(async req => {
  const b = await readBody(req)
  const db = getAdminClient()
  if (b.action === 'delete') {
    must(await db.from('cc_leads').delete().eq('id', uuid(b.id)).select('id'))
    return { ok: true }
  }
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if ('name' in b || !b.id) {
    row.name = text(b.name, 120)
    if (!row.name) throw new Problem('Add a name.')
  }
  if ('email' in b) {
    row.email = text(b.email, 200)?.toLowerCase() ?? null
    if (row.email && !EMAIL_RE.test(row.email as string)) throw new Problem('That email address does not look right.')
  }
  if ('about' in b) row.about = text(b.about, 1000)
  if ('source' in b) row.source = text(b.source, 120)
  if ('next_step' in b) row.next_step = text(b.next_step, 200)
  if ('next_on' in b) row.next_on = dateOnly(b.next_on)
  if ('value' in b) {
    const v = b.value === '' || b.value == null ? 0 : Math.round(Number(b.value) * 100)
    if (!Number.isFinite(v) || v < 0 || v > 1_000_000_000) throw new Problem('Enter the value in dollars.')
    row.value_cents = v
  }
  if ('stage' in b) {
    row.stage = oneOf(b.stage, ALL_STAGES)
    if (!row.stage) throw new Problem('Unknown stage')
  }
  const r = b.id ? await db.from('cc_leads').update(row).eq('id', uuid(b.id)).select('*') : await db.from('cc_leads').insert(row).select('*')
  const lead = must(r)[0]
  if (!lead) throw new Problem('Not found', 404)
  return { lead }
})
