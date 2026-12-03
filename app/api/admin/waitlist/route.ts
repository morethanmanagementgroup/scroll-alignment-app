// Admin waitlist export (CSV). Admin role or above.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/auth'
import { requireAdmin } from '@/lib/server/admin'

export const dynamic = 'force-dynamic'

const COLS = ['email', 'list', 'first_name', 'marketing_consent', 'consent_at', 'utm_source', 'utm_medium', 'utm_campaign', 'source_path', 'created_at', 'unsubscribed_at'] as const

export async function GET(req: NextRequest) {
  const a = await requireAdmin(req, 'admin')
  if (!a.ok) return a.response
  const list = req.nextUrl.searchParams.get('list')
  let q = getAdminClient().from('waitlist_signups').select(COLS.join(',')).order('created_at', { ascending: false }).limit(50000)
  if (list) q = q.eq('list', list)
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v)
    // Neutralise spreadsheet formulas and quote.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
    return `"${safe.replace(/"/g, '""')}"`
  }
  const rows = (data ?? []) as unknown as Record<string, unknown>[]
  const csv = [COLS.join(','), ...rows.map(r => COLS.map(c => esc(r[c])).join(','))].join('\n')
  return new NextResponse(csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="waitlist${list ? '-' + list : ''}.csv"` },
  })
}
