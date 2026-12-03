// Admin media library.
//   GET  → recent uploads
//   POST { filename, contentType, brand } → a signed upload URL in the public
//        "media" bucket. The browser uploads the file straight to storage
//        (so large videos never pass through the server), then the asset is
//        recorded here as NOT approved until an admin approves it.
//   PATCH { id, approved?, alt_text? } → approve / edit (admin and up)
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/auth'
import { atLeast, requireAdmin } from '@/lib/server/admin'

export const dynamic = 'force-dynamic'

const TYPES: Record<string, 'image' | 'video' | 'pdf'> = {
  'image/jpeg': 'image', 'image/png': 'image', 'image/webp': 'image', 'image/avif': 'image', 'image/gif': 'image',
  'video/mp4': 'video', 'video/webm': 'video', 'video/quicktime': 'video',
  'application/pdf': 'pdf',
}

export async function GET(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  const { data, error } = await getAdminClient().from('media_assets').select('*').order('created_at', { ascending: false }).limit(200)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ assets: data, role: a.role })
}

export async function POST(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  const b = await req.json().catch(() => ({}))
  const kind = TYPES[String(b.contentType)]
  if (!kind) return NextResponse.json({ error: 'Use JPG, PNG, WebP, AVIF, GIF, MP4, WebM, MOV or PDF.' }, { status: 400 })
  const brand = ['scroll', 'brainz', 'collab'].includes(b.brand) ? b.brand : 'brainz'
  const safe = String(b.filename || 'upload').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'upload'
  const stamp = new Date().toISOString().slice(0, 10)
  const path = `${brand}/${stamp}/${crypto.randomUUID().slice(0, 8)}-${safe}`

  const db = getAdminClient()
  const { data: signed, error } = await db.storage.from('media').createSignedUploadUrl(path)
  if (error || !signed) return NextResponse.json({ error: error?.message || 'Upload unavailable. Has the Dec 4 migration been run?' }, { status: 500 })
  const url = db.storage.from('media').getPublicUrl(path).data.publicUrl

  const { data: row, error: insErr } = await db.from('media_assets')
    .insert({ path, url, brand, kind, alt_text: typeof b.alt_text === 'string' ? b.alt_text.slice(0, 300) : null, uploaded_by: a.user.email })
    .select('*').single()
  if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 })
  return NextResponse.json({ uploadUrl: signed.signedUrl, token: signed.token, path, url, asset: row })
}

export async function PATCH(req: NextRequest) {
  const a = await requireAdmin(req, 'editor')
  if (!a.ok) return a.response
  const b = await req.json().catch(() => ({}))
  if (typeof b.id !== 'string') return NextResponse.json({ error: 'id required' }, { status: 400 })
  const update: Record<string, unknown> = {}
  if (typeof b.alt_text === 'string') update.alt_text = b.alt_text.slice(0, 300)
  if (typeof b.approved === 'boolean') {
    if (!atLeast(a.role, 'admin')) return NextResponse.json({ error: 'Only an admin can approve media' }, { status: 403 })
    update.approved = b.approved
  }
  const { data, error } = await getAdminClient().from('media_assets').update(update).eq('id', b.id).select('*').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ asset: data })
}
