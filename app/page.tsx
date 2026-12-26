import { Suspense } from 'react'
import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import MediaSlot from '@/components/media/MediaSlot'
import WaitlistForm from '@/components/site/WaitlistForm'
import PreviewWidget from '@/components/landing/PreviewWidget'
import RefCapture from '@/components/landing/RefCapture'
import { getCatalog } from '@/lib/commerce/server'
import { formatPrice } from '@/lib/commerce/catalog'

export const revalidate = 300

const SAMPLE_SCROLL = [
  { label: 'Today’s energy', content: 'Precise, sustained, focused. Today is for the work that needs your full mind.' },
  { label: 'Spiritual assignment', content: 'Practise honest self-assessment. Not criticism. Assessment. What is working? What is not?' },
  { label: 'Shadow to watch', content: 'Perfectionism: refining what does not need refinement instead of advancing what does.' },
  { label: 'Affirmation', content: 'I audit without judgment and adjust without drama.' },
  { label: 'Journal prompt', content: 'What keeps not working in my life, and what is the actual root cause?' },
]

export default async function HomePage() {
  const catalog = await getCatalog()
  const price = (sku: string) => formatPrice(catalog.find(p => p.sku === sku)?.priceCents ?? 0)

  return (
    <div className="bg-scroll-ink text-scroll-bone">
      <SiteHeader variant="scroll" />
      <Suspense fallback={null}><RefCapture /></Suspense>

      <main id="main">
        {/* 1 ── HERO ───────────────────────────────────────────── */}
        <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden">
          <div className="absolute inset-0 -z-10">
            <MediaSlot slot="scroll.hero" fill priority />
            {/* Legibility scrims: the photo stays visible top/right, text sits bottom-left */}
            <div className="absolute inset-0 bg-gradient-to-t from-scroll-ink via-scroll-ink/75 to-scroll-ink/25" />
            <div className="absolute inset-0 hidden bg-gradient-to-r from-scroll-ink/85 via-scroll-ink/45 to-transparent md:block" />
            <div className="celestial-ring left-1/2 top-[38%] h-[56vmin] w-[56vmin] -translate-x-1/2 -translate-y-1/2" />
            <div className="celestial-ring left-1/2 top-[38%] h-[84vmin] w-[84vmin] -translate-x-1/2 -translate-y-1/2 opacity-60" />
          </div>
          <div className="mx-auto w-full max-w-7xl px-5 pb-20 pt-40 md:px-8 md:pb-28">
            <p className="eyebrow reveal text-scroll-gold">Scroll Alignment</p>
            <h1 className="reveal mt-6 max-w-4xl font-display text-[3.4rem] font-light leading-[0.95] tracking-[-0.01em] sm:text-7xl md:text-8xl lg:text-[8.5rem]">
              Remember<br />who you are.
            </h1>
            <p className="reveal mt-8 max-w-xl text-[17px] leading-relaxed text-scroll-bone-dim md:text-lg" style={{ animationDelay: '120ms' }}>
              Discover your personal blueprint, align your mind, body and spirit, and reconnect with the person you were always meant to become.
            </p>
            <div className="reveal mt-10 flex flex-col gap-3 sm:flex-row sm:gap-4" style={{ animationDelay: '220ms' }}>
              <Link href="#birth-code" className="btn-gold">Discover Your Birth Code</Link>
              <Link href="#platform" className="btn-ghost">Explore Scroll Alignment</Link>
            </div>
          </div>
        </section>

        {/* 2 ── INTRODUCTION ───────────────────────────────────── */}
        <section id="platform" className="scroll-mt-20 px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-12">
            <p className="eyebrow text-scroll-gold/80 md:col-span-3">The platform</p>
            <div className="md:col-span-9">
              <h2 className="font-display text-4xl font-light leading-[1.1] md:text-6xl">
                Not a horoscope. Not a personality test. A daily practice built from the codes already written in you.
              </h2>
              <div className="mt-12 grid gap-10 text-[15px] leading-relaxed text-scroll-bone-dim md:grid-cols-2">
                <p>
                  Scroll Alignment reads your birth code, the life path, zodiac and elemental nature you were born with, and cross-references it with the season you are in now.
                </p>
                <p>
                  Then it turns that into something you can live: a personal reading, a Daily Alignment each morning, a private journal, and a map of where on Earth you feel most aligned.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3 ── BIRTH CODE ─────────────────────────────────────── */}
        <section id="birth-code" className="scroll-mt-20 border-t border-scroll-border/60 bg-scroll-black px-5 py-28 md:px-8 md:py-36">
          <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">
            <div>
              <p className="eyebrow text-scroll-gold/80">Your birth code</p>
              <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">The original signal you were born with.</h2>
              <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-scroll-bone-dim">
                Enter your name and birth date to see your life path number, Chinese zodiac, element and core archetype. Calculated, not guessed, and free to begin.
              </p>
              <dl className="mt-12 grid max-w-lg grid-cols-2 gap-x-8 gap-y-6 border-t border-scroll-border pt-8 text-sm">
                {[
                  ['Life path', 'Your core direction'],
                  ['Chinese zodiac', 'Your instinctive nature'],
                  ['Element', 'How your energy moves'],
                  ['Archetype', 'Strength and shadow'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="font-display text-xl text-scroll-bone">{k}</dt>
                    <dd className="mt-1 text-scroll-bone-dim">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-10 text-[13px] text-scroll-bone-dim/80">
                Your full 18-section reading is {price('SA-READING')}, or included with membership.
              </p>
            </div>
            <PreviewWidget />
          </div>
        </section>

        {/* 4 ── DAILY SCROLL ───────────────────────────────────── */}
        <section id="daily-scroll" className="scroll-mt-20 px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="eyebrow text-scroll-gold/80">The Daily Alignment</p>
              <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">Every morning, a page written for you.</h2>
              <p className="mt-6 text-[15px] leading-relaxed text-scroll-bone-dim">
                Today’s theme, a spiritual assignment, the shadow to watch, a power move, an affirmation and a journal prompt, shaped by your birth code and your current focus.
              </p>
              <div className="mt-12 hidden lg:block"><MediaSlot slot="scroll.daily" sizes="(min-width:1024px) 40vw, 100vw" /></div>
            </div>
            <article className="lg:col-span-6 lg:col-start-7" aria-label="Sample Daily Alignment">
              <div className="border-y border-scroll-border py-6">
                <p className="eyebrow text-scroll-bone-dim/70">Sample · Thursday</p>
                <p className="mt-2 font-display text-3xl">Refinement &amp; problem-solving</p>
              </div>
              <dl>
                {SAMPLE_SCROLL.map(s => (
                  <div key={s.label} className="grid gap-2 border-b border-scroll-border/70 py-6 sm:grid-cols-[11rem_1fr]">
                    <dt className="eyebrow pt-1 text-scroll-gold/70">{s.label}</dt>
                    <dd className="text-[15px] leading-relaxed text-scroll-bone-dim">{s.content}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-[12px] text-scroll-bone-dim/70">A general sample. Your Scroll is generated from your own life path, zodiac and focus.</p>
            </article>
          </div>
        </section>

        {/* 5 ── MIND · BODY · SPIRIT ───────────────────────────── */}
        <section className="border-t border-scroll-border/60 bg-scroll-black px-5 py-28 md:px-8 md:py-36">
          <div className="mx-auto max-w-7xl">
            <div className="rule-mark eyebrow mx-auto max-w-md">✦</div>
            <h2 className="mx-auto mt-10 max-w-3xl text-center font-display text-4xl font-light leading-tight md:text-6xl">Mind, body and spirit, aligned in one practice.</h2>
            <div className="mt-20 grid divide-y divide-scroll-border md:grid-cols-3 md:divide-x md:divide-y-0">
              {[
                ['Mind', 'Reflection prompts and shadow work that help you see your patterns clearly, and choose differently.'],
                ['Body', 'Daily intentions and morning and evening routines that bring your energy back into rhythm.'],
                ['Spirit', 'Assignments, affirmations and a growing library for your connection to something greater.'],
              ].map(([t, d]) => (
                <div key={t} className="px-0 py-10 md:px-10 md:py-0 first:md:pl-0 last:md:pr-0">
                  <h3 className="font-display text-3xl italic text-scroll-gold">{t}</h3>
                  <p className="mt-4 text-[15px] leading-relaxed text-scroll-bone-dim">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 ── MY MAP ─────────────────────────────────────────── */}
        <section id="my-map" className="scroll-mt-20 px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 md:grid-cols-12 md:items-end">
              <div className="md:col-span-6">
                <p className="eyebrow text-scroll-gold/80">My Map · Astrocartography</p>
                <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">Where on Earth do you come alive?</h2>
              </div>
              <p className="text-[15px] leading-relaxed text-scroll-bone-dim md:col-span-5 md:col-start-8">
                My Map draws the planetary lines of your birth moment across the globe and shows how close each city sits to them, so you can explore places through the lens of your chart.
              </p>
            </div>
            <div className="mt-14"><MediaSlot slot="scroll.map" sizes="(min-width:1280px) 1200px, 100vw" /></div>
          </div>
        </section>

        {/* 7 ── JOURNALING ─────────────────────────────────────── */}
        <section className="border-t border-scroll-border/60 bg-scroll-black px-5 py-28 md:px-8 md:py-36">
          <div className="mx-auto grid max-w-7xl items-center gap-16 md:grid-cols-2">
            <MediaSlot slot="scroll.journal" sizes="(min-width:768px) 50vw, 100vw" />
            <div>
              <p className="eyebrow text-scroll-gold/80">Journaling &amp; transformation</p>
              <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">Small honest pages become a different life.</h2>
              <ul className="mt-10 space-y-6 text-[15px] leading-relaxed text-scroll-bone-dim">
                <li><span className="font-display text-xl text-scroll-bone">Morning, afternoon and evening check-ins</span><br />Name your energy, set an intention, and close each day with reflection.</li>
                <li><span className="font-display text-xl text-scroll-bone">Streaks and a calendar of your practice</span><br />See your consistency grow, one day at a time.</li>
                <li><span className="font-display text-xl text-scroll-bone">Private by design</span><br />Your journal entries are yours. They are never shared or published.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* 8 ── MEMBERSHIP ─────────────────────────────────────── */}
        <section id="membership" className="scroll-mt-20 px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto max-w-5xl text-center">
            <p className="eyebrow text-scroll-gold/80">Membership</p>
            <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">Begin free. Go deeper when you’re ready.</h2>
          </div>
          <div className="mx-auto mt-16 grid max-w-5xl border border-scroll-border md:grid-cols-2">
            <div className="p-8 md:p-12">
              <p className="eyebrow text-scroll-bone-dim">Complete Scroll Alignment</p>
              <p className="mt-4 font-display text-6xl">{price('SA-READING')}</p>
              <p className="mt-1 text-[13px] text-scroll-bone-dim">one time · who you are</p>
              <ul className="mt-8 space-y-3 text-[14px] text-scroll-bone-dim">
                <li>Your complete 18-section birth-code reading</li>
                <li>Strength, shadow, money, relationship and body patterns</li>
                <li>Personal routines and a 30-day alignment plan</li>
              </ul>
              <Link href="/onboarding" className="btn-ghost mt-10 w-full">Get my reading</Link>
            </div>
            <div className="border-t border-scroll-border bg-scroll-charcoal/60 p-8 md:border-l md:border-t-0 md:p-12">
              <p className="eyebrow text-scroll-gold">Scroll Membership</p>
              <p className="mt-4 font-display text-6xl">{price('SA-MEMBER-ANNUAL')}</p>
              <p className="mt-1 text-[13px] text-scroll-bone-dim">per year · how you practice it</p>
              <ul className="mt-8 space-y-3 text-[14px] text-scroll-bone-dim">
                <li>Your personalized Daily Alignment, every day</li>
                <li>Journal, rituals and My Sky, a star for every day you show up</li>
                <li>My Map astrocartography</li>
                <li>The full 18-section reading is a separate, one-time purchase</li>
              </ul>
              <Link href="/onboarding" className="btn-gold mt-10 w-full">Become a member</Link>
            </div>
          </div>
          <p className="mx-auto mt-6 max-w-5xl text-center text-[12px] leading-relaxed text-scroll-bone-dim/80">
            Membership renews automatically each year at the then-current price until you cancel. Cancel any time from your account; access continues to the end of the paid year. Taxes may apply. See <Link href="/legal/subscriptions" className="underline underline-offset-2">subscription terms</Link>.
          </p>
        </section>

        {/* 9 ── BRAINZ PARTNERSHIP ────────────────────────────── */}
        <section className="brainz-scope bg-brainz-espresso px-5 py-28 text-brainz-bone md:px-8 md:py-36">
          <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-12">
            <div className="md:col-span-5">
              <MediaSlot slot="brainz.partnership" tone="brainz" sizes="(min-width:768px) 40vw, 100vw" />
            </div>
            <div className="md:col-span-6 md:col-start-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">A Scroll Alignment creative partnership</p>
              <h2 className="mt-6 font-brainz text-6xl leading-none md:text-8xl">Meet Brainz.</h2>
              <p className="mt-8 max-w-lg text-[16px] leading-relaxed text-brainz-sand">
                An extraterrestrial perspective on the human experience. Explore consciousness, spirituality and the beautiful absurdity of life on Earth through the eyes of our creative partner.
              </p>
              <Link href="/brainz" className="btn-brainz mt-10">Explore Beyond the Brainz</Link>
            </div>
          </div>
        </section>

        {/* 10 ── COLLABORATIVE PRODUCT ────────────────────────── */}
        <section className="px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto grid max-w-7xl items-center gap-16 md:grid-cols-2">
            <div className="order-2 md:order-1">
              <p className="eyebrow text-scroll-gold/80">Brainz × Scroll Alignment</p>
              <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">Brainz 365<span className="block text-2xl italic text-scroll-bone-dim md:text-3xl">The Scroll Alignment Journal</span></h2>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-scroll-bone-dim">
                365 days of remembering who you are. A guided annual journal in four phases: Awakening, Alignment, Mastery and Transcendence.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link href="/brainz365" className="btn-gold">Discover the journal</Link>
                <Link href="/brainz365#waitlist" className="btn-ghost">Join the early-access list</Link>
              </div>
            </div>
            <div className="order-1 md:order-2"><MediaSlot slot="brainz365.cover" sizes="(min-width:768px) 50vw, 100vw" /></div>
          </div>
        </section>

        {/* 11 ── SHOP PREVIEW ─────────────────────────────────── */}
        <section className="border-t border-scroll-border/60 bg-scroll-black px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="eyebrow text-scroll-gold/80">Shop</p>
                <h2 className="mt-4 font-display text-4xl font-light md:text-5xl">From both houses</h2>
              </div>
              <Link href="/shop" className="text-[13px] tracking-wide text-scroll-bone-dim underline-offset-4 hover:text-scroll-bone hover:underline">View the shop →</Link>
            </div>
            <div className="mt-12 grid gap-px bg-scroll-border md:grid-cols-3">
              {[
                { t: 'Birth-code reading', p: price('SA-READING'), s: 'Available now', h: '/shop/product/birth-code-reading' },
                { t: 'Scroll Alignment membership', p: `${price('SA-MEMBER-ANNUAL')} / year`, s: 'Available now', h: '/shop/product/scroll-alignment-membership' },
                { t: 'Brainz 365 journal', p: `From ${price('B365-DIGITAL')}`, s: 'Join the waitlist', h: '/brainz365' },
              ].map(i => (
                <Link key={i.t} href={i.h} className="group bg-scroll-black p-8 transition-colors hover:bg-scroll-charcoal">
                  <p className="eyebrow text-scroll-bone-dim/70">{i.s}</p>
                  <p className="mt-6 font-display text-3xl group-hover:text-scroll-gold">{i.t}</p>
                  <p className="mt-2 text-[14px] text-scroll-bone-dim">{i.p}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 12 ── COMMUNITY ────────────────────────────────────── */}
        <section id="community" className="relative overflow-hidden px-5 py-28 md:px-8 md:py-40">
          <div className="celestial-ring left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2" />
          <div className="relative mx-auto max-w-2xl text-center">
            <p className="eyebrow text-scroll-gold/80">Community</p>
            <h2 className="mt-6 font-display text-4xl font-light leading-tight md:text-6xl">Be here when it opens.</h2>
            <p className="mx-auto mt-6 max-w-lg text-[15px] leading-relaxed text-scroll-bone-dim">
              Our public launch is planned for January 1, 2027. Join the list for launch news, early access and the first Brainz 365 previews.
            </p>
          </div>
          <div className="relative mx-auto mt-12 max-w-xl text-left">
            <WaitlistForm list="scroll" cta="Join the list" promise="We’ll email you about the launch and early access." />
          </div>
        </section>
      </main>

      {/* 13 ── FOOTER ─────────────────────────────────────────── */}
      <SiteFooter variant="scroll" />
    </div>
  )
}
