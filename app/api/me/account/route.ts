// GET /api/me/account — the signed-in customer's entitlements and orders.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient, getEntitlement, getProfile, requireUser } from '@/lib/server/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const auth = await requireUser(req)
  if (!auth.ok) return auth.response
  const { user } = auth
  const db = getAdminClient()
  const profile = await getProfile(user.id)
  const [ents, orders] = await Promise.all([
    db.from('entitlements').select('entitlement, status, expires_at, created_at').eq('user_id', user.id).order('created_at', { ascending: false }),
    db.from('orders')
      .select('id, created_at, status, amount_total, currency, fulfillment_status, tracking_number, tracking_url, order_items(name, quantity, amount_total)')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
  ])
  return NextResponse.json({
    email: user.email,
    firstName: profile?.firstName ?? null,
    membership: (await getEntitlement(user)).entitlement,
    entitlements: ents.data ?? [],
    orders: orders.data ?? [],
  })
}
