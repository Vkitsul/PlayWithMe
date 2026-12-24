// Skate Park: the same row of boxes rolls towards both skaters. Tap to ollie; you are in the air for a moment, and a
// box that arrives while you are up is cleared: right at the top of the jump is a kickflip (3), anywhere else 1. A
// box that hits you on the ground is a crash: no points and a stumble. Most points after the last box wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, road, runner, seg } from '../draw.js'

export const BOXES = 30, AIR = 0.5, TOP = 0.07, SPEED = 300, ME = 70, STUMBLE = 1

/** When each box reaches the skaters, seconds after the start: gaps shrink as the run goes on. */
export function course(random = Math.random) {
  const out = []
  let t = 2.5
  for (let k = 0; k < BOXES; k++) {
    out.push(t)
    t += 0.75 + random() * (1.3 - (0.6 * k) / BOXES)
  }
  return out
}

/** Points for a box arriving `since` seconds after the jump, or null for a crash. */
export const clear = since => (since < 0 || since > AIR ? null : Math.abs(since - AIR / 2) < TOP ? 3 : 1)

export class SkatePark extends Scene {
  get hint() { return 'Tap to ollie over the boxes · at the top of the jump is a kickflip · a box on the ground is a crash' }

  build() {
    this.list = course()
    this.p = PLAYERS.map(() => ({ jump: -9, down: -9, hit: -9, k: 0, pts: 0 }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], t = this.time - (this.t0 ?? this.time)
    if (!this.live || this.over || t - me.jump < AIR || t < me.down) return
    me.jump = t
    sfx('tap')
  }

  tick() {
    if (this.t0 === null) this.t0 = this.time
    const t = this.time - this.t0
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      while (me.k < BOXES && this.list[me.k] <= t) {
        const at = this.list[me.k++], got = t < me.down ? 0 : clear(at - me.jump)
        if (got === null) {
          me.down = t + STUMBLE
          me.hit = t
          this.shake(5)
          const at = this.sp(this.W / 2, ME + 24, pl)
          this.confetti(at.x, at.y, ['#E0A060', '#A8703A', '#FFD9A3'], 18)
          sfx('thud')
          buzz(30)
          this.pop('Crash!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.3 })
        } else if (got) {
          me.pts += got
          sfx(got > 1 ? 'cheer' : 'pop')
          if (got > 1) this.pop('Kickflip!', { players: [pl], size: 28, color: C.yellow, hold: 0.2 })
        }
      }
    }
    if (!this.over && this.p.every(m => m.k >= BOXES)) {
      const [a, b] = this.p.map(m => m.pts)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const t = this.t0 === null ? 0 : this.time - this.t0
    for (const pl of this.halves(ctx)) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], air = t - me.jump < AIR ? (t - me.jump) / AIR : 0, up = Math.sin(air * Math.PI), down = t < me.down
      road(ctx, -74, -this.H + 6, 148, this.H - 46, '#B9B4C4', { shift: t * SPEED, lanes: 2, line: 'rgba(36,33,59,0.14)' })
      for (const side of [-1, 1]) {
        seg(ctx, side * 74, -44, side * 74, -this.H + 10, C.ink, 9)
        seg(ctx, side * 74, -44, side * 74, -this.H + 10, side < 0 ? '#FFC93D' : '#FF8F3A', 4)
      }
      for (let k = me.k; k < BOXES; k++) {
        const ly = ME + (this.list[k] - t) * SPEED
        if (ly > this.H - 14) break
        box(ctx, -32, -ly - 10, 64, 30, C.ink, { r: 6 })
        box(ctx, -32, -ly - 16, 64, 30, '#E0A060', { stroke: C.ink, line: 3, r: 6 })
        for (const d of [[-24, -10, 24, 8], [-24, 8, 24, -10]]) seg(ctx, d[0], -ly + d[1], d[2], -ly + d[3], '#A8703A', 4)
      }
      // A box that was hit goes spinning off the road.
      const f = t - me.hit
      if (f < 0.9) {
        ctx.save()
        ctx.translate((me.k % 2 ? 1 : -1) * f * 210, -ME - 26 - Math.sin(Math.min(1, f / 0.7) * Math.PI) * 60)
        ctx.rotate(f * 11)
        ctx.globalAlpha = Math.min(1, (0.9 - f) * 4)
        box(ctx, -32, -15, 64, 30, '#E0A060', { stroke: C.ink, line: 3, r: 6 })
        ctx.restore()
      }
      // Chalk dust where the wheels touch down.
      const since = t - me.jump - AIR
      if (since > 0 && since < 0.3) for (const s of [-1, 1]) disc(ctx, s * (16 + since * 70), -ME + 20, 7 * (1 - since / 0.3), 'rgba(255,255,255,0.7)', 0, false)
      ctx.globalAlpha = 0.3
      circle(ctx, up * 14, -ME + 6 + up * 16, 24 - up * 8)
      ctx.fillStyle = C.ink
      ctx.fill()
      ctx.globalAlpha = 1
      // The board turns once round its length at the top of the jump.
      ctx.save()
      ctx.translate(down ? Math.sin(f * 24) * 9 * Math.exp(-f * 4) : 0, -ME - up * 40)
      if (down) ctx.rotate(Math.PI * 2 * (1 - (1 - Math.min(1, f / 0.6)) ** 2))
      else ctx.rotate(Math.sin(t * 2.3) * 0.07)
      ctx.scale(1 + up * 0.4, 1 + up * 0.4)
      ctx.save()
      ctx.translate(0, 8)
      const flat = up ? Math.cos(air * Math.PI * 2) : 1
      ctx.scale(Math.max(0.15, Math.abs(flat)), 1)
      for (const y of [-17, 17]) for (const x of [-14, 14]) disc(ctx, x, y, 5, '#FFF3DE', 2.5, false)
      box(ctx, -13, -31, 26, 62, flat < 0 ? '#FF8F3A' : '#5A4A8A', { stroke: C.ink, line: 3, r: 13 })
      ctx.restore()
      runner(ctx, 0, -2, 18, PLAYER_COLOR[pl], { stride: up ? Math.PI / 2 : 0.5, mood: down ? 'sad' : 'happy' })
      ctx.restore()
      if (down) for (let i = 0; i < 3; i++) label(ctx, '★', Math.cos(this.time * 6 + i * 2.1) * 26, -ME - 26 + Math.sin(this.time * 6 + i * 2.1) * 7, 15, { fill: C.yellow })
      blob(ctx, 128, -ME - 4, 10, PLAYER_COLOR[1 - pl], { mood: t < this.p[1 - pl].down ? 'sad' : 'happy' })
      label(ctx, `${me.pts} points · them ${this.p[1 - pl].pts} · box ${Math.min(me.k + 1, BOXES)} of ${BOXES}`, 0, -22, 15)
    })
  }
}
