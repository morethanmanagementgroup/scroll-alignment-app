// Public site address and email sender, in one place.
// Override in Vercel with NEXT_PUBLIC_APP_URL and EMAIL_FROM if they ever change.

export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://scrollalignment.com').replace(/\/$/, '')

// The domain is verified in Resend, so mail can go to any member, not just the account owner.
export const EMAIL_FROM = process.env.EMAIL_FROM || 'Scroll Alignment <daily@scrollalignment.com>'
