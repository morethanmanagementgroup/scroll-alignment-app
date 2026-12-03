'use client'
import { track } from '@vercel/analytics'
import { useState } from 'react'
import Link from 'next/link'
import { cart } from '@/lib/commerce/cart'

export default function AddToCart({ sku, label = 'Add to cart', tone = 'scroll', testMode }: { sku: string; label?: string; tone?: 'scroll' | 'brainz'; testMode?: boolean }) {
  const [added, setAdded] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className={tone === 'brainz' ? 'btn-brainz' : 'btn-gold'}
        onClick={() => { cart.add(sku); setAdded(true); track('add_to_cart', { sku }) }}
      >
        {added ? 'Added' : label}{testMode ? ' (test mode)' : ''}
      </button>
      {added && <Link href="/cart" className="text-[12px] underline underline-offset-2 opacity-80">View cart →</Link>}
    </div>
  )
}
