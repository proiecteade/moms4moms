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
// Subiectele din Descoperă; emoji-ul e cel folosit când numele provocării nu spune nimic mai precis
export const TOPICS = [['food', 'Mâncare', '🥗'], ['move', 'Mișcare', '👟'], ['mine', 'Pentru mine', '🌿'], ['screen', 'Fără ecrane', '📵'], ['home', 'Casă', '🏠'], ['money', 'Bani', '💰']]
const idea = (emoji, name, days, topic, category, freq = 'daily') => ({ emoji, name, days, topic, category, freq })
export const IDEAS = [
  idea('🍭', 'O lună fără zahăr', 30, 'food', 'food'),
  idea('💧', 'Opt pahare de apă pe zi', 21, 'food', 'food'),
  idea('🍲', 'Gătim acasă în fiecare zi', 14, 'food', 'food'),
  idea('🥤', 'Fără sucuri și băuturi dulci', 21, 'food', 'food'),
  idea('🍷', 'O lună fără alcool', 30, 'food', 'food'),
  idea('👟', '20 de minute de mișcare', 21, 'move', 'mine'),
  idea('🚶‍♀️', '7.000 de pași pe zi', 30, 'move', 'mine'),
  idea('📚', '10 pagini pe zi', 30, 'mine', 'mine'),
  idea('😴', 'În pat până la 22:30', 14, 'mine', 'mine'),
  idea('☕', 'Cafeaua băută caldă', 7, 'mine', 'mine'),
  idea('🧴', 'Îngrijirea tenului, în fiecare seară', 21, 'mine', 'mine'),
  idea('💬', '10 minute de limbă străină', 30, 'mine', 'mine'),
  idea('📵', 'Telefonul jos la 21:00', 14, 'screen', 'mine'),
  idea('🌅', 'Prima oră din zi fără telefon', 14, 'screen', 'mine'),
  idea('🍽️', 'Mesele fără ecrane', 21, 'screen', 'mine'),
  idea('📺', 'O săptămână fără televizor', 7, 'screen', 'mine'),
  idea('🗄️', 'Un sertar pe zi', 7, 'home', 'home'),
  idea('🛍️', 'O lună fără cumpărături inutile', 30, 'money', 'home'),
  idea('💰', '10 lei puși deoparte pe zi', 30, 'money', 'home'),
  idea('🥡', 'Fără mâncare comandată', 14, 'money', 'home'),
]

// Emoji și subiect după cuvintele din nume, pentru provocările scrise de oameni. Prima regulă care se potrivește câștigă.
const WORDS = [
  ['📵', 'screen', /telefon(ul)? jos|(fara|departe de) (telefon|ecran|retele|tiktok|instagram|facebook|social)|ecrane|scroll/], ['📺', 'screen', /televizor|\btv\b|seriale?\b|netflix/],
  ['🍭', 'food', /zahar|dulciuri|dulce|ciocolat|prajitur/], ['💧', 'food', /\bapa\b|hidrat/], ['🍷', 'food', /alcool|\bvin(ul)?\b|\bbere/], ['🚭', 'mine', /fumat|tigar|tutun|vape/],
  ['🥤', 'food', /\bsuc|cola\b/], ['🥡', 'money', /comandat|livrare|fast.?food|glovo/], ['🥦', 'food', /legum|salat|fruct|carne|vegetarian|vegan/], ['🍞', 'food', /\bpaine|gluten/], ['🥣', 'food', /mic dejun/],
  ['🧸', 'mine', /joac|juca/], ['🎨', 'mine', /desen|pict|creativ|craft/], ['🌙', 'mine', /povest|culcare/], ['🧒', 'mine', /copii|copil|bebe/],
  ['🚲', 'move', /biciclet/], ['🏃‍♀️', 'move', /alerg|\bkm\b|kilometr/], ['🚶‍♀️', 'move', /\bpasi\b|plimba|\bmers\b/], ['🧘‍♀️', 'move', /yoga|pilates/], ['🤸‍♀️', 'move', /intinder|stretch/], ['💃', 'move', /\bdans/], ['🏊‍♀️', 'move', /inot|piscin/], ['💪', 'move', /sport|miscare|sala\b|abdomen|genuflex|plank|flotari|antrenament|exercit/],
  ['🧠', 'mine', /medit|respir|mindful/], ['📚', 'mine', /pagin|\bcit|carte|carti|lectur/], ['😴', 'mine', /somn|dorm|\bpat\b|trez/], ['📝', 'mine', /jurnal|recunosc|\bscri/], ['🧴', 'mine', /\bten\b|tenul|\bfata\b|crem|ingrijire/], ['☕', 'mine', /cafea/], ['💬', 'mine', /engleza|franceza|germana|spaniola|italiana|limba|duolingo/], ['📞', 'mine', /prieten|telefon|\bsun\b/], ['💊', 'mine', /vitamin|suplimente/],
  ['🛍️', 'money', /cumpar|shopping|haine/], ['💰', 'money', /\blei\b|\bbani|econom|buget|cheltui/],
  ['🧺', 'home', /\brufe|calcat|spalat/], ['🗄️', 'home', /sertar|dulap/], ['🧹', 'home', /ordine|curat|curatenie|aspir|decluttering/], ['🪴', 'home', /plant|flori|gradin/], ['🧽', 'home', /vase|chiuvet/], ['🎁', 'home', /donat|donez/],
  ['🍲', 'food', /gat(im|esc|it)|mancare|mananc|retet|\bmas[ae]\b/],
]
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const sameName = (a, b) => plain(a).replace(/[^a-z0-9]+/g, ' ').trim() === plain(b).replace(/[^a-z0-9]+/g, ' ').trim()
const find = c => IDEAS.find(i => plain(i.name) === plain(c.name.trim())) || WORDS.filter(w => w[2].test(plain(c.name))).map(([emoji, topic]) => ({ emoji, topic }))[0]
export const topicOf = c => c.topic || find(c)?.topic || c.category || 'mine'
// Gol dacă omul a pus deja un emoji în nume
export const emojiOf = c => /\p{Extended_Pictographic}/u.test(c.name) ? '' : c.emoji || find(c)?.emoji || (c.category && c.category !== 'mine' ? TOPICS.find(t => t[0] === c.category)?.[2] : '') || '🎯'
export const ERRORS = {
  ended: 'Provocarea s-a încheiat deja.', not_found: 'Nu am găsit provocarea. Cere din nou linkul.', full: 'Provocarea e plină.',
  too_many: 'Ai pornit deja 10 provocări azi. Încearcă mâine.', bad_text: 'Scrie un mesaj de cel mult 120 de caractere.', bad_day: 'Poți bifa doar ziua de azi sau de ieri.',
}
