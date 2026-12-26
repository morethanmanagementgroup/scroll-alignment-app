// What came in, how it was paid, and the latest payments.
import { moneySummary, toPayments } from '@/lib/center/metrics'
import { isTestMode, loadEverything, ownerRoute } from '@/lib/center/server'

export const dynamic = 'force-dynamic'
const PERIODS: Record<string, number> = { '7': 7, '30': 30, '90': 90, all: 100000 }

export const GET = ownerRoute(async req => {
  const days = PERIODS[req.nextUrl.searchParams.get('period') ?? ''] ?? 30
  const since = Math.max(0, Date.now() - days * 86400_000)
  const { orders, people } = await loadEverything()
  const list = toPayments(orders, people)
  return { test: isTestMode(), summary: moneySummary(orders, since), payments: list.slice(0, 200), total: list.length }
})
