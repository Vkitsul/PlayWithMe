// Triple Jump: the runner sprints to the board on their own. Tap at the board to take off (past it is a foul, early
// loses distance). Then tap as you land from the hop and again from the step: the closer to the landing, the longer
// the next bound; tapping too soon or too late is a stumble that ends the jump. Best of three jumps wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, runner, seg } from '../draw.js'

export const TRIES = 3, BOARD = 90, PX = 16, RUN = 1.7, SPEED = 80, FOUL = 6, FLY = 0.55, WIN = 0.22, BASE = [5.6, 4.6, 5.8], LANE = 200

/** How much of the next bound you keep for a tap `off` seconds from the landing (null: a stumble). */
export const keep = off => (Math.abs(off) > WIN ? null : Math.min(1, 1 - 1.6 * (Math.abs(off) - 0.03)))

export class TripleJump extends Scene {
  get hint() { return 'Tap at the board to take off · tap again as you land from the hop and from the step · best of three' }

  build() { this.p = PLAYERS.map(() => ({ tries: 0, best: 0, marks: [], phase: 'wait', t0: null, at: 0, k: 0, len: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const pit = BOARD + 10 * PX
      box(ctx, -8, -LANE - 24, this.W + 16, 48, '#D9744F', { stroke: C.ink, line: 4, r: 0 })
      for (let x = 0; x < pit; x += 40) seg(ctx, x, -LANE, x + 20, -LANE, 'rgba(255,255,255,0.5)', 3)
      box(ctx, pit, -LANE - 24, this.W - pit + 8, 48, '#F2D49B', { stroke: C.ink, line: 4, r: 0 })
      box(ctx, BOARD - 5, -LANE - 24, 10, 48, C.white, { stroke: C.ink, line: 3, r: 2 })
    })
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
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], t = this.time - me.t0
      for (const m of me.marks) {
        const x = BOARD + m * PX
        seg(ctx, x, -LANE + 24, x, -LANE + 48, C.ink, 3)
        box(ctx, x, -LANE + 38, 14, 11, m >= me.best ? C.yellow : C.white, { stroke: C.ink, line: 2, r: 2 })
      }
      let x = BOARD - SPEED * RUN, up = 0, f = 0
      if (me.phase === 'run') x = BOARD - SPEED * (RUN - t)
      if (me.phase === 'air') {
        f = Math.min(1, t / FLY)
        x = BOARD + (me.at + me.len * f) * PX
        up = Math.sin(f * Math.PI) * (me.k === 2 ? 40 : 28)
        // The shrinking ring shows when you land.
        if (me.k < 2) for (const [w, col] of [[9, C.ink], [5, C.yellow]]) {
          circle(ctx, BOARD + (me.at + me.len) * PX, -LANE, 14 + 40 * Math.max(0, 1 - f))
          ctx.lineWidth = w
          ctx.strokeStyle = col
          ctx.stroke()
        }
      }
      ctx.beginPath()
      ctx.ellipse(x, -LANE + 18, 17 - up * 0.2, 6, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.28)'
      ctx.fill()
      runner(ctx, x, -LANE - up, 20, PLAYER_COLOR[pl], { angle: me.phase === 'air' ? 0.35 - f * 0.6 : 0.1, stride: me.phase === 'air' ? Math.PI / 2 + me.k * Math.PI : x / 8 })
      // Hop, step and jump light up one after the other.
      ;['Hop', 'Step', 'Jump'].forEach((word, i) => {
        const on = me.phase === 'air' && me.k === i
        box(ctx, this.W / 2 - 126 + i * 86, -LANE + 72, 80, 28, on ? C.yellow : C.cream, { stroke: C.ink, line: 3, r: 10 })
        label(ctx, word, this.W / 2 - 86 + i * 86, -LANE + 86, 16, { fill: C.ink, outline: null })
      })
      label(ctx, `Jump ${Math.min(me.tries + 1, TRIES)} of ${TRIES} · best ${me.best.toFixed(2)} m · them ${this.p[1 - pl].best.toFixed(2)} m`, this.W / 2, -34, 15)
      if (me.phase === 'air' && me.k < 2) label(ctx, 'Tap as you land!', this.W / 2, -LANE - 92, 20, { fill: C.yellow })
    })
  }
}
