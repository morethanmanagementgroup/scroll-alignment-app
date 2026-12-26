'use client'
import { useState, type FormEvent } from 'react'
import PaidGate from '@/components/auth/PaidGate'
import MemberShell from '@/components/member/MemberShell'
import { getArchetype } from '@/lib/archetypes'
import { useNow } from '@/lib/member/hooks'
import { pairOf } from '@/lib/member/pair'
import { buildReferralLink } from '@/lib/referral'
import { storage } from '@/lib/storage'
import { LIFE_PATH_TEMPLATES } from '@/lib/templates'

function TwoScrollsPage() {
  const { today } = useNow()
  const [user] = useState(() => storage.getUser()!)
  const [name, setName] = useState('')
  const [born, setBorn] = useState('')
  const [shown, setShown] = useState<{ name: string; pair: NonNullable<ReturnType<typeof pairOf>> } | null>(null)
  const [error, setError] = useState('')
  const [invited, setInvited] = useState('')

  const compare = (e: FormEvent) => {
    e.preventDefault()
    const pair = pairOf(user.lifePathNumber, born, today)
    setError(pair ? '' : 'Enter their full birthday, with the year.')
    setShown(pair ? { name: name.trim(), pair } : null)
    setInvited('')
  }

  const invite = async () => {
    const url = user.referralCode ? buildReferralLink(user.referralCode) : window.location.origin
    const text = 'I looked at our two Scrolls side by side. Here is where to find yours.'
    try {
      if (navigator.share) { await navigator.share({ text, url }); return }
      await navigator.clipboard.writeText(`${text} ${url}`)
      setInvited('Invitation copied. Paste it into a message.')
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setInvited(`Send them this link: ${url}`)
    }
  }

  const them = shown?.name || 'They'
  return (
    <MemberShell>
      <section className="m-band bg-[#241a14]">
        <div className="m-in m-two">
          <div>
            <h1 className="m-h1">Two Scrolls</h1>
            <p className="mt-4 max-w-[48ch] text-[17px]">Put someone’s birthday next to yours. A partner, a sister, the friend who keeps moving.</p>
          </div>
          <form onSubmit={compare} className="grid gap-4">
            <label className="grid gap-1.5">Their first name, if you like
              <input className="scroll-input" value={name} maxLength={30} autoComplete="off" onChange={e => setName(e.target.value)} />
            </label>
            <label className="grid gap-1.5">Their birthday
              <input className="scroll-input [color-scheme:dark]" type="date" min="1900-01-01" max={today} required value={born} onChange={e => setBorn(e.target.value)} />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="m-btn m-btn-gold">See where you meet</button>
            <p className="m-soft text-[15px]">Their details stay on this page. We never send or save them.</p>
          </form>
        </div>
      </section>

      <div aria-live="polite">
        {shown && (
          <section className="m-band">
            <div className="m-in">
              <p className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                <span className="m-big">{shown.pair.mine}</span><span className="m-soft">and</span>
                <span className="m-big">{shown.pair.theirs}</span><span className="m-soft">move together as</span>
                <span className="m-big">{shown.pair.together}</span>
              </p>
              <h2 className="m-h2 mt-6">{shown.pair.mine === shown.pair.theirs ? `Two of the same: ${getArchetype(shown.pair.mine).name}.` : `${getArchetype(shown.pair.mine).name} and ${getArchetype(shown.pair.theirs).name}.`} Together, {shown.pair.title}.</h2>
              <p className="mt-3 max-w-[60ch] text-[17px]">{shown.pair.line}</p>
              <div className="m-cols mt-9">
                <Side title="What you bring" text={LIFE_PATH_TEMPLATES[shown.pair.mine].snapshotStrength} />
                <Side title={shown.name ? `What ${shown.name} brings` : 'What they bring'} text={asThey(LIFE_PATH_TEMPLATES[shown.pair.theirs].snapshotStrength)} />
                <div className="m-item">
                  <h3 className="m-h3 mb-2">Where it can catch</h3>
                  <p className="m-soft">Yours: {LIFE_PATH_TEMPLATES[shown.pair.mine].snapshotShadow}</p>
                  <p className="m-soft mt-3">Theirs: {asThey(LIFE_PATH_TEMPLATES[shown.pair.theirs].snapshotShadow)}</p>
                </div>
              </div>
              <p className="m-soft mt-8 max-w-[60ch] text-[15px]">Two numbers can start a good conversation. They can’t tell you whether to stay or go.</p>
              <button className="m-btn m-btn-gold mt-5" onClick={invite}>Invite {them === 'They' ? 'them' : them} to find their Scroll</button>
              {invited && <p role="status" className="mt-3 break-words">{invited}</p>}
            </div>
          </section>
        )}
      </div>
    </MemberShell>
  )
}

/** The archetype lines speak to "you"; here they describe someone else. */
const asThey = (s: string) => s.replace(/\byour own\b/g, 'their own').replace(/\byour\b/g, 'their').replace(/\byourself\b/g, 'themselves').replace(/\byou\b/g, 'they')

const Side = ({ title, text }: { title: string; text: string }) => <div className="m-item"><h3 className="m-h3 mb-2">{title}</h3><p className="m-soft">{text}</p></div>

export default function TwoScrollsPageGated() {
  return <PaidGate need="membership"><TwoScrollsPage /></PaidGate>
}
