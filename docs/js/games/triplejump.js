// Triple Jump: the runner sprints to the board on their own. Tap at the board to take off (past it is a foul, early
// loses distance). Then tap as you land from the hop and again from the step: the closer to the landing, the longer
// the next bound; tapping too soon or too late is a stumble that ends the jump. Best of three jumps wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, label } from '../draw.js'

export const TRIES = 3, BOARD = 90, PX = 16, RUN = 1.7, SPEED = 80, FOUL = 6, FLY = 0.55, WIN = 0.22, BASE = [5.6, 4.6, 5.8], LANE = 200

/** How much of the next bound you keep for a tap `off` seconds from the landing (null: a stumble). */
export const keep = off => (Math.abs(off) > WIN ? null : Math.min(1, 1 - 1.6 * (Math.abs(off) - 0.03)))

export class TripleJump extends Scene {
  get hint() { return 'Tap at the board to take off · tap again as you land from the hop and from the step · best of three' }

  build() { this.p = PLAYERS.map(() => ({ tries: 0, best: 0, marks: [], phase: 'wait', t0: null, at: 0, k: 0, len: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    for (const pl of PLAYERS) {
      const a = this.sp(0, LANE, pl), b = this.sp(this.W, LANE, pl)
      const x0 = Math.min(a.x, b.x), y = a.y
      box(ctx, x0, y - 22, this.W, 44, '#C9774A', { r: 0 })
      const pit = this.sp(BOARD + 10 * PX, LANE, pl), end = this.sp(this.W, LANE, pl)
      box(ctx, Math.min(pit.x, end.x), y - 22, Math.abs(end.x - pit.x), 44, '#F2D49B', { r: 0 })
      const bd = this.sp(BOARD, LANE, pl)
      box(ctx, bd.x - 3, y - 22, 6, 44, C.white, { r: 0 })
    }
  }

  runUp(me) {
    me.phase = 'run'
    me.t0 = this.time
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // A short breath before the first run-up.
      if (me.t0 === null) me.t0 = this.time + 0.8
      const t = this.time - me.t0
      if (me.phase === 'wait' && me.tries < TRIES && this.time >= me.t0) this.runUp(me)
      else if (me.phase === 'run' && BOARD - SPEED * (RUN - t) > BOARD + FOUL) this.end(pl, 0, 'Foul!')
      else if (me.phase === 'air' && t > FLY + (me.k < 2 ? WIN : 0)) this.end(pl, me.at + me.len, me.k < 2 ? 'Stumble!' : null)
    }
    if (!this.over && this.p.every(m => m.tries >= TRIES && m.phase === 'wait')) {
      const [a, b] = this.p.map(m => m.best)
      this.finish(Math.abs(a - b) < 0.005 ? null : a > b ? 0 : 1)
    }
  }

  end(pl, d, why) {
    const me = this.p[pl]
    d = Math.max(0, d)
    me.tries++
    me.phase = 'wait'
    me.t0 = this.time + 1.4
    me.best = Math.max(me.best, d)
    if (d) me.marks.push(d)
    sfx(d ? 'thud' : 'splat')
    if (why) this.pop(why, { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3 })
    this.pop(`${d.toFixed(2)} m`, { players: [pl], size: 34, color: d && d >= me.best ? C.yellow : C.white, hold: 0.6 })
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], t = this.time - me.t0
    if (!this.live || this.over) return
    if (me.phase === 'run') {
      const px = BOARD - SPEED * (RUN - t)
      if (px > BOARD + FOUL) return this.end(pl, 0, 'Foul!')
      me.phase = 'air'
      me.t0 = this.time
      me.k = 0
      me.at = -(BOARD - px) / PX
      me.len = BASE[0]
      sfx('tap')
      return buzz(8)
    }
    if (me.phase !== 'air' || me.k >= 2) return
    const f = keep(t - FLY)
    if (f === null) return this.end(pl, me.at + me.len, 'Too soon!')
    me.at += me.len
    me.k++
    me.len = BASE[me.k] * f
    me.t0 = this.time
    sfx(f > 0.95 ? 'pop' : 'tap')
    buzz(8)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.time - me.t0
      for (const m of me.marks) {
        const q = this.sp(BOARD + m * PX, LANE - 26, pl)
        box(ctx, q.x - 2, q.y - 6, 4, 12, m >= me.best ? C.yellow : 'rgba(255,255,255,0.6)', { r: 2 })
      }
      let x = BOARD - SPEED * RUN, up = 0
      if (me.phase === 'run') x = BOARD - SPEED * (RUN - t)
      if (me.phase === 'air') {
        const f = Math.min(1, t / FLY)
        x = BOARD + (me.at + me.len * f) * PX
        up = Math.sin(f * Math.PI) * (me.k === 2 ? 40 : 28)
        // The shrinking ring shows when you land.
        if (me.k < 2) {
          const ring = this.sp(BOARD + (me.at + me.len) * PX, LANE, pl)
          circle(ctx, ring.x, ring.y, 12 + 40 * Math.max(0, 1 - f))
          ctx.lineWidth = 3
          ctx.strokeStyle = PLAYER_COLOR[pl]
          ctx.stroke()
        }
      }
      const p = this.sp(x, LANE + up, pl)
      blob(ctx, p.x, p.y, 16, PLAYER_COLOR[pl], { angle: a })
      const l = this.sp(this.W / 2, 30, pl)
      label(ctx, `Jump ${Math.min(me.tries + 1, TRIES)} of ${TRIES} · best ${me.best.toFixed(2)} m · them ${this.p[1 - pl].best.toFixed(2)} m`, l.x, l.y, 15, { angle: a })
      if (me.phase === 'air' && me.k < 2) {
        const h = this.sp(this.W / 2, 330, pl)
        label(ctx, me.k ? 'Step… tap as you land!' : 'Hop… tap as you land!', h.x, h.y, 17, { angle: a, fill: C.yellow })
      }
    }
  }
}
