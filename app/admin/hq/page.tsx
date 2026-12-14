'use client'
// Operations dashboard: overview, content workflow, products & pricing, waitlists.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { authFetch } from '@/lib/clientAuth'
import { CONTENT_CATEGORIES, CONTENT_STATUSES, ContentItem, categoryLabel } from '@/lib/content/types'
import type { Product } from '@/lib/commerce/catalog'
import { supabase } from '@/lib/supabase'
import { formatNY, isoToNyLocal, nyLocalToISO } from '@/lib/time/ny'

type Tab = 'overview' | 'orders' | 'content' | 'media' | 'products' | 'waitlist' | 'email'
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
          <nav className="flex flex-wrap gap-1 text-[13px]">
            {(['overview', 'orders', 'content', 'media', 'products', 'waitlist', 'email'] as Tab[]).map(t => (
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
            {tab === 'media' && <Media onDenied={() => setDenied(true)} />}
            {tab === 'email' && <Emails onDenied={() => setDenied(true)} />}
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
  const { data, error } = useAdminGet<{ live: Summary; test: Summary; waitlist: Record<string, { total: number; last7: number; marketing: number }>; sources: Record<string, number>; signupSources?: Record<string, number>; revenueSources?: Record<string, number>; accounts: number | null; notes: string[] }>('/api/admin/overview', onDenied)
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
        <p className={`${label} mt-8`}>Sign-ups by source (first touch)</p>
        <div className="text-[13px]">{Object.entries(data.signupSources ?? {}).map(([k, v]) => <p key={k} className="flex justify-between border-b border-scroll-border/60 py-1"><span>{k}</span><span>{v}</span></p>)}</div>
        <p className={`${label} mt-8`}>Live revenue by source, net of refunds</p>
        <div className="text-[13px]">{Object.entries(data.revenueSources ?? {}).map(([k, v]) => <p key={k} className="flex justify-between border-b border-scroll-border/60 py-1"><span>{k}</span><span>${(v / 100).toFixed(2)}</span></p>)}</div>
        {data.accounts !== null && <p className="mt-6 text-[13px] text-scroll-bone-dim">Scroll Alignment accounts: {data.accounts}</p>}
      </section>
    </div>
  )
}

// ── Content ───────────────────────────────────────────────────
const EMPTY = { title: '', brand: 'brainz', category: 'morning_transmission', caption: '', body: '', media_url: '', media_type: 'image', alt_text: '', publish_at: '', campaign: '', product_sku: '', seo_title: '', seo_description: '', thumbnail_url: '', link_url: '' }
function Content({ onDenied }: { onDenied: () => void }) {
  const { data, error, reload } = useAdminGet<{ items: ContentItem[]; role: string }>('/api/admin/content', onDenied)
  const [form, setForm] = useState<Record<string, string>>(EMPTY)
  const [editing, setEditing] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [filter, setFilter] = useState('')

  async function save() {
    setMsg('')
    const payload = { ...form, publish_at: form.publish_at ? nyLocalToISO(form.publish_at) : null, ...(editing ? { id: editing } : {}) }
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
      media_type: i.media_type ?? 'image', alt_text: i.alt_text ?? '', publish_at: i.publish_at ? isoToNyLocal(i.publish_at) : '',
      campaign: i.campaign ?? '', product_sku: i.product_sku ?? '', seo_title: i.seo_title ?? '', seo_description: i.seo_description ?? '',
      thumbnail_url: i.thumbnail_url ?? '', link_url: i.link_url ?? '',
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
        <p className="mt-2 text-[12px] text-scroll-bone-dim">Times are New York time. New items start as drafts. Nothing appears on the site until an admin approves it and then schedules or publishes it.</p>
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
          <div className="flex flex-wrap gap-2">
            <UploadButton brand={form.brand} label="Upload media" onUploaded={url => setForm(prev => ({ ...prev, media_url: url, media_type: /\.(mp4|webm|mov)$/i.test(url) ? 'video' : 'image' }))} />
            <UploadButton brand={form.brand} label="Upload thumbnail" onUploaded={url => setForm(prev => ({ ...prev, thumbnail_url: url }))} />
          </div>
          <div><label className={label}>Thumbnail URL (for video or cards)</label><input className={input} {...f('thumbnail_url')} /></div>
          <div><label className={label}>Alt text</label><input className={input} {...f('alt_text')} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label}>Publish at (New York time)</label><input type="datetime-local" className={input} {...f('publish_at')} /></div>
            <div><label className={label}>Campaign</label><input className={input} {...f('campaign')} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={label}>Product SKU</label><input className={input} {...f('product_sku')} /></div>
            <div><label className={label}>SEO title</label><input className={input} {...f('seo_title')} /></div>
          </div>
          <div><label className={label}>Linked product or landing page (/brainz365, https://…)</label><input className={input} {...f('link_url')} /></div>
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
                  <p className="text-[11px] uppercase tracking-[0.16em] text-scroll-bone-dim">{i.brand} · {categoryLabel(i.category)}{i.publish_at ? ` · ${formatNY(i.publish_at)}` : ''}</p>
                  <button onClick={() => edit(i)} className="mt-1 flex items-center gap-3 text-left font-display text-xl hover:text-scroll-gold">
                    {(i.thumbnail_url || (i.media_type === 'image' && i.media_url)) && <img src={(i.thumbnail_url || i.media_url)!} alt="" className="h-10 w-10 shrink-0 object-cover" loading="lazy" />}
                    {i.title}
                  </button>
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
            <tr><th className="py-2">Product</th><th>SKU</th><th>Price (USD)</th><th>Billing</th><th>Stock</th><th>Status</th><th>Approval</th></tr>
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
                  {p.requiresShipping ? (
                    <input disabled={!owner} placeholder="untracked" defaultValue={p.inventory ?? ''} className={`${input} w-24`}
                      onBlur={e => { const v = e.target.value.trim(); const cur = p.inventory ?? ''; if (v !== String(cur)) update(p.sku, { inventory: v === '' ? null : Number(v) }) }} />
                  ) : <span className="text-scroll-bone-dim">digital</span>}
                </td>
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

// ── Uploads (shared) ─────────────────────────────────────────
/** Upload straight to the public "media" bucket via a signed URL. Returns the public URL. */
async function uploadMedia(file: File, brand: string): Promise<{ url?: string; error?: string }> {
  const r = await authFetch('/api/admin/media', { method: 'POST', body: JSON.stringify({ filename: file.name, contentType: file.type, brand }) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) return { error: d.error || 'Upload failed' }
  const { error } = await supabase.storage.from('media').uploadToSignedUrl(d.path, d.token, file, { contentType: file.type })
  if (error) return { error: error.message }
  return { url: d.url }
}

function UploadButton({ brand, onUploaded, label: text = 'Upload' }: { brand: string; onUploaded: (url: string) => void; label?: string }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap border border-scroll-border px-3 py-2 text-[12px] hover:border-scroll-gold">
      {busy ? 'Uploading…' : text}
      <input type="file" className="sr-only" accept="image/*,video/mp4,video/webm,video/quicktime,application/pdf" disabled={busy}
        onChange={async e => {
          const f = e.target.files?.[0]; if (!f) return
          setBusy(true); setErr('')
          const r = await uploadMedia(f, brand)
          setBusy(false)
          if (r.url) onUploaded(r.url); else setErr(r.error || 'Upload failed')
          e.target.value = ''
        }} />
      {err && <span className="text-red-300">{err}</span>}
    </label>
  )
}

// ── Media library ────────────────────────────────────────────
interface MediaRow { id: string; url: string; path: string; brand: string; kind: string; alt_text: string | null; approved: boolean; uploaded_by: string; created_at: string }
function Media({ onDenied }: { onDenied: () => void }) {
  const { data, error, reload } = useAdminGet<{ assets: MediaRow[]; role: string }>('/api/admin/media', onDenied)
  const [brand, setBrand] = useState('brainz')
  const [msg, setMsg] = useState('')
  async function patch(id: string, body: Record<string, unknown>) {
    const r = await authFetch('/api/admin/media', { method: 'PATCH', body: JSON.stringify({ id, ...body }) })
    const d = await r.json(); if (!r.ok) setMsg(d.error); else { setMsg(''); reload() }
  }
  if (error) return <p className="text-red-300">{error}. If the table is missing, run the Dec 4 Supabase migration.</p>
  const canApprove = data?.role === 'owner' || data?.role === 'admin'
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl">Media library</h2>
          <p className="mt-2 max-w-2xl text-[13px] text-scroll-bone-dim">Upload approved Higgsfield renders, photography and video here, then copy the link into a content item or an image slot. New uploads are marked unapproved until an admin approves them.</p>
        </div>
        <div className="flex items-center gap-3">
          <select className={`${input} w-44`} value={brand} onChange={e => setBrand(e.target.value)}>
            <option value="brainz">Beyond the Brainz</option><option value="scroll">Scroll Alignment</option><option value="collab">Collaboration</option>
          </select>
          <UploadButton brand={brand} onUploaded={() => { setMsg('Uploaded.'); reload() }} label="Upload file" />
        </div>
      </div>
      {msg && <p className="mt-4 text-[13px] text-scroll-gold">{msg}</p>}
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {(data?.assets ?? []).map(m => (
          <li key={m.id} className="border border-scroll-border">
            <div className="relative aspect-[4/3] bg-scroll-charcoal">
              {m.kind === 'image' && <img src={m.url} alt={m.alt_text ?? ''} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />}
              {m.kind === 'video' && <video src={m.url} className="absolute inset-0 h-full w-full object-cover" muted playsInline preload="metadata" />}
              {m.kind === 'pdf' && <p className="absolute inset-0 grid place-items-center text-[12px] text-scroll-bone-dim">PDF</p>}
              <span className={`absolute left-2 top-2 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${m.approved ? 'bg-emerald-500/90 text-black' : 'bg-amber-500/90 text-black'}`}>{m.approved ? 'approved' : 'not approved'}</span>
            </div>
            <div className="space-y-2 p-3 text-[12px]">
              <p className="truncate text-scroll-bone-dim" title={m.path}>{m.brand} · {m.path.split('/').pop()}</p>
              <input className={input} placeholder="Alt text" defaultValue={m.alt_text ?? ''} onBlur={e => e.target.value !== (m.alt_text ?? '') && patch(m.id, { alt_text: e.target.value })} />
              <div className="flex flex-wrap gap-2">
                <button className="border border-scroll-border px-2 py-1 hover:border-scroll-gold" onClick={() => { navigator.clipboard?.writeText(m.url); setMsg('Link copied.') }}>Copy link</button>
                {canApprove && <button className="border border-scroll-border px-2 py-1 hover:border-scroll-gold" onClick={() => patch(m.id, { approved: !m.approved })}>{m.approved ? 'Unapprove' : 'Approve'}</button>}
              </div>
            </div>
          </li>
        ))}
        {data && data.assets.length === 0 && <li className="text-[14px] text-scroll-bone-dim">No uploads yet.</li>}
      </ul>
      <Slots onDenied={onDenied} />
    </div>
  )
}

// ── Launch emails ────────────────────────────────────────────
interface Broadcast { id: string; list: string; subject: string; body_html: string; test_sent_at: string | null; test_sent_to: string | null; sent_at: string | null; sent_count: number; created_at: string }
const LIST_LABEL: Record<string, string> = { scroll: 'Scroll Alignment', brainz: 'Beyond the Brainz', brainz365: 'Brainz 365', 'brainz-merch': 'Brainz merch', all: 'Everyone (all lists, deduplicated)' }
function Emails({ onDenied }: { onDenied: () => void }) {
  const { data, error, reload } = useAdminGet<{ broadcasts: Broadcast[]; counts: Record<string, number> }>('/api/admin/broadcast', onDenied)
  const [form, setForm] = useState({ id: '', list: 'brainz365', subject: '', body: '' })
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState('')
  async function call(body: Record<string, unknown>) {
    setMsg('')
    const r = await authFetch('/api/admin/broadcast', { method: 'POST', body: JSON.stringify(body) })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { setMsg(d.error || 'Failed'); return null }
    reload(); return d
  }
  if (error) return <p className="text-red-300">{error}. Only the owner can send launch emails. If the table is missing, run the Dec 4 Supabase migration.</p>
  const current = data?.broadcasts.find(b => b.id === form.id)
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <section className="lg:col-span-6">
        <h2 className="font-display text-2xl">Launch &amp; announcement email</h2>
        <p className="mt-2 text-[13px] text-scroll-bone-dim">Goes only to people who opted in to updates and haven’t unsubscribed. Send yourself a test first; editing clears the test. Nothing here posts to social media.</p>
        <div className="mt-6 space-y-4">
          <div><label className={label}>List</label>
            <select className={input} value={form.list} onChange={e => setForm({ ...form, list: e.target.value })}>
              {Object.keys(LIST_LABEL).map(l => <option key={l} value={l}>{LIST_LABEL[l]}{data ? ` · ${data.counts[l] ?? 0} opted in` : ''}</option>)}
            </select>
          </div>
          <div><label className={label}>Subject</label><input className={input} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} /></div>
          <div><label className={label}>Message (plain text; blank line = new paragraph)</label><textarea rows={10} className={input} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} /></div>
          <div className="flex flex-wrap gap-3">
            <button className="btn-gold" onClick={async () => { const d = await call({ action: 'save', ...form, id: form.id || undefined }); if (d) { setForm({ ...form, id: d.broadcast.id }); setMsg('Saved. Now send yourself a test.') } }}>Save</button>
            {form.id && <button className="btn-ghost" onClick={async () => { const d = await call({ action: 'test', id: form.id }); if (d) setMsg(`Test sent to ${d.sentTo}.`) }}>Send me a test</button>}
            {form.id && <button className="btn-ghost" onClick={() => { setForm({ id: '', list: 'brainz365', subject: '', body: '' }); setConfirm('') }}>New</button>}
          </div>
          {current?.test_sent_at && !current.sent_at && (
            <div className="border border-amber-500/40 p-4 text-[13px]">
              <p>Ready to send to <strong>{data?.counts[current.list] ?? 0}</strong> people on {LIST_LABEL[current.list]}. This can’t be undone.</p>
              <div className="mt-3 flex gap-3">
                <input className={`${input} w-32`} placeholder="Type SEND" value={confirm} onChange={e => setConfirm(e.target.value)} />
                <button disabled={confirm !== 'SEND'} className="btn-gold disabled:opacity-40" onClick={async () => { const d = await call({ action: 'send', id: form.id, confirm }); if (d) setMsg(`Sent to ${d.sent} of ${d.of}.`) }}>Send now</button>
              </div>
            </div>
          )}
          {msg && <p className="text-[13px] text-scroll-gold">{msg}</p>}
        </div>
      </section>
      <section className="lg:col-span-6">
        <h2 className="font-display text-2xl">History</h2>
        <ul className="mt-6 divide-y divide-scroll-border border-y border-scroll-border text-[13px]">
          {(data?.broadcasts ?? []).map(b => (
            <li key={b.id} className="py-4">
              <button className="text-left font-display text-lg hover:text-scroll-gold" onClick={() => { setForm({ id: b.id, list: b.list, subject: b.subject, body: b.body_html }); setConfirm('') }}>{b.subject}</button>
              <p className="mt-1 text-scroll-bone-dim">{LIST_LABEL[b.list] ?? b.list} · {b.sent_at ? `sent ${formatNY(b.sent_at)} to ${b.sent_count}` : b.test_sent_at ? 'tested, not sent' : 'draft'}</p>
            </li>
          ))}
          {data && data.broadcasts.length === 0 && <li className="py-6 text-scroll-bone-dim">No emails yet.</li>}
        </ul>
      </section>
    </div>
  )
}

// ── Site image slots ─────────────────────────────────────────
interface SlotRow { id: string; assetName?: string; src?: string; mobileSrc?: string; videoSrc?: string; alt: string; ratio: string; mobileRatio?: string; approved: boolean; focal?: string; mobileFocal?: string; override: Record<string, unknown> | null }
function Slots({ onDenied }: { onDenied: () => void }) {
  const { data, error, setData } = useAdminGet<{ slots: SlotRow[]; role: string }>('/api/admin/slots', onDenied)
  const [msg, setMsg] = useState('')
  async function put(slot: string, body: Record<string, unknown>) {
    setMsg('')
    const r = await authFetch('/api/admin/slots', { method: 'PUT', body: JSON.stringify({ slot, ...body }) })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) return setMsg(d.error || 'Failed')
    setData({ slots: d.slots, role: data?.role ?? '' }); setMsg('Saved.')
  }
  if (error) return <p className="mt-10 text-red-300">{error}. If the table is missing, run the Dec 4 Supabase migration.</p>
  if (!data) return null
  const owner = data.role === 'owner'
  const field = (s: SlotRow, k: string, cur: string | undefined, ph: string) => (
    <input className={input} placeholder={ph} defaultValue={cur ?? ''} onBlur={e => e.target.value !== (cur ?? '') && put(s.id, { [k]: e.target.value })} />
  )
  return (
    <section className="mt-16">
      <h2 className="font-display text-2xl">Site image slots</h2>
      <p className="mt-2 max-w-3xl text-[13px] text-scroll-bone-dim">Every image on the marketing pages. Paste a link from the library above (or a /images/… path). Changing a file marks the slot unapproved: it then shows only on preview links with a “Pending approval” badge until the owner approves it. Focal point sets which part of the image stays in frame, e.g. “50% 30%” or “right center”.</p>
      {msg && <p className="mt-4 text-[13px] text-scroll-gold">{msg}</p>}
      <ul className="mt-6 divide-y divide-scroll-border border-y border-scroll-border">
        {data.slots.map(s => (
          <li key={s.id} className="grid gap-4 py-5 text-[13px] lg:grid-cols-12">
            <div className="lg:col-span-3">
              <p className="font-mono text-[12px] text-scroll-gold">{s.id}</p>
              <p className="mt-1 text-scroll-bone-dim">{s.ratio}{s.mobileRatio ? ` · ${s.mobileRatio} on phones` : ''}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.14em]">{s.src || s.videoSrc ? (s.approved ? <span className="text-emerald-400">approved · live</span> : <span className="text-amber-400">pending approval</span>) : <span className="text-scroll-bone-dim">placeholder</span>}</p>
              {(s.src || s.mobileSrc) && <img src={(s.src || s.mobileSrc)!} alt="" className="mt-3 h-20 w-full object-cover" style={{ objectPosition: s.focal || 'center' }} loading="lazy" />}
            </div>
            <div className="grid gap-2 lg:col-span-7 sm:grid-cols-2">
              {field(s, 'src', s.src, 'Desktop image')}
              {field(s, 'mobile_src', s.mobileSrc, 'Phone image (optional)')}
              {field(s, 'video_src', s.videoSrc, 'Video (optional)')}
              {field(s, 'alt', s.alt, 'Alt text')}
              {field(s, 'focal', s.focal, 'Focal point, desktop')}
              {field(s, 'mobile_focal', s.mobileFocal, 'Focal point, phone')}
            </div>
            <div className="lg:col-span-2">
              {owner && (s.src || s.videoSrc) && (
                <button className="border border-scroll-border px-3 py-2 hover:border-scroll-gold" onClick={() => put(s.id, { approved: !s.approved })}>{s.approved ? 'Unapprove' : 'Approve for live site'}</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
