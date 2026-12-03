// Site image slots: replace the image, video, alt text and focal points
// behind any slot on the marketing pages without a code change.
// Editors can stage changes (saved as NOT approved); only the owner can
// approve a slot, which is what makes it visible on the live site.
import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { getAdminClient } from '@/lib/server/auth'
import { requireAdmin } from '@/lib/server/admin'
import { MEDIA } from '@/lib/media/assets'
import { listSlots } from '@/lib/media/server'

export const dynamic = 'force-dynamic'

const URL_FIELDS = ['src', 'mobile_src', 'video_src', 'poster'] as const
const FOCAL = /^(\d{1,3}%|left|right|center|top|bottom)( (\d{1,3}%|left|right|center|top|bottom))?$/

export async function GET(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  return NextResponse.json({ slots: await listSlots(), role: a.role })
}

export async function PUT(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  const b = await req.json().catch(() => ({}))
  if (!MEDIA[b.slot]) return NextResponse.json({ error: 'Unknown slot' }, { status: 400 })
  const row: Record<string, unknown> = { slot: b.slot, updated_by: a.user.email, updated_at: new Date().toISOString() }
  for (const k of URL_FIELDS) {
    if (b[k] === undefined) continue
    const v = String(b[k] ?? '').trim()
    if (v && !/^(https:\/\/|\/)/.test(v)) return NextResponse.json({ error: `${k} must start with https:// or /` }, { status: 400 })
    row[k] = v || null
  }
  if (b.alt !== undefined) row.alt = String(b.alt).slice(0, 300) || null
  for (const k of ['focal', 'mobile_focal'] as const) {
    if (b[k] === undefined) continue
    const v = String(b[k] ?? '').trim().toLowerCase()
    if (v && !FOCAL.test(v)) return NextResponse.json({ error: 'Focal point looks like "50% 30%" or "center top"' }, { status: 400 })
    row[k] = v || null
  }
  // Changing a file sends the slot back to "not approved".
  if (URL_FIELDS.some(k => k in row)) row.approved = false
  if (typeof b.approved === 'boolean') {
    if (a.role !== 'owner') return NextResponse.json({ error: 'Only the owner can approve site images' }, { status: 403 })
    row.approved = b.approved
  }
  const { error } = await getAdminClient().from('media_slots').upsert(row, { onConflict: 'slot' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidateTag('media')
  return NextResponse.json({ slots: await listSlots() })
}
