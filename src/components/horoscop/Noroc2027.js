import { luckFromDate, luck2027 } from '@/lib/noroc2027'
import { MONTHS_RO } from '@/lib/horoscop'

const COLORS = { top: '#f6d77a', foarte: '#9fe7c8', norocoasa: '#b8e4a0', echilibru: '#c7c3ff', usor: '#ffc89a', grija: '#ff9e9e' }

export function LuckCard({ name, date, month, day, compact = false }) {
  const l = date ? luckFromDate(date) : luck2027(month, day)
  if (!l) return null
  const [m, d] = date ? date.split('-').slice(1).map(Number) : [month, day]
  return (
    <article className="hzl-card" style={{ '--lc': COLORS[l.category.key] }}>
      <header>
        <div>
          {name && <h3>{name}</h3>}
          <span className="hzl-date">{d} {MONTHS_RO[m - 1]}</span>
        </div>
        <div className="hzl-rank"><b>#{l.rank}</b><span>din {l.total}</span></div>
      </header>
      <span className="hzl-pill">{l.category.label}</span>
      <p className="hzl-cat">{l.category.text}</p>
      {!compact && (
        <>
          <p className="hzl-line"><b>Cifra anului {l.num} · {l.theme.title}.</b> {l.theme.text}</p>
          <p className="hzl-line"><b>Luna nașterii: {l.animalName}.</b> {l.goat.text}</p>
        </>
      )}
    </article>
  )
}

export default function Noroc2027({ people }) {
  if (!people?.length) return null
  return (
    <section className="hzl" id="noroc-2027">
      <div className="hz-section-head">
        <span className="hz-eyebrow">anul Caprei de Foc</span>
        <h2 className="hz-h2">Cât de norocoasă e ziua ta în 2027</h2>
        <p className="hz-lead">Fiecare zi de naștere are un loc din 366 în clasamentul norocului pentru 2027 (după Japanese Luck Calendar), plus ce înseamnă cifra anului tău și luna în care te-ai născut.</p>
      </div>
      <div className="hzl-grid">
        {people.map(p => <LuckCard key={p.id} name={p.label} date={p.birth_date} />)}
      </div>
    </section>
  )
}
