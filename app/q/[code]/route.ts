// /q/<code> — QR codes printed in Brainz 365 resolve here and redirect to the
// linked meditation, video or page. Codes are managed in the qr_links table,
// so a printed code can be re-pointed without reprinting.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, { params }: { params: { code: string } }) {
  const code = (params.code || '').slice(0, 64)
  try {
    const { data } = await getAdminClient().rpc('qr_hit', { p_code: code })
    const target = typeof data === 'string' ? data : null
    // Only same-site paths, never open redirects.
    if (target && target.startsWith('/') && !target.startsWith('//')) {
      return NextResponse.redirect(new URL(target, req.url), 302)
    }
  } catch { /* fall through */ }
  return NextResponse.redirect(new URL('/brainz365', req.url), 302)
}
