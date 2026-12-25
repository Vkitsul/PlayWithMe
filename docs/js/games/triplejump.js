// Triple Jump: the runner sprints to the board on their own. Tap at the board to take off (past it is a foul, early
// loses distance). Then tap as you land from the hop and again from the step: the closer to the landing, the longer
// the next bound; tapping too soon or too late is a stumble that ends the jump. Best of three jumps wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

export const TRIES = 3, BOARD = 90, PX = 16, RUN = 1.7, SPEED = 80, FOUL = 6, FLY = 0.55, WIN = 0.22, BASE = [5.6, 4.6, 5.8], LANE = 200
const PIT = BOARD + 10 * PX, FANS = ['#FF8FA8', '#FFC93D', '#7BD88F', '#6CC3F0', '#C9A3F5', '#FF9F6B']

/** How much of the next bound you keep for a tap `off` seconds from the landing (null: a stumble). */
export const keep = off => (Math.abs(off) > WIN ? null : Math.min(1, 1 - 1.6 * (Math.abs(off) - 0.03)))

export class TripleJump extends Scene {
  get hint() { return 'Tap at the board to take off · tap again as you land from the hop and from the step · best of three' }

  build() { this.p = PLAYERS.map(() => ({ tries: 0, best: 0, marks: [], arcs: [], dents: [], spot: null, phase: 'wait', t0: null, at: 0, k: 0, len: 0 })) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      // The stand behind the track, its wall hung with pennants.
      box(ctx, -8, -this.H + 6, this.W + 16, this.H - LANE - 36, '#5A6BB8', { stroke: C.ink, line: 4, r: 0 })
      box(ctx, -8, -LANE - 52, this.W + 16, 24, '#F5F0FF', { stroke: C.ink, line: 4, r: 0 })
      for (let x = 14, k = 0; x < this.W; x += 26, k++) seg(ctx, x - 6, -LANE - 40, x + 6, -LANE - 40, FANS[k % FANS.length], 9)
      box(ctx, -8, -LANE - 24, this.W + 16, 58, '#D9744F', { stroke: C.ink, line: 4, r: 0 })
      for (const y of [-14, 24]) seg(ctx, -8, -LANE + y, PIT, -LANE + y, 'rgba(255,255,255,0.75)', 3)
      box(ctx, PIT, -LANE - 24, this.W - PIT + 8, 58, '#F2D49B', { stroke: C.ink, line: 4, r: 0 })
      // Raked sand, with the metres written along the far edge.
      for (let y = -6; y < 32; y += 7) seg(ctx, PIT + 7, -LANE + y, this.W + 4, -LANE + y, 'rgba(190,140,70,0.35)', 2)
      for (let m = 11; BOARD + m * PX < this.W - 6; m++) {
        seg(ctx, BOARD + m * PX, -LANE - 22, BOARD + m * PX, -LANE - (m % 2 ? 17 : 13), C.ink, 2)
        if (m % 2 === 0) label(ctx, `${m}`, BOARD + m * PX, -LANE - 5, 11, { fill: C.ink, outline: null })
      }
      box(ctx, BOARD - 5, -LANE - 24, 10, 58, C.white, { stroke: C.ink, line: 3, r: 2 })
      box(ctx, BOARD + 5, -LANE - 22, 5, 54, '#7BD88F')
    })
  }

  runUp(me) {
    me.phase = 'run'
    me.t0 = this.time
    me.arcs = []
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
    // They stay where they came down until the next run-up; sand flies up and keeps the print.
    me.spot = d ? BOARD + d * PX : BOARD + FOUL + 8
    const sand = me.spot > PIT, p = this.sp(me.spot, LANE - 18, pl)
    if (sand) me.dents.push(me.spot), this.spark(p.x, p.y, 260, '#F2D49B')
    this.puff(p.x, p.y, sand ? '#F2D49B' : '#E9A98C', sand ? 9 : 6, sand ? 10 : 5)
    if (d) me.arcs.push({ at: me.at, len: me.len })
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
      this.dust(me, pl)
      sfx('tap')
      return buzz(8)
    }
    if (me.phase !== 'air' || me.k >= 2) return
    const f = keep(t - FLY)
    if (f === null) return this.end(pl, me.at + me.len, 'Too soon!')
    me.arcs.push({ at: me.at, len: me.len })
    me.at += me.len
    this.dust(me, pl)
    me.k++
    me.len = BASE[me.k] * f
    me.t0 = this.time
    sfx(f > 0.95 ? 'pop' : 'tap')
    buzz(8)
  }

  dust(me, pl) {
    const p = this.sp(BOARD + me.at * PX, LANE - 18, pl)
    this.puff(p.x, p.y, '#F3C7B2', 6, 5)
  }

  /** How high a bound is `f` of the way through it: a true arc, higher when it is longer. */
  rise(len, f) { return 4 * f * (1 - f) * len * 6.6 }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], t = this.time - me.t0, glad = me.phase === 'air' ? 1 : 0.25
      for (let row = 0, y = LANE + 62; y < this.H - 6; row++, y += 24) for (let x = 12 + (row % 2) * 13, k = row * 3; x < this.W; x += 27, k++) {
        const v = -y - Math.abs(Math.sin(this.time * 6 + k * 1.7)) * 5 * glad
        disc(ctx, x, v, 9.5, FANS[(k * 5 + row) % FANS.length], 2.5, false)
        for (const e of [-3, 3]) disc(ctx, x + e, v - 1, 1.5, C.ink, 0, false)
      }
      box(ctx, -8, -this.H + 8, this.W + 16, this.H - LANE - 62, 'rgba(58,70,140,0.32)')
      for (const x of me.dents) {
        ctx.beginPath()
        ctx.ellipse(x, -LANE + 20, 15, 7, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#D9B273'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = '#B98B4C'
        ctx.stroke()
      }
      for (const o of me.arcs) for (let k = 1; k < 9; k++) disc(ctx, BOARD + (o.at + (o.len * k) / 9) * PX, -LANE - this.rise(o.len, k / 9), 2.4, 'rgba(255,255,255,0.8)', 0, false)
      for (const m of me.marks) {
        const x = BOARD + m * PX
        seg(ctx, x, -LANE + 34, x, -LANE + 56, C.ink, 3)
        box(ctx, x, -LANE + 46, 14, 11, m >= me.best ? C.yellow : C.white, { stroke: C.ink, line: 2, r: 2 })
      }
      const rest = me.phase === 'wait' && me.spot !== null && (t < -0.35 || me.tries >= TRIES)
      let x = rest ? me.spot : BOARD - SPEED * RUN, up = 0, f = 0
      if (me.phase === 'run') x = BOARD - SPEED * (RUN - t)
      if (me.phase === 'air') {
        f = Math.min(1, t / FLY)
        x = BOARD + (me.at + me.len * f) * PX
        up = this.rise(me.len, f)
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
      runner(ctx, x, -LANE - up + (rest ? 5 : 0), 20, PLAYER_COLOR[pl], { angle: rest ? -0.45 : me.phase === 'air' ? 0.35 - f * 0.6 : 0.1, stride: me.phase === 'air' ? Math.PI / 2 + me.k * Math.PI : x / 8 })
      // Hop, step and jump light up one after the other.
      ;['Hop', 'Step', 'Jump'].forEach((word, i) => {
        const on = me.phase === 'air' && me.k === i
        box(ctx, this.W / 2 - 126 + i * 86, -LANE + 72, 80, 28, on ? C.yellow : C.cream, { stroke: C.ink, line: 3, r: 10 })
        label(ctx, word, this.W / 2 - 86 + i * 86, -LANE + 86, 16, { fill: C.ink, outline: null })
      })
      label(ctx, `Jump ${Math.min(me.tries + 1, TRIES)} of ${TRIES} · best ${me.best.toFixed(2)} m · them ${this.p[1 - pl].best.toFixed(2)} m`, this.W / 2, -34, 15)
      if (me.phase === 'air' && me.k < 2) label(ctx, 'Tap as you land!', this.W / 2, -80, 20, { fill: C.yellow })
    })
  }
}
