// „Norocul zilei de naștere în 2027”: locurile (1–366) sunt cele de pe japaneseluckcalendar.com;
// textele explicative (cifra anului, luna nașterii) sunt ale noastre.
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
  { max: 100, key: 'foarte', label: 'Foarte norocoasă', text: 'Un an puternic, în care efortul se vede repede în rezultate.' },
  { max: 199, key: 'norocoasa', label: 'Norocoasă', text: 'Un an cu vânt din spate. Ideile noi și învățatul aduc roade, doar nu-ți lua prea multe pe cap.' },
  { max: 299, key: 'echilibru', label: 'Echilibrată', text: 'Un an cu de toate. Fă câte un pas mare pe rând și păstrează-ți energia.' },
  { max: 356, key: 'usor', label: 'Ia-o ușor', text: 'Un an în care e bine să nu forțezi. Dormi o noapte peste deciziile mari și ține-te de rutină.' },
  { max: 366, key: 'grija', label: 'Cu grijă', text: 'Un an mai solicitant. Cere ajutor și o a doua părere înainte de pași mari.' },
]

// Clasamentul zilelor de naștere pentru 2027, preluat exact de pe japaneseluckcalendar.com
// (RANKS[luna-1][ziua-1] = locul din 366; 1 = cea mai norocoasă zi)
export const RANKS = [
  [206, 243, 56, 82, 69, 96, 259, 231, 190, 342, 307, 123, 157, 70, 97, 260, 325, 191, 282, 304, 356, 160, 71, 98, 261, 326, 192, 283, 305, 124, 158],
  [306, 125, 159, 39, 62, 220, 184, 146, 322, 279, 90, 117, 40, 63, 221, 297, 147, 251, 277, 338, 119, 41, 64, 222, 298, 148, 252, 278, 91],
  [92, 118, 42, 65, 223, 161, 126, 308, 264, 72, 99, 26, 45, 193, 284, 127, 232, 262, 327, 102, 27, 46, 194, 285, 128, 233, 263, 73, 100, 28, 47],
  [101, 29, 48, 195, 204, 168, 332, 292, 106, 135, 52, 78, 240, 312, 170, 266, 290, 347, 137, 53, 79, 241, 313, 171, 267, 291, 107, 136, 54, 80],
  [55, 81, 242, 205, 169, 361, 341, 188, 228, 120, 153, 300, 353, 257, 323, 339, 365, 230, 121, 154, 301, 354, 258, 324, 340, 189, 229, 122, 155, 302, 355],
  [156, 303, 281, 256, 362, 350, 210, 247, 138, 174, 315, 357, 271, 333, 348, 366, 249, 139, 175, 316, 358, 272, 334, 349, 211, 248, 140, 176, 317, 359],
  [318, 293, 270, 364, 351, 212, 180, 86, 114, 274, 335, 217, 294, 319, 360, 183, 87, 115, 275, 336, 218, 295, 320, 144, 181, 88, 116, 276, 337, 219, 296],
  [250, 216, 352, 321, 145, 182, 89, 13, 129, 234, 75, 162, 196, 286, 51, 4, 14, 130, 235, 76, 163, 197, 30, 49, 5, 15, 131, 236, 77, 164, 198],
  [74, 265, 199, 31, 50, 6, 16, 149, 253, 93, 185, 224, 299, 68, 10, 23, 150, 254, 94, 186, 225, 43, 66, 11, 24, 151, 255, 95, 187, 226],
  [280, 227, 44, 67, 12, 25, 152, 343, 237, 309, 328, 363, 203, 103, 132, 287, 344, 238, 310, 329, 165, 200, 104, 133, 288, 345, 239, 311, 330, 166, 201],
  [331, 167, 202, 105, 134, 289, 346, 59, 141, 177, 273, 38, 1, 7, 111, 213, 60, 142, 178, 20, 35, 2, 8, 112, 214, 61, 143, 179, 21, 36],
  [22, 37, 3, 9, 113, 215, 108, 207, 244, 314, 85, 17, 32, 172, 268, 109, 208, 245, 57, 83, 18, 33, 173, 269, 110, 209, 246, 58, 84, 19, 34],
]
const RANKING = (() => {
  const map = {}
  RANKS.forEach((days, i) => days.forEach((rank, j) => {
    const m = i + 1, d = j + 1
    map[`${m}-${d}`] = { m, d, num: personalYear(m, d), animal: monthAnimal(m, d), rank }
  }))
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
