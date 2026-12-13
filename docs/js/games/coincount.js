// Small Change: a handful of coins on the counter. How much is it? (Scene from Clock Time.)

import { C, disc, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const COINS = [1, 2, 5, 10, 20, 50]
const R = { 1: 17, 2: 20, 5: 22, 10: 21, 20: 24, 50: 27 }, COLOR = { 1: '#E39A6B', 2: '#E39A6B', 5: '#E39A6B', 10: '#FFD24A', 20: '#FFD24A', 50: '#FFD24A' }

/** Five to eight coins lying apart, what they are worth, and three sums that are near it. */
export function handful(random = Math.random) {
  const pick = a => a[Math.floor(random() * a.length)], many = 5 + Math.floor(random() * 4), coins = []
  for (let tries = 0; coins.length < many;) {
    const v = pick(COINS), c = { v, x: 60 + random() * 258, y: 190 + random() * 160 }
    if (coins.every(o => Math.hypot(o.x - c.x, o.y - c.y) > R[o.v] + R[v] + 4)) coins.push(c)
    else if (++tries > 200) { tries = 0; coins.length = 0 }
  }
  const right = coins.reduce((s, c) => s + c.v, 0), wrong = new Set()
  while (wrong.size < 3) { const w = right + pick([-1, 1]) * pick([1, 2, 5, 5, 10, 10, 20]); if (w > 0) wrong.add(w) }
  const answer = Math.floor(random() * 4), choices = [...wrong].map(v => `${v} c`)
  choices.splice(answer, 0, `${right} c`)
  return { coins, choices, answer, right }
}

export class CoinCount extends ClockTime {
  get hint() { return 'How much are the coins worth together? · first to seven' }
  ask() { return handful() }

  drawStatic(ctx) { this.ground(ctx, 'vault') }

  prompt(ctx, pl, a) {
    if (this.live || this.over) for (const c of this.q.coins) {
      const p = this.sp(c.x, c.y, pl)
      disc(ctx, p.x, p.y, R[c.v], COLOR[c.v], 4)
      label(ctx, `${c.v}`, p.x, p.y, R[c.v] * 0.95, { angle: a })
    }
  }
}
