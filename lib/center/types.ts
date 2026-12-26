// Shapes shared by the command center's API routes and screens.
export type PersonStatus = 'Paid' | 'Free access' | 'Payment failed' | 'Free' | 'Ended'

export interface Person {
  id: string | null
  name: string
  email: string
  status: PersonStatus
  has: string[]
  source: string
  joined: string | null
  lastActive: string | null
  /** Cents kept after refunds, across recorded orders. */
  spent: number
  paidWith: string
  code: string
  dailyEmail: boolean
  /** Access the owner gave for free and can take back. */
  comped: string[]
}

export interface Payment {
  id: string
  at: string
  name: string
  email: string
  items: string[]
  total: number
  refunded: number
  paidWith: string
  code: string
  status: string
}

export interface ProfileRow {
  id: string
  email: string | null
  updated_at: string | null
  first_name: string | null
  profile_email: string | null
  joined: string | null
  is_paid: string | null
  plan: string | null
  stripe_session: string | null
  daily_email: string | null
  referral_count: string | null
  utm_source: string | null
  utm_campaign: string | null
  utm_content: string | null
}

export interface OrderRow {
  id: string
  created_at: string
  user_id: string | null
  email: string | null
  status: string
  amount_subtotal: number
  amount_discount: number
  amount_tax: number
  amount_shipping: number
  amount_total: number
  amount_refunded: number
  utm_source: string | null
  utm_campaign: string | null
  utm_content: string | null
  payment_method: string | null
  payment_wallet: string | null
  card_brand: string | null
  card_last4: string | null
  promo_code: string | null
  order_items: { sku: string; name: string; quantity: number; amount_total: number }[]
}

export interface EntitlementRow { user_id: string | null; email: string | null; entitlement: string; status: string; source: string | null }

export interface Move { id: string; title: string; why: string; area: string; due: string; tab: string; kind: 'move' | 'lead' | 'auto' }

export const TOPICS = { support: 'Support', billing: 'Billing', partnership: 'Partnership', other: 'Something else' } as const
export const STAGES = [['new', 'New'], ['talking', 'Talking'], ['offer', 'Offer sent'], ['won', 'Won']] as const
export const CHANNELS = { instagram: 'Instagram', tiktok: 'TikTok', threads: 'Threads', youtube: 'YouTube', email: 'Email', other: 'Other' } as const
export const SCOPES = { reading: 'Reading', membership: 'Membership', digital: 'Digital journal', everything: 'Everything' } as const
export const MOVE_AREAS = ['Launch', 'Marketing', 'Leads', 'Members', 'Money'] as const
