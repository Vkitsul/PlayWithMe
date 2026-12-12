// Asso piglia tutto, "the ace takes it all", a Scopa for the impatient (rules/scopa.js has everything else): an ace sweeps the
// whole table, but that is no scopa. If another ace lies there, it only takes that one.

import * as scopa from './scopa.js'

export const { GOAL, need, round, score, winner } = scopa

export function options(table, c) {
  const same = scopa.options(table, c)
  return scopa.valueOf(c) === 1 && table.length && !same.length ? [[...table]] : same
}

export function play(s, c, take = []) {
  const n = scopa.play(s, c, take, options)
  return scopa.valueOf(c) === 1 && take.length && scopa.valueOf(take[0]) !== 1 ? { ...n, scope: s.scope } : n
}
