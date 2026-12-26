// "Start from a wish": which well-known cities sit closest to the lines the
// tradition ties to what someone wants. Distances use the same geometry as
// the city check. Nothing here is a prediction.
import cities from './wish-cities.json'
import { lineDistances } from './geometry'
import type { AngleName, BodyPosition, LineDistance, Place } from './types'

export const WISHES: { angle: AngleName; label: string }[] = [
  { angle: 'MC', label: 'Be seen' },
  { angle: 'IC', label: 'Put down roots' },
  { angle: 'ASC', label: 'Start over' },
  { angle: 'DSC', label: 'Find my people' },
]

export interface WishPlace { place: Place; lines: Record<AngleName, LineDistance> }

/** The nearest line of each kind for every listed city. */
export function scoreCities(positions: BodyPosition[], gastHours: number): WishPlace[] {
  return (cities as Place[]).map(place => {
    const lines = {} as Record<AngleName, LineDistance>
    for (const d of lineDistances(place.lat, place.lon, positions, gastHours)) {
      if (!lines[d.angle] || d.km < lines[d.angle].km) lines[d.angle] = d
    }
    return { place, lines }
  })
}

export const closestFor = (scored: WishPlace[], angle: AngleName, count = 5): WishPlace[] =>
  [...scored].sort((a, b) => a.lines[angle].km - b.lines[angle].km).slice(0, count)
