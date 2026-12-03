'use client'
import { useEffect, useState } from 'react'

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

export default function Countdown({ to, tone = 'scroll', label }: { to: string; tone?: 'scroll' | 'brainz'; label?: string }) {
  const target = new Date(to).getTime()
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (now !== null && now >= target) return null
  const p = parts(now === null ? 0 : target - now)
  const b = tone === 'brainz'
  const cells: [string, number][] = [['Days', p.d], ['Hours', p.h], ['Min', p.m], ['Sec', p.s]]
  return (
    <div aria-label={label ?? 'Countdown to launch'}>
      {label && <p className={b ? 'font-mono text-[11px] uppercase tracking-[0.2em] text-brainz-sand mb-3' : 'eyebrow text-scroll-gold/80 mb-3'}>{label}</p>}
      <div className="flex gap-6" aria-live="off">
        {cells.map(([k, v]) => (
          <div key={k} className="text-center min-w-[3.2rem]">
            <div className={b ? 'font-mono text-3xl md:text-4xl text-brainz-bone tabular-nums' : 'font-serif text-4xl md:text-5xl text-scroll-bone tabular-nums'}>
              {now === null ? '—' : String(v).padStart(2, '0')}
            </div>
            <div className={b ? 'font-mono text-[10px] uppercase tracking-[0.2em] text-brainz-sand/70 mt-1' : 'text-[10px] uppercase tracking-[0.25em] text-scroll-bone-dim/70 mt-1'}>{k}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
