import 'server-only'
import { unstable_cache } from 'next/cache'
import { getAdminClient } from '@/lib/server/auth'
import type { ContentCategory, ContentItem } from './types'

/** Public content: published, or scheduled with a publish time in the past. Never drafts or unapproved items. */
async function loadPublished(opts: { brand?: string; categories?: ContentCategory[]; limit?: number }): Promise<ContentItem[]> {
  try {
    const nowIso = new Date().toISOString()
    let q = getAdminClient()
      .from('content_items')
      .select('*')
      .or(`status.eq.published,and(status.eq.scheduled,publish_at.lte.${nowIso})`)
      .order('publish_at', { ascending: false, nullsFirst: false })
      .limit(opts.limit ?? 12)
    if (opts.brand) q = q.eq('brand', opts.brand)
    if (opts.categories?.length) q = q.in('category', opts.categories)
    const { data, error } = await q
    if (error || !data) return []
    return data as ContentItem[]
  } catch {
    return []
  }
}

/** Cached briefly so pages stay fast; scheduled items appear within a minute of their time. */
export const getPublishedContent = unstable_cache(loadPublished, ['content-v1'], { revalidate: 60, tags: ['content'] })
