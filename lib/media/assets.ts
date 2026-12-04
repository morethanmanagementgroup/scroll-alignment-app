// ============================================================
// Image & media registry — every photograph on the marketing
// pages is referenced here by slot id, never hard-coded in a page.
//
// To place an approved Higgsfield asset:
//   1. Put the file in public/images/<brand>/ (or a CDN URL).
//   2. Set `src` (and `mobileSrc` for heroes) on its slot below.
//   3. Set `approved: true` once the founder has signed off.
// Missing assets render a labelled placeholder. A supplied but not yet
// approved asset shows only on Vercel previews, with a "Pending approval"
// badge, so it can be reviewed in place; production shows the placeholder.
// Headlines are never baked into the artwork; text is laid over in code.
//
// Admins can also replace any slot without a code change in
// /admin/hq → Media → Site image slots (stored in the media_slots table,
// which overrides the defaults below).
// ============================================================

export type Ratio = '21/9' | '16/9' | '4/5' | '9/16' | '3/4' | '1/1'

export interface MediaAsset {
  id: string
  /** Reference name from the creative team (file naming convention). */
  assetName?: string
  src?: string
  /** Separate portrait composition for phones (heroes). */
  mobileSrc?: string
  /** Optional video (mp4/webm) for cinematic slots. */
  videoSrc?: string
  poster?: string
  alt: string
  ratio: Ratio
  mobileRatio?: Ratio
  approved: boolean
  /** Shown on provisional renderings, e.g. "Concept — not the final printed product". */
  conceptNote?: string
  /** CSS object-position for the desktop crop, e.g. "50% 30%" or "right center". */
  focal?: string
  /** Separate focal point for the phone crop. */
  mobileFocal?: string
}

export const MEDIA: Record<string, MediaAsset> = {
  // ── Scroll Alignment ─────────────────────────────────────
  'scroll.hero': {
    id: 'scroll.hero',
    assetName: 'SA_WEB_Hero_2026-12-03_V1',
    // Approved in the Dec 4 Master Production Tracker (Higgsfield source).
    src: '/images/scroll/SA_WEB_Hero_2026-12-03_V1.jpg',
    mobileSrc: '/images/scroll/SA_WEB_Hero_2026-12-03_V1_M.jpg',
    alt: 'A quiet night sky over an open horizon, first light on the edge of the land',
    ratio: '21/9',
    mobileRatio: '9/16',
    approved: true,
  },
  'scroll.daily': { id: 'scroll.daily', alt: 'Morning light across an open journal', ratio: '4/5', approved: false },
  'scroll.map': {
    id: 'scroll.map',
    assetName: 'SA_WEB_MyMap_2026-12-03_V1',
    // Real screenshot of the My Map feature, drawn for a fictional sample birth chart.
    src: '/images/scroll/SA_WEB_MyMap_2026-12-03_V1.jpg',
    alt: 'My Map: planetary lines from a sample birth chart drawn across a world map',
    ratio: '16/9',
    approved: false,
  },
  'scroll.journal': { id: 'scroll.journal', alt: 'Hands writing in a journal at dawn', ratio: '4/5', approved: false },

  // ── Beyond the Brainz ────────────────────────────────────
  'brainz.hero': {
    id: 'brainz.hero',
    assetName: 'BTB_WEB_HeroArrival_2026-12-03_V1',
    src: '/images/brainz/BTB_WEB_HeroArrival_2026-12-03_V1.jpg',
    mobileSrc: '/images/brainz/BTB_WEB_HeroArrival_2026-12-03_V1_M.jpg',
    alt: 'Brainz standing on a desert ridge at sunset beside a silver craft',
    focal: '42% 50%',
    mobileFocal: '50% 15%',
    ratio: '21/9',
    mobileRatio: '9/16',
    approved: true,
  },
  'brainz.portrait': {
    id: 'brainz.portrait',
    assetName: 'BTB_WEB_MeetBrainzPortrait_2026-12-03_V1',
    src: '/images/brainz/BTB_WEB_MeetBrainzPortrait_2026-12-03_V1.jpg',
    alt: 'Editorial portrait of Brainz, deep brown skin and sapphire-blue eyes, in a charcoal coat',
    ratio: '4/5',
    focal: '50% 30%',
    approved: true,
  },
  'brainz.partnership': {
    id: 'brainz.partnership',
    assetName: 'BTB_WEB_MeetBrainzPortrait_2026-12-03_V1',
    src: '/images/brainz/BTB_WEB_MeetBrainzPortrait_2026-12-03_V1.jpg',
    alt: 'Portrait of Brainz, creative partner of Scroll Alignment',
    ratio: '4/5',
    focal: '50% 30%',
    approved: true,
  },
  'brainz.studios': { id: 'brainz.studios', alt: 'Brainz Studios film still', ratio: '16/9', approved: false },
  'brainz.diaries.1': { id: 'brainz.diaries.1', alt: 'Earth Diaries photograph', ratio: '4/5', approved: false },
  'brainz.diaries.2': { id: 'brainz.diaries.2', alt: 'Earth Diaries photograph', ratio: '16/9', approved: false },
  'brainz.diaries.3': { id: 'brainz.diaries.3', alt: 'Earth Diaries photograph', ratio: '4/5', approved: false },

  // ── Brainz 365 ──────────────────────────────────────────
  'brainz365.cover': {
    id: 'brainz365.cover',
    assetName: 'B365_WEB_JournalCover_2026-12-03_V1',
    // Approved as provisional lifestyle imagery only; the final cover is pending.
    src: '/images/brainz365/B365_WEB_JournalCover_2026-12-03_V1.jpg',
    alt: 'Brainz writing in an open journal at a sunlit desk',
    ratio: '4/5',
    approved: true,
    conceptNote: 'Concept image. Not the final journal cover.',
  },
  'brainz365.sample.1': { id: 'brainz365.sample.1', alt: 'Brainz 365 sample page', ratio: '3/4', approved: false },
  'brainz365.sample.2': { id: 'brainz365.sample.2', alt: 'Brainz 365 sample page', ratio: '3/4', approved: false },
  'brainz365.sample.3': { id: 'brainz365.sample.3', alt: 'Brainz 365 sample page', ratio: '3/4', approved: false },
  'brainz365.lifestyle': { id: 'brainz365.lifestyle', alt: 'Brainz 365 journal in use', ratio: '4/5', approved: false },
}

export function media(id: string): MediaAsset {
  return MEDIA[id] ?? { id, alt: '', ratio: '16/9', approved: false }
}
