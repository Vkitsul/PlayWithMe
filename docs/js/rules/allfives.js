// All Fives, the dominoes of the pubs: played as Dominoes (rules/dominoes.js), but whenever the open ends add up to a multiple of five you
// score that many. A double at an end counts twice. Who goes out also scores the pips left in the other hand, to the nearest five.

import { pips } from './dominoes.js'

export const GOAL = 100

/** The open ends of the line, added up. */
export function open(s) {
  if (s.line.length < 2) return s.line.length ? s.ends[0] + s.ends[1] : 0
  return [0, 1].reduce((n, e) => { const last = s.line.findLast(p => p.end === e) ?? s.line[0]; return n + s.ends[e] * (last.inner === last.outer ? 2 : 1) }, 0)
}

export const score = s => (open(s) % 5 ? 0 : open(s))
export const rest = s => (s.won === null ? 0 : 5 * Math.round((pips(s.hands[1 - s.won]) - pips(s.hands[s.won])) / 5))
