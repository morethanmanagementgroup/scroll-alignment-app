'use client'
// Live display prices for client components. Starts from the code defaults
// (lib/commerce/pricing.ts) and then applies Admin → Products overrides from
// /api/store/catalog, so every on-screen price matches what checkout charges.
import { useEffect, useState } from 'react'
import { DEFAULT_PRODUCTS, formatPrice } from './catalog'

const defaults = (): Record<string, number> => Object.fromEntries(DEFAULT_PRODUCTS.map(p => [p.sku, p.priceCents]))

export function usePrices() {
  const [cents, setCents] = useState<Record<string, number>>(defaults)
  useEffect(() => {
    let cancelled = false
    fetch('/api/store/catalog')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (cancelled || !d?.products) return
        setCents(prev => ({ ...prev, ...Object.fromEntries(d.products.map((p: { sku: string; priceCents: number }) => [p.sku, p.priceCents])) }))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  return {
    cents: (sku: string) => cents[sku] ?? 0,
    price: (sku: string) => formatPrice(cents[sku] ?? 0),
  }
}
