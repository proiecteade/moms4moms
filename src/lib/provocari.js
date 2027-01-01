// Calcule pentru /provocari. Zilele sunt text „AAAA-LL-ZZ”, în ora României.
const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie']
const WEEKDAYS = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă']
export const COLORS = ['#C8432B', '#2B62C0', '#7A3FA8', '#B25A00', '#17705F', '#B0305F']

const ms = d => Date.parse(d + 'T00:00:00Z')
export const addDays = (d, n) => new Date(ms(d) + n * 864e5).toISOString().slice(0, 10)
export const diffDays = (a, b) => Math.round((ms(a) - ms(b)) / 864e5)
export const dayNum = d => Number(d.slice(8))
export const weekday = d => (new Date(ms(d)).getUTCDay() + 6) % 7 // luni = 0
export const shortDate = d => `${dayNum(d)} ${MONTHS[Number(d.slice(5, 7)) - 1]}`
export const longDate = d => `${WEEKDAYS[new Date(ms(d)).getUTCDay()]}, ${shortDate(d)}`
export const monthName = d => { const m = MONTHS[Number(d.slice(5, 7)) - 1]; return m[0].toUpperCase() + m.slice(1) }
export const max = (a, b) => (a > b ? a : b)
export const min = (a, b) => (a < b ? a : b)
export const firstOfNextMonth = d => { const y = +d.slice(0, 4), m = +d.slice(5, 7); return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10) }

const needsDe = n => !(n === 0 || (n % 100 > 0 && n % 100 < 20))
export const zileWord = n => (n === 1 ? 'zi' : needsDe(n) ? 'de zile' : 'zile')
export const plural = (n, one, many) => (n === 1 ? one : `${n} ${needsDe(n) ? 'de ' : ''}${many}`)
export const range = (start, days) => {
  const end = addDays(start, days - 1)
  return start.slice(0, 7) === end.slice(0, 7) ? `${dayNum(start)}–${shortDate(end)}` : `${shortDate(start)} – ${shortDate(end)}`
}

// Starea unei provocări pentru un membru
export function view(c, member, today) {
  const end = addDays(c.start, c.days - 1)
  const from = max(c.start, member.joined)            // zilele dinainte de înscriere nu se socotesc sărite
  const done = new Set(member.done)
  const daily = c.freq === 'daily'
  const state = d => done.has(d) ? 'done' : d < c.start || d > end ? 'out' : d > today ? 'next' : d === today ? 'now' : d < from ? 'out' : daily ? 'miss' : 'free'
  const phase = today < c.start ? 'soon' : today > end ? 'over' : 'on'
  const until = min(today, end)
  let passed = 0, missed = 0
  for (let d = from; d <= until; d = addDays(d, 1)) { const s = state(d); if (s !== 'now') passed++; if (s === 'miss') missed++ }
  let streak = 0
  for (let d = done.has(until) ? until : addDays(until, -1); done.has(d); d = addDays(d, -1)) streak++
  const monday = addDays(today, -weekday(today))
  const thisWeek = member.done.filter(d => d >= monday && d <= today).length
  return {
    n: done.size, missed, passed, streak, phase, state, end, from, daily, thisWeek,
    today: done.has(today),
    day: Math.min(c.days, Math.max(1, diffDays(today, c.start) + 1)),
    left: phase === 'over' ? 0 : phase === 'soon' ? c.days : diffDays(end, today) + (done.has(today) ? 0 : 1),
    planned: daily ? passed : Math.max(done.size, Math.round(passed / 7 * 3)),
    last7: Array.from({ length: 7 }, (_, i) => state(addDays(until, i - 6))),
  }
}

export const CHEERS = {
  cheer: ['Mai e timp azi. Hai că poți!', 'Îți țin pumnii pentru azi.', 'Suntem cu tine. Te așteptăm la bifă.', 'Zi grea? Mâine mergem mai departe împreună.'],
  congrats: ['Bravo! Încă o zi reușită.', 'Ce bine îți iese!', 'Mă motivezi și pe mine.', 'Felicitări! Ținem ritmul împreună.'],
}
export const CATEGORIES = [['food', 'Mâncare'], ['home', 'Casă'], ['mine', 'Pentru mine']]
export const IDEAS = [
  { name: 'O lună fără zahăr', days: 30, category: 'food' },
  { name: '10 pagini pe zi', days: 30, category: 'mine' },
  { name: '20 de minute de mișcare', days: 21, category: 'mine' },
  { name: 'Telefonul jos la 21:00', days: 14, category: 'mine' },
  { name: 'Un sertar pe zi', days: 7, category: 'home' },
  { name: 'Opt pahare de apă', days: 21, category: 'food' },
]
export const ERRORS = {
  ended: 'Provocarea s-a încheiat deja.', not_found: 'Nu am găsit provocarea. Cere din nou linkul.', full: 'Provocarea e plină.',
  too_many: 'Ai pornit deja 10 provocări azi. Încearcă mâine.', bad_day: 'Poți bifa doar ziua de azi sau de ieri.',
}
