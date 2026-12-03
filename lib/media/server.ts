// Server-side media lookup: registry defaults + admin overrides from media_slots.
import 'server-only'
import { unstable_cache } from 'next/cache'
import { getAdminClient } from '@/lib/server/auth'
import { MEDIA, MediaAsset, media } from './assets'

export interface SlotOverride {
  slot: string; src: string | null; mobile_src: string | null; video_src: string | null; poster: string | null
  alt: string | null; focal: string | null; mobile_focal: string | null; approved: boolean
}

async function loadOverrides(): Promise<Record<string, SlotOverride>> {
  try {
    const { data, error } = await getAdminClient().from('media_slots').select('slot, src, mobile_src, video_src, poster, alt, focal, mobile_focal, approved')
    if (error || !data) return {}
    return Object.fromEntries(data.map(r => [r.slot, r as SlotOverride]))
  } catch {
    return {} // no credentials / table yet: registry defaults only
  }
}

/** Cached 5 minutes; the admin slot editor calls revalidateTag('media'). */
export const getSlotOverrides = unstable_cache(loadOverrides, ['media-slots-v1'], { revalidate: 300, tags: ['media'] })

export function applyOverride(a: MediaAsset, o?: SlotOverride): MediaAsset {
  if (!o) return a
  return {
    ...a,
    src: o.src || a.src,
    mobileSrc: o.mobile_src || a.mobileSrc,
    videoSrc: o.video_src || a.videoSrc,
    poster: o.poster || a.poster,
    alt: o.alt || a.alt,
    focal: o.focal || a.focal,
    mobileFocal: o.mobile_focal || a.mobileFocal,
    // An override with its own file carries its own approval.
    approved: o.src || o.video_src ? o.approved : a.approved,
  }
}

export async function getMediaAsset(slot: string): Promise<MediaAsset> {
  const o = (await getSlotOverrides())[slot]
  return applyOverride(media(slot), o)
}

export async function listSlots(): Promise<(MediaAsset & { override: SlotOverride | null })[]> {
  const o = await loadOverrides()
  return Object.values(MEDIA).map(a => ({ ...applyOverride(a, o[a.id]), override: o[a.id] ?? null }))
}
