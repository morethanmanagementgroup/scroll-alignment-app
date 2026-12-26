import { energyOf, isLit } from '@/lib/member/day'
import { addDays, starPosition, type Days } from '@/lib/member/year'

interface Props {
  days: Days; start: string; length: number; today: string
  cx: number; cy: number; inner: number; gap: number; scale: number
  /** Extra turn, in radians. */
  turn?: number
  selected?: string
  onSelect?: (date: string) => void
  born?: boolean
}

const f = (n: number) => Number(n.toFixed(1))

/** One year of stars, drawn inside an <svg>. */
export default function Stars({ days, start, length, today, cx, cy, inner, gap, scale, turn = 0, selected, onSelect, born }: Props) {
  return (
    <>
      {Array.from({ length: 12 }, (_, k) => <circle key={k} cx={cx} cy={cy} r={inner + k * gap} fill="none" stroke="#c9a96e" strokeOpacity={0.18} />)}
      {Array.from({ length }, (_, i) => {
        const date = addDays(start, i)
        const { ring, angle } = starPosition(i)
        const r = inner + ring * gap, a = angle - Math.PI / 2 + turn
        const x = f(cx + r * Math.cos(a)), y = f(cy + r * Math.sin(a))
        const on = isLit(days[date]), e = energyOf(days[date]) ?? 3, now = date === today
        return (
          <g key={date}>
            {on && e > 3 && <circle cx={x} cy={y} r={9 * scale} fill="#e2c98a" opacity={0.16} />}
            {on
              ? <circle cx={x} cy={y} r={f((now ? 5 : 1.7 + e * 0.55) * scale)} fill={now ? '#fff' : e > 3 ? '#fff3d6' : '#e2c98a'} className={now && born ? 'm-star-born' : undefined} />
              : now
                ? <circle cx={x} cy={y} r={5 * scale} fill="none" stroke="#fff" strokeWidth={1.6} className="m-star-now" />
                : <circle cx={x} cy={y} r={scale} fill="#fff" opacity={date < today ? 0.4 : 0.2} />}
            {onSelect && date <= today && (
              <circle className="hit" cx={x} cy={y} r={11} fill="transparent" stroke={selected === date ? '#fff' : 'none'} strokeWidth={1.5} onClick={() => onSelect(date)} />
            )}
          </g>
        )
      })}
    </>
  )
}
