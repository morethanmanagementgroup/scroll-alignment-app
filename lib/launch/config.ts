// ============================================================
// Launch configuration — one place for dates and product states.
//
// Every value can be overridden in Vercel without a code change:
//   NEXT_PUBLIC_LAUNCH_AT            ISO date/time of the commercial launch
//   NEXT_PUBLIC_SITE_STAGE           prelaunch | soft_launch | live
//   NEXT_PUBLIC_SHOW_PROPOSED        "1" shows proposed (unapproved) offers
//                                    with a clear label. Defaults on in
//                                    Vercel previews, off in production.
// ============================================================

export type SiteStage = 'prelaunch' | 'soft_launch' | 'live'

export const LAUNCH_AT = process.env.NEXT_PUBLIC_LAUNCH_AT || '2027-01-01T00:00:00-05:00'

export const SITE_STAGE: SiteStage = (() => {
  const v = process.env.NEXT_PUBLIC_SITE_STAGE
  return v === 'soft_launch' || v === 'live' ? v : 'prelaunch'
})()

const isPreviewDeploy =
  process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview' ||
  process.env.VERCEL_ENV === 'preview' ||
  process.env.NODE_ENV === 'development'

/** Proposed offers (bundles awaiting founder approval) are never shown in production by default. */
export const SHOW_PROPOSED =
  process.env.NEXT_PUBLIC_SHOW_PROPOSED === '1' ||
  (process.env.NEXT_PUBLIC_SHOW_PROPOSED !== '0' && isPreviewDeploy)

/** Labels placeholder imagery and drafts loudly in previews; still labelled (quietly) in production. */
export const IS_PREVIEW = isPreviewDeploy

export const SOCIAL_LINKS: { label: string; href: string }[] = [
  // Add official accounts here once they exist. Empty entries are not rendered.
  // @beyondthebrainz is confirmed; override with NEXT_PUBLIC_BRAINZ_INSTAGRAM if it changes.
  { label: 'Instagram', href: process.env.NEXT_PUBLIC_BRAINZ_INSTAGRAM || 'https://www.instagram.com/beyondthebrainz/' },
  { label: 'TikTok', href: process.env.NEXT_PUBLIC_BRAINZ_TIKTOK || '' },
  { label: 'Threads', href: process.env.NEXT_PUBLIC_BRAINZ_THREADS || '' },
  { label: 'YouTube', href: process.env.NEXT_PUBLIC_BRAINZ_YOUTUBE || '' },
].filter(s => s.href)
