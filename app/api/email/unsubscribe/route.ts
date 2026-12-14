// One-click unsubscribe for Daily Scroll emails and waitlist/marketing lists.
// GET shows a confirmation page; POST (RFC 8058 one-click) unsubscribes directly.
import { NextRequest, NextResponse } from 'next/server'
import { getAdminClient, updateServerFields } from '@/lib/server/auth'
import { verifyUnsubscribeToken } from '@/lib/server/email'

export const dynamic = 'force-dynamic'

async function apply(kind: string, id: string, token: string): Promise<boolean> {
  if ((kind !== 'daily' && kind !== 'list') || !id || !verifyUnsubscribeToken(kind, id, token)) return false
  if (kind === 'daily') {
    await updateServerFields(id, { dailyEmail: false })
  } else {
    const { error } = await getAdminClient()
      .from('waitlist_signups')
      .update({ unsubscribed_at: new Date().toISOString(), marketing_consent: false })
      .eq('id', id)
    if (error) throw new Error(error.message)
  }
  return true
}

function page(title: string, body: string, status = 200) {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;background:#07070C;color:#F0EBE1;font-family:Georgia,serif;display:grid;place-items:center;min-height:100vh;padding:24px">
<main style="max-width:420px;text-align:center"><p style="letter-spacing:.3em;font-size:11px;color:#C9A96E">SCROLL ALIGNMENT</p><h1 style="font-weight:400">${title}</h1>${body}</main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )
}

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams
  const k = p.get('k') ?? '', id = p.get('id') ?? '', t = p.get('t') ?? ''
  if (!verifyUnsubscribeToken(k as 'daily' | 'list', id, t)) return page('Link not valid', '<p style="color:#B8B0A4">This unsubscribe link is invalid or incomplete.</p>', 400)
  // Confirm with a POST so link scanners can't unsubscribe people by prefetching.
  return page(
    'Unsubscribe?',
    `<form method="post"><p style="color:#B8B0A4">${k === 'daily' ? 'Stop receiving the Daily Alignment email.' : 'Stop receiving list updates from us.'}</p>
<button style="background:#C9A96E;color:#07070C;border:0;padding:12px 22px;font-size:15px;cursor:pointer">Unsubscribe</button></form>`,
  )
}

export async function POST(req: NextRequest) {
  const p = req.nextUrl.searchParams
  try {
    const ok = await apply(p.get('k') ?? '', p.get('id') ?? '', p.get('t') ?? '')
    if (!ok) return page('Link not valid', '<p style="color:#B8B0A4">This unsubscribe link is invalid.</p>', 400)
    return page('You’re unsubscribed', '<p style="color:#B8B0A4">You won’t receive these emails any more. Members can turn the Daily Alignment back on in Settings.</p>')
  } catch (e) {
    console.error('[unsubscribe]', e)
    return page('Something went wrong', '<p style="color:#B8B0A4">Please try again in a moment.</p>', 500)
  }
}
