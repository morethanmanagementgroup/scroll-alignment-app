'use client'
// Browser cart: holds SKUs and quantities only. Prices are always
// recalculated on the server at checkout.
import { useEffect, useState } from 'react'

export interface CartLine { sku: string; qty: number }
const KEY = 'sa_cart_v1'
const EVENT = 'sa-cart-change'

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY)
    const v = raw ? JSON.parse(raw) : []
    return Array.isArray(v) ? v.filter(l => l && typeof l.sku === 'string' && l.qty > 0) : []
  } catch {
    return []
  }
}
function write(lines: CartLine[]) {
  try { localStorage.setItem(KEY, JSON.stringify(lines)) } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVENT))
}

export const cart = {
  add(sku: string, qty = 1) {
    const lines = read()
    const l = lines.find(x => x.sku === sku)
    if (l) l.qty = Math.min(10, l.qty + qty)
    else lines.push({ sku, qty })
    write(lines)
  },
  set(sku: string, qty: number) {
    write(read().map(l => (l.sku === sku ? { ...l, qty: Math.max(0, Math.min(10, qty)) } : l)).filter(l => l.qty > 0))
  },
  remove(sku: string) { write(read().filter(l => l.sku !== sku)) },
  clear() { write([]) },
}

export function useCart(): CartLine[] {
  const [lines, setLines] = useState<CartLine[]>([])
  useEffect(() => {
    const sync = () => setLines(read())
    sync()
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync) }
  }, [])
  return lines
}
