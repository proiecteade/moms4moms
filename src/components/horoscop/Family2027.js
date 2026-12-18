import Link from 'next/link'
import { SIGN_BY_SLUG, ELEMENTS, g } from '@/lib/horoscop'
import { YEAR_SIGNS } from '@/lib/horoscop2027'
import { firstName, genderOf } from './Relation'
import { REL_LABEL } from './Personal'
import { createClient } from '@/lib/supabase/server'

// Profilurile familiei utilizatoarei logate (sau null)
export async function loadFamily() {
  const supabase = await createClient()
  if (!supabase) return null
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profiles } = await supabase.from('horoscope_profiles').select('*').order('sort')
  if (!profiles?.length) return null
  const me = profiles.find(p => p.relation === 'eu') || profiles[0]
  const family = profiles.filter(p => p.id !== me.id && SIGN_BY_SLUG[p.sun_sign] && YEAR_SIGNS[p.sun_sign])
  return { me, family }
}

// „Familia ta în 2027”: câte un card pentru fiecare membru adăugat
export default function Family2027({ me, family }) {
  if (!family?.length) return null
  return (
    <section className="hzp-family" id="familia">
      <div className="hz-section-head">
        <span className="hz-eyebrow">pentru cei dragi ai tăi</span>
        <h2 className="hz-h2">Familia ta în 2027</h2>
      </div>
      <div className="hzp-fam-grid">
        {family.map(p => {
          const s = SIGN_BY_SLUG[p.sun_sign]
          const y = YEAR_SIGNS[p.sun_sign]
          const el = ELEMENTS[s.element]
          const pg = genderOf(p, me)
          const name = firstName(p.name)
          const kid = p.relation === 'copil'
          return (
            <article key={p.id} className="hzp-fam" style={{ '--el': el.color, '--el-glow': el.glow }}>
              <header>
                <span className="hzp-fam-glyph">{s.glyph}</span>
                <div>
                  <h3>{p.name}</h3>
                  <span className="hzp-fam-rel">{REL_LABEL[p.relation]?.[pg] || 'din familie'} · {s.name}</span>
                </div>
              </header>
              {kid
                ? <p className="hzp-fam-text">{g(y.kid.replace(/^\{Micul\|Mica\} \S+/, name), pg)}</p>
                : <p className="hzp-fam-text">{y.teaser}</p>}
              <p className="hzp-fam-sub"><b>Lunile bune:</b> {y.best}<br /><b>Cu grijă:</b> {y.careful}</p>
              <Link href={`/horoscop/2027/${s.slug}`} className="hzp-more">Tot anul pentru {s.name} →</Link>
            </article>
          )
        })}
      </div>
    </section>
  )
}
