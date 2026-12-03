'use client'
import { useEffect } from 'react'

const KEY = 'sa_attribution'
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref']

/** First-touch campaign attribution (e.g. traffic from Beyond the Brainz socials). */
export default function AttributionCapture() {
  useEffect(() => {
    try {
      const url = new URL(window.location.href)
      const found: Record<string, string> = {}
      for (const p of PARAMS) {
        const v = url.searchParams.get(p)
        if (v) found[p] = v.slice(0, 120)
      }
      if (Object.keys(found).length === 0) return
      if (localStorage.getItem(KEY)) return // keep first touch
      localStorage.setItem(KEY, JSON.stringify({ ...found, landing: url.pathname, at: new Date().toISOString() }))
    } catch {
      /* storage unavailable */
    }
  }, [])
  return null
}

export function readAttribution(): Record<string, string> | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
