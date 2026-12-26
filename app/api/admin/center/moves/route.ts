// The owner's own to-do list on the Today screen.
import { getAdminClient } from '@/lib/server/auth'
import { addDays, nyDate } from '@/lib/center/metrics'
import { dateOnly, must, oneOf, ownerRoute, Problem, readBody, text, uuid } from '@/lib/center/server'
import { MOVE_AREAS } from '@/lib/center/types'

export const dynamic = 'force-dynamic'

export const POST = ownerRoute(async req => {
  const b = await readBody(req)
  const db = getAdminClient()
  if (b.action === 'add') {
    const title = text(b.title, 200), due = dateOnly(b.due) ?? nyDate(Date.now())
    if (!title) throw new Problem('Write the move first.')
    return { move: must(await db.from('cc_moves').insert({ title, why: text(b.why, 300), area: oneOf(b.area, MOVE_AREAS) ?? 'Launch', due_on: due }).select('*'))[0] }
  }
  const id = uuid(b.id), tomorrow = addDays(nyDate(Date.now()), 1)
  // Lead follow-ups show up on Today too, and are finished or moved on the lead itself.
  const lead = b.kind === 'lead'
  let r
  if (b.action === 'done') r = lead ? await db.from('cc_leads').update({ next_on: null, next_step: null, updated_at: new Date().toISOString() }).eq('id', id).select('id') : await db.from('cc_moves').update({ done_at: new Date().toISOString() }).eq('id', id).select('id')
  else if (b.action === 'undo' && !lead) r = await db.from('cc_moves').update({ done_at: null }).eq('id', id).select('id')
  else if (b.action === 'tomorrow') r = lead ? await db.from('cc_leads').update({ next_on: tomorrow }).eq('id', id).select('id') : await db.from('cc_moves').update({ due_on: tomorrow }).eq('id', id).select('id')
  else throw new Problem('Unknown action')
  if (!must(r).length) throw new Problem('Not found', 404)
  return { ok: true }
})
