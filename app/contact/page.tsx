import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import ContactForm from './ContactForm'

export const metadata: Metadata = { title: 'Contact', description: 'Write to Scroll Alignment about your account, a payment, a partnership or anything else.' }

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-scroll-ink text-scroll-bone">
      <SiteHeader />
      <main id="main" className="mx-auto max-w-2xl px-5 pb-24 pt-32 md:px-8 md:pt-44">
        <h1 className="font-display text-5xl font-light">Write to us</h1>
        <p className="mt-5 max-w-prose text-scroll-bone-dim">Ask about your account, a payment or working together. We reply by email.</p>
        <ContactForm />
      </main>
      <SiteFooter />
    </div>
  )
}
