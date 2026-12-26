'use client'
import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { CHANNELS } from '@/lib/center/types'
import { isoToNyLocal } from '@/lib/time/ny'
import { calDay, day, dayTime, exact, Loading, Note, useCenter, useSave } from './ui'

interface Result { signups: number; paid: number; kept: number }
interface Campaign { id: string; name: string; tag: string; channels: string | null; starts_on: string | null; ends_on: string | null; goal_signups: number | null; goal_paid: number | null; status: string; result: Result }
interface Post { id: string; title: string; caption: string | null; channel: keyof typeof CHANNELS; post_at: string | null; campaign_id: string | null; status: 'draft' | 'approved' | 'posted'; link: string; result: Result }
interface Email { id: string; subject: string; list: string; sent_at: string | null; sent_count: number | null; test_sent_at: string | null }
const STATUS = { idea: 'Idea', planned: 'Planned', running: 'Running', done: 'Done' } as const
const POST = { draft: ['Needs approval', ''], approved: ['Approved', 'on'], posted: ['Posted', 'done'] } as const

export default function Marketing() {
  const { data, error, reload } = useCenter<{ campaigns: Campaign[]; posts: Post[]; emails: Email[] }>('marketing')
  const { busy, note, save, setNote } = useSave()
  const [editing, setEditing] = useState('')
  if (!data) return <><h1>Marketing</h1><Loading error={error} reload={reload} /></>
  const saved = () => { setEditing(''); reload() }
  const status = async (p: Post, s: Post['status']) => { if (await save('marketing', { what: 'post', id: p.id, status: s })) reload() }
  const copy = (t: string, what: string) => navigator.clipboard.writeText(t).then(() => setNote({ text: `${what} copied.`, bad: false }), () => setNote({ text: 'Copying is blocked in this browser.', bad: true }))
  const planned = data.posts.filter(p => p.status !== 'posted')
  const ranked = data.posts.filter(p => p.result.signups || p.result.paid).sort((a, b) => b.result.kept - a.result.kept || b.result.signups - a.result.signups)

  return (
    <>
      <h1>Marketing</h1>
      <Note note={note} />
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2>Campaigns</h2><button className="line" onClick={() => setEditing(editing === 'c' ? '' : 'c')}>{editing === 'c' ? 'Close' : 'Plan a campaign'}</button></div>
        {editing === 'c' && <CampaignForm done={saved} />}
        {data.campaigns.length === 0 ? <p className="dim" style={{ marginTop: 10 }}>No campaigns yet. Start with your January 1 launch.</p> : (
          <div className="scroll" style={{ marginTop: 8 }}><table style={{ minWidth: 820 }}><thead><tr><th scope="col">Campaign</th><th scope="col">Dates</th><th scope="col">Where it runs</th><th scope="col">Sign-ups</th><th scope="col">Paid</th><th scope="col">Kept</th><th scope="col">Status</th></tr></thead><tbody>
            {data.campaigns.map(c => <tr key={c.id}>
              <th scope="row"><button className="goldtext" style={{ minHeight: 32 }} onClick={() => setEditing(editing === c.id ? '' : c.id)}>{c.name}</button></th>
              <td>{c.starts_on ? calDay(c.starts_on) : 'Not set'}{c.ends_on ? ` to ${calDay(c.ends_on)}` : ''}</td><td>{c.channels || 'Not set'}</td>
              <td>{c.result.signups}{c.goal_signups ? ` of ${c.goal_signups}` : ''}</td><td>{c.result.paid}{c.goal_paid ? ` of ${c.goal_paid}` : ''}</td><td>{exact(c.result.kept)}</td><td>{STATUS[c.status as keyof typeof STATUS]}</td></tr>)}
          </tbody></table></div>
        )}
        {data.campaigns.filter(c => c.id === editing).map(c => <CampaignForm key={c.id} campaign={c} done={saved} />)}
      </section>

      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2>Posts lined up</h2><button className="line" onClick={() => setEditing(editing === 'p' ? '' : 'p')}>{editing === 'p' ? 'Close' : 'Plan a post'}</button></div>
        <p className="sm dim" style={{ marginTop: 4 }}>You post these yourself for now. Use the tracked link so sign-ups and sales are counted for each post.</p>
        {editing === 'p' && <PostForm campaigns={data.campaigns} done={saved} />}
        {planned.length === 0 && <p className="dim" style={{ marginTop: 10 }}>Nothing planned yet.</p>}
        <div className="cards" style={{ marginTop: 16 }}>
          {planned.map(p => editing === p.id ? <PostForm key={p.id} post={p} campaigns={data.campaigns} done={saved} /> : (
            <div className="card" key={p.id}>
              <span className="sm dim">{p.post_at ? dayTime(p.post_at) : 'No date yet'}</span>
              <span className="serif" style={{ fontSize: 21, lineHeight: 1.15 }}>{p.title}</span>
              <span className="sm dim">{CHANNELS[p.channel]}</span>
              {p.caption && <span className="sm" style={{ whiteSpace: 'pre-wrap' }}>{p.caption.length > 160 ? `${p.caption.slice(0, 160)}…` : p.caption}</span>}
              <span className={`chip ${POST[p.status][1]}`} style={{ alignSelf: 'flex-start' }}>{POST[p.status][0]}</span>
              <div className="wrap" style={{ marginTop: 4 }}>
                {p.status === 'draft' ? <button className="gold" disabled={busy} onClick={() => status(p, 'approved')}>Approve</button> : <button className="gold" disabled={busy} onClick={() => status(p, 'posted')}>Mark posted</button>}
                <button className="line" onClick={() => setEditing(p.id)}>Edit</button>
                {p.caption && <button className="line" onClick={() => copy(p.caption!, 'Caption')}>Copy caption</button>}
                <button className="line" onClick={() => copy(p.link, 'Tracked link')}>Copy link</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="two">
        <section className="panel" style={{ flex: '3 1 420px' }}><h2>Which posts made money</h2>
          {ranked.length === 0 ? <p className="dim" style={{ marginTop: 10 }}>Results appear once people sign up through a tracked link.</p> : (
            <div className="scroll" style={{ marginTop: 8 }}><table style={{ minWidth: 470 }}><thead><tr><th scope="col">Post</th><th scope="col">Channel</th><th scope="col">Sign-ups</th><th scope="col">Paid</th><th scope="col">Kept</th></tr></thead><tbody>
              {ranked.map(p => <tr key={p.id}><th scope="row">{p.title}</th><td>{CHANNELS[p.channel]}</td><td>{p.result.signups}</td><td>{p.result.paid}</td><td>{exact(p.result.kept)}</td></tr>)}
            </tbody></table></div>
          )}
        </section>
        <section className="panel" style={{ flex: '2 1 320px' }}><h2>Emails to your lists</h2>
          <div style={{ marginTop: 6 }}>{data.emails.slice(0, 6).map(e => <div className="row" key={e.id}><span>{e.subject}</span><span className="sm shrink-0">{e.sent_at ? `Sent ${day(e.sent_at)}${e.sent_count != null ? ` to ${e.sent_count}` : ''}` : e.test_sent_at ? 'Tested' : 'Draft'}</span></div>)}</div>
          <p className="sm" style={{ marginTop: 10 }}>{data.emails.length ? '' : 'No emails yet. '}Write and send them in <Link href="/admin/hq">Operations, under Email</Link>.</p>
        </section>
      </div>
    </>
  )
}

function CampaignForm({ campaign: c, done }: { campaign?: Campaign; done: () => void }) {
  const { busy, note, save } = useSave()
  const [f, setF] = useState({ name: c?.name ?? '', starts_on: c?.starts_on ?? '', ends_on: c?.ends_on ?? '', channels: c?.channels ?? '', goal_signups: c?.goal_signups?.toString() ?? '', goal_paid: c?.goal_paid?.toString() ?? '', status: c?.status ?? 'planned' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: FormEvent) => { e.preventDefault(); if (await save('marketing', { what: 'campaign', ...(c ? { id: c.id } : {}), ...f })) done() }
  const remove = async () => { if (window.confirm(`Delete ${c!.name}? Its posts stay.`) && await save('marketing', { what: 'campaign', action: 'delete', id: c!.id })) done() }
  return (
    <form className="card" style={{ margin: '14px 0', gap: 12 }} onSubmit={submit}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <label>Name<input className="field" required maxLength={120} value={f.name} onChange={set('name')} /></label>
        <label>Starts<input className="field" type="date" value={f.starts_on} onChange={set('starts_on')} /></label>
        <label>Ends<input className="field" type="date" value={f.ends_on} onChange={set('ends_on')} /></label>
        <label>Where it runs<input className="field" maxLength={200} value={f.channels} onChange={set('channels')} /></label>
        <label>Sign-up goal<input className="field" inputMode="numeric" value={f.goal_signups} onChange={set('goal_signups')} /></label>
        <label>Paid goal<input className="field" inputMode="numeric" value={f.goal_paid} onChange={set('goal_paid')} /></label>
        <label>Status<select className="field" value={f.status} onChange={set('status')}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
      <div className="wrap"><button className="gold" disabled={busy}>Save</button>{c && <button type="button" className="line" disabled={busy} onClick={remove}>Delete</button>}</div><Note note={note} />
    </form>
  )
}

function PostForm({ post: p, campaigns, done }: { post?: Post; campaigns: Campaign[]; done: () => void }) {
  const { busy, note, save } = useSave()
  const [f, setF] = useState({ name: p?.title ?? '', caption: p?.caption ?? '', channel: p?.channel ?? 'instagram', post_at: p?.post_at ? isoToNyLocal(p.post_at) : '', campaign_id: p?.campaign_id ?? '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value } as typeof f)
  const submit = async (e: FormEvent) => { e.preventDefault(); if (await save('marketing', { what: 'post', ...(p ? { id: p.id } : {}), ...f })) done() }
  const remove = async () => { if (window.confirm(`Delete ${p!.title}?`) && await save('marketing', { what: 'post', action: 'delete', id: p!.id })) done() }
  return (
    <form className="card" style={{ margin: p ? 0 : '14px 0', gap: 12, maxWidth: 560 }} onSubmit={submit}>
      <label>Title<input className="field" required maxLength={120} value={f.name} onChange={set('name')} /></label>
      <label>Caption<textarea className="field" rows={5} maxLength={5000} value={f.caption} onChange={set('caption')} /></label>
      <label>Where it goes<select className="field" value={f.channel} onChange={set('channel')}>{Object.entries(CHANNELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label>When (New York time)<input className="field" type="datetime-local" value={f.post_at} onChange={set('post_at')} /></label>
      <label>Campaign<select className="field" value={f.campaign_id} onChange={set('campaign_id')}><option value="">None</option>{campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      {p?.status === 'approved' && <p className="sm dim">Saving changes sends it back for approval.</p>}
      <div className="wrap"><button className="gold" disabled={busy}>Save</button>{p && <button type="button" className="line" onClick={done}>Cancel</button>}{p && <button type="button" className="line" disabled={busy} onClick={remove}>Delete</button>}</div><Note note={note} />
    </form>
  )
}
