// Wrecking Ball: drag the crane along its rail and the ball on its rope swings after it. The rail is too short to reach the crates, so swing
// the ball up to them. Two crates stand there at a time, the same for both; first to fifteen.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = 15, ROPE = 222, BALL = 23, CRATE = 34
const RAIL = 366, GRAVITY = 1900, EASE = 0.22, ENDS = [128, 250]

/** Where the crates stand, left and right in turn; the higher, the bigger the swing it takes. */
export function yard(random = Math.random) {
  return Array.from({ length: GOAL + 2 }, (_, i) => ({ x: i % 2 ? 306 + random() * 40 : 72 - random() * 40, y: 160 + random() * (34 + 3 * i) }))
}

export const fresh = () => ({ x: 189, v: 0, th: 0, w: 0, to: 189, n: 0, gone: new Set() })
export const ball = me => ({ x: me.x + Math.sin(me.th) * ROPE, y: RAIL - Math.cos(me.th) * ROPE })
/** The crates standing now. */
export const open = (me, crates) => crates.map((_, i) => i).filter(i => !me.gone.has(i)).slice(0, 2)

/** Move the crane and the ball for dt; gives the crate it knocked down, or null. */
export function swing(me, crates, dt) {
  const want = Math.max(-430, Math.min(430, (me.to - me.x) * 9)), a = Math.max(-2600, Math.min(2600, (want - me.v) / dt)), x = Math.max(ENDS[0], Math.min(ENDS[1], me.x + (me.v + a * dt) * dt)), v = (x - me.x) / dt
  me.w += (-(GRAVITY / ROPE) * Math.sin(me.th) - ((v - me.v) / dt / ROPE) * Math.cos(me.th) - me.w * EASE) * dt
  me.th = Math.max(-1.5, Math.min(1.5, me.th + me.w * dt))
  if (Math.abs(me.th) === 1.5) me.w = 0
  me.x = x
  me.v = v
  const b = ball(me), i = open(me, crates).find(i => Math.hypot(Math.max(0, Math.abs(crates[i].x - b.x) - CRATE / 2), Math.max(0, Math.abs(crates[i].y - b.y) - CRATE / 2)) < BALL)
  if (i === undefined) return null
  me.gone.add(i)
  me.n++
  me.w *= 0.7
  return i
}

export class WreckingBall extends Scene {
  get hint() { return 'Drag the crane to and fro · swing the ball into the crates · first to fifteen' }

  build() {
    this.crates = yard()
    this.p = PLAYERS.map(fresh)
  }

  drawStatic(ctx) { this.ground(ctx, 'dojo') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live && !this.over) this.p[pl].to = this.lp(x, y, pl).x }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], i = swing(me, this.crates, dt)
      if (i === null) continue
      const s = this.sp(this.crates[i].x, this.crates[i].y, pl)
      sfx('boom')
      buzz(18)
      this.puff(s.x, s.y, '#C98B4F', 18, 9)
      this.spark?.(s.x, s.y, C.yellow)
      if (me.n === GOAL) { sfx('cheer'); return this.finish(pl) }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], b = ball(me), t = this.sp(this.W / 2, 28, pl)
      this.local(ctx, pl, () => {
        for (const [w, col] of [[13, C.ink], [6, '#F2B632']]) seg(ctx, ENDS[0] - 26, RAIL + 10, ENDS[1] + 26, RAIL + 10, col, w)
        if (this.live || this.over) for (const i of open(me, this.crates)) {
          const c = this.crates[i], h = CRATE / 2
          for (const [w, col] of [[15, C.ink], [8, '#9AA3B5']]) seg(ctx, c.x, 50, c.x, c.y - h, col, w)
          box(ctx, c.x - h, c.y - h, CRATE, CRATE, '#D99A55', { stroke: C.ink, line: 4, r: 5 })
          for (const d of [-1, 1]) seg(ctx, c.x - h + 6, c.y - d * (h - 6), c.x + h - 6, c.y + d * (h - 6), '#9C6431', 4)
        }
        for (const [w, col] of [[7, C.ink], [3, '#C9D3E0']]) seg(ctx, me.x, RAIL, b.x, b.y, col, w)
        box(ctx, me.x - 24, RAIL - 12, 48, 26, '#F2B632', { stroke: C.ink, line: 4, r: 8 })
        // Stripes of a building site along the cab.
        for (const d of [-16, -4, 8]) seg(ctx, me.x + d, RAIL - 8, me.x + d + 8, RAIL + 10, 'rgba(36,33,59,0.35)', 5)
      })
      const cab = this.sp(me.x, RAIL + 1, pl), iron = this.sp(b.x, b.y, pl), fast = Math.abs(me.w) > 1.5
      blob(ctx, cab.x, cab.y, 15, PLAYER_COLOR[pl], { angle: this.angle(pl), look: iron })
      blob(ctx, iron.x, iron.y, BALL, '#7A84A0', { angle: this.angle(pl) + me.th * (pl ? 1 : -1), mood: fast ? 'wow' : 'happy' })
      label(ctx, `${me.n} of ${GOAL} crates · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
  }
}
