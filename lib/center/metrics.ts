// Pure calculations behind the command center. No database or network here,
// so every number the owner sees can be unit tested.
import type { EntitlementRow, OrderRow, Payment, Person, PersonStatus, ProfileRow } from './types'

const DAY = 86400_000
const ACCESS_NAME: Record<string, string> = {
  scroll_reading: 'Reading',
  scroll_membership: 'Membership',
  brainz365_digital: 'Digital journal',
  brainz365_physical: 'Printed journal',
  meditations_bonus: 'Meditations',
}
const LIVE = new Set(['active', 'past_due'])
const lower = (s: string | null | undefined) => (s ?? '').trim().toLowerCase()
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const SOURCES: Record<string, string> = { ig: 'Instagram', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', email: 'Email', newsletter: 'Email', referral: 'Referral', threads: 'Threads' }
export function sourceName(utm: string | null | undefined): string {
  const s = lower(utm)
  return s ? SOURCES[s] ?? cap(s) : 'Direct'
}

export function paidWith(o: Pick<OrderRow, 'amount_total' | 'payment_method' | 'payment_wallet' | 'card_brand' | 'card_last4'>): string {
  if (o.amount_total === 0) return 'Nothing to pay'
  if (!o.payment_method) return 'Not recorded'
  const card = o.card_brand ? `${cap(o.card_brand)}${o.card_last4 ? ` ${o.card_last4}` : ''}` : ''
  const m = methodName(o)
  return card ? `${m}, ${card}` : m
}

/** The method alone, for totals. */
export function methodName(o: Pick<OrderRow, 'amount_total' | 'payment_method' | 'payment_wallet'>): string {
  if (o.amount_total === 0) return 'Free with a code'
  const key = o.payment_wallet || o.payment_method
  if (!key) return 'Not recorded'
  const names: Record<string, string> = { card: 'Card', apple_pay: 'Apple Pay', google_pay: 'Google Pay', link: 'Link', cashapp: 'Cash App', paypal: 'PayPal' }
  return names[key] ?? cap(key.replace(/_/g, ' '))
}

export function buildPeople(profiles: ProfileRow[], orders: OrderRow[], ents: EntitlementRow[], ownerEmail: string): Person[] {
  const byUser = new Map<string, OrderRow[]>(), byEmail = new Map<string, OrderRow[]>()
  const push = <T,>(m: Map<string, T[]>, k: string, v: T) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]) }
  const ids = new Set(profiles.map(p => p.id))
  for (const o of orders) {
    if (o.user_id && ids.has(o.user_id)) push(byUser, o.user_id, o)
    else if (o.email) push(byEmail, lower(o.email), o)
  }
  const entUser = new Map<string, EntitlementRow[]>(), entEmail = new Map<string, EntitlementRow[]>()
  for (const e of ents) {
    if (e.user_id && ids.has(e.user_id)) push(entUser, e.user_id, e)
    else if (e.email) push(entEmail, lower(e.email), e)
  }

  const make = (os: OrderRow[], es: EntitlementRow[], p: ProfileRow | null, email: string): Person => {
    os = [...os].sort((a, b) => b.created_at.localeCompare(a.created_at))
    const live = es.filter(e => LIVE.has(e.status))
    const spent = os.reduce((n, o) => n + o.amount_total - o.amount_refunded, 0)
    // Accounts that paid before orders were recorded only carry the profile flag.
    const flagged = p?.is_paid === 'true' && (p.plan === 'annual' || p.plan === 'reading')
    const has = new Set(live.map(e => ACCESS_NAME[e.entitlement] ?? e.entitlement))
    if (flagged) has.add(p!.plan === 'annual' ? 'Membership' : 'Reading')
    const legacyPaid = es.some(e => e.source === 'legacy') || (flagged && !!p!.stripe_session && os.length === 0)
    let status: PersonStatus = 'Free'
    if (live.some(e => e.status === 'past_due')) status = 'Payment failed'
    else if (has.size && (spent > 0 || legacyPaid)) status = 'Paid'
    else if (has.size) status = 'Free access'
    else if (os.length || es.length) status = 'Ended'
    const last = os[0]
    return {
      id: p?.id ?? null,
      name: p?.first_name || email.split('@')[0] || 'No name',
      email,
      status,
      has: has.size ? Array.from(has) : [],
      source: sourceName(p?.utm_source || os[os.length - 1]?.utm_source),
      joined: p ? p.joined : os[os.length - 1]?.created_at ?? null,
      lastActive: p?.updated_at ?? null,
      spent,
      paidWith: last ? paidWith(last) : legacyPaid ? 'Not recorded' : '',
      code: os.find(o => o.promo_code)?.promo_code ?? '',
      dailyEmail: p?.daily_email === 'true',
      comped: es.filter(e => e.source === 'comp' && LIVE.has(e.status)).map(e => e.entitlement),
    }
  }

  const out: Person[] = [], used = new Set<string>()
  for (const p of profiles) {
    const email = lower(p.email || p.profile_email)
    // An order made before sign-up is matched by email.
    const os = [...(byUser.get(p.id) ?? []), ...(email ? byEmail.get(email) ?? [] : [])]
    const es = [...(entUser.get(p.id) ?? []), ...(email ? entEmail.get(email) ?? [] : [])]
    if (email) used.add(email)
    if (email && email === lower(ownerEmail)) continue
    out.push(make(os, es, p, email))
  }
  // Bought without an account (journals).
  for (const [email, os] of Array.from(byEmail.entries())) {
    if (used.has(email) || email === lower(ownerEmail)) continue
    out.push(make(os, entEmail.get(email) ?? [], null, email))
  }
  return out.sort((a, b) => (b.joined ?? '').localeCompare(a.joined ?? ''))
}

export function toPayments(orders: OrderRow[], people: Person[]): Payment[] {
  const byId = new Map(people.filter(p => p.id).map(p => [p.id, p])), byMail = new Map(people.map(p => [p.email, p]))
  return [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(o => {
    const who = (o.user_id && byId.get(o.user_id)) || byMail.get(lower(o.email))
    return {
      id: o.id,
      at: o.created_at,
      name: who?.name ?? (lower(o.email) || 'Deleted account'),
      email: lower(o.email),
      items: o.order_items.map(i => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)),
      total: o.amount_total,
      refunded: o.amount_refunded,
      paidWith: paidWith(o),
      code: o.promo_code ?? '',
      status: o.status === 'refunded' ? 'Refunded' : o.status === 'partially_refunded' ? 'Part refunded' : 'Paid',
    }
  })
}

const tally = (list: string[]) => {
  const m = new Map<string, number>()
  for (const k of list) m.set(k, (m.get(k) ?? 0) + 1)
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1])
}

export function moneySummary(orders: OrderRow[], since: number) {
  const os = orders.filter(o => Date.parse(o.created_at) >= since)
  const sum = (f: (o: OrderRow) => number) => os.reduce((n, o) => n + f(o), 0)
  const products = new Map<string, { name: string; count: number; amount: number }>()
  for (const o of os) for (const i of o.order_items) {
    const r = products.get(i.sku) ?? { name: i.name, count: 0, amount: 0 }
    r.count += i.quantity; r.amount += i.amount_total
    products.set(i.sku, r)
  }
  const kept = sum(o => o.amount_total - o.amount_refunded)
  const sold = Array.from(products.values()).reduce((n, p) => n + p.amount, 0)
  return {
    kept,
    payments: os.filter(o => o.amount_total > 0).length,
    refunds: os.filter(o => o.amount_refunded > 0).length,
    products: Array.from(products.values()).sort((a, b) => b.amount - a.amount),
    discount: sum(o => o.amount_discount),
    refunded: sum(o => o.amount_refunded),
    tax: sum(o => o.amount_tax),
    shipping: sum(o => o.amount_shipping),
    // Non-zero when a price changed between checkout and recording, so the lines always add up.
    adjustment: sum(o => o.amount_subtotal) - sold,
    methods: tally(os.map(methodName)),
  }
}

/** Calendar date in New York, "YYYY-MM-DD". */
export function nyDate(t: number | string | Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t))
}
export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10)
}

export function growth(people: Person[], now: number, days: number) {
  const accounts = people.filter(p => p.id)
  const since = now - days * DAY
  const recent = accounts.filter(p => p.joined && Date.parse(p.joined) >= since)
  const today = nyDate(now)
  const perDay = Array.from({ length: 14 }, (_, i) => ({ date: addDays(today, i - 13), count: 0 }))
  const slot = new Map(perDay.map(d => [d.date, d]))
  for (const p of accounts) if (p.joined) { const d = slot.get(nyDate(p.joined)); if (d) d.count++ }
  const isPaid = (p: Person) => p.status === 'Paid' || p.status === 'Payment failed'
  const src = new Map<string, { source: string; signups: number; paid: number }>()
  for (const p of recent) {
    const r = src.get(p.source) ?? { source: p.source, signups: 0, paid: 0 }
    r.signups++; if (isPaid(p)) r.paid++
    src.set(p.source, r)
  }
  return {
    accounts: accounts.length,
    signups: recent.length,
    paid: recent.filter(isPaid).length,
    yesterday: slot.get(addDays(today, -1))?.count ?? 0,
    perDay,
    sources: Array.from(src.values()).sort((a, b) => b.signups - a.signups),
  }
}

/** Sign-ups, buyers and money for each campaign or post tag. */
export function byTag(profiles: ProfileRow[], orders: OrderRow[], field: 'utm_campaign' | 'utm_content') {
  const out: Record<string, { signups: number; paid: number; kept: number }> = {}
  const row = (k: string) => (out[k] ??= { signups: 0, paid: 0, kept: 0 })
  for (const p of profiles) { const k = lower(p[field]); if (k) row(k).signups++ }
  const buyers = new Map<string, Set<string>>()
  for (const o of orders) {
    const k = lower(o[field])
    if (!k || o.amount_total === 0) continue
    row(k).kept += o.amount_total - o.amount_refunded
    const who = o.user_id || lower(o.email) || o.id
    const set = buyers.get(k) ?? new Set<string>()
    set.add(who); buyers.set(k, set)
  }
  for (const [k, s] of Array.from(buyers.entries())) row(k).paid = s.size
  return out
}

export function slug(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'untitled'
}

export interface CodeInput { code: string; kind: 'free' | 'percent' | 'amount'; amount: number; maxUses: number }
/** Returns a message the owner can act on, or null when the code is fine. `prices` are the cents it applies to. */
export function codeProblem(c: CodeInput, prices: number[]): string | null {
  if (!/^[A-Z0-9-]{3,30}$/.test(c.code)) return 'Use 3 to 30 letters, numbers or dashes.'
  if (/^SCR[A-Z0-9]{6}$/.test(c.code)) return 'That looks like a member referral code. Try another name.'
  if (!Number.isInteger(c.maxUses) || c.maxUses < 1 || c.maxUses > 100000) return 'Enter how many people can use it.'
  if (c.kind === 'free') return null
  if (!(c.amount > 0)) return 'Enter the discount.'
  if (c.kind === 'percent' && (!Number.isInteger(c.amount) || c.amount > 100)) return 'Enter a whole percent from 1 to 100.'
  for (const p of prices) {
    const left = c.kind === 'percent' ? p - Math.round((p * c.amount) / 100) : Math.max(0, p - c.amount)
    // Stripe can't charge less than 50 cents.
    if (left > 0 && left < 50) return `That leaves $${(left / 100).toFixed(2)} to pay, and cards need at least $0.50. Lower the discount or choose Free access.`
  }
  return null
}
