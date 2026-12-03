// Yut Nori, the Korean New Year race: four sticks say how far a piece goes. Land exactly on a corner to take a shortcut,
// on your own pieces to ride together, on the other's to send them back. Four pieces home win.

export const PIECES = 4, START = -1, HOME = 99
export const NAMES = [null, 'Do', 'Gae', 'Geol', 'Yut', 'Mo']

// Points 0 to 19 go round the outside, 0 being the start and finish corner, with corners at 5, 10 and 15. The slanted
// ways are 20-21-22-23-24 (from 5 to 15) and 25-26-22-27-28 (from 10 to 0), crossing in the middle, 22.

/** The next point from `i`, coming from `from`; `first` is the first step of a move. */
export function next(i, from, first) {
  if (i === START) return 1
  if (i === 0) return HOME
  if (first) {
    if (i === 5) return 20
    if (i === 10) return 25
    if (i === 22) return 27
  }
  if (i === 22) return from === 21 ? 23 : 27
  if (i === 21 || i === 26) return 22
  if (i === 24) return 15
  if (i === 28) return 0
  return i === 19 ? 0 : i + 1
}

/** Every point a move of `n` goes over, the last one being where it ends. */
export function route(i, n) {
  const out = []
  let from = null, cur = i
  for (let k = 0; k < n && cur !== HOME; k++) {
    const j = next(cur, from, k === 0)
    from = cur
    cur = j
    out.push(j)
  }
  return out
}

/** Four sticks: each falls flat side up half the time. All round ones up is Mo, five steps. */
export function toss(random = Math.random) {
  const sticks = Array.from({ length: 4 }, () => random() < 0.5)
  return { sticks, n: sticks.filter(Boolean).length || 5 }
}

export function create() {
  return { pieces: [Array(PIECES).fill(START), Array(PIECES).fill(START)], turn: 0, throws: 1, rolls: [], over: false, won: null }
}

/** Throws the sticks; Yut and Mo give another throw. */
export function roll(s, n) {
  s.rolls.push(n)
  s.throws--
  if (n >= 4) s.throws++
}

export const canRoll = s => !s.over && s.throws > 0
/** Moves as {piece, roll, to}: one for every place pieces stand on and every throw still to use. */
export function moves(s) {
  if (s.over || s.throws > 0) return []
  const out = []
  for (const n of new Set(s.rolls)) {
    const done = new Set()
    s.pieces[s.turn].forEach((at, piece) => {
      if (at === HOME || done.has(at)) return
      done.add(at)
      out.push({ piece, roll: n, at, to: route(at, n).at(-1) })
    })
  }
  return out
}

/** Moves a piece and those riding with it. Returns what happened. */
export function play(s, m) {
  const me = s.turn, mine = s.pieces[me], group = m.at === START ? [m.piece] : mine.flatMap((at, i) => (at === m.at ? [i] : []))
  s.rolls.splice(s.rolls.indexOf(m.roll), 1)
  for (const i of group) mine[i] = m.to
  const theirs = s.pieces[1 - me], caught = m.to === HOME ? [] : theirs.flatMap((at, i) => (at === m.to ? [i] : []))
  for (const i of caught) theirs[i] = START
  // A catch gives another throw.
  if (caught.length) s.throws++
  if (mine.every(at => at === HOME)) Object.assign(s, { over: true, won: me })
  else if (!s.throws && !s.rolls.length) {
    s.turn = 1 - me
    s.throws = 1
  }
  return { group, caught, path: route(m.at, m.roll), joined: m.to !== HOME && mine.filter(at => at === m.to).length > group.length }
}
