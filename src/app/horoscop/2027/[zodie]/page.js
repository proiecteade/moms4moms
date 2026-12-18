import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SIGNS, SIGN_BY_SLUG, ELEMENTS, signDates, g } from '@/lib/horoscop'
import { YEAR_SIGNS, YEAR_DAYS } from '@/lib/horoscop2027'
import Constellation from '@/components/horoscop/Constellation'
import ShareButton from '@/components/horoscop/ShareButton'
import Family2027, { loadFamily } from '@/components/horoscop/Family2027'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { zodie } = await params
  const s = SIGN_BY_SLUG[zodie]
  if (!s) return {}
  const t = `Horoscop 2027 ${s.name} | Moms4Moms`
  return { title: t, description: `Ce îi aduce 2027 zodiei ${s.name}: iubire, carieră, casă, sănătate și sfaturi pentru mămici.`, openGraph: { title: t, url: `https://moms4moms.ro/horoscop/2027/${s.slug}` } }
}

export default async function Zodie2027({ params }) {
  const { zodie } = await params
  const s = SIGN_BY_SLUG[zodie]
  const e = YEAR_SIGNS[zodie]
  if (!s || !e) notFound()
  const el = ELEMENTS[s.element]
  const fam = await loadFamily()
  const hasFam = fam?.family?.length > 0
  const idx = SIGNS.indexOf(s)
  const prev = SIGNS[(idx + 11) % 12], next = SIGNS[(idx + 1) % 12]
  const panels = [
    { icon: '☾', label: 'Anul pe scurt', text: e.overview },
    { icon: '♃', label: 'Până pe 26 iulie', text: e.first },
    { icon: '♃', label: 'Din 26 iulie', text: e.second },
    { icon: '♄', label: 'Ce construiești (Saturn)', text: e.saturn },
    { icon: '♅', label: 'Surprize și schimbări (Uranus)', text: e.uranus },
    e.ruler && { icon: '✦', label: `Planeta ta: ${s.ruler}`, text: e.ruler },
    { icon: '✧', label: 'Tu ca mamă în 2027', text: e.moms, special: true },
    !hasFam && { icon: '☺', label: `Copilul ${s.name} în 2027`, text: g(e.kid, 'm') },
  ].filter(Boolean)

  return (
    <div className="hz-sign" style={{ '--el': el.color, '--el-glow': el.glow }}>
      <div className="hz-crumbs">
        <Link href="/horoscop/2027">← Toate zodiile în 2027</Link>
      </div>

      <section className="hz-sign-hero">
        <div className="hz-sign-art">
          <Constellation sign={s} size={260} />
          <span className="hz-sign-glyph">{s.glyph}</span>
        </div>
        <div className="hz-sign-intro">
          <span className="hz-eyebrow">horoscopul anului 2027</span>
          <h1 className="hz-h1">{s.name}</h1>
          <div className="hz-sign-meta">
            <span>{signDates(s)}</span><span>·</span><span>Element: {el.name}</span><span>·</span><span>Planetă: {s.ruler}</span>
          </div>
          <p className="hz-hero-title">{e.teaser}</p>
        </div>
      </section>

      <div className="hz-sections">
        {panels.map(p => (
          <article key={p.label} className={`hz-panel ${p.special ? 'is-moms' : ''}`}>
            <h2><span className="hz-panel-icon">{p.icon}</span>{p.label}</h2>
            <p>{p.text}</p>
          </article>
        ))}
      </div>

      {hasFam && <Family2027 me={fam.me} family={fam.family} />}

      <section className="hz-lucky hz-lucky-year">
        <div><span>Lunile bune</span><strong>{e.best}</strong></div>
        <div><span>Cu grijă</span><strong>{e.careful}</strong></div>
        {YEAR_DAYS[s.slug] && <div><span>Zile bune</span><strong>{YEAR_DAYS[s.slug]}</strong></div>}
      </section>

      <blockquote className="hz-tip"><span>Sfatul anului</span>„{e.tip}”</blockquote>

      <div className="hz-share">
        <ShareButton title={`Horoscop 2027 ${s.name}`} text={e.teaser} />
      </div>

      <p className="hz-center"><Link href={`/horoscop/${s.slug}`} className="hz-btn hz-btn-ghost">Horoscopul lunii pentru {s.name} →</Link></p>

      <div className="hz-prevnext">
        <Link href={`/horoscop/2027/${prev.slug}`}>← {prev.glyph} {prev.name}</Link>
        <Link href={`/horoscop/2027/${next.slug}`}>{next.name} {next.glyph} →</Link>
      </div>
    </div>
  )
}
