// Twenty-Four: the old card puzzle as a race. Four numbers, plus, minus, times and divided by, and it has to come to 24. Tap a
// number, a sign and another number, and they become one. The same numbers for both. First to solve three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const GOAL = 3, SIGNS = ['+', '−', '×', '÷']

/** What two numbers make, or null when it goes below zero or does not come out even. */
export const reckon = (a, sign, b) => [a + b, a >= b ? a - b : null, a * b, b && a % b === 0 ? a / b : null][SIGNS.indexOf(sign)]

/** In how many ways (up to `most`) the numbers come to 24. */
export function ways(nums, most = 3) {
  if (nums.length === 1) return +(nums[0] === 24)
  let n = 0
  for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length; j++) if (i !== j) for (const s of SIGNS) {
    const v = reckon(nums[i], s, nums[j])
    if (v !== null && n < most) n += ways([...nums.filter((_, k) => k !== i && k !== j), v], most - n)
  }
  return n
}

/** Four numbers up to nine with a good few ways to 24. */
export function hand(random = Math.random) {
  for (;;) {
    const nums = Array.from({ length: 4 }, () => 1 + Math.floor(random() * 9))
    if (ways(nums, 12) === 12) return nums
  }
}

export class TwentyFour extends Scene {
  get hint() { return 'Make 24 with all four numbers · tap a number, a sign, then another number · first to solve three' }

  build() {
    this.all = Array.from({ length: GOAL }, () => hand())
    this.p = PLAYERS.map(() => ({ k: 0, nums: [...this.all[0]], pick: null, sign: null }))
  }

  slot(i) { return { x: this.W / 2 + (i % 2 ? 72 : -72), y: i < 2 ? 320 : 226 } }
  sign(k) { return { x: this.W / 2 + (k - 1.5) * 78, y: 138 } }

  drawStatic(ctx) { this.ground(ctx, 'vault') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), on = (q, w, h) => Math.abs(q.x - l.x) < w && Math.abs(q.y - l.y) < h
    if (!this.live || this.over) return
    if (on({ x: this.W / 2, y: 74 }, 80, 24)) {
      sfx('tap')
      return Object.assign(me, { nums: [...this.all[me.k]], pick: null, sign: null })
    }
    const s = SIGNS.findIndex((_, k) => on(this.sign(k), 38, 32)), i = me.nums.findIndex((v, k) => v !== null && on(this.slot(k), 64, 44))
    if (s >= 0 && me.pick !== null) me.sign = me.sign === SIGNS[s] ? null : SIGNS[s]
    if (s >= 0 || i < 0) return sfx('tick')
    if (me.sign === null || i === me.pick) return (sfx('tick'), Object.assign(me, { pick: i === me.pick ? null : i, sign: null }))
    const v = reckon(me.nums[me.pick], me.sign, me.nums[i])
    if (v === null) {
      sfx('splat')
      buzz(25)
      return (me.sign = null)
    }
    me.nums[me.pick] = null
    me.nums[i] = v
    Object.assign(me, { pick: i, sign: null })
    sfx('tap')
    buzz(6)
    if (me.nums.filter(n => n !== null).length > 1) return
    if (v !== 24) return this.pop(`${v}, not 24`, { players: [pl], size: 30, hold: 0.2 })
    sfx('cheer')
    if (me.k === GOAL - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, nums: [...this.all[me.k + 1]], pick: null })
    this.pop('24!', { players: [pl], size: 44, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 30, pl)
      me.nums.forEach((v, i) => {
        if (v === null) return
        const q = this.slot(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - 62, p.y - 41, 124, 82, me.pick === i ? C.yellow : C.cream, { stroke: C.ink, line: 5, r: 20 })
        if (this.live || this.over) label(ctx, `${v}`, p.x, p.y, 40, { angle: a })
      })
      SIGNS.forEach((s, k) => {
        const q = this.sign(k), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - 33, p.y - 28, 66, 56, me.sign === s ? C.yellow : '#9FD3F5', { stroke: C.ink, line: 5, r: 18 })
        label(ctx, s, p.x, p.y, 34, { angle: a })
      })
      this.button(ctx, 'Start over', { x: this.W / 2, y: 74 }, pl, '#E6DFF2', 150)
      label(ctx, `Make 24 · you ${me.k} · them ${this.p[1 - pl].k} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
