// Tetherball: a ball on a rope swings round the pole in the middle. Tap the ball when it swings through your half to
// knock it your way: Blue winds it one way, Red the other. The nearer it is to straight in front of you, the harder the
// knock. Wind the rope all the way round the pole to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const WIN = 4 * 2 * Math.PI, ROPE = 170, WRAP = 4.2, PUSH = 3.6, MAXSPIN = 7, COOL = 0.35, TIME = 60
const DRAG = 0.25

/** How hard a knock is with the ball `off` (0 to 1) away from straight in front: 1.35 in front, 0.7 at the side. */
export const power = off => 1.35 - 0.65 * off

/** One step of the spin: a push of `dir` (+1 Blue, -1 Red, 0 none; more or less than 1 for a harder or softer knock) and drag. */
export function spin(w, dir, dt) {
  if (dir) w = Math.max(-MAXSPIN, Math.min(MAXSPIN, (Math.sign(w) === Math.sign(dir) ? w : 0) + dir * PUSH))
  return w * Math.exp(-DRAG * dt)
}

export class Tetherball extends Scene {
  get hint() { return 'Tap the ball in your half, best right in front of you · Blue winds it one way, Red the other · wind it round to win' }

  build() {
    this.ang = Math.PI / 2
    this.w0 = 1.2 * (Math.random() < 0.5 ? 1 : -1)
    this.wound = 0
    this.cool = [0, 0]
    this.left = TIME
  }

  get rope() { return Math.max(40, Math.min(ROPE, this.W * 0.42) - Math.abs(this.wound) * WRAP) }
  ball() { return { x: this.w / 2 + Math.cos(this.ang) * this.rope, y: this.midY + Math.sin(this.ang) * this.rope } }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    // The court: a ring split between the two players.
    for (const pl of PLAYERS) {
      ctx.beginPath()
      ctx.arc(this.w / 2, this.midY, ROPE + 24, pl ? Math.PI : 0, pl ? Math.PI * 2 : Math.PI)
      ctx.closePath()
      ctx.fillStyle = pl ? 'rgba(255,90,107,0.22)' : 'rgba(62,139,255,0.22)'
      ctx.fill()
    }
    for (const [w, col] of [[8, C.ink], [4, C.white]]) {
      ctx.beginPath()
      ctx.arc(this.w / 2, this.midY, ROPE + 24, 0, Math.PI * 2)
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.stroke()
      seg(ctx, this.w / 2 - ROPE - 24, this.midY, this.w / 2 + ROPE + 24, this.midY, col, w)
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time < this.cool[pl]) return
    const b = this.ball(), mine = (b.y > this.midY) === (pl === 0)
    if (!mine || Math.hypot(b.x - x, b.y - y) > 56) return
    this.cool[pl] = this.time + COOL
    const off = Math.abs(b.x - this.w / 2) / this.rope
    this.w0 = spin(this.w0, (pl ? -1 : 1) * power(off), 0)
    this.spark(b.x, b.y, 0.9 - 0.6 * off, off < 0.35 ? C.yellow : C.white)
    if (off < 0.35) this.pop('Smash!', { players: [pl], size: 26, color: C.yellow, hold: 0.15 })
    sfx(off < 0.35 ? 'big' : 'hit')
    buzz(off < 0.35 ? 20 : 10)
  }

  tick(dt) {
    this.w0 = spin(this.w0, 0, dt)
    this.ang += this.w0 * dt
    this.wound += this.w0 * dt
    if (Math.abs(this.wound) >= WIN && !this.over) {
      sfx('cheer')
      return this.finish(this.wound > 0 ? 0 : 1)
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    this.finish(Math.abs(this.wound) < Math.PI ? null : this.wound > 0 ? 0 : 1)
  }

  draw(ctx) {
    const b = this.ball()
    seg(ctx, this.w / 2, this.midY, b.x, b.y, C.ink, 6)
    seg(ctx, this.w / 2, this.midY, b.x, b.y, '#FFFDF7', 3)
    // The pole from above, with the rope already wound on it.
    disc(ctx, this.w / 2, this.midY, 15 + Math.min(9, Math.abs(this.wound) * 0.35), '#E9DDC2', 4)
    disc(ctx, this.w / 2, this.midY, 11, '#B9773F', 3, false)
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.rotate(this.ang * 2)
    disc(ctx, 0, 0, 21, C.yellow, 3.5)
    for (const u of [0, Math.PI]) {
      ctx.beginPath()
      ctx.arc(Math.cos(u) * 24, Math.sin(u) * 24, 17, u + Math.PI - 0.95, u + Math.PI + 0.95)
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.restore()
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 108, pl, () => {
      const p = this.lp(b.x, b.y, pl), hit = this.cool[pl] > this.time
      runner(ctx, Math.max(-70, Math.min(70, (p.x - this.W / 2) * 0.5)), hit ? -12 : 0, 20, PLAYER_COLOR[pl], { look: { x: p.x - this.W / 2, y: 108 - p.y }, mood: hit ? 'wow' : 'happy' })
    })
    // How far round each player has wound it.
    for (const pl of PLAYERS) {
      const share = Math.max(0, (pl ? -this.wound : this.wound) / WIN), a = this.angle(pl), p = this.sp(this.W / 2, 40, pl)
      box(ctx, p.x - 80, p.y - 7, 160, 14, 'rgba(36,33,59,0.4)', { r: 7 })
      box(ctx, p.x - 80, p.y - 7, 160 * share, 14, PLAYER_COLOR[pl], { r: 7 })
      const t = this.sp(this.W / 2, 66, pl)
      label(ctx, pl ? 'Wind it ↺' : 'Wind it ↻', t.x, t.y, 15, { angle: a, alpha: 0.8 })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
