// Trampoline: bounce higher by tapping just as you land on the mat. Up in the air, tap to start a somersault; land
// in the middle of one and you crash back to a little hop. Every somersault scores more the higher you bounce.
// A star hangs in the air: bounce up to it for extra points. Forty seconds; the most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner, seg } from '../draw.js'

export const TIME = 40, G = 900, MIN = 60, MAX = 320, BOOST = 1.25, LOSS = 0.85, WINDOW = 0.15, FLIP = 0.55, STUN = 1, STAR = 5

/** Air time for a bounce to height h. */
export const air = h => 2 * Math.sqrt((2 * h) / G)
/** The next bounce: timed taps climb, missed ones sink. */
export const next = (h, timed) => Math.max(MIN, Math.min(MAX, timed ? h * BOOST : h * LOSS))
/** Points for a somersault at height h. */
export const points = h => Math.round(h / 20)

export class Trampoline extends Scene {
  get hint() { return 'Tap as you land to bounce higher · tap in the air to somersault · catch the stars · land mid-flip and you crash' }

  build() {
    this.p = PLAYERS.map(() => ({ h: MIN, t0: 0, timed: false, flip: null, spins: 0, score: 0, stun: -9, up: 0, star: this.hang() }))
    this.end = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      // The wall of the hall: tall windows, a dado and climbing bars.
      const top = -this.H + 8, foot = -58, half = this.W / 2 - 8
      box(ctx, -half, top, half * 2, foot - top, '#CDE6F3', { stroke: C.ink, line: 4, r: 8 })
      box(ctx, -half + 2, foot - 34, half * 2 - 4, 32, '#8FBBD6')
      for (const x of [-52, 46]) {
        box(ctx, x - 34, top + 22, 68, this.H - 196, '#EAF7FF', { stroke: '#7FA9C4', line: 4, r: 10 })
        seg(ctx, x, top + 24, x, top + this.H - 176, '#7FA9C4', 3)
        seg(ctx, x - 32, top + 22 + (this.H - 196) / 2, x + 32, top + 22 + (this.H - 196) / 2, '#7FA9C4', 3)
      }
      for (const x of [-half + 14, -half + 54]) seg(ctx, x, top + 16, x, foot - 4, '#A8713D', 6)
      for (let y = top + 28; y < foot - 10; y += 19) seg(ctx, -half + 14, y, -half + 54, y, '#C98F55', 5)
    })
  }

  /** A star hangs somewhere above; whoever bounces up to it takes it, and the next one hangs elsewhere. */
  hang() { return 100 + Math.random() * (MAX - 130) }

  /** Seconds until this player next lands. */
  left(me) { return me.t0 + air(me.h) - this.time }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], t = this.time
    if (!this.live || this.over || t - me.stun < STUN) return
    // Near the mat: a push for the next bounce. Up in the air: a somersault.
    if (this.left(me) < WINDOW) {
      me.timed = true
      return sfx('tick')
    }
    if (me.flip === null) {
      me.flip = t
      sfx('tap')
    }
  }

  tick() {
    const t = this.time
    this.end ??= t + TIME
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.flip !== null && t - me.flip >= FLIP) {
        me.flip = null
        me.spins++
        me.score += points(me.h)
      }
      // Only on the way up, so that a star hung lower down waits for the next bounce.
      const k = Math.min(1, (t - me.t0) / air(me.h)), up = 4 * me.h * k * (1 - k) + 12, was = me.up
      me.up = up
      if (was < me.star && up >= me.star) {
        const q = this.sp(this.W / 2, 100 + (me.star * (this.H - 148)) / MAX, pl)
        this.spark(q.x, q.y, 240, C.yellow)
        me.star = this.hang()
        me.score += STAR
        this.pop(`Star! +${STAR}`, { players: [pl], size: 24, color: C.yellow, hold: 0.3 })
        sfx('note3')
      }
      if (this.left(me) > 0) continue
      if (me.flip !== null) {
        // Landed mid-somersault.
        Object.assign(me, { h: MIN, flip: null, stun: t, timed: false, t0: t })
        sfx('thud')
        buzz(30)
        continue
      }
      Object.assign(me, { h: next(me.h, me.timed), timed: false, t0: t })
      sfx('beat')
    }
    if (t >= this.end && !this.over) {
      const [a, b] = this.p.map(me => me.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const t = this.time, mat = 78, scale = (this.H - mat - 70) / MAX
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], k = Math.min(1, (t - me.t0) / air(me.h)), up = 4 * me.h * k * (1 - k), near = this.left(me) < WINDOW
      const dent = Math.max(0, 1 - up / 26) * 12, spin = me.flip !== null ? ((t - me.flip) / FLIP) * Math.PI * 2 : 0
      // How high: rungs on a pole, with this bounce marked.
      seg(ctx, 138, -mat, 138, -mat - 20 - MAX * scale, C.ink, 7)
      for (let h = 0; h <= MAX; h += 80) {
        seg(ctx, 130, -mat - 20 - h * scale, 146, -mat - 20 - h * scale, C.ink, 5)
        label(ctx, String(points(h)), 160, -mat - 20 - h * scale, 13)
      }
      const top = -mat - 20 - me.h * scale
      ctx.beginPath()
      ctx.moveTo(132, top)
      ctx.lineTo(112, top - 9)
      ctx.lineTo(112, top + 9)
      ctx.closePath()
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      // The trampoline: legs, rim, springs, and a mat that gives under the feet and glows when a push counts.
      for (const x of [-84, 84]) seg(ctx, x, -mat + 4, x * 1.08, -mat + 30, C.ink, 8)
      for (let i = -4; i <= 4; i++) seg(ctx, i * 22, -mat, i * 18, -mat + 4, '#DDE4F0', 3)
      ctx.beginPath()
      ctx.moveTo(-82, -mat)
      ctx.quadraticCurveTo(0, -mat + dent * 2, 82, -mat)
      ctx.lineWidth = 15
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.lineWidth = 8
      ctx.strokeStyle = near ? C.yellow : '#5B6CE0'
      ctx.stroke()
      const sy = -mat - 22 - me.star * scale
      ctx.beginPath()
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2 + Math.sin(t * 2) * 0.2, r = i % 2 ? 6.5 : 14; ctx.lineTo(Math.cos(a) * r, sy + Math.sin(a) * r) }
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.stroke()
      ctx.save()
      ctx.translate(0, -mat - 22 - up * scale + dent)
      ctx.rotate(spin)
      runner(ctx, 0, 0, 22, PLAYER_COLOR[pl], { stride: up > 12 ? Math.PI / 2 : 0, mood: t - me.stun < STUN ? 'sad' : 'happy' })
      ctx.restore()
      if (near && me.flip === null && this.live) label(ctx, 'Push!', -118, -mat - 4, 20, { fill: C.yellow })
      const secs = Math.max(0, Math.ceil((this.end ?? t + TIME) - t))
      label(ctx, `${me.score} points · ${me.spins} flips · ${secs} s`, 0, -24, 16)
    })
  }
}
