// GET /api/me/downloads/brainz365_digital — a 10-minute signed link to the
// digital journal, only for signed-in customers who hold the entitlement.
// Files live in the PRIVATE "products" storage bucket, never in /public.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient, getAuthUser } from '@/lib/server/auth'
import { adminRoleOf } from '@/lib/server/admin'
import { DOWNLOAD_FILES, downloadPathFor } from '@/lib/commerce/delivery'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, { params }: { params: { entitlement: string } }) {
  const file = DOWNLOAD_FILES[params.entitlement]
  if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const user = await getAuthUser(req)
  if (!user) return NextResponse.json({ error: 'Sign in to download' }, { status: 401 })

  const db = getAdminClient()
  const isStaff = !!(await adminRoleOf(user.email))
  if (!isStaff) {
    const q = () => db.from('entitlements').select('id').eq('entitlement', params.entitlement).eq('status', 'active').limit(1)
    const byId = await q().eq('user_id', user.id)
    const data = byId.data?.length ? byId.data : (await q().eq('email', user.email.toLowerCase())).data
    if (!data?.length) return NextResponse.json({ error: 'This download isn’t part of your purchases.' }, { status: 403 })
  }

  const path = downloadPathFor(params.entitlement)!
  const { data, error } = await db.storage.from('products').createSignedUrl(path, 600, { download: file.name })
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: 'The file isn’t available yet. We’ll email you the moment it is.' }, { status: 404 })
  }
  return NextResponse.json({ url: data.signedUrl, expiresIn: 600 })
}
