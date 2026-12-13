// Nine Around: a number counts the dark squares among its own square and the ones around it, nine at most. Tap to make a square dark,
// again to mark it light. The same board for both; first to make every number right.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'

export const N = 6
const SIDE = 50, Y = 205

export const around = i => {
  const out = []
  for (let r = -1; r < 2; r++) for (let c = -1; c < 2; c++) if (i % N + c >= 0 && i % N + c < N && i + r * N >= 0 && i + r * N < N * N) out.push(i + r * N + c)
  return out
}

/** The numbers shown, null where there is none; every square is counted by one at least. */
export function makeBoard(random = Math.random) {
  for (;;) {
    const dark = new Set([...Array(N * N).keys()].filter(() => random() < 0.52)), nums = [...Array(N * N).keys()].map(i => (random() < 0.6 ? around(i).filter(j => dark.has(j)).length : null))
    if (nums.every((_, i) => around(i).some(j => nums[j] !== null))) return nums
  }
}

export const right = (nums, dark, i) => nums[i] === around(i).filter(j => dark.has(j)).length
export const solved = (nums, dark) => nums.every((v, i) => v === null || right(nums, dark, i))

export class NineAround extends Scene {
  get hint() { return 'A number counts the dark squares in and around its own · tap: dark · again: light' }

  build() {
    this.nums = makeBoard()
    this.p = PLAYERS.map(() => ({ dark: new Set(), light: new Set() }))
  }

  at(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * SIDE, y: Y + ((N - 1) / 2 - Math.floor(i / N)) * SIDE } }

  drawStatic(ctx) { this.ground(ctx, 'pool') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.nums.findIndex((_, k) => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE / 2)
    if (!this.live || this.over || i < 0) return
    if (me.dark.delete(i)) me.light.add(i)
    else if (!me.light.delete(i)) me.dark.add(i)
    sfx(me.dark.has(i) ? 'tap' : 'tick')
    buzz(5)
    if (!solved(this.nums, me.dark)) return
    sfx('cheer')
    this.finish(pl)
  }

  good(pl) { return this.nums.filter((v, i) => v !== null && right(this.nums, this.p[pl].dark, i)).length }

  draw(ctx) {
    const all = this.nums.filter(v => v !== null).length
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, Y, pl), t = this.sp(this.W / 2, 32, pl)
      box(ctx, m.x - (N * SIDE) / 2 - 6, m.y - (N * SIDE) / 2 - 6, N * SIDE + 12, N * SIDE + 12, C.ink, { r: 14 })
      this.nums.forEach((v, i) => {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), dark = me.dark.has(i)
        box(ctx, p.x - SIDE / 2 + 1.5, p.y - SIDE / 2 + 1.5, SIDE - 3, SIDE - 3, dark ? PLAYER_COLOR[pl] : me.light.has(i) ? '#FFFDF4' : '#CFC8DF', { r: 7 })
        if (!this.live && !this.over) return
        if (v === null) { if (me.light.has(i)) { circle(ctx, p.x, p.y, 4); ctx.fillStyle = '#B5ACCB'; ctx.fill() } return }
        const left = around(i).filter(j => !me.light.has(j)).length, has = around(i).filter(j => me.dark.has(j)).length
        label(ctx, `${v}`, p.x, p.y, 25, { angle: a, fill: has === v ? '#9BE08A' : has > v || left < v ? '#FF8A7A' : C.white })
      })
      label(ctx, `${this.good(pl)} of ${all} right · them ${this.good(1 - pl)}`, t.x, t.y, 17, { angle: a })
    }
  }
}
