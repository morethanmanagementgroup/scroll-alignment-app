'use client'
// Operations dashboard: overview, content workflow, products & pricing, waitlists.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { authFetch } from '@/lib/clientAuth'
import { CONTENT_CATEGORIES, CONTENT_STATUSES, ContentItem, categoryLabel } from '@/lib/content/types'
import type { Product } from '@/lib/commerce/catalog'

type Tab = 'overview' | 'orders' | 'content' | 'products' | 'waitlist'
const money = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const input = 'w-full border border-scroll-border bg-scroll-ink px-3 py-2 text-[14px] text-scroll-bone outline-none focus:border-scroll-gold'
const label = 'block text-[11px] uppercase tracking-[0.18em] text-scroll-bone-dim mb-1'

export default function AdminHQ() {
  const [tab, setTab] = useState<Tab>('overview')
  const [denied, setDenied] = useState(false)

  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <header className="border-b border-scroll-border px-5 py-5 md:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-4">
            <Link href="/" className="font-display text-xl tracking-[0.28em]">SCROLL</Link>
            <span className="text-[11px] uppercase tracking-[0.25em] text-scroll-gold">Operations</span>
          </div>
          <nav className="flex gap-1 text-[13px]">
            {(['overview', 'orders', 'content', 'products', 'waitlist'] as Tab[]).map(t => (
              <button key={t} onClick={() => setTab(t)} className={`px-3 py-2 capitalize ${tab === t ? 'bg-scroll-charcoal text-scroll-gold' : 'text-scroll-bone-dim hover:text-scroll-bone'}`}>{t}</button>
            ))}
            <Link href="/admin" className="px-3 py-2 text-scroll-bone-dim hover:text-scroll-bone">Members &amp; daily theme →</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-10 md:px-8">
        {denied ? (
          <p className="text-scroll-bone-dim">You need an admin account to view this page. <Link href="/signin" className="underline">Sign in</Link>.</p>
        ) : (
          <>
            {tab === 'overview' && <Overview onDenied={() => setDenied(true)} />}
            {tab === 'orders' && <Orders onDenied={() => setDenied(true)} />}
            {tab === 'content' && <Content onDenied={() => setDenied(true)} />}
            {tab === 'products' && <Products onDenied={() => setDenied(true)} />}
            {tab === 'waitlist' && <Waitlist onDenied={() => setDenied(true)} />}
          </>
        )}
      </main>
    </div>
  )
}

function useAdminGet<T>(url: string, onDenied: () => void) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    const r = await authFetch(url)
    if (r.status === 401 || r.status === 403) return onDenied()
    const d = await r.json().catch(() => ({}))
    if (!r.ok) setError(d.error || 'Failed to load'); else { setData(d); setError('') }
  }, [url, onDenied])
  useEffect(() => { load() }, [load])
  return { data, error, reload: load, setData }
}

// ── Overview ──────────────────────────────────────────────────
interface Summary { orders: number; gross: number; refunded: number; tax: number; shipping: number; toFulfil: number; byCategory: Record<string, number>; byBrand: Record<string, number> }
function Overview({ onDenied }: { onDenied: () => void }) {
  const { data, error } = useAdminGet<{ live: Summary; test: Summary; waitlist: Record<string, { total: number; last7: number; marketing: number }>; sources: Record<string, number>; accounts: number | null; notes: string[] }>('/api/admin/overview', onDenied)
  if (error) return <p className="text-red-300">{error}</p>
  if (!data) return <p className="text-scroll-bone-dim">Loading…</p>
  const S = ({ s, title }: { s: Summary; title: string }) => (
    <section className="border border-scroll-border p-6">
      <h2 className="font-display text-2xl">{title}</h2>
      <dl className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-5">
        {[['Gross', money(s.gross)], ['Refunded', money(s.refunded)], ['Net of refunds', money(s.gross - s.refunded)], ['Orders', s.orders], ['To fulfil', s.toFulfil]].map(([k, v]) => (
          <div key={k as string}><dt className={label}>{k}</dt><dd className="font-display text-3xl">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-6 grid gap-6 md:grid-cols-2 text-[13px]">
        <div><p className={label}>By brand</p>{Object.entries(s.byBrand).map(([k, v]) => <p key={k} className="flex justify-between border-b border-scroll-border/60 py-1"><span>{k}</span><span>{money(v)}</span></p>)}</div>
        <div><p className={label}>By category</p>{Object.entries(s.byCategory).map(([k, v]) => <p key={k} className="flex justify-between border-b border-scroll-border/60 py-1"><span>{k}</span><span>{money(v)}</span></p>)}</div>
      </div>
      <p className="mt-4 text-[12px] text-scroll-bone-dim">Gross includes tax ({money(s.tax)}) and shipping ({money(s.shipping)}). Stripe fees are reported in Stripe.</p>
    </section>
  )
  return (
    <div className="space-y-8">
      {data.notes.map(n => <p key={n} className="border border-dashed border-scroll-gold/40 px-4 py-2 text-[13px] text-scroll-gold">{n}. Run the Dec 2026 Supabase migration.</p>)}
      <S s={data.live} title="Live revenue" />
      <S s={data.test} title="Test-mode orders" />
      <section className="border border-scroll-border p-6">
        <h2 className="font-display text-2xl">Waitlists</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-4">
          {Object.entries(data.waitlist).map(([k, v]) => (
            <div key={k}><p className={label}>{k}</p><p className="font-display text-3xl">{v.total}</p><p className="text-[12px] text-scroll-bone-dim">+{v.last7} this week · {v.marketing} marketing opt-in</p></div>
          ))}
          {Object.keys(data.waitlist).length === 0 && <p className="text-scroll-bone-dim text-[14px]">No signups yet.</p>}
        </div>
        <p className={`${label} mt-8`}>Traffic sources (waitlist, first touch)</p>
        <div className="text-[13px]">{Object.entries(data.sources).map(([k, v]) => <p key={k} className="flex justify-between border-b border-scroll-border/60 py-1"><span>{k}</span><span>{v}</span></p>)}</div>
        {data.accounts !== null && <p className="mt-6 text-[13px] text-scroll-bone-dim">Scroll Alignment accounts: {data.accounts}</p>}
      </section>
    </div>
  )
}

// ── Content ───────────────────────────────────────────────────
const EMPTY = { title: '', brand: 'brainz', category: 'morning_transmission', caption: '', body: '', media_url: '', media_type: 'image', alt_text: '', publish_at: '', campaign: '', product_sku: '', seo_title: '', seo_description: '' }
function Content({ onDenied }: { onDenied: () => void }) {
  const { data, error, reload } = useAdminGet<{ items: ContentItem[]; role: string }>('/api/admin/content', onDenied)
  const [form, setForm] = useState<Record<string, string>>(EMPTY)
  const [editing, setEditing] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [filter, setFilter] = useState('')

  async function save() {
    setMsg('')
    const payload = { ...form, publish_at: form.publish_at ? new Date(form.publish_at).toISOString() : null, ...(editing ? { id: editing } : {}) }
    const r = await authFetch('/api/admin/content', { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload) })
    const d = await r.json()
    if (!r.ok) return setMsg(d.error)
    setForm(EMPTY); setEditing(null); setMsg('Saved.'); reload()
  }
  async function setStatus(id: string, status: string) {
    const r = await authFetch('/api/admin/content', { method: 'PATCH', body: JSON.stringify({ id, status }) })
    const d = await r.json()
    if (!r.ok) setMsg(d.error); else { setMsg(''); reload() }
  }
  function edit(i: ContentItem) {
    setEditing(i.id)
    setForm({
      title: i.title, brand: i.brand, category: i.category, caption: i.caption ?? '', body: i.body ?? '', media_url: i.media_url ?? '',
      media_type: i.media_type ?? 'image', alt_text: i.alt_text ?? '', publish_at: i.publish_at ? i.publish_at.slice(0, 16) : '',
      campaign: i.campaign ?? '', product_sku: i.product_sku ?? '', seo_title: i.seo_title ?? '', seo_description: i.seo_description ?? '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const f = (k: string) => ({ value: form[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }) })

  if (error) return <p className="text-red-300">{error}. If the table is missing, run the Dec 2026 Supabase migration.</p>
  const items = (data?.items ?? []).filter(i => !filter || i.status === filter)
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <h2 className="font-display text-2xl">{editing ? 'Edit item' : 'New item'}</h2>
        <p className="mt-2 text-[12px] text-scroll-bone-dim">New items start as drafts. Nothing appears on the site until an admin approves it and then schedules or publishes it.</p>
        <div className="mt-6 space-y-4">
          <div><label className={label}>Title</label><input className={input} {...f('title')} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label}>Brand</label><select className={input} {...f('brand')}><option value="brainz">Beyond the Brainz</option><option value="scroll">Scroll Alignment</option><option value="collab">Collaboration</option></select></div>
            <div><label className={label}>Category</label><select className={input} {...f('category')}>{CONTENT_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
          </div>
          <div><label className={label}>Caption</label><textarea rows={3} className={input} {...f('caption')} /></div>
          <div><label className={label}>Article body (optional)</label><textarea rows={4} className={input} {...f('body')} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2"><label className={label}>Media URL (https or /images/…)</label><input className={input} {...f('media_url')} /></div>
            <div><label className={label}>Type</label><select className={input} {...f('media_type')}><option value="image">Image</option><option value="video">Video</option></select></div>
          </div>
          <div><label className={label}>Alt text</label><input className={input} {...f('alt_text')} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label}>Publish at</label><input type="datetime-local" className={input} {...f('publish_at')} /></div>
            <div><label className={label}>Campaign</label><input className={input} {...f('campaign')} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label}>Product SKU</label><input className={input} {...f('product_sku')} /></div>
            <div><label className={label}>SEO title</label><input className={input} {...f('seo_title')} /></div>
          </div>
          <div><label className={label}>SEO description</label><input className={input} {...f('seo_description')} /></div>
          <div className="flex gap-3">
            <button onClick={save} className="btn-gold">{editing ? 'Save changes' : 'Create draft'}</button>
            {editing && <button onClick={() => { setEditing(null); setForm(EMPTY) }} className="btn-ghost">Cancel</button>}
          </div>
          {msg && <p className="text-[13px] text-scroll-gold">{msg}</p>}
        </div>
      </section>
      <section className="lg:col-span-7">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl">Library</h2>
          <select className={`${input} max-w-[12rem]`} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All statuses</option>{CONTENT_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <ul className="mt-6 divide-y divide-scroll-border border-y border-scroll-border">
          {items.map(i => (
            <li key={i.id} className="py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-scroll-bone-dim">{i.brand} · {categoryLabel(i.category)}{i.publish_at ? ` · ${new Date(i.publish_at).toLocaleString()}` : ''}</p>
                  <button onClick={() => edit(i)} className="mt-1 text-left font-display text-xl hover:text-scroll-gold">{i.title}</button>
                </div>
                <span className="border border-scroll-border px-2 py-1 text-[11px] uppercase tracking-[0.14em] text-scroll-gold">{i.status.replace('_', ' ')}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
                {i.status !== 'pending_review' && i.status !== 'published' && <button onClick={() => setStatus(i.id, 'pending_review')} className="border border-scroll-border px-2 py-1 hover:border-scroll-gold">Submit for review</button>}
                {i.status === 'pending_review' && <button onClick={() => setStatus(i.id, 'approved')} className="border border-scroll-border px-2 py-1 hover:border-scroll-gold">Approve</button>}
                {i.status === 'approved' && <button onClick={() => setStatus(i.id, 'scheduled')} className="border border-scroll-border px-2 py-1 hover:border-scroll-gold">Schedule</button>}
                {(i.status === 'approved' || i.status === 'scheduled') && <button onClick={() => setStatus(i.id, 'published')} className="border border-scroll-border px-2 py-1 hover:border-scroll-gold">Publish now</button>}
                {i.status !== 'archived' && <button onClick={() => setStatus(i.id, 'archived')} className="border border-scroll-border px-2 py-1 text-scroll-bone-dim hover:border-scroll-gold">Archive</button>}
              </div>
            </li>
          ))}
          {items.length === 0 && <li className="py-6 text-[14px] text-scroll-bone-dim">No content yet.</li>}
        </ul>
      </section>
    </div>
  )
}

// ── Products ──────────────────────────────────────────────────
function Products({ onDenied }: { onDenied: () => void }) {
  const { data, error, setData } = useAdminGet<{ products: Product[]; role: string }>('/api/admin/products', onDenied)
  const [msg, setMsg] = useState('')
  async function update(sku: string, patch: Record<string, unknown>) {
    setMsg('')
    const r = await authFetch('/api/admin/products', { method: 'PUT', body: JSON.stringify({ sku, ...patch }) })
    const d = await r.json()
    if (!r.ok) return setMsg(d.error)
    setData({ products: d.products, role: data?.role ?? '' }); setMsg('Saved.')
  }
  if (error) return <p className="text-red-300">{error}</p>
  if (!data) return <p className="text-scroll-bone-dim">Loading…</p>
  const owner = data.role === 'owner'
  return (
    <div>
      <h2 className="font-display text-2xl">Products &amp; pricing</h2>
      <p className="mt-2 max-w-2xl text-[13px] text-scroll-bone-dim">Prices here are what checkout charges. Proposed offers can’t be sold until approved. {owner ? '' : 'Only the owner can change these.'}</p>
      {msg && <p className="mt-4 text-[13px] text-scroll-gold">{msg}</p>}
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead className="text-[11px] uppercase tracking-[0.16em] text-scroll-bone-dim">
            <tr><th className="py-2">Product</th><th>SKU</th><th>Price (USD)</th><th>Billing</th><th>Status</th><th>Approval</th></tr>
          </thead>
          <tbody className="divide-y divide-scroll-border">
            {data.products.map(p => (
              <tr key={p.sku}>
                <td className="py-3 pr-4">{p.name}<span className="block text-[11px] text-scroll-bone-dim">{p.brand} · {p.revenueCategory}</span></td>
                <td className="pr-4 font-mono text-[12px]">{p.sku}</td>
                <td className="pr-4">
                  <input disabled={!owner} defaultValue={(p.priceCents / 100).toFixed(2)} className={`${input} w-24`}
                    onBlur={e => { const c = Math.round(parseFloat(e.target.value) * 100); if (c !== p.priceCents) update(p.sku, { priceCents: c }) }} />
                </td>
                <td className="pr-4">{p.billing === 'annual' ? 'Annual' : 'One time'}</td>
                <td className="pr-4">
                  <select disabled={!owner} value={p.status} onChange={e => update(p.sku, { status: e.target.value })} className={input}>
                    {['hidden', 'coming_soon', 'waitlist', 'preorder', 'live'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </td>
                <td>
                  <select disabled={!owner} value={p.approval} onChange={e => update(p.sku, { approval: e.target.value })} className={input}>
                    <option value="proposed">proposed</option><option value="approved">approved</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Waitlist ─────────────────────────────────────────────────
function Waitlist({ onDenied }: { onDenied: () => void }) {
  const [msg, setMsg] = useState('')
  async function download(list?: string) {
    setMsg('')
    const r = await authFetch(`/api/admin/waitlist${list ? `?list=${list}` : ''}`)
    if (r.status === 401 || r.status === 403) return onDenied()
    if (!r.ok) return setMsg((await r.json().catch(() => ({}))).error || 'Export failed')
    const blob = await r.blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `waitlist${list ? '-' + list : ''}.csv`
    a.click()
  }
  return (
    <div>
      <h2 className="font-display text-2xl">Waitlist exports</h2>
      <p className="mt-2 text-[13px] text-scroll-bone-dim">Only email people who opted in to marketing with offers. Everyone on a list may receive the launch notice they signed up for.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={() => download()} className="btn-gold">All lists</button>
        {['scroll', 'brainz', 'brainz365', 'brainz-merch'].map(l => <button key={l} onClick={() => download(l)} className="btn-ghost">{l}</button>)}
      </div>
      {msg && <p className="mt-4 text-[13px] text-red-300">{msg}</p>}
    </div>
  )
}

// ── Orders ───────────────────────────────────────────────────
interface AdminOrder {
  id: string; created_at: string; email: string | null; status: string; is_test: boolean; amount_total: number; amount_refunded: number
  fulfillment_status: string; tracking_number: string | null; tracking_url: string | null
  shipping: { name?: string; address?: Record<string, string> } | null
  order_items?: { sku: string; name: string; quantity: number; brand: string }[]
}
function Orders({ onDenied }: { onDenied: () => void }) {
  const [filter, setFilter] = useState('')
  const { data, error, reload } = useAdminGet<{ orders: AdminOrder[] }>(`/api/admin/orders${filter ? `?fulfillment=${filter}` : ''}`, onDenied)
  const [msg, setMsg] = useState('')
  async function update(id: string, patch: Record<string, unknown>) {
    setMsg('')
    const r = await authFetch('/api/admin/orders', { method: 'PATCH', body: JSON.stringify({ id, ...patch }) })
    const d = await r.json()
    if (!r.ok) return setMsg(d.error)
    setMsg(d.emailed ? 'Saved. Shipping email sent to the customer.' : 'Saved.')
    reload()
  }
  if (error) return <p className="text-red-300">{error}. If the table is missing, run the Dec 2026 Supabase migration.</p>
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl">Orders</h2>
        <select className={`${input} max-w-[14rem]`} value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All orders</option>
          <option value="unfulfilled">To fulfil</option>
          <option value="preorder">Preorders</option>
          <option value="shipped">Shipped</option>
          <option value="returned">Returned</option>
        </select>
      </div>
      <p className="mt-2 text-[13px] text-scroll-bone-dim">Refunds are issued in Stripe; the order and the customer’s access update automatically.</p>
      {msg && <p className="mt-4 text-[13px] text-scroll-gold">{msg}</p>}
      <ul className="mt-6 divide-y divide-scroll-border border-y border-scroll-border">
        {(data?.orders ?? []).map(o => (
          <li key={o.id} className="grid gap-4 py-5 text-[13px] md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="text-scroll-bone">{(o.order_items ?? []).map(i => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(', ')}</p>
              <p className="mt-1 text-scroll-bone-dim">{new Date(o.created_at).toLocaleString()} · {o.email ?? 'no email'} · {money(o.amount_total)}{o.amount_refunded ? ` (refunded ${money(o.amount_refunded)})` : ''}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-scroll-gold">{o.status}{o.is_test ? ' · test' : ''}</p>
              {o.shipping?.address && (
                <p className="mt-2 text-scroll-bone-dim">{o.shipping.name} · {[o.shipping.address.line1, o.shipping.address.line2, o.shipping.address.city, o.shipping.address.state, o.shipping.address.postal_code, o.shipping.address.country].filter(Boolean).join(', ')}</p>
              )}
            </div>
            <div className="md:col-span-3">
              <label className={label}>Fulfilment</label>
              <select className={input} value={o.fulfillment_status} onChange={e => update(o.id, { fulfillment_status: e.target.value })}>
                {['not_required', 'unfulfilled', 'preorder', 'fulfilled', 'shipped', 'delivered', 'returned'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="md:col-span-4 grid grid-cols-2 gap-2">
              <div><label className={label}>Tracking #</label><input className={input} defaultValue={o.tracking_number ?? ''} onBlur={e => e.target.value !== (o.tracking_number ?? '') && update(o.id, { tracking_number: e.target.value })} /></div>
              <div><label className={label}>Tracking link</label><input className={input} defaultValue={o.tracking_url ?? ''} onBlur={e => e.target.value !== (o.tracking_url ?? '') && update(o.id, { tracking_url: e.target.value })} /></div>
            </div>
          </li>
        ))}
        {data && data.orders.length === 0 && <li className="py-6 text-[14px] text-scroll-bone-dim">No orders yet.</li>}
      </ul>
    </div>
  )
}
