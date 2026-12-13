// Number quizzes on the Clock Time scene. Largest Fraction: four fractions, tap the biggest. Round It: round a
// number to the nearest ten or hundred.

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export function fractionQuestion(random = Math.random) {
  const seen = new Set(), fr = []
  while (fr.length < 4) {
    const b = 2 + Math.floor(random() * 11), a = 1 + Math.floor(random() * (b - 1)), v = Math.round((a / b) * 1e6)
    if (!seen.has(v)) { seen.add(v); fr.push({ a, b, v }) }
  }
  const top = fr.reduce((m, f, k) => (f.v > fr[m].v ? k : m), 0)
  return { choices: fr.map(f => `${f.a}/${f.b}`), answer: top, text: 'Which is the biggest?' }
}

export function roundQuestion(random = Math.random) {
  const to = random() < 0.5 ? 10 : 100
  let n
  // Never exactly half way, so there is one right answer however you were taught.
  do n = 101 + Math.floor(random() * 898)
  while (n % to === to / 2 || n % to === 0)
  const right = Math.round(n / to) * to, down = Math.floor(n / to) * to, up = down + to
  const wrong = [right === up ? down : up, Math.round(n / (110 - to)) * (110 - to), right + to, right - to, right + 2 * to, right - 2 * to, right + 3 * to].filter((v, i, all) => v > 0 && v !== right && all.indexOf(v) === i)
  const answer = Math.floor(random() * 4), choices = wrong.slice(0, 3)
  choices.splice(answer, 0, right)
  return { choices: choices.map(String), answer, text: `${n} to the nearest ${to}?` }
}

export function timesQuestion(random = Math.random) {
  const a = 2 + Math.floor(random() * 11), b = 2 + Math.floor(random() * 11), right = a * b
  const pool = [right + a, right - a, right + b, right - b, (a + 1) * (b + 1), right + 10, right - 1, right + 1]
  const wrong = [...new Set(pool)].filter(v => v > 0 && v !== right).sort(() => random() - 0.5).slice(0, 3)
  const answer = Math.floor(random() * 4)
  wrong.splice(answer, 0, right)
  return { choices: wrong.map(String), answer, text: `${a} × ${b} = ?` }
}

/** Four different positive numbers, the right one at a random place; `trap` is a wrong one that is always there. */
function numbers(right, pool, random, trap = right) {
  const rest = [...new Set(pool)].filter(v => v > 0 && v !== right && v !== trap).sort(() => random() - 0.5), answer = Math.floor(random() * 4)
  const wrong = (trap === right ? rest : [trap, ...rest]).slice(0, 3).sort(() => random() - 0.5)
  wrong.splice(answer, 0, right)
  return { choices: wrong.map(String), answer }
}

export function halfQuestion(random = Math.random) {
  const n = 2 * (5 + Math.floor(random() * 95)), h = n / 2
  return { text: `Half of ${n}?`, ...numbers(h, [h + 1, h - 1, h + 10, h - 10, h + 5, n - 2], random) }
}

export function squareQuestion(random = Math.random) {
  const n = 2 + Math.floor(random() * 14), sq = n * n
  return { text: `${n} × ${n} = ?`, ...numbers(sq, [n * 2, (n + 1) * (n + 1), (n - 1) * (n - 1), sq + n, sq - n, sq + 1], random) }
}

/** A fraction and the decimal it is worth: halves, quarters, fifths, eighths and tenths, so it always ends. */
export function decimalQuestion(random = Math.random) {
  const b = [2, 4, 5, 8, 10][Math.floor(random() * 5)], a = 1 + Math.floor(random() * (b - 1)), right = a / b
  const tidy = v => +v.toFixed(3)
  return { text: `${a}/${b} as a decimal?`, ...numbers(right, [1 - right, right / 10, (a + 1) / b, a / 10 + b / 100, b / 10, right + 0.1, right + 0.05].map(tidy).filter(v => v < 1), random) }
}

/** A sum where the multiplication goes first; one wrong answer is what you get by going left to right. */
export function orderQuestion(random = Math.random) {
  const die = n => 2 + Math.floor(random() * n), b = die(8), c = die(8), plus = random() < 0.6, a = plus ? die(18) : b * c + die(18)
  const right = plus ? a + b * c : a - b * c, naive = plus ? (a + b) * c : (a - b) * c
  return { text: `${a} ${plus ? '+' : '−'} ${b} × ${c} = ?`, ...numbers(right, [right + 10, right + c, right - 1, right + 1, right + 2], random, naive) }
}

/** Sums that go under zero. The wrong answers are the right one with the other sign and its neighbours. */
export function belowQuestion(random = Math.random) {
  const a = 1 + Math.floor(random() * 12), b = 1 + Math.floor(random() * 12), kind = Math.floor(random() * 3)
  const right = kind === 0 ? a - (a + b) : kind === 1 ? b - a : -a - b, show = n => (n < 0 ? `−${-n}` : `${n}`)
  const pool = [...new Set([-right, kind === 1 ? -a - b : b - a, right + 1, right - 1, right + 2])].filter(v => v !== right && !Object.is(v, -0)).slice(0, 3).sort(() => random() - 0.5), answer = Math.floor(random() * 4)
  pool.splice(answer, 0, right)
  return { text: kind === 0 ? `${a} − ${a + b} = ?` : kind === 1 ? `−${a} + ${b} = ?` : `−${a} − ${b} = ?`, choices: pool.map(show), answer }
}

/** A round percentage of a number that comes out whole. */
export function percentQuestion(random = Math.random) {
  const pc = [10, 20, 25, 50, 75][Math.floor(random() * 5)], of = 20 * (1 + Math.floor(random() * 10)), right = (pc * of) / 100
  return { text: `${pc}% of ${of}?`, ...numbers(right, [of - right, right * 2, right + 5, right - 5, right + 10, pc, right + 1], random) }
}

/** A sum with a hole in it. */
export function gapQuestion(random = Math.random) {
  const kind = Math.floor(random() * 4), x = 2 + Math.floor(random() * (kind < 2 ? 18 : 11)), b = 2 + Math.floor(random() * (kind < 2 ? 18 : 9))
  const text = [`? + ${b} = ${x + b}`, `? − ${b} = ${x}`, `? × ${b} = ${x * b}`, `? ÷ ${b} = ${x}`][kind], right = [x, x + b, x, x * b][kind]
  return { text, ...numbers(right, [right + 1, right - 1, right + 2, right + 10, right - 2, right + b], random) }
}

/** Three numbers with a whole average. */
export function averageQuestion(random = Math.random) {
  const m = 5 + Math.floor(random() * 16), d = 1 + Math.floor(random() * 4), e = random() < 0.5 ? d : d * 2
  const nums = (e === d ? [m - d, m, m + d] : [m - d, m - d, m + e]).sort(() => random() - 0.5)
  return { text: `Average of ${nums[0]}, ${nums[1]}, ${nums[2]}?`, ...numbers(m, [m + 1, m - 1, m + 2, m - 2, m * 3, m + d], random) }
}

/** The area of a room; its edge is the tempting wrong answer. */
export function areaQuestion(random = Math.random) {
  const a = 3 + Math.floor(random() * 10), b = 2 + Math.floor(random() * (a - 2)), right = a * b
  return { text: `A room ${a} m by ${b} m: how many m²?`, ...numbers(right, [a + b, right + a, right - b, right + 2, right + 10], random, 2 * (a + b)) }
}

/** Two angles of a triangle; the three always make 180. */
export function thirdQuestion(random = Math.random) {
  const a = 5 * (4 + Math.floor(random() * 15)), b = 5 * (4 + Math.floor(random() * 10)), right = 180 - a - b
  return { text: `A triangle: ${a}°, ${b}° and…?`, ...numbers(right, [right + 10, right - 10, right + 5, right - 5, right + 20, a + b], random) }
}

/** Kilometres and hours that give a round speed. */
export function speedQuestion(random = Math.random) {
  const v = 5 * (2 + Math.floor(random() * 19)), h = 2 + Math.floor(random() * 4)
  return { text: `${v * h} km in ${h} hours: how many km/h?`, ...numbers(v, [v + 5, v - 5, v + 10, v * 2, v - 10, v * h], random) }
}

/** Dozens, scores and pairs, and a few loose ones. */
export function dozenQuestion(random = Math.random) {
  const [one, many, size] = [['dozen', 'dozen', 12], ['score', 'score', 20], ['pair', 'pairs', 2], ['week', 'weeks', 7]][Math.floor(random() * 4)]
  const n = 1 + Math.floor(random() * 6), k = 1 + Math.floor(random() * 5), right = n * size + k, days = size === 7 ? (k === 1 ? ' day' : ' days') : ''
  return { text: `${n} ${n === 1 ? one : many} and ${k}: how many${days ? ' days' : ''}?`, ...numbers(right, [right + size, right - size, right + 2, right - 2, right + 10, right + 1], random) }
}

/** [unit, smaller unit, how many of them]. */
const UNITS = [['km', 'm', 1000], ['m', 'cm', 100], ['kg', 'g', 1000], ['cm', 'mm', 10], ['litres', 'ml', 1000], ['hours', 'min', 60], ['minutes', 's', 60], ['days', 'hours', 24]]

/** How many of the smaller unit, also for a half; a nought too many or too few is the trap. */
export function unitQuestion(random = Math.random) {
  const [big, small, size] = UNITS[Math.floor(random() * UNITS.length)], n = 2 + Math.floor(random() * 7) + (random() < 0.5 ? 0.5 : 0), right = n * size
  return { text: `${n} ${big}: how many ${small}?`, ...numbers(right, [right + size, right - size / 2, right + size / 2, right - size], random, size === 60 || size === 24 ? n * 100 : right * 10) }
}

export function rootQuestion(random = Math.random) {
  const n = 2 + Math.floor(random() * 19)
  return { text: `√${n * n} = ?`, ...numbers(n, [n + 1, n - 1, n + 2, n - 2, n + 10, Math.round((n * n) / 2)], random) }
}

const clock = m => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`

/** A time of day some minutes later. */
export function laterQuestion(random = Math.random) {
  const at = 60 + 5 * Math.floor(random() * 130), add = 5 * (3 + Math.floor(random() * 22)), right = at + add
  const q = numbers(right, [right + 60, right - 60, right + 10, right - 10, right + 5, right + 30], random)
  return { text: `${clock(at)} + ${add} min?`, choices: q.choices.map(m => clock(+m)), answer: q.answer }
}

/** Small powers; base times exponent is the trap. */
export function powerQuestion(random = Math.random) {
  const [b, e] = [[2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8], [3, 3], [3, 4], [4, 3], [5, 3], [6, 3], [10, 3], [10, 4], [3, 2], [7, 2], [9, 2]][Math.floor(random() * 16)], right = b ** e
  return { text: `${b}${'²³⁴⁵⁶⁷⁸'[e - 2]} = ?`, ...numbers(right, [right + b, right * b, right - b, right / b, right + 2, right + 10], random, b * e) }
}

/** What is left over; never nothing, so there are always three wrong ones. */
export function remainderQuestion(random = Math.random) {
  const by = 5 + Math.floor(random() * 5), right = 1 + Math.floor(random() * (by - 1)), n = by * (2 + Math.floor(random() * 9)) + right
  return { text: `${n} ÷ ${by}: what is left?`, ...numbers(right, Array.from({ length: by - 1 }, (_, i) => i + 1), random) }
}

/** a times x, plus or minus b; forgetting to take b away is the trap. */
export function findXQuestion(random = Math.random) {
  const a = 2 + Math.floor(random() * 6), x = 2 + Math.floor(random() * 9), b = 1 + Math.floor(random() * 9), plus = random() < 0.6 || a * x <= b
  return { text: `${a}x ${plus ? '+' : '−'} ${b} = ${a * x + (plus ? b : -b)}`, ...numbers(x, [x + 1, x - 1, x + 2, x + 3, x + a, a], random) }
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a)

/** Two numbers with a common factor; smaller common factors are the traps. */
export function factorQuestion(random = Math.random) {
  for (;;) {
    const f = 2 + Math.floor(random() * 11), a = f * (2 + Math.floor(random() * 6)), b = f * (2 + Math.floor(random() * 6)), right = gcd(a, b)
    if (a < b && b % a && right < 25) return { text: `${a} and ${b}?`, ...numbers(right, [2, 3, 4, 6, right * 2, right + 1, right + 2, 5], random) }
  }
}

/** An afternoon time on the 24-hour clock; taking away ten instead of twelve is the trap. */
export function noonQuestion(random = Math.random) {
  const h = 13 + Math.floor(random() * 11), min = `:${String(5 * Math.floor(random() * 12)).padStart(2, '0')}`
  const q = numbers(h - 12, [h - 11, h - 13, h - 14].filter(k => k > 0 && k < 13).concat(h - 9 < 13 ? h - 9 : h - 15), random, h - 10 < 13 ? h - 10 : undefined)
  return { text: `${h}${min}`, choices: q.choices.map(k => `${k}${min} pm`), answer: q.answer }
}

/** A division without a remainder. */
export function shareQuestion(random = Math.random) {
  const by = 3 + Math.floor(random() * 10), right = 3 + Math.floor(random() * 10)
  return { text: `${by * right} ÷ ${by} = ?`, ...numbers(right, [right + 1, right - 1, right + 2, right - 2, by], random) }
}

const SIGNS = ['+', '−', '×', '÷'], DO = [(a, b) => a + b, (a, b) => a - b, (a, b) => a * b, (a, b) => a / b]

/** Two numbers and a result that only one sign gives. */
export function signQuestion(random = Math.random) {
  for (;;) {
    const answer = Math.floor(random() * 4), b = 2 + Math.floor(random() * 8), k = 2 + Math.floor(random() * 10), a = answer === 3 ? b * k : answer === 1 ? b + k : k, right = DO[answer](a, b)
    if (DO.filter(f => f(a, b) === right).length === 1) return { text: `${a} ☐ ${b} = ${right}`, choices: [...SIGNS], answer }
  }
}

/** The way round a rectangle; its area is the trap, then half the way. */
export function fenceQuestion(random = Math.random) {
  const a = 3 + Math.floor(random() * 10), b = 2 + Math.floor(random() * 8), right = 2 * (a + b)
  return { text: `${a} m by ${b} m?`, ...numbers(right, [a + b, right + 2, right - 2, 2 * a + b, right + 4], random, a * b) }
}

/** Two numbers and the first one both of them count to; their product is the trap where it is not the answer. */
export function meetingQuestion(random = Math.random) {
  for (;;) {
    const a = 2 + Math.floor(random() * 9), b = a + 1 + Math.floor(random() * 8), right = (a * b) / gcd(a, b)
    if (b < 13 && b % a && right < 91) return { text: `${a} and ${b} meet at…?`, ...numbers(right, [right + a, right + b, right - a, right * 2, a + b], random, a * b) }
  }
}

/** Two equal ratios with the last number missing; adding instead of multiplying is the trap. */
export function ratioQuestion(random = Math.random) {
  for (;;) {
    const a = 1 + Math.floor(random() * 9), b = 1 + Math.floor(random() * 9), k = 2 + Math.floor(random() * 7), right = b * k
    if (gcd(a, b) === 1 && a !== b) return { text: `${a} : ${b} = ${a * k} : ?`, ...numbers(right, [right + b, right - b, a * k, right + 1, right + 2], random, b + a * k - a) }
  }
}

/** Twice a is known, then a and b together: what is b? The value of a is the trap. */
export function unknownsQuestion(random = Math.random) {
  for (;;) {
    const a = 2 + Math.floor(random() * 11), b = 2 + Math.floor(random() * 11)
    if (a !== b) return { text: `a + a = ${2 * a}, a + b = ${a + b}, b = ?`, ...numbers(b, [a + b, b + 1, b - 1, b + 2], random, a) }
  }
}

/** The digits of a number, added up. */
export function digitsQuestion(random = Math.random) {
  const n = 123 + Math.floor(random() * 9800), right = [...`${n}`].reduce((sum, d) => sum + +d, 0)
  return { text: `Add the digits: ${n}`, ...numbers(right, [right + 1, right - 1, right + 2, right + 10], random, right > 4 ? right - 2 : right + 3) }
}

/** A decimal times or divided by ten or a hundred; the wrong ones have the point somewhere else. */
export function pointQuestion(random = Math.random) {
  // Three digits without a nought at the end keep every answer different.
  const n = 10 * (11 + Math.floor(random() * 89)) + 1 + Math.floor(random() * 9), at = 1 + Math.floor(random() * 2), by = 1 + Math.floor(random() * 2), up = random() < 0.5
  const show = e => `${+(n / 10 ** e).toFixed(6)}`, right = at + (up ? -by : by), wrong = [-3, -2, -1, 1, 2, 3].map(d => right + d).filter(e => e >= -2 && e < 6 && e !== at)
  const choices = [right, ...wrong.sort(() => random() - 0.5).slice(0, 3)].sort(() => random() - 0.5)
  return { text: `${show(at)} ${up ? '×' : '÷'} ${10 ** by} = ?`, choices: choices.map(show), answer: choices.indexOf(right) }
}

const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

/** A year, and its century; the first two digits as they stand are the trap. */
export function centuryQuestion(random = Math.random) {
  const year = 1001 + Math.floor(random() * 1020), right = Math.ceil(year / 100), q = numbers(right, [right + 1, right - 2, right + 2], random, right - 1)
  return { ...q, text: `${year}: which century?`, choices: q.choices.map(c => ordinal(+c)) }
}

/** A part of an hour, in minutes. */
export function hourQuestion(random = Math.random) {
  const parts = [2, 3, 4, 5, 6, 10, 12], of = parts[Math.floor(random() * parts.length)]
  let n
  do n = 1 + Math.floor(random() * (of - 1)); while (gcd(n, of) > 1)
  const right = (60 / of) * n
  return { text: `${n}/${of} of an hour: minutes?`, ...numbers(right, [right + 5, right + 2, right + 10, right > 5 ? right - 5 : right + 15], random, 60 - right !== right ? 60 - right : right + 3) }
}

export const isLeap = y => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)

/** One leap year and three others, now and then a century, which is none unless 400 goes into it. */
export function leapQuestion(random = Math.random) {
  const any = ok => { for (;;) { const y = random() < 0.2 ? 100 * (16 + Math.floor(random() * 6)) : 1890 + Math.floor(random() * 160); if (isLeap(y) === ok) return y } }
  const right = any(true), wrong = new Set()
  while (wrong.size < 3) wrong.add(any(false))
  const choices = [right, ...wrong].sort(() => random() - 0.5)
  return { text: 'Which is a leap year?', choices: choices.map(String), answer: choices.indexOf(right) }
}

/** Four numbers, and only one that d goes into. */
export function dividesQuestion(random = Math.random) {
  const d = 3 + Math.floor(random() * 10), right = d * (3 + Math.floor(random() * 10)), wrong = new Set()
  while (wrong.size < 3) { const n = right - 12 + Math.floor(random() * 25); if (n > d && n % d) wrong.add(n) }
  const choices = [right, ...wrong].sort(() => random() - 0.5)
  return { text: `${d} goes into…?`, choices: choices.map(String), answer: choices.indexOf(right) }
}

/** A fraction as so many out of a hundred. */
export function hundredthsQuestion(random = Math.random) {
  const b = [2, 4, 5, 10, 20, 25][Math.floor(random() * 6)], a = 1 + Math.floor(random() * (b - 1)), right = (100 * a) / b
  const q = numbers(right, [100 - right, right + 10, right - 10, right + 5, right - 5, a * 10 + b, right + 20].filter(v => v > 0 && v < 100), random)
  return { ...q, text: `${a}/${b} is how much?`, choices: q.choices.map(c => `${c}%`) }
}

/** Brackets first; one wrong answer is what you get without them. */
export function bracketsQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), a = pick(2, 9), b = pick(2, 9), c = pick(2, 6), front = random() < 0.5, minus = random() < 0.4 && a > b
  const right = (minus ? a - b : a + b) * c, plain = front ? (minus ? a - b * c : a + b * c) : minus ? c * a - b : c * a + b, sum = `(${a} ${minus ? '−' : '+'} ${b})`
  return { text: `${front ? `${sum} × ${c}` : `${c} × ${sum}`} = ?`, ...numbers(right, [right + c, right + c + 1, right + 2 * c, right + 10], random, plain > 0 && plain !== right ? plain : right + 1) }
}

/** Two darts and what they score together. */
export function dartsQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), [x, y] = [pick(11, 20), pick(3, 20)], [m, n] = random() < 0.5 ? [3, 2] : [2, 3], name = k => (k === 3 ? 'Treble' : 'Double'), right = m * x + n * y
  return { text: `${name(m)} ${x}, ${name(n).toLowerCase()} ${y}?`, ...numbers(right, [right + 10, right - 10, right + 2, right - 1, right + 3], random, n * x + m * y !== right ? n * x + m * y : right + 1) }
}

/** A fraction bigger than one, as a whole number and the rest. */
export function mixedQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), d = pick(3, 9), w = pick(1, 5), r = pick(1, d - 1), show = (a, b, c) => `${a} ${b}/${c}`, right = show(w, r, d)
  const wrong = [...new Set([show(w + 1, r, d), show(w, d - r, d), show(w, r, d + 1), show(w + 2, r, d), show(w + 1, d - r, d)])].filter(s => s !== right).map(s => [random(), s]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(s => s[1])
  const choices = [right, ...wrong].sort(() => random() - 0.5)
  return { text: `${w * d + r}/${d} = ?`, choices, answer: choices.indexOf(right) }
}

/** Two numbers close to full tens, and about what they make. */
export function aboutQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), a = pick(2, 9), b = pick(2, 9), off = () => pick(1, 2) * (random() < 0.5 ? 1 : -1), right = a * b * 100
  const choices = [right, ...[right * 10, right / 10, right * 2, (a + b) * 10, right + 1000].filter((v, i, all) => v !== right && all.indexOf(v) === i).map(v => [random(), v]).sort((x, y) => x[0] - y[0]).slice(0, 3).map(v => v[1])].sort((x, y) => x - y)
  return { text: `${a * 10 + off()} × ${b * 10 + off()} is about…?`, choices: choices.map(String), answer: choices.indexOf(right) }
}

/** All the way round a field; one wrong answer is how big it is. */
export function perimeterQuestion(random = Math.random) {
  const a = 3 + Math.floor(random() * 13), b = 3 + Math.floor(random() * 13), right = 2 * (a + b)
  return { text: `${a} m by ${b} m: all round?`, ...numbers(right, [a + b, right + 2, right - 2, right + 10, right + 4], random, a * b === right ? a + b : a * b) }
}

/** What is missing to a thousand; one wrong answer forgets to carry. */
export function thousandQuestion(random = Math.random) {
  const a = 101 + Math.floor(random() * 850), right = 1000 - a
  return { text: `${a} + ? = 1000`, ...numbers(right, [right + 10, right - 10, right - 100, right + 1, right - 1], random, right + (a % 100 ? (a % 10 ? 110 : 100) : 10)) }
}

/** A times table with a hole in it. */
export function holeQuestion(random = Math.random) {
  const pick = () => 3 + Math.floor(random() * 10), right = pick(), b = pick()
  return { text: random() < 0.5 ? `${b} × ? = ${right * b}` : `? × ${b} = ${right * b}`, ...numbers(right, [right + 1, right - 1, right + 2, right - 2], random) }
}

/** Half of the box round it; one wrong answer is the whole box. */
export function triangleQuestion(random = Math.random) {
  const a = 3 + Math.floor(random() * 10), b = 2 * (1 + Math.floor(random() * 6)), right = (a * b) / 2, [w, h] = random() < 0.5 ? [a, b] : [b, a]
  return { text: `${w} wide, ${h} high: area?`, ...numbers(right, [a + b, right + a, right + 2, right - 2, right + 5], random, a * b) }
}

/** The number in the middle of two others. */
export function halfwayQuestion(random = Math.random) {
  const a = 2 + Math.floor(random() * 70), half = 3 + Math.floor(random() * 18), right = a + half
  return { text: `Halfway from ${a} to ${a + 2 * half}?`, ...numbers(right, [right + 1, right - 1, right + 2, right - 2, right + 10], random, 2 * half) }
}

/** Twice a number with two or three digits; one wrong answer forgets to carry. */
export function doubleQuestion(random = Math.random) {
  const n = 26 + Math.floor(random() * 474), right = 2 * n
  return { text: `Double ${n}?`, ...numbers(right, [right + 10, right - 2, right + 2, right + 100, right - 20], random, n % 10 > 4 ? right - 10 : right + 20) }
}

/** Two fractions where one bottom goes into the other; one wrong answer just adds tops and bottoms. */
export function addFractionsQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), gcd = (x, y) => (y ? gcd(y, x % y) : x), show = (x, y) => { const g = gcd(x, y); return y === g ? `${x / g}` : `${x / g}/${y / g}` }
  const b = pick(2, 5), k = pick(2, b === 2 ? 5 : b === 3 ? 4 : 2), d = b * k, a = pick(1, b - 1), c = pick(1, d - 1), top = a * k + c, right = show(top, d)
  const trap = show(a + c, b + d), wrong = [...new Set([show(top + 1, d), show(top - 1, d), show(top + 2, d), show(top, 2 * d), show(top + k, d)])].filter(s => s !== right && s !== trap).map(s => [random(), s]).sort((x, y) => x[0] - y[0]).map(s => s[1])
  const choices = [right, ...(trap === right ? wrong : [trap, ...wrong]).slice(0, 3)].map(s => [random(), s]).sort((x, y) => x[0] - y[0]).map(s => s[1])
  return { text: `${a}/${b} + ${c}/${d} = ?`, choices, answer: choices.indexOf(right) }
}

/** How many little cubes fill a box; one wrong answer counts one layer only. */
export function volumeQuestion(random = Math.random) {
  const pick = () => 2 + Math.floor(random() * 5), a = pick(), b = pick(), c = pick(), right = a * b * c
  return { text: `${a} × ${b} × ${c} box: cubes?`, ...numbers(right, [right + a, right - a, right + a * b, right + 2, right + 10], random, random() < 0.5 ? a * b : a + b + c) }
}

/** Four offers, so many for so much; one has the lowest price for each. */
export function buyQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), each = new Set(), many = new Set()
  while (each.size < 4) each.add(5 * pick(3, 14))
  while (many.size < 4) many.add(pick(2, 8))
  const u = [...each], n = [...many]
  return { text: 'Which is the best buy?', choices: u.map((v, i) => `${n[i]} for ${((v * n[i]) / 100).toFixed(2)}`), answer: u.indexOf(Math.min(...u)) }
}

/** A fraction with too big numbers; every wrong answer is worth something else. */
export function shortenQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), gcd = (x, y) => (y ? gcd(y, x % y) : x)
  let a = 2, b = 4
  while (gcd(a, b) > 1) { b = pick(3, 9); a = pick(1, b - 1) }
  const k = pick(2, 9), wrong = []
  for (const [x, y] of [[a + 1, b], [a, b + 1], [a - 1, b], [b - a, b], [a, b - 1], [a + 1, b + 1], [a + 1, b + 2], [a, b + 2]].map(v => [random(), v]).sort((u, v) => u[0] - v[0]).map(v => v[1])) if (x > 0 && x < y && ![[a, b], ...wrong].some(([u, v]) => u * y === v * x)) wrong.push([x, y])
  const choices = [[a, b], ...wrong.slice(0, 3)].map(v => [random(), v.join('/')]).sort((u, v) => u[0] - v[0]).map(v => v[1])
  return { text: `${a * k}/${b * k} is the same as…?`, choices, answer: choices.indexOf(`${a}/${b}`) }
}

/** Two prices together; one wrong answer forgets to carry. */
export function tillQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), a = 5 * pick(11, 95), b = 5 * pick(11, 95), right = a + b, show = c => (c / 100).toFixed(2)
  const q = numbers(right, [right + 100, right - 10, right + 10, right - 50, right + 5], random, (a % 100) + (b % 100) > 99 ? right - 100 : right + 50)
  return { text: `${show(a)} + ${show(b)} = ?`, choices: q.choices.map(show), answer: q.answer }
}

/** Times with minus signs: two of them cancel out. One wrong answer has the wrong sign. */
export function minusQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), a = pick(2, 9), b = pick(3, 9), [s, t] = [[-1, 1], [1, -1], [-1, -1], [-1, -1]][pick(0, 3)], right = a * b * s * t, show = n => `${n}`.replace('-', '−')
  const wrong = [-right, right + a * (random() < 0.5 ? 1 : -1), -right + b * (random() < 0.5 ? 1 : -1)], choices = [right, ...wrong].map((v, k) => [random(), v, k]).sort((x, y) => x[0] - y[0])
  return { text: `${show(a * s)} × ${show(b * t)} = ?`, choices: choices.map(c => show(c[1])), answer: choices.findIndex(c => !c[2]) }
}

/** One and two and three and so on: the last one times the next, halved. */
export function rowQuestion(random = Math.random) {
  const n = 5 + Math.floor(random() * 16), even = random() < 0.3, right = (n * (n + 1)) / (even ? 1 : 2), k = even ? 2 : 1
  const q = numbers(right, [right + n, right - k * 2, right + k, right + 10, right - 10], random, right - n * k)
  return { ...q, text: even ? `2 + 4 + 6 + … + ${2 * n} = ?` : `1 + 2 + 3 + … + ${n} = ?` }
}

const prime = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1 }

export function nextPrimeQuestion(random = Math.random) {
  const from = 10 + Math.floor(random() * 110), next = n => { while (!prime(++n)); return n }, right = next(from), later = next(right)
  // Odd numbers on the way that are not prime, and the prime after the right one.
  const odd = [...Array(16).keys()].map(k => from + 1 + k).filter(n => n % 2 && !prime(n))
  return { ...numbers(right, [later, ...odd], random, odd[0]), text: `The next prime after ${from}?` }
}

/** Three quarters of sixty: share by the lower number, times the upper. One wrong answer forgets the upper one. */
export function partQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), [p, q] = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8], [7, 10], [3, 10]][pick(0, 9)], one = pick(2, 12), right = p * one
  return { ...numbers(right, [right + one, right - 2, right + 2, right + q, right + 1], random, p > 2 ? one : right - 1), text: `${p}/${q} of ${q * one} = ?` }
}

/** A recipe for some, cooked for more or fewer. One wrong answer adds where it should multiply. */
export function recipeQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), each = 5 * pick(4, 20), a = pick(2, 6)
  let b = pick(2, 10)
  if (b === a) b += 1
  const right = each * b
  return { ...numbers(right, [right + each, right + 10, right - 10, right + 50], random, each * a + (b > a ? 1 : -1) * 10 * Math.abs(b - a)), text: `For ${a}: ${each * a} g. For ${b}?` }
}

const MONTHS = [['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]]

/** How many days from one date to another, at most two months on. February is left out: it is not always as long. */
export function daysQuestion(random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), m = pick(0, MONTHS.length - 2), n = Math.min(MONTHS.length - 1, m + pick(1, 2)), a = pick(1, 30), b = pick(1, 30)
  const right = MONTHS.slice(m, n).reduce((s, [, days]) => s + days, 0) - a + b
  if (right < 5) return daysQuestion(random)
  return { ...numbers(right, [right + 1, right - 1, right + 2, right + 10, right - 2], random), text: `${a} ${MONTHS[m][0]} to ${b} ${MONTHS[n][0]}?` }
}

const WINDS = ['North', 'East', 'South', 'West'], TURNS = [['right', 1], ['left', 3], ['about-turn', 2]]

/** Facing one way, two to four turns: which way now? */
export function turnQuestion(random = Math.random) {
  const from = Math.floor(random() * 4), turns = Array.from({ length: 2 + Math.floor(random() * 3) }, () => TURNS[Math.floor(random() * 2.5)])
  return { text: `Facing ${WINDS[from].toLowerCase()}:`, turns: turns.map(t => t[0]), choices: WINDS, answer: turns.reduce((s, [, n]) => s + n, from) % 4 }
}

/** A length on the map, and how far that is outside. */
export function scaleQuestion(random = Math.random) {
  const scale = [10, 25, 50, 100, 200, 500][Math.floor(random() * 6)], cm = 2 + Math.floor(random() * 8), far = m => (m < 1000 ? `${m} m` : `${m / 1000} km`)
  // A thousand on the map is ten metres to the centimetre.
  const right = scale * cm * 10, wrong = [right * 10, right / 10, right * 2, right / 2].sort(() => random() - 0.5).slice(0, 3), answer = Math.floor(random() * 4)
  wrong.splice(answer, 0, right)
  return { text: `1 : ${scale} 000 · ${cm} cm?`, right, choices: wrong.map(far), answer }
}

/** So many litres for a hundred kilometres; how many for the trip? */
export function fuelQuestion(random = Math.random) {
  const per = 4 + Math.floor(random() * 6), km = 50 * (3 + Math.floor(random() * 14)), right = (per * km) / 100
  return { ...numbers(right, [right + per, right - per, right * 2, right + per / 2, right + 10, right - per / 2], random), text: `${per} l per 100 km. ${km} km?` }
}

/** Buses every few minutes from the full hour; how long until the next one? How long since the last one is the trap. */
export function busQuestion(random = Math.random) {
  const every = [6, 7, 8, 9, 10, 12, 15, 20][Math.floor(random() * 8)], h = 6 + Math.floor(random() * 14)
  let now
  do now = 1 + Math.floor(random() * 58); while (now % every === 0 || now + every - (now % every) > 60)
  const right = every - (now % every)
  return { ...numbers(right, [right + 1, right - 1, right + 2, right - 2, right + 3, every], random, now % every), text: `Every ${every} min from ${h}:00`, now: `It is ${h}:${String(now).padStart(2, '0')}` }
}

/** A big number in words: how many zeros when it is written out? The zeros of the word alone are the trap. */
export function zerosQuestion(random = Math.random) {
  const [word, n] = [['thousand', 3], ['million', 6], ['billion', 9], ['trillion', 12]][Math.floor(random() * 4)], d = 1 + Math.floor(random() * 9)
  const [front, more] = [[`${d}`, 0], [`${d}0`, 1], [`${d}00`, 2], [`${d}.5`, -1], [`${d}.25`, -2]][Math.floor(random() * 5)], right = n + more
  return { ...numbers(right, [right + 1, right - 1, right + 2, right - 2, right + 3], random, n), text: `Zeros in ${front} ${word}?` }
}

/** Degrees Celsius to Fahrenheit; forgetting the thirty-two is the trap. */
export function warmQuestion(random = Math.random) {
  const c = 5 * (Math.floor(random() * 23) - 2), right = (c * 9) / 5 + 32
  return { ...numbers(right, [right + 9, right - 9, right + 18, right + 5, 2 * c + 32, c + 32], random, c > 0 ? (c * 9) / 5 : undefined), text: `${c} °C in °F?`.replace('-', '−') }
}

const CORNERS = [[3, 'triangle'], [4, 'square'], [5, 'pentagon'], [6, 'hexagon'], [8, 'octagon'], [9, 'nonagon'], [10, 'decagon'], [12, 'dodecagon']]

/** One corner of a regular shape, or all of them together; 180 for every corner is the trap. */
export function cornerQuestion(random = Math.random) {
  const [n, shape] = CORNERS[Math.floor(random() * CORNERS.length)], sum = (n - 2) * 180, all = n > 4 && random() < 0.5
  const q = all ? numbers(sum, [sum - 180, sum + 180, sum + 360, 360].filter(v => v !== n * 180), random, n * 180) : numbers(sum / n, CORNERS.map(([k]) => ((k - 2) * 180) / k).concat(360 / n), random)
  return { text: all ? `All corners of a${n === 8 ? 'n' : ''} ${shape}?` : `Each corner of a${n === 8 ? 'n' : ''} ${shape}?`, choices: q.choices.map(v => `${v}°`), answer: q.answer }
}

/** Everybody shakes everybody's hand once; counting each twice is the trap. */
export function handshakeQuestion(random = Math.random) {
  const n = 3 + Math.floor(random() * 10), right = (n * (n - 1)) / 2
  return { ...numbers(right, [right + n, right - 1, right + 1, right + 2, right + 3, n].filter(v => v !== n * (n - 1)), random, n * (n - 1)), text: `${n} friends, all shake hands?` }
}

/** Five or seven numbers out of order, all different; the trap is the one written in the middle. */
export function middleQuestion(random = Math.random) {
  const n = random() < 0.5 ? 5 : 7, all = new Set()
  while (all.size < n) all.add(1 + Math.floor(random() * 60))
  const list = [...all], sorted = [...list].sort((a, b) => a - b), right = sorted[(n - 1) / 2]
  if (list[(n - 1) / 2] === right) return middleQuestion(random)
  return { ...numbers(right, [sorted[(n - 3) / 2], sorted[(n + 1) / 2], ...list].filter(v => v !== right), random, list[(n - 1) / 2]), text: list.join('  ') }
}

/** Five miles are about eight kilometres, both ways. */
export function milesQuestion(random = Math.random) {
  const k = 1 + Math.floor(random() * 20), out = random() < 0.5, [from, right] = out ? [5 * k, 8 * k] : [8 * k, 5 * k]
  return { ...numbers(right, [right + 5, right - 4, right + k, right - k, from + 3, right + 8], random, out ? 10 * k : 4 * k), text: out ? `${from} miles in km?` : `${from} km in miles?` }
}

/** From one page to another, both read; one too few is the trap. */
export function pagesQuestion(random = Math.random) {
  const a = 3 + Math.floor(random() * 90), n = 6 + Math.floor(random() * 34)
  return { ...numbers(n, [n + 1, n + 2, n - 2, n + 10, n - 10], random, n - 1), text: `Pages ${a} to ${a + n - 1}: how many?` }
}

/** A square field: from what it covers to the way round it; the side alone, or twice, are the traps. */
export function fieldQuestion(random = Math.random) {
  const n = 2 + Math.floor(random() * 14), area = n * n
  return { ...numbers(4 * n, [2 * n, 4 * n + 4, 4 * n - 4, 4 * n + 2, area, 3 * n], random, n), text: `${area} m² square: how far round?` }
}

/** Hours at a wage, and every hour after the fifth counts double; forgetting that is the trap. */
export function payQuestion(random = Math.random) {
  const wage = 6 + Math.floor(random() * 10), h = 6 + Math.floor(random() * 4), right = wage * (5 + 2 * (h - 5))
  return { ...numbers(right, [right + wage, right - wage, 2 * wage * h, right + 10, right - 2], random, wage * h), text: `${h} hours at ${wage} coins: your pay?` }
}

/** Only the last digit of a product: the last digits are enough. Adding them is the trap. */
export function lastDigitQuestion(random = Math.random) {
  let a, b
  do { a = 12 + Math.floor(random() * 87); b = 12 + Math.floor(random() * 87) } while ((a * b) % 10 === 0)
  return { ...numbers((a * b) % 10, [1, 2, 3, 4, 5, 6, 7, 8, 9], random, (a + b) % 10 || undefined), text: `${a} × ${b} ends in…` }
}

/** Two ages from their sum and how they compare; dividing, or halving, the sum is the trap. */
export function ageQuestion(random = Math.random) {
  const d = k => Math.floor(random() * k), n = 3 + d(10)
  if (random() < 0.5) {
    const k = 2 + d(4), sum = (k + 1) * n
    return { ...numbers(n, [n + 1, n - 1, n + 2, n - 2], random, sum % k ? k * n : sum / k), text: `Mum is ${k} × Tom, together ${sum}: Tom?` }
  }
  const more = 2 * (1 + d(5)), sum = 2 * n + more
  return { ...numbers(n, [n + 1, n - 1, n + 2, n + more], random, sum / 2), text: `Ann is ${more} older, together ${sum}: Tom?` }
}

/** Rabbits and hens in one yard: so many heads, so many legs. The number of hens is the trap. */
export function yardQuestion(random = Math.random) {
  const r = 2 + Math.floor(random() * 8), h = 2 + Math.floor(random() * 8)
  return { ...numbers(r, [r + 1, r - 1, r + 2, r - 2, r + h], random, h), text: `${r + h} heads, ${4 * r + 2 * h} legs: rabbits?` }
}

/** Right angles that come out whole; walking the two sides is the trap. */
const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20], [10, 24, 26], [20, 21, 29], [15, 20, 25]]

export function homeQuestion(random = Math.random) {
  const [a, b, c] = TRIPLES[Math.floor(random() * TRIPLES.length)], [n, e] = random() < 0.5 ? [a, b] : [b, a]
  return { ...numbers(c, [c + 1, c - 1, c + 2, c + 3, b + 2], random, a + b), text: `${n} km north, ${e} km east: how far?` }
}

export class LargestFraction extends ClockTime {
  get hint() { return 'Tap the biggest fraction · first to seven' }
  ask() { return fractionQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
  prompt(ctx, pl, a) {
    const p = this.sp(this.W / 2, 280, pl)
    // Long questions are written smaller, so that they fit across.
    label(ctx, this.q.text, p.x, p.y, Math.min(28, 640 / this.q.text.length), { angle: a, fill: C.yellow })
  }
}

export class RoundIt extends LargestFraction {
  get hint() { return 'Round to the nearest ten or hundred · first to seven' }
  ask() { return roundQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class TimesTables extends LargestFraction {
  get hint() { return 'Times tables up to twelve · first to seven' }
  ask() { return timesQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class HalfIt extends LargestFraction {
  get hint() { return 'Tap half of the number · first to seven' }
  ask() { return halfQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class SquareNumbers extends LargestFraction {
  get hint() { return 'A number times itself · first to seven' }
  ask() { return squareQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class Decimals extends LargestFraction {
  get hint() { return 'Turn the fraction into a decimal · first to seven' }
  ask() { return decimalQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class TimesFirst extends LargestFraction {
  get hint() { return 'Multiply first, then add or take away · first to seven' }
  ask() { return orderQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class BelowZero extends LargestFraction {
  get hint() { return 'Mind the minus signs · first to seven' }
  ask() { return belowQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'snow') }
}

export class PercentOf extends LargestFraction {
  get hint() { return 'Tap the part of the number · first to seven' }
  ask() { return percentQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'vault') }
}

export class FindTheGap extends LargestFraction {
  get hint() { return 'Which number belongs where the ? is · first to seven' }
  ask() { return gapQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class Averages extends LargestFraction {
  get hint() { return 'Add the three, then split by three · first to seven' }
  ask() { return averageQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class FloorArea extends LargestFraction {
  get hint() { return 'One side times the other · first to seven' }
  ask() { return areaQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class ThirdAngle extends LargestFraction {
  get hint() { return 'The three angles of a triangle make 180 · first to seven' }
  ask() { return thirdQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}

export class HowFast extends LargestFraction {
  get hint() { return 'Share the kilometres among the hours · first to seven' }
  ask() { return speedQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }
}

export class Dozens extends LargestFraction {
  get hint() { return 'A dozen is 12, a score is 20 · first to seven' }
  ask() { return dozenQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class Units extends LargestFraction {
  get hint() { return 'How many of the smaller ones? · first to seven' }
  ask() { return unitQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class SquareRoots extends LargestFraction {
  get hint() { return 'Which number times itself? · first to seven' }
  ask() { return rootQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'jungle') }
}

export class LaterOn extends LargestFraction {
  get hint() { return 'What time will it be? · first to seven' }
  ask() { return laterQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }
}

export class Powers extends LargestFraction {
  get hint() { return '2³ is 2 × 2 × 2 · first to seven' }
  ask() { return powerQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'space') }
}

export class Remainders extends LargestFraction {
  get hint() { return 'Share it out: how many are left over? · first to seven' }
  ask() { return remainderQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class FindX extends LargestFraction {
  get hint() { return '3x means three times x: what is x? · first to seven' }
  ask() { return findXQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}

export class CommonFactor extends LargestFraction {
  get hint() { return 'The biggest number that divides both · first to seven' }
  ask() { return factorQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'vault') }
}

export class PastNoon extends LargestFraction {
  get hint() { return '13:00 is one in the afternoon · first to seven' }
  ask() { return noonQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class ShareOut extends LargestFraction {
  get hint() { return 'Share it out equally · first to seven' }
  ask() { return shareQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'arcade') }
}

export class WhichSign extends LargestFraction {
  get hint() { return 'Plus, minus, times or divided by? · first to seven' }
  ask() { return signQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class AllRound extends LargestFraction {
  get hint() { return 'How many metres of fence all round the field? · first to seven' }
  ask() { return fenceQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class MeetingPoint extends LargestFraction {
  get hint() { return 'Count in steps of both: the first number they share · first to seven' }
  ask() { return meetingQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'forest') }
}

export class Ratios extends LargestFraction {
  get hint() { return 'Two to three is like eight to what? · first to seven' }
  ask() { return ratioQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class TwoUnknowns extends LargestFraction {
  get hint() { return 'Find a first, then b · first to seven' }
  ask() { return unknownsQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'vault') }
}

export class DigitSum extends LargestFraction {
  get hint() { return 'Add up all the digits · first to seven' }
  ask() { return digitsQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'arcade') }
}

export class MoveThePoint extends LargestFraction {
  get hint() { return 'Times ten moves the point to the right, divided by ten to the left · first to seven' }
  ask() { return pointQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'snow') }
}

export class Centuries extends LargestFraction {
  get hint() { return 'The year 1501 was in the 16th century · first to seven' }
  ask() { return centuryQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class HourParts extends LargestFraction {
  get hint() { return 'An hour has sixty minutes · first to seven' }
  ask() { return hourQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }
}

export class LeapYear extends LargestFraction {
  get hint() { return 'Four goes into a leap year · a full century only counts if 400 does · first to seven' }
  ask() { return leapQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'pool') }
}

export class DividesBy extends LargestFraction {
  get hint() { return 'Which number can be shared out with nothing left? · first to seven' }
  ask() { return dividesQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class OutOfAHundred extends LargestFraction {
  get hint() { return 'A half is fifty percent · first to seven' }
  ask() { return hundredthsQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class Brackets extends LargestFraction {
  get hint() { return 'What stands in brackets comes first · first to seven' }
  ask() { return bracketsQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class DartSums extends LargestFraction {
  get hint() { return 'A treble counts three times, a double twice · first to seven' }
  ask() { return dartsQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'arcade') }
}

export class MixedNumbers extends LargestFraction {
  get hint() { return 'Seven thirds are two and a third · first to seven' }
  ask() { return mixedQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class AboutHowMuch extends LargestFraction {
  get hint() { return 'Round to full tens, then multiply · first to seven' }
  ask() { return aboutQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class RoundTheEdge extends LargestFraction {
  get hint() { return 'How long is the fence round the field? · first to seven' }
  ask() { return perimeterQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class UpToAThousand extends LargestFraction {
  get hint() { return 'What is missing to a thousand? · first to seven' }
  ask() { return thousandQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'forest') }
}

export class MissingFactor extends LargestFraction {
  get hint() { return 'Times what? · first to seven' }
  ask() { return holeQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }
}

export class TriangleArea extends LargestFraction {
  get hint() { return 'A triangle is half of the box round it · first to seven' }
  ask() { return triangleQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class Halfway extends LargestFraction {
  get hint() { return 'Which number is right in the middle? · first to seven' }
  ask() { return halfwayQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lake') }
}

export class DoubleIt extends LargestFraction {
  get hint() { return 'Twice as much · first to seven' }
  ask() { return doubleQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class AddFractions extends LargestFraction {
  get hint() { return 'Add the fractions · first to seven' }
  ask() { return addFractionsQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class BoxVolume extends LargestFraction {
  get hint() { return 'Wide, deep and high: how many cubes fill the box? · first to seven' }
  ask() { return volumeQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }
}

export class BestBuy extends LargestFraction {
  get hint() { return 'Where does each one cost the least? · first to seven' }
  ask() { return buyQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class Shorten extends LargestFraction {
  get hint() { return 'The same fraction with smaller numbers · first to seven' }
  ask() { return shortenQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class Till extends LargestFraction {
  get hint() { return 'What do the two cost together? · first to seven' }
  ask() { return tillQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'carnival') }
}

export class MinusTimes extends LargestFraction {
  get hint() { return 'Two minus signs make a plus · first to seven' }
  ask() { return minusQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'snow') }
}

export class RowSum extends LargestFraction {
  get hint() { return 'First and last, second and last but one… make pairs · first to seven' }
  ask() { return rowQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'gym') }
}

export class NextPrime extends LargestFraction {
  get hint() { return 'The next number that only 1 and itself divide · first to seven' }
  ask() { return nextPrimeQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lake') }
}

export class FractionOf extends LargestFraction {
  get hint() { return 'Share by the number below, times the number above · first to seven' }
  ask() { return partQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class Recipe extends LargestFraction {
  get hint() { return 'The same recipe for more or fewer people · first to seven' }
  ask() { return recipeQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class DaysBetween extends LargestFraction {
  get hint() { return 'How many days is it until then? · first to seven' }
  ask() { return daysQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'sky') }
}

export class WhichWayNow extends LargestFraction {
  get hint() { return 'Turn as you are told · which way do you face now? · first to seven' }
  ask() { return turnQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'forest') }
  prompt(ctx, pl, a) {
    const p = this.sp(this.W / 2, 330, pl)
    label(ctx, this.q.text, p.x, p.y, 25, { angle: a, fill: C.yellow })
    this.q.turns.forEach((t, k) => { const q = this.sp(this.W / 2, 290 - k * 33, pl); label(ctx, t, q.x, q.y, 25, { angle: a }) })
  }
}

export class MapScale extends LargestFraction {
  get hint() { return 'The scale and the length on the map · how far is it really? · first to seven' }
  ask() { return scaleQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class Fuel extends LargestFraction {
  get hint() { return 'How many litres does the trip take? · first to seven' }
  ask() { return fuelQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}

export class NextBus extends LargestFraction {
  get hint() { return 'How many minutes until the next bus? · first to seven' }
  ask() { return busQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'city') }
  prompt(ctx, pl, a) {
    super.prompt(ctx, pl, a)
    const p = this.sp(this.W / 2, 240, pl)
    label(ctx, this.q.now, p.x, p.y, 28, { angle: a })
  }
}

export class Zeros extends LargestFraction {
  get hint() { return 'Write it out in figures: how many zeros? · first to seven' }
  ask() { return zerosQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'vault') }
}

export class Fahrenheit extends LargestFraction {
  get hint() { return 'Nine fifths, and thirty-two more · first to seven' }
  ask() { return warmQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'snow') }
}

export class CornerSum extends LargestFraction {
  get hint() { return 'A triangle has 180° in all, and every corner more adds 180 · each one is the same here · first to seven' }
  ask() { return cornerQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'dojo') }
}

export class Handshakes extends LargestFraction {
  get hint() { return 'Each one shakes hands with every other, once · how many handshakes? · first to seven' }
  ask() { return handshakeQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class MiddleNumber extends LargestFraction {
  get hint() { return 'Put them in order in your head · which one is in the middle? · first to seven' }
  ask() { return middleQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class MilesToGo extends LargestFraction {
  get hint() { return 'Five miles are eight kilometres, near enough · first to seven' }
  ask() { return milesQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'western') }
}

export class PageToPage extends LargestFraction {
  get hint() { return 'You read the first page and the last one too · first to seven' }
  ask() { return pagesQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class RoundTheField extends LargestFraction {
  get hint() { return 'The field is square · find its side, then walk round it · first to seven' }
  ask() { return fieldQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class PayDay extends LargestFraction {
  get hint() { return 'Every hour after the fifth counts double · first to seven' }
  ask() { return payQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class LastDigit extends LargestFraction {
  get hint() { return 'Do not work it all out, the last digits will do · first to seven' }
  ask() { return lastDigitQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'railway') }
}

export class HowOld extends LargestFraction {
  get hint() { return 'How old is Tom? · first to seven' }
  ask() { return ageQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'festival') }
}

export class HeadsAndLegs extends LargestFraction {
  get hint() { return 'Rabbits and hens in one yard: how many are rabbits? · first to seven' }
  ask() { return yardQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class StraightHome extends LargestFraction {
  get hint() { return 'How far is it straight back home? · first to seven' }
  ask() { return homeQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}
