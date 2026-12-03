// All scheduling in the admin is entered and shown in New York time
// (America/New_York), whatever time zone the editor's computer uses.
export const BUSINESS_TZ = 'America/New_York'

function parts(d: Date) {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS_TZ, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(d)
  const g = (t: string) => Number(p.find(x => x.type === t)?.value)
  return { y: g('year'), m: g('month'), d: g('day'), h: g('hour'), mi: g('minute'), s: g('second') }
}

/** Minutes New York is ahead of UTC at instant `d` (negative: -300 or -240). */
function offsetMinutes(d: Date) {
  const p = parts(d)
  return (Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(d.getTime() / 1000) * 1000) / 60000
}

/** "2027-01-01T09:00" (New York wall time) → ISO instant. */
export function nyLocalToISO(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local)
  if (!m) return null
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
  let t = wall - offsetMinutes(new Date(wall)) * 60000
  t = wall - offsetMinutes(new Date(t)) * 60000 // settle across DST changes
  return new Date(t).toISOString()
}

/** ISO instant → "YYYY-MM-DDTHH:mm" in New York, for <input type="datetime-local">. */
export function isoToNyLocal(iso: string): string {
  const p = parts(new Date(iso))
  const z = (n: number) => String(n).padStart(2, '0')
  return `${p.y}-${z(p.m)}-${z(p.d)}T${z(p.h)}:${z(p.mi)}`
}

/** Human label, e.g. "Jan 1, 2027, 9:00 AM ET". */
export function formatNY(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { timeZone: BUSINESS_TZ, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET'
}
