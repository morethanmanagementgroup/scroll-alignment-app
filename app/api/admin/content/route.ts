// Admin content workflow: draft → generated → pending_review → approved → scheduled → published → archived.
// Editors create and submit; only admins/owners approve, schedule or publish.
import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { getAdminClient } from '@/lib/server/auth'
import { atLeast, requireAdmin } from '@/lib/server/admin'
import { CONTENT_CATEGORIES, CONTENT_STATUSES, ContentStatus } from '@/lib/content/types'

export const dynamic = 'force-dynamic'

const FIELDS = ['title', 'brand', 'category', 'publish_at', 'campaign', 'media_url', 'media_type', 'caption', 'body', 'alt_text', 'product_sku', 'seo_title', 'seo_description', 'thumbnail_url', 'link_url'] as const
const PUBLISHING: ContentStatus[] = ['approved', 'scheduled', 'published']

function pick(body: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const f of FIELDS) {
    if (!(f in body)) continue
    const v = body[f]
    out[f] = typeof v === 'string' ? (v.trim() === '' ? null : v.trim().slice(0, f === 'body' ? 20000 : 2000)) : v ?? null
  }
  if (out.brand && !['scroll', 'brainz', 'collab'].includes(String(out.brand))) delete out.brand
  if (out.category && !CONTENT_CATEGORIES.some(c => c.id === out.category)) delete out.category
  if (out.media_type && !['image', 'video'].includes(String(out.media_type))) out.media_type = null
  for (const k of ['media_url', 'thumbnail_url', 'link_url'] as const) {
    if (typeof out[k] === 'string' && !/^(https:\/\/|\/)/.test(out[k] as string)) out[k] = null
  }
  return out
}

export async function GET(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  const { data, error } = await getAdminClient().from('content_items').select('*').order('updated_at', { ascending: false }).limit(200)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ items: data, role: a.role })
}

export async function POST(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  const body = await req.json().catch(() => ({}))
  const row = pick(body)
  if (!row.title || !row.category) return NextResponse.json({ error: 'Title and category are required' }, { status: 400 })
  const { data, error } = await getAdminClient().from('content_items')
    .insert({ ...row, status: 'draft', created_by: a.user.email }).select('*').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidateTag('content')
  return NextResponse.json({ item: data })
}

export async function PATCH(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  const body = await req.json().catch(() => ({}))
  if (typeof body.id !== 'string') return NextResponse.json({ error: 'id required' }, { status: 400 })
  const db = getAdminClient()
  const { data: current } = await db.from('content_items').select('status, approved_at, publish_at').eq('id', body.id).maybeSingle()
  if (!current) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const update: Record<string, unknown> = { ...pick(body), updated_at: new Date().toISOString() }
  const next = body.status as ContentStatus | undefined
  if (next) {
    if (!CONTENT_STATUSES.includes(next)) return NextResponse.json({ error: 'Unknown status' }, { status: 400 })
    if (PUBLISHING.includes(next) && !atLeast(a.role, 'admin')) {
      return NextResponse.json({ error: 'Only an admin can approve, schedule or publish' }, { status: 403 })
    }
    // Nothing reaches the public site without an explicit approval first.
    if ((next === 'scheduled' || next === 'published') && !current.approved_at && next !== current.status) {
      return NextResponse.json({ error: 'Approve this item before scheduling or publishing it' }, { status: 400 })
    }
    if (next === 'scheduled' && !(update.publish_at ?? current.publish_at)) {
      return NextResponse.json({ error: 'Set a publish date to schedule' }, { status: 400 })
    }
    if (next === 'approved') { update.approved_by = a.user.email; update.approved_at = new Date().toISOString() }
    if (next === 'published' && !(update.publish_at ?? current.publish_at)) update.publish_at = new Date().toISOString()
    // Editing content sends it back for review.
    if (['draft', 'generated', 'pending_review'].includes(next)) { update.approved_at = null; update.approved_by = null }
    update.status = next
  } else if (!atLeast(a.role, 'admin') && PUBLISHING.includes(current.status as ContentStatus)) {
    // An editor changing approved or live content sends it back for review.
    Object.assign(update, { status: 'pending_review', approved_at: null, approved_by: null })
  }
  const { data, error } = await db.from('content_items').update(update).eq('id', body.id).select('*').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidateTag('content')
  return NextResponse.json({ item: data })
}
