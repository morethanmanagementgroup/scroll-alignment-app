// Signed-in navigation, shared by the member app and the older page header.
import type { ServerEntitlement } from '../clientAuth'

export interface NavItem { href: string; label: string }

export const MEMBER_TABS: NavItem[] = [
  { href: '/dashboard', label: 'Today' },
  { href: '/sky', label: 'My sky' },
  { href: '/report', label: 'Reading' },
  { href: '/map', label: 'Map' },
]
export const MEMBER_MORE: NavItem[] = [
  { href: '/alignment', label: 'The 33-day alignment' },
  { href: '/two-scrolls', label: 'Two Scrolls' },
  { href: '/journal', label: 'Journal' },
  { href: '/routine', label: 'Rituals' },
  { href: '/settings', label: 'Settings' },
  { href: '/account', label: 'Account and billing' },
]
// One-time reading, no membership.
export const READING_TABS: NavItem[] = [
  { href: '/report', label: 'Reading' },
  { href: '/snapshot', label: 'Snapshot' },
  { href: '/unlock?need=membership', label: 'Become a member' },
]
export const READING_MORE: NavItem[] = [
  { href: '/settings', label: 'Settings' },
  { href: '/account', label: 'Account and billing' },
]
export const FREE_NAV: NavItem[] = [
  { href: '/snapshot', label: 'My Snapshot' },
  { href: '/unlock', label: 'Unlock my Scroll' },
  { href: '/account', label: 'Account and billing' },
]

export const navFor = (e: Pick<ServerEntitlement, 'hasMembership'>) =>
  e.hasMembership ? { tabs: MEMBER_TABS, more: MEMBER_MORE } : { tabs: READING_TABS, more: READING_MORE }
