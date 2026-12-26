// GET /api/me/theme?date=YYYY-MM-DD: the daily message written in admin for
// that date, or null. Members only. Later dates are refused so messages
// prepared ahead of time stay private.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient, requirePaidUser } from '@/lib/server/auth'
import { isDateString } from '@/lib/member/day'
import { addDays } from '@/lib/member/year'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const auth = await requirePaidUser(req, 'membership')
  if (!auth.ok) return auth.response
  const date = req.nextUrl.searchParams.get('date')
  if (!isDateString(date)) return NextResponse.json({ error: 'date required' }, { status: 400 })
  if (date > addDays(new Date().toISOString().slice(0, 10), 1)) {
    return NextResponse.json({ error: 'That day has not opened yet.' }, { status: 403 })
  }
  const { data, error } = await getAdminClient().from('admin_themes').select('data').eq('date', date).maybeSingle()
  if (error) {
    console.error('[me/theme]', error.message)
    return NextResponse.json({ error: 'Unavailable' }, { status: 500 })
  }
  return NextResponse.json({ theme: data?.data ?? null })
}
