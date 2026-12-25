// Domino Run: a hand walks along the table, never at the same pace. Tap to stand a domino under it. A
// domino reaches the next one only if the gap is not too wide. At the end the longest unbroken row is pushed over, and
// its length is your points. Three rounds, each faster, the same hand for both.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const ROUNDS = 3, COUNT = 10, REACH = 38, CLOSE = 9, EDGE = 18
const FLOOR = 130, TALL = 46, PACE = [78, 100, 124], STEP = 0.09

/** The longest row that falls in one go: its first domino, how many fall and how long it is. */
export function falls(xs) {
  let best = { from: 0, n: 0, long: 0 }
  for (let from = 0, i = 0; i < xs.length; i++) {
    if (i && xs[i] - xs[i - 1] > REACH) from = i
    if (!best.n || xs[i] - xs[from] > best.long) best = { from, n: i - from + 1, long: xs[i] - xs[from] }
  }
  return best
}

export class DominoRun extends Scene {
  get hint() { return 'Tap to stand ten dominoes, close enough to knock each other down · the longest row scores most' }

  build() {
    this.round = 0
    this.lay()
    this.p = PLAYERS.map(() => ({ xs: [], score: 0 }))
  }

  lay() {
    this.hand = EDGE
    this.sway = Math.random() * 6
    this.falling = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.falling !== null || me.xs.length >= COUNT || this.hand - (me.xs.at(-1) ?? -99) < CLOSE) return
    me.xs.push(this.hand)
    me.set = this.time
    sfx('tick')
    buzz(6)
  }

  tick(dt) {
    if (this.falling !== null) return
    this.hand += PACE[this.round] * (1 + 0.45 * Math.sin(this.time * 2.6 + this.sway)) * dt
    if (this.hand < this.W - EDGE && this.p.some(me => me.xs.length < COUNT)) return
    this.falling = this.time + 0.5
    const most = Math.max(...this.p.map(me => falls(me.xs).n))
    for (let k = 0; k < most; k++) this.after(0.5 + k * STEP, () => sfx(`note${k % 4}`))
    this.after(0.8 + most * STEP, () => {
      for (const pl of PLAYERS) {
        const me = this.p[pl], far = Math.round(falls(me.xs).long)
        me.score += far
        this.pop(`+${far}`, { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.5 })
      }
    })
    this.after(2.4 + most * STEP, () => {
      if (++this.round >= ROUNDS) {
        const [a, b] = this.p.map(me => me.score)
        return this.finish(a === b ? null : a > b ? 0 : 1)
      }
      for (const me of this.p) me.xs = []
      this.lay()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), l = this.sp(0, FLOOR, pl), r = this.sp(this.W, FLOOR, pl), { from, n } = falls(me.xs)
      this.facing(ctx, this.W / 2, FLOOR, pl, () => {
        // A wooden shelf.
        box(ctx, -this.w / 2 - 6, -3, this.w + 12, 15, '#D99A5B', { stroke: C.ink, line: 3.5, r: 0 })
        for (let k = 0; k < 7; k++) seg(ctx, -this.W / 2 + 24 + k * 52, 5, -this.W / 2 + 50 + k * 52, 6, 'rgba(138,82,48,0.5)', 2.5)
      })
      // The row that would fall now, marked on the shelf.
      if (n > 1) this.facing(ctx, me.xs[from], FLOOR - 17, pl, () => { const w = me.xs[from + n - 1] - me.xs[from]; box(ctx, 0, -3, w, 7, C.yellow, { stroke: C.ink, line: 2.5, r: 3.5 }) })
      me.xs.forEach((x, i) => {
        const k = i - from
        const p = this.sp(x, FLOOR, pl), t = this.falling === null || k < 0 || k >= n ? 0 : Math.max(0, Math.min(1, (this.time - this.falling - k * STEP) / 0.3))
        // It comes to rest against its neighbour, 10 px thick: the wider the gap, the flatter it lies. The last one slaps the table.
        const rest = k === n - 1 ? 1.5 : Math.acos(Math.min(0.9, 10 / (me.xs[i + 1] - x))), slap = k === n - 1 && t === 1 ? Math.abs(Math.sin((this.time - this.falling - k * STEP) * 22)) * 0.16 * Math.exp(-(this.time - this.falling - k * STEP - 0.3) * 9) : 0
        // A fresh one rocks before it stands still.
        const rock = i === me.xs.length - 1 && this.falling === null ? Math.sin(this.time * 32) * 0.13 * Math.max(0, 1 - (this.time - (me.set ?? -9)) * 3) : 0
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a + t ** 2.4 * rest - slap + rock)
        box(ctx, -5, -TALL, 10, TALL - 3, i % 2 ? PLAYER_COLOR[pl] : C.cream, { stroke: C.ink, line: 3, r: 3 })
        seg(ctx, -3, -TALL / 2 - 1, 3, -TALL / 2 - 1, C.ink, 2)
        for (const y of [-TALL * 0.75, -TALL * 0.27]) disc(ctx, 0, y, 2, i % 2 ? C.white : C.ink, 0, false)
        ctx.restore()
      })
      if (this.falling === null) {
        const h = this.sp(this.hand, FLOOR + 84, pl), g = this.sp(this.hand, FLOOR + 56, pl), done = me.xs.length >= COUNT
        seg(ctx, h.x, h.y, g.x, g.y, C.ink, 5)
        blob(ctx, h.x, h.y, 17, done ? '#B8BFCE' : PLAYER_COLOR[pl], { angle: a, look: g })
        if (!done) this.facing(ctx, this.hand, FLOOR + 56, pl, () => box(ctx, -5, -6, 10, TALL - 8, me.xs.length % 2 ? PLAYER_COLOR[pl] : C.cream, { stroke: C.ink, line: 3, r: 3 }))
      }
      const t = this.sp(this.W / 2, 24, pl), q = this.sp(this.W / 2, 62, pl)
      label(ctx, `Round ${this.round + 1} of ${ROUNDS} · you ${me.score} · them ${this.p[1 - pl].score}`, t.x, t.y, 17, { angle: a })
      label(ctx, `${COUNT - me.xs.length} left`, q.x, q.y, 20, { angle: a })
    }
  }
}
