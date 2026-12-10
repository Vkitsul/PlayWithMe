// Jacks: tap your ball to toss it, grab jacks while it is up, then tap the ball again to catch it. Miss the catch
// and the jacks you grabbed spill back out. First to bank all ten wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const JACKS = 10
const AIR = 1.55, REACH = 30

export class Jacks extends Scene {
  get hint() { return 'Tap the ball to toss it, grab jacks, tap the ball again before it lands' }

  build() {
    this.ball = { x: this.W / 2, y: 74 }
    this.p = PLAYERS.map(() => ({ jacks: Array.from({ length: JACKS }, () => this.spot()), held: 0, bank: 0, up: false, t0: 0 }))
  }

  /** A random place for a jack, away from the ball and the middle line. */
  spot() { return { x: 34 + Math.random() * (this.W - 68), y: 140 + Math.random() * (this.H - 200), a: Math.random() * Math.PI } }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const me = this.p[pl], l = this.lp(x, y, pl), b = this.ball
    if (Math.hypot(l.x - b.x, l.y - b.y) < 46) {
      if (!me.up) {
        Object.assign(me, { up: true, t0: this.time, held: 0 })
        sfx('shoot')
        buzz(6)
        const t0 = me.t0
        this.after(AIR, () => me.up && me.t0 === t0 && this.drop(pl))
      } else if (this.time - me.t0 > 0.25) this.catch(pl)
      return
    }
    if (!me.up) return
    let best = -1, bd = REACH
    me.jacks.forEach((j, k) => {
      const d = Math.hypot(l.x - j.x, l.y - j.y)
      if (d < bd) (bd = d), (best = k)
    })
    if (best < 0) return
    me.jacks.splice(best, 1)
    me.held++
    sfx('tick')
    buzz(5)
  }

  catch(pl) {
    const me = this.p[pl]
    me.up = false
    me.bank += me.held
    sfx(me.held ? 'pop' : 'tap')
    buzz(12)
    if (me.held) this.pop(`+${me.held}`, { players: [pl], size: 32, color: C.yellow, hold: 0.15, at: { x: this.W / 2, y: 150 } })
    me.held = 0
    if (me.bank >= JACKS) {
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      this.finish(pl)
    }
  }

  drop(pl) {
    const me = this.p[pl]
    me.up = false
    for (let k = 0; k < me.held; k++) me.jacks.push(this.spot())
    if (me.held) this.pop('Dropped!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.2, at: { x: this.W / 2, y: 150 } })
    me.held = 0
    sfx('thud')
    buzz(25)
  }

  jack(ctx, x, y, a, color) {
    for (let k = 0; k < 3; k++) {
      const t = a + (k * Math.PI) / 3, dx = Math.cos(t) * 13, dy = Math.sin(t) * 13
      seg(ctx, x - dx, y - dy, x + dx, y + dy, C.ink, 7)
      seg(ctx, x - dx, y - dy, x + dx, y + dy, color, 3.5)
      for (const s of [-1, 1]) {
        circle(ctx, x + dx * s, y + dy * s, 3.6)
        ctx.fillStyle = color
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      for (const j of me.jacks) {
        const p = this.sp(j.x, j.y, pl)
        this.jack(ctx, p.x, p.y, j.a, '#C9CBD9')
      }
      const k = me.up ? Math.min(1, (this.time - me.t0) / AIR) : 0, h = Math.sin(k * Math.PI)
      const shadow = this.sp(this.ball.x, this.ball.y, pl), b = this.sp(this.ball.x, this.ball.y + h * 26, pl)
      ctx.beginPath()
      ctx.ellipse(shadow.x, shadow.y + 4, 18 - h * 8, 7 - h * 3, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      // Late in the fall the ball flashes: catch it now.
      disc(ctx, b.x, b.y, 18 + h * 14, k > 0.7 && Math.sin(this.time * 30) > 0 ? '#FFE48A' : PLAYER_COLOR[pl], 3)
      const t = this.sp(this.W / 2, 26, pl)
      label(ctx, `${me.bank} banked${me.held ? ` · ${me.held} in hand` : ''}`, t.x, t.y, 17, { angle: this.angle(pl), alpha: 0.9 })
      for (let i = 0; i < me.bank; i++) {
        const q = this.sp(22, 120 + i * 16, pl)
        this.jack(ctx, q.x, q.y, 0.3, PLAYER_COLOR[pl])
      }
    }
  }
}
