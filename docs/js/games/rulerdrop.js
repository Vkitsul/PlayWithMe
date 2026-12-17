// Ruler Drop, the old test of reflexes: a ruler hangs between your fingers and falls without warning. Tap to catch it. Both
// fall together; the fewer centimetres go by, the better. Grab before it falls and the round is theirs. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = 5, LENGTH = 30, FALL = 0.6
const CM = 7, HAND = 128

/** Centimetres fallen after t seconds. */
export const fallen = t => (t <= 0 ? 0 : LENGTH * (t / FALL) ** 2)

/** Who wins the round: catches are seconds after the start, -1 is too early, Infinity a miss. Null: nobody. */
export function round([a, b]) {
  const v = [a, b].map(t => (t < 0 ? Infinity : t)), early = [a < 0, b < 0]
  if (early[0] !== early[1]) return early[0] ? 1 : 0
  return v[0] === v[1] ? null : v[0] < v[1] ? 0 : 1
}

export class RulerDrop extends Scene {
  get hint() { return 'Wait for the ruler to fall, then tap to catch it · never too early · first to five' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.next() }

  next() {
    this.go = this.time + 1.2 + Math.random() * 3
    this.got = [null, null]
    this.shown = false
  }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.shown || this.got[pl] !== null) return
    const t = this.time - this.go
    this.got[pl] = t < 0 ? -1 : t
    sfx(t < 0 ? 'splat' : 'hit')
    buzz(t < 0 ? 30 : 10)
    // Too early ends the round at once: there is nothing left to wait for.
    if (t < 0) this.settle()
  }

  tick() {
    if (this.shown || this.time < this.go) return
    for (const pl of PLAYERS) if (this.got[pl] === null && this.time - this.go > FALL) this.got[pl] = Infinity
    if (!this.got.includes(null)) this.settle()
  }

  settle() {
    this.shown = true
    const won = round(this.got)
    if (won !== null) {
      this.score[won]++
      this.pop(this.got[1 - won] < 0 ? 'They were early!' : 'Quicker!', { players: [won], size: 30, color: PLAYER_COLOR[won], hold: 0.3 })
      if (this.score[won] >= GOAL) return this.after(1.2, () => this.finish(won))
    }
    this.after(2, () => this.next())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), got = this.got[pl], t = got === null ? this.time - this.go : got < 0 ? 0 : Math.min(got, FALL + (this.shown ? 1 : 0))
      // A missed ruler is gone; a caught one stays where it was caught.
      const cm = got === Infinity ? null : Math.min(LENGTH, fallen(t))
      const hand = (x, s) => {
        const p = this.sp(x, HAND, pl), q = this.sp(x - s * 60, HAND - 26, pl)
        seg(ctx, q.x, q.y, p.x, p.y, C.ink, 30)
        seg(ctx, q.x, q.y, p.x, p.y, PLAYER_COLOR[pl], 22)
        // A white cuff, and the lines between the fingers.
        this.facing(ctx, x - s * 34, HAND - 15, pl, () => { ctx.rotate(-s * 0.41); for (const [w, col] of [[15, C.ink], [8, C.white]]) seg(ctx, 0, -11, 0, 11, col, w) })
        this.facing(ctx, x, HAND, pl, () => { for (const y of [-4, 3]) seg(ctx, -s * 4, y, s * 8, y, 'rgba(36,33,59,0.45)', 2.5) })
      }
      const open = got === null ? 17 : 10
      hand(this.W / 2 - 24 - open, 1)
      if (cm !== null) {
        const b = HAND - cm * CM, u = this.sp(this.W / 2 - 24, b, pl), v = this.sp(this.W / 2 + 24, b + LENGTH * CM, pl)
        box(ctx, Math.min(u.x, v.x), Math.min(u.y, v.y), 48, LENGTH * CM, '#FFD98A', { stroke: C.ink, line: 4, r: 6 })
        for (let k = 1; k < LENGTH; k++) {
          const p = this.sp(this.W / 2 - 22, b + k * CM, pl), q = this.sp(this.W / 2 - (k % 5 ? 12 : 2), b + k * CM, pl)
          seg(ctx, p.x, p.y, q.x, q.y, C.ink, 1.5)
          if (k % 10 === 0) { const n = this.sp(this.W / 2 + 11, b + k * CM, pl); label(ctx, `${k}`, n.x, n.y, 14, { angle: a }) }
        }
      }
      hand(this.W / 2 + 24 + open, -1)
      const face = this.sp(62, 190, pl), s = this.sp(this.W / 2, 36, pl)
      blob(ctx, face.x, face.y, 34, PLAYER_COLOR[pl], { angle: a, look: this.sp(this.W / 2, HAND, pl), mood: got === null ? (t > 0 ? 'wow' : 'happy') : got < 0 || got === Infinity ? 'sad' : 'happy' })
      if (got !== null) { const r = this.sp(this.W / 2 + 112, 190, pl); label(ctx, got < 0 ? 'Too early' : got === Infinity ? 'Missed' : `${fallen(got).toFixed(1)} cm`, r.x, r.y, 24, { angle: a, fill: C.yellow }) }
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, s.x, s.y, 18, { angle: a })
    }
  }
}
