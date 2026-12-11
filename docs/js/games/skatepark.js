// Skate Park: the same row of boxes rolls towards both skaters. Tap to ollie; you are in the air for a moment, and a
// box that arrives while you are up is cleared: right at the top of the jump is a kickflip (3), anywhere else 1. A
// box that hits you on the ground is a crash: no points and a stumble. Most points after the last box wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ jump: -9, down: -9, k: 0, pts: 0 }))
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
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (let k = me.k; k < BOXES; k++) {
        const ly = ME + (this.list[k] - t) * SPEED
        if (ly > this.H + 30) break
        const p = this.sp(this.W / 2, ly, pl)
        box(ctx, p.x - 28, p.y - 14, 56, 28, '#E0A060', { stroke: C.ink, line: 3, r: 5 })
      }
      const up = t - me.jump < AIR ? Math.sin(((t - me.jump) / AIR) * Math.PI) : 0, s = this.sp(this.W / 2, ME, pl)
      disc(ctx, s.x, s.y, 20, 'rgba(36,33,59,0.25)', 0, false)
      const b = this.sp(this.W / 2, ME + up * 26, pl)
      box(ctx, b.x - 24, b.y - 5, 48, 10, '#5A4A8A', { stroke: C.ink, line: 2, r: 5 })
      blob(ctx, b.x, b.y, 17 + up * 6, PLAYER_COLOR[pl], { angle: a, mood: t < me.down ? 'sad' : 'happy' })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.pts} points · them ${this.p[1 - pl].pts} · box ${Math.min(me.k + 1, BOXES)} of ${BOXES}`, l.x, l.y, 15, { angle: a })
    }
  }
}
