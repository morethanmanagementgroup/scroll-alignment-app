import type { Metadata } from 'next'
import Link from 'next/link'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import MediaSlot from '@/components/media/MediaSlot'
import WaitlistForm from '@/components/site/WaitlistForm'
import ContentFeed from '@/components/brainz/ContentFeed'
import { getPublishedContent } from '@/lib/content/server'
import { TRANSMISSION_CATEGORIES } from '@/lib/content/types'
import { SOCIAL_LINKS } from '@/lib/launch/config'
import { getCatalog } from '@/lib/commerce/server'
import { formatPrice } from '@/lib/commerce/catalog'

export const revalidate = 120

export const metadata: Metadata = {
  title: { absolute: 'Beyond the Brainz — Beyond the Human Experience.' },
  description: 'An outsider’s perspective on consciousness, spirituality and the beautiful absurdity of being human. In partnership with Scroll Alignment.',
  openGraph: { title: 'Beyond the Brainz — Beyond the Human Experience.', description: 'An outsider’s perspective on consciousness, spirituality and the beautiful absurdity of being human.' },
}

const RHYTHM = [
  ['Dawn', 'Before You Start Your Day', 'A short grounding note to read before the phone, the inbox and the noise.'],
  ['Morning', 'Morning transmission', 'One idea from Brainz to carry into the day.'],
  ['Morning', 'Breath & intention', 'A gentle breathing practice and a single intention.'],
  ['Midday', 'Cosmic memes & observations', 'Field notes on the strange, funny and beautiful habits of humans.'],
  ['Evening', 'Evening reflection', 'A question to close the day honestly.'],
]

export default async function BrainzPage() {
  const catalog = await getCatalog()
  const sku = (id: string) => catalog.find(p => p.sku === id)!
  const digital = sku('B365-DIGITAL'), physical = sku('B365-PHYSICAL'), reading = sku('SA-READING'), member = sku('SA-MEMBER-ANNUAL')
  const [transmissions, diaries, studios] = await Promise.all([
    getPublishedContent({ brand: 'brainz', categories: TRANSMISSION_CATEGORIES, limit: 6 }),
    getPublishedContent({ brand: 'brainz', categories: ['earth_diaries'], limit: 6 }),
    getPublishedContent({ brand: 'brainz', categories: ['brainz_studios', 'guided_meditation'], limit: 4 }),
  ])

  return (
    <div className="brainz-scope min-h-screen bg-brainz-void text-brainz-bone">
      <SiteHeader variant="brainz" />
      <main id="main">
        {/* HERO */}
        <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden">
          {/* On phones the art starts below the header so Brainz's face isn't under the menu. */}
          <div className="absolute inset-x-0 bottom-0 top-14 -z-10 md:landscape:top-0">
            <MediaSlot slot="brainz.hero" tone="brainz" fill priority />
            {/* Legibility scrims: Brainz stays visible top/right, type sits bottom-left */}
            <div className="absolute inset-0 bg-gradient-to-t from-brainz-void from-30% via-brainz-void/60 via-50% to-transparent to-70% md:from-brainz-void md:from-0% md:via-brainz-void/70 md:via-50% md:to-brainz-void/10 md:to-100%" />
            <div className="absolute inset-0 hidden bg-gradient-to-r from-brainz-void/85 via-brainz-void/40 to-transparent md:block" />
            <div className="absolute inset-0 grain opacity-50" aria-hidden />
          </div>
          <div className="mx-auto w-full max-w-7xl px-5 pb-14 pt-[46svh] md:px-8 md:pb-24 md:pt-40">
            <p className="reveal font-mono text-[11px] uppercase tracking-[0.26em] text-brainz-bone/85">In partnership with Scroll Alignment</p>
            <h1 className="reveal mt-6 max-w-5xl font-brainz text-[2.7rem] leading-[0.95] sm:text-7xl md:text-8xl lg:text-[6.75rem]">
              Beyond the <em className="text-brainz-bone/85">Human Experience.</em>
            </h1>
            <p className="reveal mt-8 max-w-lg text-[16px] leading-relaxed text-brainz-bone/85 md:text-lg" style={{ animationDelay: '120ms' }}>
              An outsider’s perspective on consciousness, spirituality and the beautiful absurdity of being human.
            </p>
            <div className="reveal mt-10 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '220ms' }}>
              <Link href="#meet" className="btn-brainz">Enter Brainz’s universe</Link>
              <Link href="/onboarding?utm_source=brainz&utm_medium=site&utm_campaign=hero" className="btn-brainz-ghost">Discover your Scroll</Link>
            </div>
          </div>
        </section>

        {/* MEET BRAINZ */}
        <section id="meet" className="scroll-mt-20 px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto grid max-w-7xl gap-14 md:grid-cols-12">
            <div className="md:col-span-5"><MediaSlot slot="brainz.portrait" tone="brainz" priority sizes="(min-width:768px) 40vw, 100vw" /></div>
            <div className="md:col-span-6 md:col-start-7 md:pt-10">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">File 001 · Meet Brainz</p>
              <h2 className="mt-6 font-brainz text-5xl leading-[1.02] md:text-7xl">A visitor, taking notes on being human.</h2>
              <div className="mt-10 space-y-6 text-[16px] leading-relaxed text-brainz-sand">
                <p>Brainz is an extraterrestrial consciousness experiencing life on Earth.</p>
                <p>He watches humanity closely: our habits, our contradictions, our belief systems, the way we love, and the slow, stubborn way we grow.</p>
                <p>He is curious, intelligent, reflective and funny, and he is still evolving. His purpose is simple: to encourage people to question their conditioning, reconnect with themselves and live more consciously.</p>
              </div>
              <dl className="mt-12 grid grid-cols-2 gap-px bg-brainz-sand/15 font-mono text-[12px] sm:grid-cols-4">
                {['Curious', 'Reflective', 'Humorous', 'Evolving'].map(t => (
                  <div key={t} className="bg-brainz-void px-4 py-5 uppercase tracking-[0.18em] text-brainz-bone">{t}</div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* DAILY TRANSMISSIONS */}
        <section id="transmissions" className="scroll-mt-20 border-t border-brainz-sand/10 bg-brainz-charcoal px-5 py-28 md:px-8 md:py-36">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="md:col-span-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Daily transmissions</p>
                <h2 className="mt-6 font-brainz text-5xl leading-none md:text-7xl">A day, as seen from very far away.</h2>
              </div>
              <ol className="md:col-span-6 md:col-start-7">
                {RHYTHM.map(([time, t, d]) => (
                  <li key={t} className="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-brainz-sand/10 py-5">
                    <span className="pt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-brainz-sapphire">{time}</span>
                    <span>
                      <span className="block font-brainz text-2xl">{t}</span>
                      <span className="mt-1 block text-[14px] text-brainz-sand">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-20">
              {transmissions.length > 0 ? (
                <ContentFeed items={transmissions} />
              ) : (
                <div className="border border-dashed border-brainz-sand/20 px-6 py-14 text-center">
                  <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Signal incoming</p>
                  <p className="mx-auto mt-4 max-w-md font-brainz text-3xl">The first transmissions arrive soon.</p>
                  <div className="mx-auto mt-8 max-w-md text-left">
                    <WaitlistForm list="brainz" tone="brainz" compact cta="Notify me" promise="We’ll email you when Brainz begins transmitting." />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* EARTH DIARIES */}
        <section id="earth-diaries" className="scroll-mt-20 px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Earth Diaries</p>
                <h2 className="mt-6 max-w-3xl font-brainz text-5xl leading-none md:text-7xl">Field notes from a planet that never stops surprising him.</h2>
              </div>
            </div>
            <div className="mt-16">
              {diaries.length > 0 ? (
                <ContentFeed items={diaries} layout="editorial" />
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-12">
                    <div className="md:col-span-4"><MediaSlot slot="brainz.diaries.1" tone="brainz" sizes="(min-width:768px) 33vw, 100vw" /></div>
                    <div className="md:col-span-8 md:mt-24"><MediaSlot slot="brainz.diaries.2" tone="brainz" sizes="(min-width:768px) 66vw, 100vw" /></div>
                  </div>
                  <p className="mt-8 font-mono text-[12px] text-brainz-sand/80">The first entries are being prepared. Stories, photographs and films will appear here as they’re released.</p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* BRAINZ STUDIOS */}
        <section id="studios" className="scroll-mt-20 border-y border-brainz-sand/10 bg-black px-5 py-28 md:px-8 md:py-36">
          <div className="mx-auto max-w-7xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Brainz Studios</p>
            <h2 className="mt-6 max-w-3xl font-brainz text-5xl leading-none md:text-7xl">Short films, rituals and stories. <em className="text-brainz-sand">Now in production.</em></h2>
            <div className="mt-14">
              {studios.length > 0 ? <ContentFeed items={studios} /> : <MediaSlot slot="brainz.studios" tone="brainz" sizes="(min-width:1280px) 1200px, 100vw" />}
            </div>
            <ul className="mt-10 grid gap-px bg-brainz-sand/10 font-mono text-[12px] uppercase tracking-[0.16em] text-brainz-sand sm:grid-cols-3">
              {['Animated short films', 'Spiritual storytelling', 'Guided meditations', 'Morning & evening rituals', 'Character stories', 'Future episodes'].map(f => (
                <li key={f} className="bg-black px-5 py-5">{f}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* BRAINZ 365 */}
        <section className="px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto grid max-w-7xl items-center gap-16 md:grid-cols-2">
            <MediaSlot slot="brainz365.cover" tone="brainz" sizes="(min-width:768px) 50vw, 100vw" />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Brainz × Scroll Alignment</p>
              <h2 className="mt-6 font-brainz text-6xl leading-none md:text-8xl">Brainz 365</h2>
              <p className="mt-4 font-brainz text-2xl italic text-brainz-sand md:text-3xl">365 days of remembering who you are.</p>
              <p className="mt-8 max-w-md text-[15px] leading-relaxed text-brainz-sand">
                The Scroll Alignment Journal: a guided year in four phases, written in collaboration with Brainz.
              </p>
              <dl className="mt-8 grid max-w-md grid-cols-2 gap-px border border-brainz-sand/20 bg-brainz-sand/20 font-mono text-[12px] uppercase tracking-[0.14em]">
                <div className="bg-brainz-void p-4"><dt className="text-brainz-sand/80">Digital</dt><dd className="mt-2 text-xl text-brainz-bone">{formatPrice(digital.priceCents)}</dd></div>
                <div className="bg-brainz-void p-4"><dt className="text-brainz-sand/80">Printed</dt><dd className="mt-2 text-xl text-brainz-bone">{formatPrice(physical.priceCents)}{physical.status === 'coming_soon' && <span className="block text-[11px] text-brainz-sand">Coming soon</span>}</dd></div>
              </dl>
              <Link href="/brainz365" className="btn-brainz mt-10">Explore Brainz 365</Link>
            </div>
          </div>
        </section>

        {/* SCROLL ALIGNMENT */}
        <section id="scroll-alignment" className="scroll-mt-20 border-t border-brainz-sand/10 px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-2 md:items-center">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Home base</p>
              <h2 className="mt-6 font-brainz text-5xl leading-none md:text-7xl">Go deeper with Scroll Alignment.</h2>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-brainz-sand">
                Brainz lives inside Scroll Alignment. Start with your birth-code reading, then make it a daily practice with a Daily Alignment written for you, your journal and My Map.
              </p>
            </div>
            <div className="flex flex-col gap-4 md:items-start">
              <Link href="/onboarding?utm_source=brainz&utm_medium=site" className="btn-brainz">Start my reading · {formatPrice(reading.priceCents)}</Link>
              <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-brainz-sand/80">Or become a member for {formatPrice(member.priceCents)}/year. Cancel any time.</p>
              <Link href="/signin" className="font-mono text-[12px] uppercase tracking-[0.18em] text-brainz-bone underline underline-offset-4">Already a member? Sign in →</Link>
            </div>
          </div>
        </section>

        {/* MERCH */}
        <section className="border-t border-brainz-sand/10 bg-brainz-espresso px-5 py-24 md:px-8 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-2 md:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Merchandise</p>
              <h2 className="mt-6 font-brainz text-5xl leading-none md:text-7xl">The first collection is in development.</h2>
              <Link href="/shop/brainz" className="mt-8 inline-block font-mono text-[12px] uppercase tracking-[0.18em] text-brainz-bone underline underline-offset-4">Visit the Brainz shop →</Link>
            </div>
            <WaitlistForm list="brainz-merch" tone="brainz" compact cta="Get drop alerts" promise="We’ll email you when the first pieces are released." />
          </div>
        </section>

        {/* COMMUNITY */}
        <section id="community" className="scroll-mt-20 px-5 py-28 md:px-8 md:py-40">
          <div className="mx-auto max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-brainz-sand">Community</p>
            <h2 className="mt-6 font-brainz text-5xl leading-none md:text-7xl">Stay in contact.</h2>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-brainz-sand">Early access, product announcements and updates from Brainz, straight to your inbox.</p>
            {SOCIAL_LINKS.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-6 font-mono text-[12px] uppercase tracking-[0.18em]">
                {SOCIAL_LINKS.map(s => <li key={s.href}><a href={s.href} target="_blank" rel="noopener" className="text-brainz-bone underline underline-offset-4">{s.label}</a></li>)}
              </ul>
            )}
            <div className="mt-12"><WaitlistForm list="brainz" tone="brainz" cta="Join the community" promise="We’ll email you Brainz updates and early-access invitations." /></div>
          </div>
        </section>
      </main>
      <SiteFooter variant="brainz" />
    </div>
  )
}
