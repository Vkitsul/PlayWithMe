// Letter Hunt: both players hunt the letters of one hidden word. In turn pick a letter: if it is in the word, every
// copy shows, you score one point for each and go again; if not, the turn passes. When the word is all shown the
// round ends. Three words; most points wins.

import { THEMES } from '../games/words.js'

export const WORDS = Object.values(THEMES).flatMap(t => t.split(' ')).filter(w => w.length >= 5)
export const ROUNDS = 3

const pick = random => WORDS[Math.floor(random() * WORDS.length)]

export const initial = (turn = 0, random = Math.random) => ({ word: pick(random), tried: [], turn, first: turn, round: 0, points: [0, 0] })

export const shown = s => [...s.word].every(ch => s.tried.includes(ch))
export const moves = s => (s.round >= ROUNDS ? [] : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(ch => !s.tried.includes(ch)).map(ch => ({ ch })))

export function play(s, m, random = Math.random) {
  const hits = [...s.word].filter(ch => ch === m.ch).length, points = [...s.points]
  points[s.turn] += hits
  const next = { ...s, tried: [...s.tried, m.ch], points, turn: hits ? s.turn : 1 - s.turn, hits }
  if (!shown(next)) return next
  const round = s.round + 1, first = 1 - s.first
  return { ...next, round, solved: s.word, ...(round < ROUNDS ? { word: pick(random), tried: [], turn: first, first } : {}) }
}

export const winner = s => (s.round < ROUNDS ? null : s.points[0] === s.points[1] ? -1 : s.points[0] > s.points[1] ? 0 : 1)
