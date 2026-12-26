// The member's days: journal, check-ins, moves and rituals.
//   GET  every day the signed-in person has written. A lapsed member can
//        still read their own words.
//   PUT  { days: { "YYYY-MM-DD": entry } }, up to 31 at a time. Members only.
//        Each part of a day keeps its newest version, so devices can't
//        overwrite each other.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient, requirePaidUser, requireUser } from '@/lib/server/auth'
import { energyOf, isDateString, isLit, mergeEntry, sanitizeEntry, type DayEntry } from '@/lib/member/day'
import { addDays } from '@/lib/member/year'

export const dynamic = 'force-dynamic'
const MAX_DAYS = 31
const PAGE = 1000

export async function GET(req: NextRequest) {
  const auth = await requireUser(req)
  if (!auth.ok) return auth.response
  const db = getAdminClient()
  const days: Record<string, DayEntry> = {}
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from('member_days').select('day, entry')
      .eq('user_id', auth.user.id).order('day').range(from, from + PAGE - 1)
    if (error) {
      console.error('[me/days] read', error.message)
      return NextResponse.json({ error: 'Your days could not be loaded.' }, { status: 500 })
    }
    for (const r of data) days[r.day] = r.entry as DayEntry
    if (data.length < PAGE) break
  }
  return NextResponse.json({ days })
}

export async function PUT(req: NextRequest) {
  const auth = await requirePaidUser(req, 'membership')
  if (!auth.ok) return auth.response
  const body = await req.json().catch(() => null)
  const input = body?.days
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return NextResponse.json({ error: 'days required' }, { status: 400 })
  }
  // One day ahead of UTC covers every time zone.
  const last = addDays(new Date().toISOString().slice(0, 10), 1)
  const dates = Object.keys(input)
  if (dates.length > MAX_DAYS || dates.some(d => !isDateString(d) || d > last || d < '2020-01-01')) {
    return NextResponse.json({ error: 'Invalid days' }, { status: 400 })
  }
  if (!dates.length) return NextResponse.json({ days: {} })

  const db = getAdminClient()
  const { data, error } = await db.from('member_days').select('day, entry').eq('user_id', auth.user.id).in('day', dates)
  if (error) {
    console.error('[me/days] read before save', error.message)
    return NextResponse.json({ error: 'Your day could not be saved.' }, { status: 500 })
  }
  const stored = new Map(data.map(r => [r.day as string, r.entry as DayEntry]))
  const days: Record<string, DayEntry> = {}
  for (const d of dates) days[d] = mergeEntry(stored.get(d) ?? {}, sanitizeEntry(input[d]))
  const now = new Date().toISOString()
  const { error: saveErr } = await db.from('member_days').upsert(
    dates.map(day => ({ user_id: auth.user.id, day, entry: days[day], energy: energyOf(days[day]), lit: isLit(days[day]), updated_at: now })),
    { onConflict: 'user_id,day' },
  )
  if (saveErr) {
    console.error('[me/days] save', saveErr.message)
    return NextResponse.json({ error: 'Your day could not be saved.' }, { status: 500 })
  }
  return NextResponse.json({ days })
}
