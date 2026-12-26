import Stars from './Stars'
import { moonPhase, starPosition, type Days } from '@/lib/member/year'

export type Light = 'morning' | 'midday' | 'evening'
export const lightAt = (hour: number): Light => (hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'midday' : 'evening')

const SKY: Record<Light, [string, string, string]> = {
  morning: ['#0c1230', '#3a3350', '#c98b5a'],
  midday: ['#16305e', '#4a6a96', '#dcb67c'],
  evening: ['#04040b', '#0c0d22', '#2a2140'],
}

/** Tonight's moon, drawn to its real phase. */
function Moon({ x, y, r }: { x: number; y: number; r: number }) {
  const { fraction, waxing } = moonPhase(new Date())
  const rx = r * Math.abs(1 - 2 * fraction)
  // Lit half, then the terminator curving toward or away from it.
  const d = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${fraction > 0.5 ? 1 : 0} 0 ${-r}Z`
  return (
    <g transform={`translate(${x} ${y})${waxing ? '' : ' scale(-1 1)'}`}>
      <circle r={r * 2.6} fill="#f0ebe1" opacity={0.06} />
      <circle r={r} fill="#f0ebe1" opacity={0.09} />
      <path d={d} fill="#f0ebe1" />
    </g>
  )
}

export default function SkyScene({ light, days, start, length, today, dayIndex, born }: {
  light: Light; days: Days; start: string; length: number; today: string; dayIndex: number; born: boolean
}) {
  const [top, mid, low] = SKY[light]
  // Turn the wheel so today's star clears the horizon.
  const turn = 0.35 - starPosition(dayIndex).angle
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="m-sky-g" x2="0" y2="1"><stop stopColor={top} /><stop offset=".6" stopColor={mid} /><stop offset=".9" stopColor={low} /></linearGradient>
        <radialGradient id="m-sky-s"><stop stopColor="#ffe9bd" /><stop offset=".25" stopColor="#f2c581" stopOpacity=".55" /><stop offset="1" stopColor="#e0a060" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#m-sky-g)" />
      {light === 'evening' ? <Moon x={960} y={185} r={30} />
        : light === 'midday' ? <circle cx="860" cy="120" r="150" fill="url(#m-sky-s)" /> : <circle cx="300" cy="470" r="230" fill="url(#m-sky-s)" />}
      <g opacity={light === 'midday' ? 0.8 : 1}>
        <Stars days={days} start={start} length={length} today={today} cx={690} cy={470} inner={58} gap={33} scale={1.35} turn={turn} born={born} />
      </g>
      <path d="M0 505Q130 470 260 494T520 478T760 500T980 470T1200 496V600H0Z" fill="#1a1626" />
      <path d="M0 548Q190 506 400 540T820 528T1200 545V600H0Z" fill="#080810" />
    </svg>
  )
}
