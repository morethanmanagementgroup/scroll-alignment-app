// Admin product pricing & visibility. Owner only: prices and approvals are founder decisions.
import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { getAdminClient } from '@/lib/server/auth'
import { requireAdmin } from '@/lib/server/admin'
import { getCatalogFresh as getCatalog } from '@/lib/commerce/server'
import { DEFAULT_PRODUCTS } from '@/lib/commerce/catalog'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const a = await requireAdmin(req, 'admin')
  if (!a.ok) return a.response
  return NextResponse.json({ products: await getCatalog(), role: a.role })
}

export async function PUT(req: NextRequest) {
  const a = await requireAdmin(req, 'owner')
  if (!a.ok) return a.response
  const b = await req.json().catch(() => ({}))
  if (!DEFAULT_PRODUCTS.some(p => p.sku === b.sku)) return NextResponse.json({ error: 'Unknown SKU' }, { status: 400 })
  const row: Record<string, unknown> = { sku: b.sku, updated_at: new Date().toISOString(), updated_by: a.user.email }
  if (b.priceCents !== undefined) {
    const c = Math.round(Number(b.priceCents))
    if (!Number.isFinite(c) || c < 50 || c > 1_000_000) return NextResponse.json({ error: 'Price must be between $0.50 and $10,000' }, { status: 400 })
    row.price_cents = c
  }
  if (b.status !== undefined) {
    if (!['hidden', 'coming_soon', 'waitlist', 'preorder', 'live'].includes(b.status)) return NextResponse.json({ error: 'Bad status' }, { status: 400 })
    row.status = b.status
  }
  if (b.approval !== undefined) {
    if (!['approved', 'proposed'].includes(b.approval)) return NextResponse.json({ error: 'Bad approval' }, { status: 400 })
    row.approval = b.approval
  }
  if (b.inventory !== undefined) {
    if (b.inventory === null || b.inventory === '') row.inventory = null
    else {
      const n = Math.floor(Number(b.inventory))
      if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return NextResponse.json({ error: 'Stock must be 0 or more (leave blank to stop tracking)' }, { status: 400 })
      row.inventory = n
    }
  }
  const { error } = await getAdminClient().from('products').upsert(row, { onConflict: 'sku' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidateTag('catalog')
  return NextResponse.json({ products: await getCatalog() })
}
