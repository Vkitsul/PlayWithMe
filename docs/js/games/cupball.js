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
      const me = this.c[pl], a = this.angle(pl), b = me.ball ?? { x: me.cx, y: this.rim + 6, vy: 0 }, top = this.H - BALL - 4
      const seen = Math.min(b.y, top), ball = this.sp(b.x, seen, pl), cup = this.sp(me.cx, this.rim, pl), rise = b.y - this.rim
      // Above the half the ball waits at its edge, smaller the higher it is.
      const size = BALL * (b.y > top ? Math.max(0.5, 1 - (b.y - top) / 700) : 1)
      // Lines at the heights that pay two and three.
      for (const [n, up] of [[2, 160], [3, 300]]) if (this.rim + up < top) this.facing(ctx, this.W / 2, this.rim + up, pl, () => {
        ctx.setLineDash([8, 9])
        seg(ctx, -this.W / 2 + 12, 0, this.W / 2 - 46, 0, me.ball?.top - this.rim > up ? C.yellow : 'rgba(255,255,255,0.4)', 3)
        ctx.setLineDash([])
        label(ctx, `+${n}`, this.W / 2 - 24, 0, 16, { fill: C.yellow, plate: false })
      })
      const slack = Math.max(0, 60 - Math.max(0, rise)) * (pl ? -1 : 1)
      ctx.beginPath()
      ctx.moveTo(cup.x, cup.y)
      ctx.quadraticCurveTo((cup.x + ball.x) / 2 + slack, (cup.y + ball.y) / 2, ball.x, ball.y)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.cream
      ctx.stroke()
      const drawBall = () => {
        disc(ctx, ball.x, ball.y, size, '#FF5A6B', 3)
        disc(ctx, ball.x - size * 0.3, ball.y - size * 0.35, size * 0.25, 'rgba(255,255,255,0.8)', 0, false)
        if (b.y > top) label(ctx, '▲', ball.x, ball.y + (pl ? -1 : 1) * 22, 14, { angle: a, fill: C.yellow, plate: false })
      }
      if (!me.ball) drawBall()
      this.facing(ctx, me.cx, this.rim, pl, () => {
        // A turned wooden handle, the cup, and the mascot painted on it.
        for (const [col, w] of [[C.ink, 16], ['#B9773F', 10]]) seg(ctx, 0, 26, 0, 72, col, w)
        disc(ctx, 0, 50, 10, '#D99A5B', 3, false)
        disc(ctx, 0, 76, 9, '#D99A5B', 3, false)
        ctx.beginPath()
        ctx.moveTo(-CUP, 0)
        ctx.quadraticCurveTo(-CUP, 34, 0, 36)
        ctx.quadraticCurveTo(CUP, 34, CUP, 0)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        box(ctx, -CUP - 4, -5, CUP * 2 + 8, 10, '#F2C88E', { stroke: C.ink, line: 3, r: 5 })
        for (const side of [-1, 1]) {
          disc(ctx, side * 8, 14, 5, C.white, 2, false)
          disc(ctx, side * 8 + Math.max(-1.5, Math.min(1.5, (b.x - me.cx) / 30)), me.ball ? 12.5 : 14, 2.3, C.ink, 0, false)
        }
      })
      if (me.ball) drawBall()
      const s = this.sp(40, 46, pl)
      label(ctx, `${me.pts}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
