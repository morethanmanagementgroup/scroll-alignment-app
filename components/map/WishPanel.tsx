'use client'
import { useMemo } from 'react'
import { ANGLE_INFO, influenceBand, PLANET_INFO } from '@/lib/astro/explanations'
import { closestFor, scoreCities, WISHES } from '@/lib/astro/wishes'
import type { AngleName, NatalMapResult, Place, PlanetName } from '@/lib/astro/types'

export default function WishPanel({ data, wish, onWish, chosen, onChoose, saved, onSave, fmt }: {
  data: NatalMapResult
  wish: AngleName | null
  onWish: (a: AngleName | null) => void
  chosen: number | undefined
  onChoose: (p: Place, body: PlanetName, angle: AngleName) => void
  saved: Place[]
  onSave: (p: Place) => void
  fmt: (km: number) => string
}) {
  // Half a second of work, so it waits for the first wish.
  const asked = wish !== null
  const scored = useMemo(() => (asked ? scoreCities(data.positions, data.gastHours) : []), [data, asked])
  const top = wish ? closestFor(scored, wish) : []
  return (
    <section className="mb-8">
      <h2 className="m-h3 mb-3">What are you hoping for?</h2>
      <div className="flex flex-wrap gap-2.5">
        {WISHES.map(w => <button key={w.angle} className="m-btn" aria-pressed={wish === w.angle} onClick={() => onWish(wish === w.angle ? null : w.angle)}>{w.label}</button>)}
      </div>
      {wish && (
        <div aria-live="polite">
          <p className="m-soft mb-3 mt-5 max-w-[70ch]">
            The lines on your map are now the ones traditionally tied to {ANGLE_INFO[wish].meaning}. Of 88 well-known cities, these sit closest to yours.
          </p>
          <ul>
            {top.map(({ place, lines }) => {
              const l = lines[wish], info = PLANET_INFO[l.body]
              return (
                <li key={place.id} className="grid grid-cols-1 items-center gap-3 border-t border-scroll-border py-4 md:grid-cols-[minmax(0,1fr)_auto]">
                  <div>
                    <p className="text-[17px]"><b className="font-semibold">{place.name}</b>, {place.countryName}</p>
                    <p className="m-soft text-[15px]">{l.body} line, {fmt(l.km)} away, {influenceBand(l.km).label.toLowerCase()}. At its best it brings {info.gift}. Watch for {info.watch}.</p>
                  </div>
                  <div className="flex gap-2.5">
                    <button className="m-btn" aria-pressed={chosen === place.id} onClick={() => onChoose(place, l.body, l.angle)}>Show on map</button>
                    <button className="m-btn" aria-pressed={saved.some(s => s.id === place.id)} onClick={() => onSave(place)}>{saved.some(s => s.id === place.id) ? 'Saved' : 'Save'}</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
