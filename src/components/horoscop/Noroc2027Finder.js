'use client'
import { useState } from 'react'
import { MONTHS_RO } from '@/lib/horoscop'
import { LuckCard } from './Noroc2027'

export default function Noroc2027Finder() {
  const [day, setDay] = useState('')
  const [month, setMonth] = useState('')
  const max = month ? new Date(2024, Number(month), 0).getDate() : 31
  const ok = day && month && Number(day) <= max
  return (
    <section className="hzl" id="noroc-2027">
      <div className="hz-section-head">
        <span className="hz-eyebrow">anul Caprei de Foc</span>
        <h2 className="hz-h2">Cât de norocoasă e ziua ta în 2027?</h2>
        <p className="hz-lead">Alege ziua și luna nașterii și vezi pe ce loc e, din 366 (clasament după Japanese Luck Calendar).</p>
      </div>
      <div className="hz-find" style={{ display: 'flex', margin: '0 auto 20px', width: 'fit-content' }}>
        <div className="hz-find-row">
          <select value={day} onChange={e => setDay(e.target.value)} aria-label="Ziua">
            <option value="">Ziua</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
          <select value={month} onChange={e => setMonth(e.target.value)} aria-label="Luna">
            <option value="">Luna</option>
            {MONTHS_RO.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
          </select>
        </div>
      </div>
      {ok && <div className="hzl-grid hzl-one"><LuckCard month={Number(month)} day={Number(day)} /></div>}
    </section>
  )
}
