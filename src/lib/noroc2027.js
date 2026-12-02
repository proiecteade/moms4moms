// „Norocul zilei de naștere în 2027”: calculul nostru, în același spirit ca japaneseluckcalendar.com
// (numerologie + Patru Piloni), dar cu scoruri și texte proprii.
// 2027 = anul Caprei de Foc (ramura Wei). Ramura lunii de naștere se ia după termenii solari (aproximativ).

const YEAR = 2027

// Tema anului personal (numerologie): luna + ziua + 2027, cifră cu cifră
export const YEAR_THEMES = {
  1: { title: 'Început nou', score: 8, text: 'E anul în care pornești ceva al tău. Ce începi acum are rădăcini lungi, așa că alege cu curaj.' },
  2: { title: 'Răbdare și parteneriate', score: 5, text: 'Un an mai lent, despre colaborare și relații. Câștigi prin diplomație, nu prin grabă.' },
  3: { title: 'Bucurie și exprimare', score: 8, text: 'Creativitate, prieteni, ieșiri. E un an bun să te arăți și să spui ce vrei.' },
  4: { title: 'Fundații solide', score: 4, text: 'Muncă, ordine, pași mici și siguri. Nu e anul spectaculos, dar construiești ceva care rămâne.' },
  5: { title: 'Schimbare și libertate', score: 7, text: 'Mișcare, drumuri, surprize. Spune „da” noului, dar nu împrăștia energia peste tot.' },
  6: { title: 'Casă și familie', score: 6, text: 'Familia și casa trec pe primul loc. Grija pentru ceilalți se întoarce înmulțită.' },
  7: { title: 'Introspecție', score: 4, text: 'Un an mai interior, bun pentru învățat, odihnă și răspunsuri pe care le cauți de mult.' },
  8: { title: 'Putere și roade', score: 9, text: 'Anul recoltei: muncă răsplătită, bani, recunoaștere. Merită să ceri ce meriți.' },
  9: { title: 'Încheieri', score: 5, text: 'Se închide un ciclu. Faci loc pentru nou renunțând la ce nu te mai ajută.' },
  11: { title: 'Intuiție (număr maestru)', score: 7, text: 'Intuiția e foarte puternică. Ai încredere în semne și în oamenii care apar.' },
  22: { title: 'Constructor (număr maestru)', score: 8, text: 'Un an în care planurile mari pot deveni reale, dacă le iei pas cu pas.' },
  33: { title: 'Grijă și inspirație (număr maestru)', score: 7, text: 'Inspiri și ai grijă de ceilalți. Ai grijă să nu uiți și de tine.' },
}

function reduce(n) {
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = String(n).split('').reduce((a, b) => a + Number(b), 0)
  return n
}
export function personalYear(month, day) {
  const digits = `${month}${day}${YEAR}`.split('').reduce((a, b) => a + Number(b), 0)
  return reduce(digits)
}

// Ramura lunii de naștere (după termenii solari, aproximativ) → animal
const MONTH_BRANCHES = [
  // [luna, ziua de început, animal]
  [1, 6, 'bivol'], [2, 4, 'tigru'], [3, 6, 'iepure'], [4, 5, 'dragon'], [5, 6, 'sarpe'], [6, 6, 'cal'],
  [7, 7, 'capra'], [8, 8, 'maimuta'], [9, 8, 'cocos'], [10, 8, 'caine'], [11, 7, 'porc'], [12, 7, 'sobolan'],
]
export function monthAnimal(month, day) {
  let animal = 'bivol'
  for (const [m, d, a] of MONTH_BRANCHES) if (month > m || (month === m && day >= d)) animal = a
  if (month === 1 && day < 6) animal = 'sobolan'
  return animal
}

export const ANIMALS = {
  sobolan: 'Șobolan', bivol: 'Bivol', tigru: 'Tigru', iepure: 'Iepure', dragon: 'Dragon', sarpe: 'Șarpe',
  cal: 'Cal', capra: 'Capră', maimuta: 'Maimuță', cocos: 'Cocoș', caine: 'Câine', porc: 'Porc',
}

// Cum se înțelege ramura lunii cu anul Caprei de Foc
export const WITH_GOAT = {
  cal: { score: 10, text: 'Calul e partenerul perfect al Caprei: armonie deplină cu anul 2027. Ușile se deschid mai ușor.' },
  porc: { score: 8, text: 'Porcul e în același triunghi norocos cu Capra: sprijin, oameni buni și ocazii.' },
  iepure: { score: 8, text: 'Iepurele e în același triunghi norocos cu Capra: un an blând, cu ajutor la momentul potrivit.' },
  capra: { score: 6, text: 'E chiar anul semnului tău de lună. Energie familiară, dar ai grijă să nu te încarci prea mult.' },
  tigru: { score: 6, text: 'Relație neutră cu anul Caprei. Norocul vine din ce faci tu, nu din conjuncturi.' },
  dragon: { score: 6, text: 'Relație neutră cu anul Caprei. Ambiția ta are spațiu, dar fără grabă.' },
  sarpe: { score: 6, text: 'Relație neutră cu anul Caprei. Intuiția te ajută să alegi momentele bune.' },
  maimuta: { score: 6, text: 'Relație neutră cu anul Caprei. Ingeniozitatea ta face diferența.' },
  cocos: { score: 6, text: 'Relație neutră cu anul Caprei. Organizarea îți aduce rezultatele.' },
  caine: { score: 3, text: 'Câinele și Capra se mai ciocnesc. Un an în care merită să verifici de două ori înainte de decizii mari.' },
  sobolan: { score: 2, text: 'Șobolanul și Capra nu se ajută reciproc. Bazează-te pe oamenii de încredere și nu te grăbi.' },
  bivol: { score: 1, text: 'Bivolul e opusul Caprei: anul 2027 îți cere mai multă răbdare și flexibilitate decât de obicei.' },
}

export const CATEGORIES = [
  { max: 10, key: 'top', label: 'Top 10', text: 'Una dintre cele mai norocoase zile ale anului. Spune „da” ocaziilor care apar.' },
  { max: 99, key: 'foarte', label: 'Foarte norocoasă', text: 'Un an puternic, în care efortul se vede repede în rezultate.' },
  { max: 199, key: 'norocoasa', label: 'Norocoasă', text: 'Un an cu vânt din spate. Ideile noi și învățatul aduc roade, doar nu-ți lua prea multe pe cap.' },
  { max: 299, key: 'echilibru', label: 'Echilibrată', text: 'Un an cu de toate. Fă câte un pas mare pe rând și păstrează-ți energia.' },
  { max: 356, key: 'usor', label: 'Ia-o ușor', text: 'Un an în care e bine să nu forțezi. Dormi o noapte peste deciziile mari și ține-te de rutină.' },
  { max: 366, key: 'grija', label: 'Cu grijă', text: 'Un an mai solicitant. Cere ajutor și o a doua părere înainte de pași mari.' },
]

// Clasamentul tuturor celor 366 de zile (calculat o singură dată)
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const RANKING = (() => {
  const all = []
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= DAYS_IN[m - 1]; d++) {
    const num = personalYear(m, d)
    const animal = monthAnimal(m, d)
    const score = YEAR_THEMES[num].score * 0.55 + WITH_GOAT[animal].score * 0.45
    // la egalitate: ordine stabilă, dar amestecată, ca să nu fie mereu ianuarie primul
    const tie = ((m * 37 + d * 101) % 97) / 1000
    all.push({ m, d, num, animal, score: score + tie })
  }
  all.sort((a, b) => b.score - a.score)
  const map = {}
  all.forEach((x, i) => { map[`${x.m}-${x.d}`] = { ...x, rank: i + 1 } })
  return map
})()

export function luck2027(month, day) {
  const r = RANKING[`${month}-${day}`]
  if (!r) return null
  const cat = CATEGORIES.find(c => r.rank <= c.max)
  return {
    rank: r.rank,
    total: 366,
    category: cat,
    num: r.num,
    theme: YEAR_THEMES[r.num],
    animal: r.animal,
    animalName: ANIMALS[r.animal],
    goat: WITH_GOAT[r.animal],
  }
}

export function luckFromDate(iso) {
  if (!iso) return null
  const [, m, d] = iso.split('-').map(Number)
  return luck2027(m, d)
}
