import Link from 'next/link'
import { monthLabel } from '@/lib/horoscop'

// Bara cu lunile publicate: luna următoare (dacă e gata), luna curentă și lunile trecute.
export function NextMonthBanner({ archive, shown, current, extra = '' }) {
  if (shown !== current) return null
  const next = archive.filter(a => a.month > current).sort((a, b) => a.month.localeCompare(b.month))[0]
  if (!next) return null
  return (
    <p className="hz-next-banner">
      ✨ Horoscopul pentru <strong>{monthLabel(next.month, false)}</strong> e gata.{' '}
      <Link href={`/horoscop?luna=${next.month}${extra}`}>Citește-l de pe acum →</Link>
    </p>
  )
}

export default function MonthNav({ archive, shown, current, extra = '' }) {
  if (archive.length < 2) return null
  const href = m => (m === current && !extra ? '/horoscop' : `/horoscop?luna=${m}${extra}`)
  const future = archive.filter(a => a.month > current)
  const past = archive.filter(a => a.month <= current)
  return (
    <section className="hz-archive">
      <h2 className="hz-h3">Alte luni</h2>
      <div className="hz-archive-list">
        {[...future].reverse().map(a => (
          <Link key={a.month} href={href(a.month)} className={`hz-chip ${a.month === shown ? 'is-on' : ''}`}>{monthLabel(a.month)} <small>· luna viitoare</small></Link>
        ))}
        {past.map(a => (
          <Link key={a.month} href={href(a.month)} className={`hz-chip ${a.month === shown ? 'is-on' : ''}`}>{monthLabel(a.month)}{a.month === current && <small> · luna asta</small>}</Link>
        ))}
      </div>
    </section>
  )
}
