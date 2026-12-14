import type { Metadata } from 'next'
import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import MediaSlot from '@/components/media/MediaSlot'
import WaitlistForm from '@/components/site/WaitlistForm'
import Countdown from '@/components/site/Countdown'
import AddToCart from '@/components/shop/AddToCart'
import { getCatalog, paymentMode, purchasableMap } from '@/lib/commerce/server'
import { formatPrice, isVisible } from '@/lib/commerce/catalog'
import { LAUNCH_AT, SHOW_PROPOSED } from '@/lib/launch/config'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Brainz 365 — The Scroll Alignment Journal',
  description: '365 Days of Remembering Who You Are. A collaborative annual spiritual development journal from Beyond the Brainz and Scroll Alignment.',
}

const PHASES = [
  ['Q1', 'Awakening', 'Identity, self-awareness, conditioning and remembering who you are.'],
  ['Q2', 'Alignment', 'Mind, body, spirit, emotional awareness and purpose.'],
  ['Q3', 'Mastery', 'Discipline, sovereignty, shadow work, relationships and abundance.'],
  ['Q4', 'Transcendence', 'Transformation, gratitude, divine connection, surrender and integration.'],
]

const DAILY = [
  'Morning transmission', 'Gentle breath alignment', 'Mind reflection', 'Body intention',
  'Spirit reflection', 'Daily mission', 'Affirmation', 'Evening reflection',
]

const FAQ: [string, string][] = [
  ['When is Brainz 365 available?', 'We are preparing Brainz 365 for our planned January 1, 2027 launch. Dates depend on final production, and the waitlist hears first.'],
  ['What is the difference between the digital and printed editions?', 'Both follow the same 365-day curriculum. The digital edition lives in your Scroll Alignment account. The printed edition is a physical journal shipped to you, with pages that can link to guided media by QR code.'],
  ['Do I need a Scroll Alignment membership to use the journal?', 'No. Brainz 365 is a complete guided experience on its own. Scroll Alignment membership adds a personalized layer: your birth-code reading and a Daily Alignment written for you.'],
  ['How much is shipping for the printed journal?', 'Shipping costs and delivery regions will be shown at checkout before you pay, and published in our shipping policy before printed sales open.'],
  ['Will there be preorders?', 'If the printed edition is offered before it is ready to ship, it will be clearly labelled as a preorder with an expected ship date. See our preorder policy.'],
  ['Is this therapy or medical advice?', 'No. Brainz 365 is a spiritual and personal development journal for reflection. It is not a substitute for medical, psychological or other professional care.'],
]

export default async function Brainz365Page() {
  const catalog = await getCatalog()
  const mode = paymentMode()
  const digital = catalog.find(p => p.sku === 'B365-DIGITAL')!
  const physical = catalog.find(p => p.sku === 'B365-PHYSICAL')!
  const member = catalog.find(p => p.sku === 'SA-MEMBER-ANNUAL')!
  const bundles = catalog.filter(p => p.kind === 'bundle' && isVisible(p, SHOW_PROPOSED))
  const buyable = await purchasableMap([digital, physical, ...bundles])
  const canBuy = (p: typeof digital) => !!buyable[p.sku]

  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <SiteHeader variant="scroll" />
      <main id="main">
        {/* HERO */}
        <section className="px-5 pb-24 pt-32 md:px-8 md:pb-32 md:pt-44">
          <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="eyebrow reveal text-scroll-gold">Beyond the Brainz × Scroll Alignment</p>
              <h1 className="reveal mt-6 font-display text-6xl font-light leading-[0.95] md:text-8xl">Brainz 365</h1>
              <p className="reveal mt-3 font-display text-2xl italic text-scroll-bone-dim md:text-3xl">The Scroll Alignment Journal</p>
              <p className="reveal mt-10 font-display text-3xl leading-snug md:text-4xl" style={{ animationDelay: '120ms' }}>365 days of becoming.</p>
              <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-scroll-bone-dim">
                A daily practice of awareness, gratitude, reflection and intentional living.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link href="#waitlist" className="btn-gold">Join the early-access list</Link>
                <Link href="#formats" className="btn-ghost">Compare editions</Link>
              </div>
              <div className="mt-14"><Countdown to={LAUNCH_AT} label="Planned launch · January 1, 2027" /></div>
            </div>
            <div className="lg:col-span-5 lg:col-start-8">
              <MediaSlot slot="brainz365.cover" priority sizes="(min-width:1024px) 40vw, 100vw" />
              <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-scroll-bone-dim/70">Concept image. The final journal cover is in production.</p>
            </div>
          </div>
        </section>

        {/* PHILOSOPHY */}
        <section className="border-t border-scroll-border/60 bg-scroll-black px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-12">
            <p className="eyebrow text-scroll-gold/80 md:col-span-3">The philosophy</p>
            <div className="md:col-span-8">
              <p className="font-display text-3xl font-light leading-snug md:text-5xl">
                The journal gives everyone the same guided year. Scroll Alignment makes it personal.
              </p>
              <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-scroll-bone-dim">
                Brainz 365 is a universal practice: one entry a day, for a year. Pair it with Scroll Alignment and your birth-code reading and Daily Alignment add a layer written for you alone.
              </p>
            </div>
          </div>
        </section>

        {/* PHASES */}
        <section className="px-5 py-24 md:px-8 md:py-36">
          <div className="mx-auto max-w-7xl">
            <p className="eyebrow text-scroll-gold/80">The curriculum</p>
            <h2 className="mt-6 max-w-3xl font-display text-4xl font-light leading-tight md:text-6xl">One year. Four phases.</h2>
            <ol className="mt-16 grid gap-px bg-scroll-border md:grid-cols-2 lg:grid-cols-4">
              {PHASES.map(([q, t, d]) => (
                <li key={q} className="bg-scroll-ink p-8">
                  <p className="font-mono text-[11px] tracking-[0.2em] text-scroll-gold">{q}</p>
                  <h3 className="mt-6 font-display text-4xl">{t}</h3>
                  <p className="mt-4 text-[14px] leading-relaxed text-scroll-bone-dim">{d}</p>
                </li>
              ))}
            </ol>
            <div className="mt-24 grid gap-12 md:grid-cols-12">
              <div className="md:col-span-4">
                <p className="eyebrow text-scroll-gold/80">Every day</p>
                <h3 className="mt-6 font-display text-3xl font-light md:text-4xl">Eight movements in each entry.</h3>
              </div>
              <ol className="grid gap-x-10 sm:grid-cols-2 md:col-span-7 md:col-start-6">
                {DAILY.map((d, i) => (
                  <li key={d} className="flex items-baseline gap-5 border-b border-scroll-border py-4">
                    <span className="font-mono text-[11px] text-scroll-gold/80">{String(i + 1).padStart(2, '0')}</span>
                    <span className="font-display text-xl">{d}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* BENEFITS */}
        <section className="border-t border-scroll-border/60 bg-scroll-black px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-px bg-scroll-border md:grid-cols-4">
            {[
              ['Identity', 'Return, daily, to who you are beneath conditioning.'],
              ['Awareness', 'Notice your patterns while they are happening.'],
              ['Discipline', 'A small, steady practice that compounds over a year.'],
              ['Intention', 'Live each day on purpose, not on autopilot.'],
            ].map(([t, d]) => (
              <div key={t} className="bg-scroll-black p-8">
                <h3 className="font-display text-2xl italic text-scroll-gold">{t}</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-scroll-bone-dim">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SAMPLE PAGES */}
        <section className="px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-scroll-gold/80">Inside the journal</p>
                <h2 className="mt-6 font-display text-4xl font-light md:text-5xl">Sample pages</h2>
              </div>
              <p className="max-w-sm text-[13px] text-scroll-bone-dim">Approved sample spreads will be published here ahead of launch.</p>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
              <MediaSlot slot="brainz365.sample.1" sizes="33vw" />
              <MediaSlot slot="brainz365.sample.2" sizes="33vw" />
              <MediaSlot slot="brainz365.sample.3" sizes="33vw" className="max-md:hidden" />
            </div>
          </div>
        </section>

        {/* FORMATS */}
        <section id="formats" className="scroll-mt-20 border-t border-scroll-border/60 bg-scroll-black px-5 py-24 md:px-8 md:py-36">
          <div className="mx-auto max-w-5xl">
            <p className="eyebrow text-center text-scroll-gold/80">Editions</p>
            <h2 className="mt-6 text-center font-display text-4xl font-light md:text-6xl">Digital or printed</h2>
            <div className="mt-16 grid border border-scroll-border md:grid-cols-2">
              {[digital, physical].map((p, i) => (
                <div key={p.sku} className={`p-8 md:p-12 ${i === 1 ? 'border-t border-scroll-border md:border-l md:border-t-0' : ''}`}>
                  <p className="eyebrow text-scroll-bone-dim">{p.kind === 'physical' ? 'Printed edition' : 'Digital edition'}</p>
                  <p className="mt-4 font-display text-6xl">
                    {formatPrice(p.priceCents)}
                    {p.status === 'coming_soon' && <span className="ml-3 align-middle font-sans text-[13px] uppercase tracking-[0.18em] text-scroll-gold">· Coming soon</span>}
                  </p>
                  <p className="mt-1 text-[13px] text-scroll-bone-dim">one time{p.requiresShipping ? ' · plus shipping and applicable taxes' : ' · plus applicable taxes'}</p>
                  <ul className="mt-8 space-y-3 text-[14px] text-scroll-bone-dim">
                    {p.details.map(d => <li key={d}>{d}</li>)}
                  </ul>
                  <div className="mt-10">
                    {canBuy(p) ? (
                      <AddToCart sku={p.sku} testMode={mode.testMode} label={p.status === 'preorder' ? 'Preorder' : 'Add to cart'} />
                    ) : p.status === 'coming_soon' ? (
                      <div className="flex flex-col gap-3">
                        <button type="button" disabled aria-disabled="true" className="btn-ghost w-full cursor-not-allowed opacity-50">Coming soon</button>
                        <Link href="#waitlist" className="text-center text-[12px] underline underline-offset-4 text-scroll-bone-dim">Get notified when it opens</Link>
                      </div>
                    ) : (
                      <Link href="#waitlist" className="btn-ghost w-full">Join the waitlist</Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* BUNDLES */}
        <section className="px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto max-w-6xl">
            <p className="eyebrow text-center text-scroll-gold/80">Both editions</p>
            <h2 className="mt-6 text-center font-display text-4xl font-light md:text-5xl">Brainz 365 Complete</h2>
            {bundles.length > 0 ? (
              <>
                {bundles.some(b => b.approval === 'proposed') && (
                  <p className="mx-auto mt-6 max-w-xl border border-dashed border-scroll-gold/40 px-4 py-3 text-center text-[12px] uppercase tracking-[0.18em] text-scroll-gold">
                    Proposed pricing · pending founder approval · not for sale
                  </p>
                )}
                <div className={`mx-auto mt-12 grid gap-px bg-scroll-border ${bundles.length > 1 ? 'md:grid-cols-3' : 'max-w-md'}`}>
                  {bundles.map(b => (
                    <div key={b.sku} className="bg-scroll-ink p-8">
                      <h3 className="font-display text-2xl">{b.name}</h3>
                      <p className="mt-4 font-display text-5xl">{formatPrice(b.priceCents)}</p>
                      {b.sku === 'B365-COMPLETE' && <p className="mt-1 text-[13px] text-scroll-bone-dim"><s>{formatPrice(digital.priceCents + physical.priceCents)}</s> · save {formatPrice(digital.priceCents + physical.priceCents - b.priceCents)}</p>}
                      <ul className="mt-6 space-y-2 text-[14px] text-scroll-bone-dim">{b.details.map(d => <li key={d}>{d}</li>)}</ul>
                      {b.includes?.includes('SA-MEMBER-ANNUAL') && <p className="mt-6 text-[12px] text-scroll-bone-dim/80">Membership renews at {formatPrice(member.priceCents)}/year after the first year unless cancelled.</p>}
                      {canBuy(b) && <div className="mt-6"><AddToCart sku={b.sku} testMode={mode.testMode} /></div>}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mx-auto mt-8 max-w-lg text-center text-[15px] text-scroll-bone-dim">The digital and printed bundle opens when the printed edition is ready. Join the list to hear first.</p>
            )}
          </div>
        </section>

        {/* WAITLIST */}
        <section id="waitlist" className="scroll-mt-20 border-t border-scroll-border/60 bg-scroll-black px-5 py-28 md:px-8 md:py-36">
          <div className="mx-auto grid max-w-6xl gap-14 md:grid-cols-2">
            <div>
              <p className="eyebrow text-scroll-gold/80">Early access</p>
              <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">Be first to begin the year.</h2>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-scroll-bone-dim">Early-access members hear about sample pages, launch pricing and the opening of orders before anyone else.</p>
            </div>
            <WaitlistForm list="brainz365" cta="Reserve my place" promise="We’ll email you when Brainz 365 opens, plus previews before launch." />
          </div>
        </section>

        {/* FAQ */}
        <section className="px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto max-w-3xl">
            <h2 className="font-display text-4xl font-light md:text-5xl">Questions</h2>
            <div className="mt-10 divide-y divide-scroll-border border-y border-scroll-border">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group py-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-xl">
                    {q}<span className="text-scroll-gold transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-4 text-[15px] leading-relaxed text-scroll-bone-dim">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* RELATED */}
        <section className="border-t border-scroll-border/60 px-5 py-24 md:px-8">
          <div className="mx-auto max-w-7xl">
            <p className="eyebrow text-scroll-gold/80">Make it personal</p>
            <div className="mt-10 grid gap-px bg-scroll-border md:grid-cols-3">
              {[
                ['Birth-code reading', 'Your full 18-section reading.', '/onboarding'],
                ['Daily Alignment membership', 'A page written for you, every morning.', '/#membership'],
                ['My Map', 'Astrocartography for members.', '/#my-map'],
              ].map(([t, d, h]) => (
                <Link key={t} href={h} className="group bg-scroll-ink p-8 hover:bg-scroll-charcoal">
                  <p className="font-display text-2xl group-hover:text-scroll-gold">{t}</p>
                  <p className="mt-2 text-[14px] text-scroll-bone-dim">{d}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter variant="scroll" />
    </div>
  )
}
