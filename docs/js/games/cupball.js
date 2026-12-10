// Cup & Ball: flick up to toss the ball on its string, slide your finger to move the cup under it, and catch it as it
// falls. Each catch scores; a miss drops your run. Higher tosses score more. Most points in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const TIME = 45, CUP = 26, BALL = 11
const GRAVITY = 900

/** Points for a catch after a toss that peaked `rise` pixels above the cup. */
export const points = rise => (rise > 300 ? 3 : rise > 160 ? 2 : 1)

/** Whether a falling ball at x, crossing the rim, lands in a cup at cx. */
export const caught = (x, cx) => Math.abs(x - cx) < CUP - BALL * 0.4

export class CupAndBall extends Scene {
  get hint() { return 'Flick up to toss · slide to move the cup · catch it on the way down · higher tosses score more' }

  build() {
    this.left = TIME
    this.c = PLAYERS.map(() => ({ cx: this.W / 2, ball: null, pts: 0, touch: null }))
  }

  get rim() { return 110 }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    this.c[pl].touch = { id, x: l.x, y: l.y, t: this.time }
  }

  touchMove(id, x, y) {
    for (const [pl, me] of this.c.entries()) if (me.touch?.id === id) me.cx = Math.max(CUP, Math.min(this.W - CUP, me.cx + this.lp(x, y, pl).x - me.touch.x)), (me.touch.x = this.lp(x, y, pl).x)
  }

  touchUp(id, x, y) {
    for (const [pl, me] of this.c.entries()) {
      if (me.touch?.id !== id) continue
      const l = this.lp(x, y, pl), vy = (l.y - me.touch.y) / Math.max(0.05, this.time - me.touch.t)
      me.touch = null
      if (!this.live || this.over || me.ball || vy < 250) continue
      me.ball = { x: me.cx, y: this.rim + 4, vx: (Math.random() - 0.5) * 260, vy: Math.min(1100, vy * 0.9), top: this.rim }
      sfx('shoot')
      buzz(5)
    }
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.c[pl], b = me.ball
      if (!b) continue
      const was = b.y
      b.vy -= GRAVITY * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.top = Math.max(b.top, b.y)
      if (b.x < BALL || b.x > this.W - BALL) b.vx = -b.vx
      if (!(b.vy < 0 && was >= this.rim && b.y < this.rim)) continue
      me.ball = null
      if (caught(b.x, me.cx)) {
        const got = points(b.top - this.rim)
        me.pts += got
        sfx(got > 1 ? 'big' : 'pop')
        buzz(12)
        this.pop(`+${got}`, { players: [pl], size: 28, color: C.yellow, hold: 0.2, at: { x: this.W / 2, y: this.H * 0.6 } })
      } else {
        sfx('thud')
        buzz(20)
      }
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.c.map(me => me.pts)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.c[pl], a = this.angle(pl), cup = this.sp(me.cx, this.rim - 18, pl), b = me.ball ?? { x: me.cx, y: this.rim + 2 }
      const ball = this.sp(b.x, b.y, pl), rim = this.sp(me.cx, this.rim, pl), stick = this.sp(me.cx, this.rim - 70, pl)
      ctx.save()
      ctx.setLineDash([4, 5])
      seg(ctx, rim.x, rim.y, ball.x, ball.y, 'rgba(36,33,59,0.6)', 2)
      ctx.restore()
      seg(ctx, cup.x, cup.y, stick.x, stick.y, '#8A5230', 10)
      ctx.save()
      ctx.translate(cup.x, cup.y)
      ctx.rotate(a)
      box(ctx, -CUP, -18, CUP * 2, 30, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 10 })
      ctx.restore()
      disc(ctx, ball.x, ball.y, BALL, '#FF5A6B', 3)
      const s = this.sp(40, 46, pl)
      label(ctx, `${me.pts}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
