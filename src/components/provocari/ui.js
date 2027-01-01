'use client'
import { useEffect, useRef, useState } from 'react'

const PATHS = {
  check: 'M4 12.5l5 5L20 6.5', back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M18 6L6 18',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.4c2.2 .8 3.5 2.6 3.5 5.6',
  chart: 'M5 20V11M12 20V4M19 20v-6', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  bell: 'M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10zM10 20a2.2 2.2 0 0 0 4 0',
  share: 'M12 15V4M8 7.5l4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7',
}
export const Icon = ({ name, size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

const TINTS = ['#FFD9CF', '#CFE6F2', '#FFE9B8', '#CDEBDC', '#DED8FA', '#FAD3DF', '#D9EBCB', '#D3E0F5']
export const photoUrl = path => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/provocari-poze/${path}`

// Poza persoanei: color + bifă dacă a bifat, gri dacă nu (on === undefined → neutru)
export function Avatar({ person, size = 48, on }) {
  const [broken, setBroken] = useState(null)
  const tint = TINTS[[...(person.id || person.name)].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length]
  return (
    <span className="pv-av" style={{ width: size, height: size }}>
      <span className={`pv-av-in${on === false ? ' off' : ''}`} style={{ background: tint, fontSize: size * 0.44 }}>
        {person.photo && broken !== person.photo
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={photoUrl(person.photo)} alt="" onError={() => setBroken(person.photo)} />
          : person.name[0]?.toUpperCase()}
      </span>
      {on && <span className="pv-av-ok"><Icon name="check" size={12} /></span>}
    </span>
  )
}

const LABEL = { done: 'reușită', miss: 'sărită', now: 'azi', free: 'liberă', out: '', next: '' }
export const Dots = ({ days, color }) => (
  <span className="pv-dots" role="img" aria-label={'Ultimele 7 zile: ' + days.map(d => LABEL[d]).filter(Boolean).join(', ')}>
    {days.map((d, i) => <i key={i} className={d} style={{ '--c': color }} />)}
  </span>
)

export function Ring({ size, width, value, color, children }) {
  const r = (size - width) / 2, len = 2 * Math.PI * r
  return (
    <span className="pv-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#DDE4E7" strokeWidth={width} />
        {value > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round"
          strokeDasharray={`${Math.min(1, value) * len} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="pv-ring-fill" />}
      </svg>
      <span className="pv-ring-in">{children}</span>
    </span>
  )
}

// Nu e <dialog> modal: mesajele scurte (toast) trebuie să se vadă deasupra
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null), close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement
    const rest = document.querySelectorAll('.pv-main, .pv-tabs')
    const esc = e => e.key === 'Escape' && close.current()
    rest.forEach(el => { el.inert = true })
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', esc)
    ref.current.focus()
    return () => {
      rest.forEach(el => { el.inert = false })
      document.body.style.overflow = ''
      document.removeEventListener('keydown', esc)
      before?.focus?.()
    }
  }, [])
  return (
    <div className="pv-veil" onClick={e => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="pv-sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <div className="pv-sheet-in">
          <button type="button" className="pv-icon pv-sheet-x" onClick={onClose} aria-label="Închide"><Icon name="close" /></button>
          {children}
        </div>
      </div>
    </div>
  )
}

export const Segments = ({ options, value, onChange, cols, label }) => (
  <div className="pv-seg" role="group" aria-label={label} style={{ gridTemplateColumns: `repeat(${cols || options.length}, minmax(0, 1fr))` }}>
    {options.map(([v, text]) => <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
  </div>
)
