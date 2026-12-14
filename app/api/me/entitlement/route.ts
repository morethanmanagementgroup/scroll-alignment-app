// GET /api/me/entitlement — the signed-in user's membership, decided server-side.
import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser, getEntitlement } from '@/lib/server/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req)
  if (!user) return NextResponse.json({ authenticated: false, isPaid: false, hasReading: false, hasMembership: false, plan: 'free', isAdmin: false })
  const { entitlement: e } = await getEntitlement(user)
  return NextResponse.json({ authenticated: true, ...e })
}
