'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/AuthProvider'
import { useToast } from '@/components/Toast'
import { addDays, CHEERS, COLORS, dayNum, diffDays, emojiOf, ERRORS, firstOfNextMonth, IDEAS, longDate, max, min, monthName, plural, range, sameName, shortDate, TOPICS, topicOf, view, weekday, zileWord } from '@/lib/provocari'
import { Avatar, Dots, Icon, Ring, Segments, Sheet } from './ui'
import { forgetPhone, usePhone } from './usePhone'

const picks = TOPICS.map(t => IDEAS.find(i => i.topic === t[0]))
const TEAL = '#17705F'
const HOURS = [['08:00', '08:00'], ['13:00', '13:00'], ['20:30', '20:30'], [null, 'Deloc']]
const bazaLink = code => `${window.location.origin}/provocari/${code}`

export default function ProvocariApp({ invite }) {
  const { user, loading } = useAuth() || {}
  const toast = useToast()
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState('azi')
  const [openId, setOpenId] = useState(null)
  const [girlsId, setGirlsId] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [draft, setDraft] = useState(null)
  const [inviteDone, setInviteDone] = useState(false)
  const pending = useRef(0)
  const phone = usePhone(data?.vapid, !!data)
  const uid = user?.id

  const load = useCallback(async () => {
    const { data: d, error } = await createClient().rpc('prov_state')
    if (error) { setFailed(true); return null }
    if (pending.current) return d                       // o bifă e pe drum: nu o suprascriu
    d.challenges = d.challenges.map((c, i) => {
      const me = c.members.find(m => m.id === d.me.id)
      return { ...c, color: COLORS[i % COLORS.length], me, others: c.members.filter(m => m !== me) }
    })
    setFailed(false); setData(d)
    return d
  }, [])

  useEffect(() => {
    if (!uid) { setData(null); return }
    load().then(async d => {
      // prima intrare: aduc poza de la Google/Facebook o singură dată
      if (!d || d.me.photo) return
      const key = 'prov_poza_' + uid
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, '1')
      try {
        const { path } = await (await fetch('/api/provocari/poza', { method: 'POST' })).json()
        if (path) { await createClient().rpc('prov_profile', { p_name: d.me.name, p_photo: path, p_muted: d.me.muted }); load() }
      } catch {}
    })
    const again = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [uid, load])

  // apăsarea pe o notificare deschide zona de notificări, și dacă aplicația era deja deschisă
  const [wantInbox, setWantInbox] = useState(false)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('notificari')) { setWantInbox(true); window.history.replaceState(null, '', '/provocari') }
    const sw = navigator.serviceWorker
    const on = e => { if (e.data?.url?.includes('notificari')) load().then(() => setWantInbox(true)) }
    sw?.addEventListener('message', on)
    return () => sw?.removeEventListener('message', on)
  }, [load])
  useEffect(() => { if (wantInbox && data) { setSheet({ type: 'inbox', items: data.inbox }); setWantInbox(false) } }, [wantInbox, data])

  const act = useCallback(async (fn, args, ok) => {
    const { data: r, error } = await createClient().rpc(fn, args)
    if (error) { toast(ERRORS[error.message] || 'Nu a mers. Verifică internetul și încearcă din nou.', 'error'); return null }
    if (ok) toast(ok, 'success')
    await load()
    return r ?? true
  }, [load, toast])

  async function check(c, day, on) {
    const patch = value => setData(d => ({ ...d, challenges: d.challenges.map(x => {
      if (x.id !== c.id) return x
      const me = { ...x.me, done: value ? [...new Set([...x.me.done, day])].sort() : x.me.done.filter(k => k !== day) }
      return { ...x, me, members: x.members.map(m => m.id === me.id ? me : m) }
    }) }))
    patch(on); pending.current++
    const { error } = await createClient().rpc('prov_check', { p_id: c.id, p_day: day, p_on: on })
    pending.current--
    if (error) { patch(!on); toast(ERRORS[error.message] || 'Bifa nu s-a salvat. Încearcă din nou.', 'error') } else if (!pending.current) load()
  }

  async function share(c) {
    const url = bazaLink(c.code), text = `Hai cu mine în provocarea „${c.name}”!`
    try {
      if (navigator.share) await navigator.share({ title: c.name, text, url })
      else { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copiat. Trimite-l fetelor.', 'success') }
    } catch (e) { if (e.name !== 'AbortError') toast(url) }
  }

  const go = (t, id = null) => { setTab(t); setOpenId(id); window.scrollTo(0, 0) }

  if (loading || (uid && !data && !failed)) return <Shell><Loading /></Shell>
  if (!uid) return <Shell><Welcome invite={invite} /></Shell>
  if (failed && !data) return <Shell><div className="pv-empty"><h1>Nu s-a încărcat</h1><p>Verifică internetul și încearcă din nou.</p><button className="pv-btn" onClick={() => { setFailed(false); load() }}>Încearcă din nou</button></div></Shell>

  const open = data.challenges.find(c => c.id === openId)
  const cheer = (c, p, on) => setSheet({ type: 'cheer', c, p, on })
  const unread = data.inbox.filter(x => x.new).length
  const isIn = invite?.data && data.challenges.some(c => c.code === invite.code)
  const ctx = { data, phone, act, check, share, go, cheer, setSheet }

  const sheets = (
    <>
      {sheet?.type === 'cheer' && <CheerSheet {...sheet} act={act} onClose={() => setSheet(null)} />}
      {sheet?.type === 'profile' && <ProfileSheet me={data.me} phone={phone} act={act} onClose={() => setSheet(null)} />}
      {sheet?.type === 'inbox' && <InboxSheet items={sheet.items} today={data.today} onSeen={async () => { await createClient().rpc('prov_seen'); load() }} onClose={() => setSheet(null)} />}
      {sheet?.type === 'install' && <InstallSheet phone={phone} onClose={() => setSheet(null)} />}
    </>
  )

  return (
    <Shell sheet={sheets}>
      {invite && !inviteDone && !isIn
        ? <Invite invite={invite} people={data.discover.find(x => x.code === invite.code)?.people} act={act} onDone={id => { setInviteDone(true); window.history.replaceState(null, '', '/provocari'); go(id ? 'azi' : 'azi', id) }} />
        : open ? <Challenge key={open.id} c={open} {...ctx} />
        : tab === 'azi' ? <Today {...ctx} />
        : tab === 'fetele' ? <Girls id={girlsId} setId={setGirlsId} {...ctx} />
        : tab === 'nou' ? <New draft={draft} {...ctx} />
        : tab === 'progres' ? <Progress {...ctx} />
        : <Discover onIdea={i => { setDraft(i); go('nou') }} {...ctx} />}

      <div className="pv-tabs" role="navigation" aria-label="Provocări">
        <div className="pv-brand"><Icon name="check" size={20} /> Provocări</div>
        {[['azi', 'Azi', 'check'], ['fetele', 'Fetele', 'people'], ['nou', 'Provocare nouă', 'plus'], ['progres', 'Progres', 'chart'], ['descopera', 'Descoperă', 'search']].map(([k, label, icon]) => (
          <button key={k} type="button" className={k === 'nou' ? 'plus' : ''} aria-label={label} aria-current={tab === k ? 'page' : undefined}
            onClick={() => { if (k === 'nou') setDraft(null); setInviteDone(true); go(k) }}>
            <span><Icon name={icon} size={26} />{k === 'azi' && unread > 0 && <i className="pv-dot" />}</span>{k !== 'nou' ? label : <em>{label}</em>}
          </button>
        ))}
        <div className="pv-side-foot"><button type="button" onClick={() => setSheet({ type: 'profile' })}><Avatar person={data.me} size={40} />{data.me.name}</button><Link href="/">moms4moms.ro</Link></div>
      </div>
    </Shell>
  )
}

const Shell = ({ children, sheet }) => <div className="pv"><main className="pv-main">{children}</main>{sheet}</div>
const Loading = () => <div className="pv-load" role="status" aria-label="Se încarcă"><i /><i /><i /></div>
const todayRo = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Bucharest' })
const Emo = ({ c }) => { const e = emojiOf(c); return e ? <span className="pv-emo" aria-hidden="true">{e}</span> : null }
const samples = ['O lună fără zahăr', 'Opt pahare de apă pe zi', 'Telefonul jos la 21:00'].map(n => IDEAS.find(i => i.name === n))
const login = () => window.dispatchEvent(new CustomEvent('openAuth'))

// ===== Fără cont =====
function Welcome({ invite }) {
  const inv = invite?.data
  const [list, setList] = useState(null)
  useEffect(() => { if (!inv) createClient()?.rpc('prov_public').then(({ data }) => setList(data || []), () => setList([])) }, [inv])
  if (!inv && !list) return <Loading />
  return (
    <div className={`pv-welcome${inv ? '' : ' split'}`}>
      {inv
        ? <InviteCard inv={inv} />
        : <><div className="pv-hero"><h1>Provocări cu fetele</h1>
            <p>O lună fără zahăr, 10 pagini pe zi sau ce vreți voi. Bifezi în fiecare zi, vezi cine a bifat și vă încurajați una pe alta.</p></div>
            <div className="pv-samples"><h2>{list.length ? 'Active în comunitate' : 'Idei de provocări'}</h2><ul>{(list.length ? list : samples).map((i, k) => <li key={i.code || i.name}><b style={{ color: COLORS[k] }}>{i.days}</b><span>{zileWord(i.days)}</span>
              <em><Emo c={i} />{i.code ? <Link href={`/provocari/${i.code}`}>{i.name}</Link> : i.name}{i.code && <small>{when(i, todayRo())}, {plural(i.count, 'o persoană înscrisă', 'înscrise')}</small>}</em></li>)}</ul></div></>}
      {inv?.ended ? null : <button type="button" className="pv-btn" onClick={login}>{inv ? 'Intră în cont și înscrie-te' : 'Intră în cont'}</button>}
      <p className="pv-small">Folosești contul tău Moms4Moms, cu Google sau Facebook.</p>
      <Link href="/" className="pv-link">Înapoi pe moms4moms.ro</Link>
    </div>
  )
}

const InviteCard = ({ inv }) => (
  <div className="pv-card pv-invite">
    <p>{inv.ended ? 'Provocarea s-a încheiat' : 'Ești invitată în provocarea'}</p>
    <h1><Emo c={inv} />{inv.name}</h1>
    <b>{inv.days}</b><span>{zileWord(inv.days)}</span>
    <p>{range(inv.start, inv.days)}. {plural(inv.count, 'O persoană înscrisă', 'înscrise')}.</p>
  </div>
)

function Invite({ invite, people, act, onDone }) {
  const [hour, setHour] = useState('20:30')
  const [busy, setBusy] = useState(false)
  const inv = invite.data
  if (!inv) return <div className="pv-empty"><h1>Nu am găsit provocarea</h1><p>Poate linkul e incomplet. Cere-l din nou de la cine te-a invitat.</p><button className="pv-btn" onClick={() => onDone()}>Vezi provocările</button></div>
  return (
    <>
      <InviteCard inv={inv} />
      {people?.length > 0 && <div className="pv-card"><h2>Cine e deja înscrisă</h2><Who people={people} count={inv.count} /></div>}
      {!inv.ended && <div className="pv-card"><h2>Când să-ți amintim?</h2><Segments options={HOURS} value={hour} onChange={setHour} label="Ora notificării" /></div>}
      {!inv.ended && <button className="pv-btn" disabled={busy} onClick={async () => { setBusy(true); const id = await act('prov_join', { p_code: invite.code, p_reminder: hour }, 'Te-ai înscris. Spor!'); setBusy(false); if (id) onDone(id) }}>Mă înscriu</button>}
      <button className="pv-btn ghost" onClick={() => onDone()}>{inv.ended ? 'Vezi provocările' : 'Nu acum'}</button>
    </>
  )
}

// ===== Azi =====
function Today({ data, phone, check, go, setSheet, cheer }) {
  const { today, me } = data
  const items = data.challenges.map(c => ({ c, v: view(c, c.me, today) })).filter(x => x.v.phase !== 'over')
  const active = items.filter(x => x.v.phase === 'on')
  const left = active.filter(x => !x.v.today && (x.v.daily || x.v.thisWeek < 3)).length
  const unread = data.inbox.filter(x => x.new).length
  const others = data.discover.slice(0, 3)
  const monday = addDays(today, -weekday(today))
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i)
    const on = data.challenges.filter(c => d >= max(c.start, c.me.joined) && d < addDays(c.start, c.days))
    return { d, value: d <= today && on.length ? on.filter(c => c.me.done.includes(d)).length / on.length : 0 }
  })
  return (
    <>
      <header className="pv-head">
        <div><h1>Azi</h1><p>{longDate(today)}.{active.length > 0 && (left === 0 ? ' Gata pe azi.' : left === 1 ? ' Mai ai o bifă.' : ` Mai ai ${left} bife.`)}</p></div>
        <div className="pv-tools"><button type="button" className="pv-bell" onClick={() => setSheet({ type: 'inbox', items: data.inbox })} aria-label={unread ? `Notificări, ${plural(unread, 'una nouă', 'noi')}` : 'Notificări'}><Icon name="bell" size={25} />{unread > 0 && <b>{unread}</b>}</button>
        <button type="button" className="pv-me" onClick={() => setSheet({ type: 'profile' })} aria-label="Profilul tău"><Avatar person={me} size={48} /></button></div>
      </header>
      <ol className="pv-week" aria-label="Săptămâna asta">
        {week.map(({ d, value }, i) => <li key={d} className={d > today ? 'next' : d === today ? 'now' : ''} aria-current={d === today ? 'date' : undefined}>{'LMMJVSD'[i]}<Ring size={42} width={4} value={value} color={TEAL}>{dayNum(d)}</Ring></li>)}
      </ol>

      <div className="pv-cols today">
      <div className="pv-col a">
      {items.length > 0 && <div className="pv-grid">{items.map(({ c, v }) => <TodayCard key={c.id} c={c} v={v} today={today} check={check} open={() => go('azi', c.id)} />)}</div>}

      {items.length === 0 && <div className="pv-card pv-start"><h2>Nu ești în nicio provocare</h2><p>Pornește una și trimite linkul fetelor sau vezi ce provocări sunt deschise.</p>
        <button className="pv-btn" onClick={() => go('nou')}>Pornește o provocare</button><button className="pv-btn ghost" onClick={() => go('descopera')}>Vezi provocările</button></div>}

      <PhoneCard phone={phone} setSheet={setSheet} />

      {others.length > 0 && <section className="pv-card pv-comm"><div className="top"><h2>Active în comunitate</h2><button type="button" className="pv-link" onClick={() => go('descopera')}>Vezi toate</button></div>
        {others.map(x => <button key={x.code} type="button" onClick={() => go('descopera')}><span className="tile" aria-hidden="true">{emojiOf(x) || '🎯'}</span><span><strong>{x.name}</strong><small>{when(x, today)}.{x.people?.length > 0 && ` Înscrise: ${whoIn(x.people, x.count, 2)}`}</small></span></button>)}</section>}
      </div>
      {active[0] && <aside className="pv-col b pv-desk"><section className="pv-card"><h2>Fetele</h2><p><Emo c={active[0].c} />{active[0].c.name}</p><People c={active[0].c} data={data} cheer={cheer} /></section></aside>}
      </div>
    </>
  )
}

function TodayCard({ c, v, today, check, open }) {
  const ok = c.members.filter(m => m.done.includes(today))
  const faces = (ok.length ? ok : c.members).slice(0, 3)
  return (
    <article className="pv-card pv-today" style={{ '--c': c.color }}>
      <div className="row">
        <button type="button" className="pv-open" onClick={open}>
          <span className="num"><b>{v.phase === 'soon' ? c.days : v.n}</b><small>{zileWord(v.phase === 'soon' ? c.days : v.n)}</small></span>
          <span className="txt"><strong><Emo c={c} />{c.name}</strong><small>{v.phase === 'soon' ? `Începe pe ${shortDate(c.start)}` : v.daily ? `Ziua ${v.day} din ${c.days}` : `${v.thisWeek} din 3 săptămâna asta`}</small></span>
        </button>
        {v.phase === 'on' && <button type="button" className="pv-check" aria-pressed={v.today} aria-label={`${v.today ? 'Anulează bifa' : 'Bifează azi'}: ${c.name}`} onClick={() => check(c, today, !v.today)}><Icon name="check" size={32} /></button>}
      </div>
      <div className="foot">
        <span className="pv-faces">{faces.map(m => <Avatar key={m.id} person={m} size={32} />)}</span>
        <span className="who">{v.phase === 'soon' ? plural(c.members.length, 'Doar tu deocamdată', 'înscrise') : c.members.length === 1 ? 'Doar tu deocamdată' : `${ok.length} din ${c.members.length} au bifat`}</span>
        {v.phase === 'on' && <Dots days={v.last7} color={c.color} />}
      </div>
    </article>
  )
}

function PhoneCard({ phone, setSheet }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [hidden, setHidden] = useState(true)
  useEffect(() => { setHidden(Number(localStorage.getItem('prov_phone_later') || 0) > Date.now()) }, [])
  if (!phone.known || hidden) return null
  const install = !phone.standalone && (phone.ios || phone.android || phone.canInstall)
  const notify = phone.pushable && !phone.subscribed && phone.permission !== 'denied'
  if (!install && !notify) return null
  return (
    <div className="pv-card pv-phone">
      <h2>{notify ? 'Primește un semn seara' : 'Pune provocările pe ecranul telefonului'}</h2>
      <p>{notify ? 'Îți amintim să bifezi și afli când te încurajează fetele.' : phone.ios ? 'Așa o deschizi ca pe o aplicație și poți primi notificări.' : 'O deschizi dintr-o atingere, ca pe o aplicație.'}</p>
      {notify && <button className="pv-btn" disabled={busy} onClick={async () => {
        setBusy(true)
        try { const r = await phone.enable(); toast(r === 'granted' ? 'Notificările sunt pornite.' : 'Notificările au rămas oprite.', r === 'granted' ? 'success' : '') } catch { toast('Nu am putut porni notificările. Încearcă din nou.', 'error') }
        setBusy(false)
      }}>Pornește notificările</button>}
      {install && <button className={`pv-btn${notify ? ' ghost' : ''}`} onClick={() => phone.canInstall ? phone.install() : setSheet({ type: 'install' })}>{notify ? 'Pune-o pe ecranul telefonului' : 'Instalează'}</button>}
      <button className="pv-link" onClick={() => { localStorage.setItem('prov_phone_later', String(Date.now() + 7 * 864e5)); setHidden(true) }}>Mai târziu</button>
    </div>
  )
}

// ===== O provocare =====
function Challenge({ c, data, act, check, share, go, cheer }) {
  const { today } = data
  const v = view(c, c.me, today)
  const [leaving, setLeaving] = useState(false)
  const last = addDays(c.start, c.days - 1)
  const [month, setMonth] = useState(min(max(today, c.start), last).slice(0, 7) + '-01')
  const nextMonth = firstOfNextMonth(month)
  const cells = [...Array(weekday(month)).fill(null), ...Array.from({ length: diffDays(nextMonth, month) }, (_, i) => addDays(month, i))]
  const yesterday = addDays(today, -1)
  const canYesterday = v.state(yesterday) !== 'out' && yesterday >= c.start && yesterday <= last
  return (
    <div style={{ '--c': c.color }} className="pv-one">
      <header className="pv-bar"><button type="button" className="pv-icon" onClick={() => go('azi')} aria-label="Înapoi la Azi"><Icon name="back" size={26} /></button><h1><Emo c={c} />{c.name}</h1></header>
      <div className="pv-cols one">
      <div className="pv-col a">
      <section className="pv-card pv-big">
        <Ring size={210} width={15} value={v.n / (v.daily ? c.days : Math.max(1, Math.round(c.days / 7 * 3)))} color={c.color}><b>{v.n}</b><small>{v.daily ? `din ${c.days} ${zileWord(c.days)}` : zileWord(v.n)}</small></Ring>
        <div className="stats"><div><b>{v.n}</b>{v.n === 1 ? 'reușită' : 'reușite'}</div>{v.daily && <div><b>{v.missed}</b>{v.missed === 1 ? 'sărită' : 'sărite'}</div>}<div><b>{v.left}</b>{v.left === 1 ? 'rămasă' : 'rămase'}</div></div>
        {v.phase === 'on' && <button className={`pv-btn color${v.today ? ' done' : ''}`} aria-pressed={v.today} onClick={() => check(c, today, !v.today)}>{v.today ? 'Bifat azi. Anulează' : 'Bifează ziua de azi'}</button>}
        {v.phase !== 'on' && <p>{v.phase === 'soon' ? `Începe pe ${shortDate(c.start)}.` : `S-a încheiat pe ${shortDate(v.end)}.`}</p>}
      </section>
      <button className="pv-btn ghost" onClick={() => share(c)}><Icon name="share" size={20} /> Invită fetele</button>
      <section className="pv-card last"><h2>Când să-ți amintim?</h2><Segments options={HOURS} value={c.reminder} onChange={t => act('prov_reminder', { p_id: c.id, p_time: t }, t ? `Îți amintim la ${t}.` : 'Nu îți mai amintim.')} label="Ora notificării" /></section>
      {leaving
        ? <div className="pv-card last"><h2>Ieși din provocare?</h2><p>Bifele tale se șterg.{c.members.length === 1 && ' Ești singura înscrisă, deci dispare și provocarea.'}</p><button className="pv-btn danger" onClick={async () => { if (await act('prov_leave', { p_id: c.id }, 'Ai ieșit din provocare.')) go('azi') }}>Ies din provocare</button><button className="pv-btn ghost" onClick={() => setLeaving(false)}>Rămân</button></div>
        : <button className="pv-link last" onClick={() => setLeaving(true)}>Ies din provocare</button>}
      </div>
      <div className="pv-col b">
      <section className="pv-card ppl"><h2>{v.phase === 'on' ? `${c.members.filter(m => m.done.includes(today)).length} din ${c.members.length} au bifat azi` : plural(c.members.length, 'O persoană înscrisă', 'înscrise')}</h2><People c={c} data={data} cheer={cheer} /></section>
      <section className="pv-card">
        <div className="pv-month">
          <button className="pv-icon" aria-label="Luna anterioară" disabled={month <= c.start} onClick={() => setMonth(addDays(month, -1).slice(0, 7) + '-01')}><Icon name="back" size={20} /></button>
          <h2>{monthName(month)}</h2>
          <button className="pv-icon flip" aria-label="Luna următoare" disabled={nextMonth > last} onClick={() => setMonth(nextMonth)}><Icon name="back" size={20} /></button>
        </div>
        <div className="pv-cal">{cells.map((d, i) => {
          if (!d) return <span key={i} />
          const s = v.state(d)
          return d === yesterday && canYesterday && v.phase !== 'soon' && diffDays(today, last) <= 1
            ? <button key={i} className={s} aria-pressed={s === 'done'} aria-label={`Ieri, ${shortDate(d)}`} onClick={() => check(c, d, s !== 'done')}>{dayNum(d)}</button>
            : <span key={i} className={s}>{dayNum(d)}</span>
        })}</div>
        {canYesterday && v.state(yesterday) !== 'done' && v.phase === 'on' && <p className="pv-small">Ai uitat să bifezi ieri? Apasă pe {dayNum(yesterday)} în calendar.</p>}
      </section>
      </div>
      </div>
    </div>
  )
}

function People({ c, data, cheer }) {
  const { today, me, sent } = data
  const list = useMemo(() => c.members.map(m => ({ m, v: view(c, m, today) })).sort((a, b) => a.v.today - b.v.today || b.v.n - a.v.n), [c, today])
  return (
    <ul className="pv-people">{list.map(({ m, v }) => {
      const isMe = m.id === me.id, was = sent.includes(m.id)
      return (
        <li key={m.id}>
          <Avatar person={m} size={48} on={v.phase === 'on' ? v.today : undefined} />
          <span className="who"><strong>{isMe ? 'Tu' : m.name}</strong><Dots days={v.last7} color={TEAL} /></span>
          <b aria-label={`${v.n} ${zileWord(v.n)}`}>{v.n}</b>
          {isMe || v.phase !== 'on' ? <span className="gap" /> : was ? <span className="gap sent">Trimis</span>
            : <button className={v.today ? 'yes' : 'no'} aria-label={`${v.today ? 'Felicită' : 'Încurajează'}: ${m.name}`} onClick={() => cheer(c, m, v.today)}>{v.today ? 'Felicită' : 'Încurajează'}</button>}
        </li>)
    })}</ul>
  )
}

// ===== Fetele =====
function Girls({ id, setId, data, cheer, share, go }) {
  const list = data.challenges.filter(c => view(c, c.me, data.today).phase !== 'over').concat(data.challenges.filter(c => view(c, c.me, data.today).phase === 'over'))
  const c = list.find(x => x.id === id) || list[0]
  if (!c) return <><header className="pv-head"><h1>Fetele</h1></header><div className="pv-card pv-start"><h2>Încă nu ai cu cine bifa</h2><p>Intră într-o provocare și aici vezi cine a bifat azi.</p><button className="pv-btn" onClick={() => go('nou')}>Pornește o provocare</button></div></>
  const total = c.members.reduce((a, m) => a + m.done.length, 0)
  const phase = view(c, c.me, data.today).phase
  return (
    <>
      <header className="pv-head"><h1>Fetele</h1></header>
      {list.length > 1 && <div className="pv-chips">{list.map(x => <button key={x.id} aria-pressed={x === c} onClick={() => setId(x.id)}><Emo c={x} />{x.name}</button>)}</div>}
      <div className="pv-cols girls">
      <div className="pv-col a">
      <div className="pv-total"><b>{total}</b><span>{total === 1 ? 'zi reușită' : `${zileWord(total)} reușite`} împreună{list.length === 1 && <><br /><Emo c={c} />{c.name}</>}</span></div>
      {phase !== 'over' && <button className="pv-btn ghost last" onClick={() => share(c)}><Icon name="share" size={20} /> Invită fetele</button>}
      </div>
      <div className="pv-col b">
      <section className="pv-card"><h2>{phase === 'on' ? `${c.members.filter(m => m.done.includes(data.today)).length} din ${c.members.length} au bifat azi` : phase === 'soon' ? `Începe pe ${shortDate(c.start)}` : 'S-a încheiat'}</h2><People c={c} data={data} cheer={cheer} /></section>
      </div>
      </div>
    </>
  )
}

function InboxSheet({ items, today, onSeen, onClose }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (items.some(x => x.new)) onSeen() }, [])
  const days = [...new Set(items.map(x => x.day))].sort().reverse()
  return (
    <Sheet title="Notificări" onClose={onClose}>
      <h2 className="pad">Notificări</h2>
      {items.length === 0 && <p>Încă nu ai mesaje. Aici apar încurajările și felicitările de la fete.</p>}
      {days.map(d => <section key={d} className="pv-inbox"><h3>{d === today ? 'Azi' : d === addDays(today, -1) ? 'Ieri' : longDate(d)}</h3>
        {items.filter(x => x.day === d).map(x => (
          <div key={x.id} className={x.new ? 'new' : ''}><Avatar person={x} size={44} /><p><b>{x.name}</b> {x.kind === 'cheer' ? 'te încurajează' : 'te felicită'}{x.new && <em>Nou</em>}<span>{x.text || CHEERS[x.kind][x.msg - 1]}</span><small>{x.challenge}</small></p></div>))}</section>)}
    </Sheet>
  )
}

function CheerSheet({ c, p, on, act, onClose }) {
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const title = on ? `Felicitări pentru ${p.name}` : `O încurajare pentru ${p.name}`
  const send = async m => { setBusy(true); if (await act('prov_cheer', { p_id: c.id, p_to: p.id, ...m }, 'Mesaj trimis.')) onClose(); else setBusy(false) }
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="pv-sheet-head"><Avatar person={p} size={60} on={on} /><div><h2>{title}</h2><p>Alege un mesaj sau scrie-l tu. Poți trimite unul pe zi.</p></div></div>
      <div className={`pv-msgs ${on ? 'yes' : 'no'}`}>{CHEERS[on ? 'congrats' : 'cheer'].map((t, i) => (
        <button key={t} disabled={busy} onClick={() => send({ p_msg: i + 1 })}>{t}</button>))}</div>
      <form className="pv-write" onSubmit={e => { e.preventDefault(); if (text.trim()) send({ p_text: text }) }}>
        <label htmlFor="pv-text">Mesajul tău</label>
        <textarea id="pv-text" rows={3} maxLength={120} value={text} placeholder={on ? 'Ești grozavă!' : 'Hai că mai ai puțin!'} enterKeyHint="send"
          onChange={e => setText(e.target.value.replace(/\n/g, ' '))} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form.requestSubmit() } }} />
        {text.length > 90 && <small>{120 - text.length === 1 ? 'Mai încape un caracter.' : `Mai încap ${120 - text.length} caractere.`}</small>}
        <button className="pv-btn" disabled={busy || !text.trim()}>{busy ? 'Se trimite…' : 'Trimite mesajul'}</button>
      </form>
    </Sheet>
  )
}

// ===== Progres =====
function Progress({ data, go }) {
  const all = data.challenges.map(c => ({ c, v: view(c, c.me, data.today) })).filter(x => x.v.phase !== 'soon')
  const ticks = all.reduce((a, x) => a + x.v.n, 0), planned = all.reduce((a, x) => a + x.v.planned, 0)
  const best = all.reduce((a, x) => (x.v.streak > a.v.streak ? x : a), all[0])
  if (!all.length) return <><header className="pv-head"><h1>Progres</h1></header><div className="pv-card pv-start"><h2>Aici îți vezi cifrele</h2><p>Apar după ce începe prima ta provocare.</p><button className="pv-btn" onClick={() => go('descopera')}>Vezi provocările</button></div></>
  return (
    <>
      <header className="pv-head"><h1>Progres</h1></header>
      <div className="pv-kpi">
        <div className="pv-card"><b>{ticks}</b>{ticks === 1 ? 'bifă reușită' : 'bife reușite'}</div>
        <div className="pv-card"><b>{planned ? Math.min(100, Math.round(ticks / planned * 100)) : 0}%</b>din zilele planificate</div>
        <div className="pv-card"><b>{best.v.streak}</b>{best.v.streak === 1 ? 'zi la rând' : `${zileWord(best.v.streak)} la rând`}{best.v.streak > 0 && all.length > 1 && <>, {best.c.name}</>}</div>
        <div className="pv-card"><b>{all.filter(x => x.v.phase === 'on').length}</b>{all.filter(x => x.v.phase === 'on').length === 1 ? 'provocare în curs' : 'provocări în curs'}</div>
      </div>
      <section className="pv-card"><h2>Zi cu zi</h2><div className="pv-heats">{all.map(({ c, v }) => (
        <button key={c.id} className="pv-heat" style={{ '--c': c.color }} onClick={() => go('azi', c.id)}>
          <span><strong><Emo c={c} />{c.name}</strong><b>{v.n}</b></span>
          <span className="cells" aria-hidden="true">{Array.from({ length: c.days }, (_, i) => <i key={i} className={v.state(addDays(c.start, i))} />)}</span>
          <small>{range(c.start, c.days)}{v.phase === 'over' && ', încheiată'}</small>
        </button>))}</div></section>
    </>
  )
}

// ===== Descoperă =====
const whoIn = (people, count, show = 3) => {
  const n = people.slice(0, show).map(p => p.name), rest = count - n.length
  return rest > 0 ? `${n.join(', ')} și încă ${rest}` : n.length > 1 ? `${n.slice(0, -1).join(', ')} și ${n.at(-1)}` : n[0] || ''
}
function Who({ people, count }) {
  const [all, setAll] = useState(false)
  if (!people?.length) return null
  return (
    <div className="pv-who"><span className="pv-faces">{people.slice(0, 5).map(p => <Avatar key={p.id} person={p} size={36} />)}</span>
      <p>{whoIn(people, count, all ? 50 : 5)}{!all && count > 5 && <> <button type="button" onClick={() => setAll(true)}>Vezi toate</button></>}</p></div>
  )
}
const when = (x, today) => x.start > today ? `Începe pe ${shortDate(x.start)}` : `Ziua ${diffDays(today, x.start) + 1} din ${x.days}`

// Toate provocările neîncheiate: cele la care te poți înscrie și cele în care ești
const activeOnes = ({ today, discover, challenges }) => [...discover, ...challenges.filter(c => c.visibility === 'public' && c.status === 'approved' && addDays(c.start, c.days) > today).map(c => ({ ...c, count: c.members.length, people: c.members, joined: true }))]

function Discover({ data, act, go, onIdea }) {
  const [cat, setCat] = useState(null)
  const [busy, setBusy] = useState(null)
  const { today } = data
  const all = activeOnes(data), open = all.filter(x => !cat || topicOf(x) === cat)
  const groups = TOPICS.filter(t => !cat || t[0] === cat)
  return (
    <>
      <header className="pv-head"><h1>Descoperă</h1></header>
      <div className="pv-chips">{[[null, 'Toate'], ...TOPICS].map(([k, t, e]) => <button key={t} aria-pressed={cat === k} onClick={() => setCat(k)}>{e && <span className="pv-emo" aria-hidden="true">{e}</span>}{t}</button>)}</div>
      <h2 className="pv-sub">Active în comunitate</h2>
      {open.length > 0 ? <div className="pv-grid">{open.map((x, i) => (
        <article key={x.code} className="pv-card pv-disc" style={{ '--c': COLORS[i % COLORS.length] }}>
          <span className="num"><b>{x.days}</b><small>{zileWord(x.days)}</small></span>
          <div><h3><Emo c={x} />{x.name}</h3><p>{when(x, today)}{x.freq === 'weekly3' && ', de 3 ori pe săptămână'}</p><p>{plural(x.count, 'O persoană înscrisă', 'înscrise')}</p></div>
          <Who people={x.people} count={x.count} />
          {x.joined ? <button className="pv-btn ghost" aria-label={`Ești înscrisă. Deschide ${x.name}`} onClick={() => go('azi', x.id)}>Ești înscrisă. Deschide</button>
            : <button className="pv-btn" disabled={busy === x.code} aria-label={`Mă înscriu la ${x.name}`} onClick={async () => { setBusy(x.code); const id = await act('prov_join', { p_code: x.code }, 'Te-ai înscris. Spor!'); setBusy(null); if (id) go('azi', id) }}>Mă înscriu</button>}
        </article>))}</div>
        : <div className="pv-card"><p>{all.length ? 'Nicio provocare activă pe subiectul ăsta.' : 'Încă nu e nicio provocare activă.'} Pornește tu una și apare aici.</p></div>}
      <h2 className="pv-sub">Idei de provocări noi</h2>
      {groups.map(([k, t]) => <section key={k} className="pv-topic">{!cat && <h3>{t}</h3>}
        <div className="pv-grid">{IDEAS.filter(x => x.topic === k).map(x => (
          <button key={x.name} className="pv-card pv-idea" onClick={() => onIdea(x)}>
            <span className="tile" aria-hidden="true">{x.emoji}</span><span><strong>{x.name}</strong><small>{x.days} {zileWord(x.days)}{x.freq === 'weekly3' && ', de 3 ori pe săptămână'}</small></span><Icon name="plus" size={22} /></button>))}</div></section>)}
    </>
  )
}

// ===== Provocare nouă =====
function New({ draft, data, act, go }) {
  const { today } = data
  const nextMonday = addDays(today, 7 - weekday(today))
  const starts = [[today, 'Azi'], [addDays(today, 1), 'Mâine'], [nextMonday, `Luni, ${shortDate(nextMonday)}`], [firstOfNextMonth(today), shortDate(firstOfNextMonth(today))]].filter((s, i, a) => a.findIndex(x => x[0] === s[0]) === i)
  const [f, setF] = useState({ name: draft?.name || '', days: draft?.days || 21, category: draft?.category || 'mine', start: today, freq: draft?.freq || 'daily', hour: '20:30', })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef(null)
  const set = k => v => setF(x => ({ ...x, [k]: v }))
  const days = Math.min(100, Math.max(3, Number(f.days) || 21))
  const setDays = n => set('days')(Math.min(100, Math.max(3, n)))
  const same = activeOnes(data).filter(x => sameName(x.name, f.name)).sort((a, b) => !!b.joined - !!a.joined || b.count - a.count)[0]
  async function submit(e) {
    e.preventDefault()
    if (f.name.trim().length < 3) { setErr('Scrie ce vă propuneți, cel puțin 3 litere.'); input.current.focus(); return }
    setBusy(true)
    const r = await act('prov_create', { p_name: f.name, p_days: days, p_start: f.start, p_freq: f.freq, p_category: f.category, p_visibility: 'public', p_reminder: f.hour }, 'Provocarea e pornită. Invită fetele!')
    setBusy(false)
    if (r) go('azi', r.id)
  }
  return (
    <form onSubmit={submit} noValidate>
      <header className="pv-head"><h1>Provocare nouă</h1></header>
      <div className="pv-cols new">
      <div className="pv-col a">
      <div className="pv-card"><label htmlFor="pv-name">Ce vă propuneți?</label>
        <input id="pv-name" ref={input} value={f.name} maxLength={60} placeholder="O lună fără zahăr" aria-invalid={!!err} aria-describedby={err ? 'pv-err' : undefined} onChange={e => { set('name')(e.target.value); setErr('') }} />
        {err && <p id="pv-err" className="pv-err">{err}</p>}
        <div role="status">{same && <div className="pv-same"><p><b>{same.joined ? 'Ești deja într-o provocare la fel.' : 'Există deja o provocare la fel.'}</b> {when(same, today)}. Înscrise: {whoIn(same.people || [], same.count).replace(/\.$/, "")}.</p>
          <button type="button" className="pv-btn" disabled={busy} onClick={async () => { if (same.joined) return go('azi', same.id); setBusy(true); const id = await act('prov_join', { p_code: same.code }, 'Te-ai înscris. Spor!'); setBusy(false); if (id) go('azi', id) }}>{same.joined ? 'Deschide provocarea' : 'Mă înscriu la ea'}</button></div>}</div>
        <p className="pv-small">{f.name.trim().length > 2 && emojiOf(f) ? <>Apare ca: <Emo c={f} />{f.name}</> : 'Sau alege o idee:'}</p>
        <div className="pv-picks">{picks.map(x => <button key={x.name} type="button" aria-pressed={f.name === x.name} onClick={() => { setF(y => ({ ...y, name: x.name, days: x.days, category: x.category, freq: x.freq })); setErr('') }}><span className="pv-emo" aria-hidden="true">{x.emoji}</span>{x.name}</button>)}<button type="button" onClick={() => go('descopera')}>Toate ideile</button></div></div>
      <div className="pv-card pv-len">
        <label htmlFor="pv-days">Câte zile?</label>
        <div className="row">
          <button type="button" aria-label="O zi mai puțin" disabled={days <= 3} onClick={() => setDays(days - 1)}><Icon name="minus" size={28} /></button>
          <div><input id="pv-days" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={3} value={f.days} aria-describedby="pv-days-hint"
            onFocus={e => e.target.select()} onChange={e => set('days')(e.target.value.replace(/\D/g, ''))} onBlur={() => setDays(days)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur() } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setDays(days + (e.key === 'ArrowUp' ? 1 : -1)) } }} />{zileWord(days)}</div>
          <button type="button" aria-label="O zi mai mult" disabled={days >= 100} onClick={() => setDays(days + 1)}><Icon name="plus" size={28} /></button>
        </div>
        <Segments options={[7, 14, 21, 30].map(n => [n, n])} value={days} onChange={setDays} label="Durate obișnuite" />
        <p id="pv-days-hint" className="pv-small">Apasă pe număr și scrie tu, între 3 și 100.</p>
      </div>
      </div>
      <div className="pv-col b">
      <div className="pv-card pv-opts">
        <h2>Când începe</h2><Segments options={starts} cols={2} value={f.start} onChange={set('start')} label="Când începe" />
        <h2>Cât de des</h2><Segments options={[['daily', 'În fiecare zi'], ['weekly3', 'De 3 ori pe săptămână']]} value={f.freq} onChange={set('freq')} label="Cât de des" />
        <h2>Îți amintim la</h2><Segments options={HOURS} value={f.hour} onChange={set('hour')} label="Ora notificării" />
        <p className="pv-small">Apare în lista comunității și poate intra oricine are cont. Numele și poza ta se văd lângă provocare, iar bifele doar de cine se înscrie.</p>
      </div>
      <button className={`pv-btn${same ? ' ghost' : ''}`} disabled={busy}>{busy ? 'Se pornește…' : same ? 'Pornește totuși una nouă' : 'Pornește provocarea'}</button>
      </div>
      </div>
    </form>
  )
}

// ===== Profil =====
async function shrink(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const side = Math.min(img.width, img.height), cv = document.createElement('canvas')
  cv.width = cv.height = 320
  cv.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320)
  return new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('img'))), 'image/jpeg', 0.86))
}

function ProfileSheet({ me, phone, act, onClose }) {
  const { signOut } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(me.name)
  const [busy, setBusy] = useState(false)
  const file = useRef(null)
  const save = (patch, ok) => act('prov_profile', { p_name: name.trim() || me.name, p_photo: me.photo, p_muted: me.muted, ...patch }, ok)
  async function upload(e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      const path = `${me.id}/${Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')}.jpg`
      const box = createClient().storage.from('provocari-poze')
      const { error } = await box.upload(path, await shrink(f), { contentType: 'image/jpeg', cacheControl: '31536000' })
      if (error) throw error
      if (await save({ p_photo: path }, 'Poza e schimbată.') && me.photo) await box.remove([me.photo])
    } catch { toast('Poza nu s-a încărcat. Încearcă alta.', 'error') }
    setBusy(false)
  }
  async function removePhoto() { if (await save({ p_photo: null }, 'Apare inițiala ta în locul pozei.')) createClient().storage.from('provocari-poze').remove([me.photo]) }
  return (
    <Sheet title="Profilul tău" onClose={onClose}>
      <div className="pv-sheet-head"><Avatar person={me} size={72} /><div><h2>Profilul tău</h2><p>Le vede oricine are cont, lângă provocările în care ești.</p></div></div>
      <input ref={file} type="file" accept="image/*" hidden onChange={upload} />
      <div className="pv-two"><button className="pv-btn ghost" disabled={busy} onClick={() => file.current.click()}>{busy ? 'Se încarcă…' : me.photo ? 'Schimbă poza' : 'Adaugă o poză'}</button>{me.photo && <button className="pv-btn ghost" onClick={removePhoto}>Scoate poza</button>}</div>
      <label htmlFor="pv-me">Numele tău</label>
      <div className="pv-two"><input id="pv-me" value={name} maxLength={30} onChange={e => setName(e.target.value)} /><button className="pv-btn" disabled={!name.trim() || name.trim() === me.name} onClick={() => save({}, 'Nume salvat.')}>Salvează</button></div>
      <h3>Notificări pe acest telefon</h3>
      {phone.subscribed ? <button className="pv-btn ghost" onClick={async () => { await phone.disable(); toast('Notificările sunt oprite pe acest telefon.') }}>Oprește notificările</button>
        : phone.pushable && phone.permission !== 'denied' ? <button className="pv-btn" onClick={async () => { try { if (await phone.enable() === 'granted') toast('Notificările sunt pornite.', 'success') } catch { toast('Nu am putut porni notificările. Încearcă din nou.', 'error') } }}>Pornește notificările</button>
        : phone.permission === 'denied' ? <p>Sunt blocate. Le pornești din setările telefonului, la notificările pentru Provocări sau moms4moms.ro.</p>
        : <p>{phone.ios ? 'Pe iPhone merg după ce pui aplicația pe ecranul telefonului și o deschizi de acolo.' : 'Browserul acesta nu le poate primi. Deschide pagina în Chrome.'}</p>}
      <label className="pv-switch"><input type="checkbox" checked={!me.muted} onChange={e => save({ p_muted: !e.target.checked })} /><span>Vreau notificări când îmi scriu fetele</span></label>
      <div className="pv-foot"><Link href="/" className="pv-link">moms4moms.ro</Link><button className="pv-link" onClick={async () => { await forgetPhone(); await signOut(); onClose() }}>Ieși din cont</button></div>
    </Sheet>
  )
}

function InstallSheet({ phone, onClose }) {
  const steps = phone.inApp
    ? [`Deschide meniul paginii și alege deschiderea în ${phone.ios ? 'Safari' : 'Chrome'}.`, 'Intră iar la Provocări și apasă „Instalează”.']
    : phone.ios
      ? ['În Safari, apasă pe butonul „Partajați” (pătratul cu săgeată în sus).', 'Alege „Adăugați la ecranul principal”.', 'Deschide aplicația de pe ecran și intră în cont încă o dată.', 'Apasă „Pornește notificările”.']
      : ['În Chrome, deschide meniul cu trei puncte.', 'Alege „Adaugă pe ecranul de pornire” sau „Instalează aplicația”.', 'Deschide aplicația de pe ecran.']
  return <Sheet title="Pune-o pe ecranul telefonului" onClose={onClose}><h2 className="pad">Pune-o pe ecranul telefonului</h2><ol className="pv-steps">{steps.map(s => <li key={s}>{s}</li>)}</ol><button className="pv-btn" onClick={onClose}>Am înțeles</button></Sheet>
}
