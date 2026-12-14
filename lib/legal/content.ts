// ============================================================
// Policy page DRAFTS. Every page shows a "draft pending legal review"
// notice until LEGAL_REVIEWED=true is set. Items in [brackets] need
// founder or counsel input before launch.
// ============================================================

export interface LegalDoc {
  slug: string
  title: string
  summary: string
  sections: { h: string; p: (string | string[])[] }[]
}

const ENTITY = process.env.NEXT_PUBLIC_LEGAL_ENTITY || '[Legal entity name]'
const CONTACT = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '[support email]'
const UPDATED = 'December 3, 2026'

export const LEGAL_UPDATED = UPDATED

export const LEGAL_DOCS: LegalDoc[] = [
  {
    slug: 'terms',
    title: 'Terms of Service',
    summary: 'The agreement between you and us when you use Scroll Alignment and Beyond the Brainz.',
    sections: [
      { h: 'Who we are', p: [`Scroll Alignment and Beyond the Brainz are operated by ${ENTITY} (“we”, “us”). These terms apply to scrollalignment.com, its apps, emails, and any product you buy from us.`] },
      { h: 'Your account', p: ['You must be at least 18, or the age of majority where you live, to create an account or buy. Keep your login secure; you are responsible for activity under your account. Tell us promptly if you think it has been compromised.'] },
      { h: 'What we provide', p: ['Scroll Alignment provides spiritual, reflective and personal-development content, including birth-code readings, a Daily Alignment, journaling tools and astrocartography. Beyond the Brainz provides creative and entertainment content. Some content is generated with the help of artificial intelligence and may contain errors.', 'Our content is for reflection and personal growth only. It is not medical, psychological, financial, legal or other professional advice. See our Spiritual Wellness Disclaimer.'] },
      { h: 'Purchases and subscriptions', p: ['Prices are shown at checkout in US dollars. Payments are processed by Stripe. Memberships renew automatically as described in our Subscription Terms. Refunds are handled under our Refund Policy, Digital Product Policy and Shipping & Returns Policy.'] },
      { h: 'Acceptable use', p: [['Do not misuse the service, attempt to access other people’s data, scrape or resell our content, or interfere with the site’s security or operation.', 'Do not upload unlawful, infringing or abusive material.']] },
      { h: 'Intellectual property', p: ['All content, characters (including Brainz), artwork, text, journals and software are owned by us or our licensors. Your purchase gives you a personal, non-transferable licence to use the product for yourself. You may not reproduce, distribute or commercially exploit it without written permission.', 'Your private journal entries remain yours.'] },
      { h: 'Changes and termination', p: ['We may update the service and these terms. If changes are material we will notify you by email or in the app before they take effect. You may stop using the service at any time. We may suspend accounts that breach these terms.'] },
      { h: 'Disclaimers and limitation of liability', p: ['[To be completed by counsel: warranty disclaimer, limitation of liability, indemnity, governing law, dispute resolution and venue.]'] },
      { h: 'Contact', p: [`Questions: ${CONTACT}.`] },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    summary: 'What we collect, why, and the choices you have.',
    sections: [
      { h: 'Information we collect', p: [[
        'Account information: name, email and password (managed by our authentication provider, Supabase).',
        'Spiritual profile: birth date, birth time and place you choose to provide, focus areas and intentions.',
        'Private journal entries and check-ins.',
        'Purchases: order details and billing records. Card details are handled by Stripe; we never see or store full card numbers.',
        'Waitlist and email preferences, including whether you agreed to marketing emails.',
        'Basic technical and campaign data, such as the page and campaign that brought you to the site.',
      ]] },
      { h: 'How we use it', p: [['To create your readings, Daily Alignment and map.', 'To process orders, memberships and refunds.', 'To send the emails you asked for, and marketing only if you opted in.', 'To keep the service secure and improve it.']] },
      { h: 'AI processing', p: ['Some readings are generated using an AI provider (Anthropic). We send only the profile details needed to write your reading. [Confirm the provider’s data-retention terms before launch.]'] },
      { h: 'Your private information', p: ['Journal entries, birth information and spiritual profiles are private to your account. They are not published, sold or shared for advertising. Access is restricted by database security rules and limited staff access for support.'] },
      { h: 'Service providers', p: [['Supabase (database and authentication)', 'Stripe (payments)', 'Resend (email delivery)', 'Vercel (hosting)', 'Anthropic (AI-generated readings)', '[Any fulfilment or print partner, once chosen]']] },
      { h: 'Your choices and rights', p: ['You can update your profile, turn off emails, or unsubscribe using the link in any email. You can delete your account yourself from your Account page; this cancels any active membership and removes your profile, readings, journal and map data. You can also ask us to access, correct, export or delete your data by contacting us. Depending on where you live (for example California or the EU/UK) you may have additional rights. [Counsel to confirm applicable regimes.]'] },
      { h: 'Retention', p: ['We keep your data while your account is active and as needed for legal, tax and accounting obligations. When you delete your account, order and payment records are kept, detached from your profile, for tax and accounting purposes. [Set retention periods.]'] },
      { h: 'Children', p: ['Our services are not directed to children under 13 and accounts are for adults.'] },
      { h: 'Contact', p: [`Privacy questions: ${CONTACT}.`] },
    ],
  },
  {
    slug: 'subscriptions',
    title: 'Subscription Terms',
    summary: 'How Scroll Alignment membership billing, renewal and cancellation work.',
    sections: [
      { h: 'Annual membership', p: ['Scroll Alignment membership is billed once a year. Your membership renews automatically at the end of each year at the then-current price, charged to your payment method on file, until you cancel.'] },
      { h: 'Bundles', p: ['If membership is included in a bundle, the first year is included in the bundle price. It then renews at the standard annual membership price unless you cancel before the renewal date.'] },
      { h: 'Price changes', p: ['If the membership price changes, we will email you before your next renewal at the new price.'] },
      { h: 'Renewal reminders', p: ['[Confirm: we will email a reminder before each annual renewal. Some US states require this.]'] },
      { h: 'Cancelling', p: ['Cancel any time from your account under Manage billing & subscription. Cancelling stops future renewals; you keep access until the end of the year you have paid for.'] },
      { h: 'Failed payments', p: ['If a renewal payment fails, we will retry and notify you. If payment is not completed, membership access ends.'] },
      { h: 'Refunds', p: ['See our Refund Policy.'] },
    ],
  },
  {
    slug: 'refunds',
    title: 'Refund Policy',
    summary: 'When and how refunds are given.',
    sections: [
      { h: 'Readings and digital products', p: ['Because readings and digital products are delivered immediately, they are generally non-refundable once accessed, except where required by law or where something went wrong on our side. [Founder to confirm policy.]'] },
      { h: 'Memberships', p: ['[Founder to decide: e.g. full refund within 14 days of the first annual charge or of a renewal if the membership has not been substantially used.]'] },
      { h: 'Physical products', p: ['See our Shipping & Returns Policy.'] },
      { h: 'Effect of a refund', p: ['When a purchase is refunded, access to the related digital product or membership ends.'] },
      { h: 'How to ask', p: [`Email ${CONTACT} with your order email and date.`] },
    ],
  },
  {
    slug: 'digital-products',
    title: 'Digital Product Policy',
    summary: 'Access and licence terms for digital journals, readings and media.',
    sections: [
      { h: 'Delivery', p: ['Digital products are delivered to your Scroll Alignment account, normally within minutes of payment.'] },
      { h: 'Licence', p: ['You receive a personal, non-transferable licence. Sharing, reselling or redistributing digital products is not permitted.'] },
      { h: 'Availability', p: ['We aim to keep purchased digital products available in your account for as long as the service operates. [Founder to confirm any download or offline format.]'] },
      { h: 'Linked media', p: ['Some products link to online meditations or videos, including by QR code in printed journals. These links require internet access and may be updated over time.'] },
    ],
  },
  {
    slug: 'shipping-returns',
    title: 'Shipping & Returns',
    summary: 'Shipping regions, costs, delivery and returns for physical products.',
    sections: [
      { h: 'Where we ship', p: ['[Founder to confirm shipping regions. The store is currently set up for United States addresses.]'] },
      { h: 'Costs and timing', p: ['Shipping costs and any taxes are shown at checkout before you pay. [Add processing and delivery times once a fulfilment partner is chosen.]'] },
      { h: 'Tracking', p: ['When your order ships, tracking appears in your account under Orders.'] },
      { h: 'Returns', p: ['[Founder to decide the return window and condition requirements, e.g. unused items within 30 days of delivery.] Damaged or misprinted items will be replaced or refunded.'] },
    ],
  },
  {
    slug: 'preorders',
    title: 'Preorder Policy',
    summary: 'How preorders are charged, shipped and cancelled.',
    sections: [
      { h: 'What a preorder is', p: ['A preorder lets you buy a product before it is ready to ship. Preorder items are clearly labelled with an expected ship window.'] },
      { h: 'Payment', p: ['[Founder to confirm: payment is taken at the time of order.]'] },
      { h: 'Delays', p: ['If the expected ship date changes, we will email you. You may cancel for a full refund any time before your item ships.'] },
      { h: 'Mixed orders', p: ['If your order includes items available now and preorder items, available items may ship separately.'] },
    ],
  },
  {
    slug: 'disclaimer',
    title: 'Spiritual Wellness Disclaimer',
    summary: 'What our content is, and what it is not.',
    sections: [
      { h: 'For reflection, not treatment', p: ['Scroll Alignment, Beyond the Brainz and Brainz 365 offer spiritual, reflective and personal-development content: numerology, Chinese astrology, astrocartography, journaling prompts, affirmations, breathing practices and guided meditations.', 'This content is not medical, psychological, psychiatric, financial or legal advice, diagnosis or treatment, and it does not replace care from a qualified professional.'] },
      { h: 'Breathing and meditation', p: ['Breathing and meditation practices are gentle and optional. Stop if you feel unwell, and check with a doctor if you have a medical condition, are pregnant, or have concerns. Never practise while driving or operating machinery.'] },
      { h: 'Your choices', p: ['Readings describe tendencies and invitations for reflection, not certainties. Decisions you make remain your own.'] },
      { h: 'If you are struggling', p: ['If you are in crisis or thinking about harming yourself, contact local emergency services or, in the US, call or text 988 (Suicide & Crisis Lifeline).'] },
    ],
  },
]
