import type { Metadata } from 'next'
import Center from '@/components/center/Center'

export const metadata: Metadata = { title: 'Command center', robots: { index: false, follow: false } }

// The page itself holds no data. Every number comes from /api/admin/center/*,
// which answers only the owner's login.
export default function CommandCenterPage() {
  return <Center />
}
