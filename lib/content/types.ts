// Editorial content (Brainz transmissions, Earth Diaries, Studios, announcements).
// Only `published` items, or `scheduled` items whose time has come, are ever public.

export type ContentStatus = 'draft' | 'generated' | 'pending_review' | 'approved' | 'scheduled' | 'published' | 'archived'
export const CONTENT_STATUSES: ContentStatus[] = ['draft', 'generated', 'pending_review', 'approved', 'scheduled', 'published', 'archived']

export type ContentCategory =
  | 'morning_transmission'
  | 'before_you_start'
  | 'breathing_practice'
  | 'daily_intention'
  | 'cosmic_meme'
  | 'midday_observation'
  | 'evening_reflection'
  | 'earth_diaries'
  | 'guided_meditation'
  | 'brainz_studios'
  | 'product_announcement'
  | 'spiritual_article'
  | 'journal_preview'
  | 'scroll_alignment'

export const CONTENT_CATEGORIES: { id: ContentCategory; label: string }[] = [
  { id: 'before_you_start', label: 'Before You Start Your Day' },
  { id: 'morning_transmission', label: 'Morning transmission' },
  { id: 'breathing_practice', label: 'Guided breathing' },
  { id: 'daily_intention', label: 'Daily intention' },
  { id: 'cosmic_meme', label: 'Cosmic meme' },
  { id: 'midday_observation', label: 'Midday observation' },
  { id: 'evening_reflection', label: 'Evening reflection' },
  { id: 'earth_diaries', label: 'Earth Diaries' },
  { id: 'guided_meditation', label: 'Guided meditation' },
  { id: 'brainz_studios', label: 'Brainz Studios' },
  { id: 'product_announcement', label: 'Product announcement' },
  { id: 'spiritual_article', label: 'Spiritual article' },
  { id: 'journal_preview', label: 'Brainz 365 journal preview' },
  { id: 'scroll_alignment', label: 'Scroll Alignment feature' },
]

export const TRANSMISSION_CATEGORIES: ContentCategory[] = [
  'before_you_start', 'morning_transmission', 'breathing_practice', 'daily_intention', 'cosmic_meme', 'midday_observation', 'evening_reflection',
]

export interface ContentItem {
  id: string
  title: string
  brand: 'scroll' | 'brainz' | 'collab'
  category: ContentCategory
  status: ContentStatus
  publish_at: string | null
  campaign: string | null
  media_url: string | null
  media_type: 'image' | 'video' | null
  caption: string | null
  body: string | null
  alt_text: string | null
  product_sku: string | null
  seo_title: string | null
  seo_description: string | null
  thumbnail_url?: string | null
  link_url?: string | null
  created_at: string
  updated_at: string
}

export function categoryLabel(id: string): string {
  return CONTENT_CATEGORIES.find(c => c.id === id)?.label ?? id
}
