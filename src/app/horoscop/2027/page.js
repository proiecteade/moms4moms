import Link from 'next/link'
import { SIGNS, SIGN_BY_SLUG, ELEMENTS, signDates } from '@/lib/horoscop'
import { YEAR_INTRO, YEAR_PERIODS, YEAR_SIGNS } from '@/lib/horoscop2027'
import Constellation from '@/components/horoscop/Constellation'
import FindSign from '@/components/horoscop/FindSign'
import Family2027, { loadFamily } from '@/components/horoscop/Family2027'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Horoscop 2027 pentru fiecare zodie | Moms4Moms',
  description: 'Previziunile pe tot anul 2027 pentru cele 12 zodii: ce crește, ce se cere construit, lunile bune și sfaturi pentru mămici.',
  openGraph: { title: 'Horoscop 2027 pentru fiecare zodie | Moms4Moms', url: 'https://moms4moms.ro/horoscop/2027' },
}

export default async function Horoscop2027() {
  const fam = await loadFamily()
  const mySign = fam && SIGN_BY_SLUG[fam.me.sun_sign]
  return (
    <>
      <div className="hz-crumbs"><Link href="/horoscop">← Horoscopul lunii</Link></div>

      <section className="hz-hero">
        <span className="hz-eyebrow">horoscopul anului</span>
        <h1 className="hz-h1">2027</h1>
        <p className="hz-hero-title">{YEAR_INTRO.title}</p>
        <p className="hz-lead">{YEAR_INTRO.lead}</p>
        <div className="hz-hero-actions">
          {mySign
            ? <Link href={`/horoscop/2027/${mySign.slug}`} className="hz-btn">Anul tău: {mySign.glyph} {mySign.name} ✦</Link>
            : <a href="#zodii" className="hz-btn">Alege-ți zodia ✦</a>}
          {fam?.family?.length > 0 && <a href="#familia" className="hz-btn hz-btn-ghost">Familia ta în 2027</a>}
          <a href="#anul" className="hz-btn hz-btn-ghost">Marile momente ale anului</a>
        </div>
        <FindSign base="/horoscop/2027/" />
      </section>

      {fam && <Family2027 me={fam.me} family={fam.family} />}

      <section className="hz-signs" id="zodii">
        <div className="hz-section-head">
          <span className="hz-eyebrow">cele 12 zodii</span>
          <h2 className="hz-h2">Ce îți aduce 2027</h2>
        </div>
        <div className="hz-grid">
          {SIGNS.map((s, i) => {
            const e = YEAR_SIGNS[s.slug]
            const el = ELEMENTS[s.element]
            return (
              <Link key={s.slug} href={`/horoscop/2027/${s.slug}`} className="hz-card"
                style={{ '--el': el.color, '--el-glow': el.glow, animationDelay: `${i * 0.05}s` }}>
                <Constellation sign={s} size={84} className="hz-card-const" />
                <span className="hz-card-glyph">{s.glyph}</span>
                <span className="hz-card-name">{s.name}</span>
                <span className="hz-card-dates">{signDates(s)}</span>
                {e?.teaser && <span className="hz-card-teaser">{e.teaser}</span>}
                <span className="hz-card-cta">Citește anul →</span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="hz-watch" id="anul">
        <div className="hz-section-head">
          <span className="hz-eyebrow">valabil pentru toate zodiile</span>
          <h2 className="hz-h2">Marile momente ale anului</h2>
        </div>
        <div className="hz-watch-grid">
          {YEAR_PERIODS.map((p, i) => (
            <article key={i} className="hz-watch-card" style={{ '--lvl': '#c7c3ff' }}>
              <div className="hz-watch-top">
                <span className="hz-watch-icon">{p.icon}</span>
                <span className="hz-watch-date">{p.when}</span>
              </div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <p className="hz-center"><Link href="/horoscop" className="hz-btn hz-btn-ghost">Vezi horoscopul lunii →</Link></p>
    </>
  )
}
