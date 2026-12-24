// Field Goal: flick the ball at the posts at the far end of your field. The wind pushes it sideways, and every goal
// narrows your posts. Most goals in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner, seg } from '../draw.js'

export const TIME = 45, WIDE = 70, NARROW = 0.88, MIN_POWER = 520

export class FieldGoal extends Scene {
  get hint() { return 'Flick the ball at the posts · watch the wind · each goal narrows your posts' }

  build() {
    this.left = TIME
    this.f = PLAYERS.map(() => ({ gap: WIDE, goals: 0, shook: null, ball: null, wind: 0 }))
    for (const pl of PLAYERS) this.newWind(pl)
    this.swipe = new Map()
  }

  newWind(pl) { this.f[pl].wind = Math.round((Math.random() - 0.5) * 1400) }
  get posts() { return this.H - 50 }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const x = this.W / 2 - 26
      for (let y = 100, k = 0; y < this.H - 46; y += 44, k++) {
        ctx.fillStyle = k % 2 ? 'rgba(255,255,255,0.1)' : 'rgba(20,90,50,0.12)'
        ctx.fillRect(-x, -y - 44, 2 * x, 44)
        seg(ctx, -x, -y, x, -y, 'rgba(255,255,255,0.6)', 3)
        for (const s of [-1, 1]) for (const d of [11, 22, 33]) seg(ctx, s * 40, -y - d, s * 50, -y - d, 'rgba(255,255,255,0.5)', 2)
      }
    })
  }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y, t: this.time }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    const me = s && this.f[s.pl]
    if (!s || !this.live || this.over || me.ball) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dt = Math.max(0.05, this.time - s.t)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt
    if (vy < 200) return
    me.ball = { x: this.W / 2, y: 60, vx: Math.max(-400, Math.min(400, vx)), vy: Math.min(1000, vy), power: vy }
    sfx('hit')
    buzz(8)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.f[pl], b = me.ball
      if (!b) continue
      b.vx += me.wind * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.back) {
        b.vy *= 1 - 1.5 * dt
        if (this.time - b.back > 0.8) (me.ball = null), this.newWind(pl)
        continue
      }
      if (b.y < this.posts) continue
      const off = b.x - this.W / 2, good = b.power >= MIN_POWER && Math.abs(off) < me.gap / 2 - 5
      // Against a post: it bounces back into the field.
      if (!b.back && b.power >= MIN_POWER && Math.abs(Math.abs(off) - me.gap / 2) <= 9) {
        const post = Math.sign(off) * (me.gap / 2), side = Math.sign(off - post) || 1
        Object.assign(b, { back: this.time, vx: side * 130, vy: -b.vy * 0.45 })
        me.shook = { at: this.time, side: Math.sign(off) }
        const s = this.sp(b.x, b.y, pl)
        this.spark(s.x, s.y, 1, C.yellow)
        this.pop('Off the post!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.2, at: { x: this.W / 2, y: 140 } })
        sfx('big')
        buzz(20)
        continue
      }
      me.ball = null
      if (good) {
        me.goals++
        me.gap = Math.max(26, me.gap * NARROW)
        sfx('cheer')
        buzz(12)
      } else sfx('thud')
      this.pop(good ? 'Good!' : b.power < MIN_POWER ? 'Short' : 'Wide', { players: [pl], size: 26, color: good ? C.yellow : '#FFB3BB', hold: 0.2, at: { x: this.W / 2, y: 140 } })
      this.newWind(pl)
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.f.map(me => me.goals)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.f[pl], y = -this.posts, g = me.gap / 2, ring = me.shook ? this.time - me.shook.at : 9, hum = s => (me.shook?.side === s ? Math.sin(ring * 60) * 6 * Math.exp(-ring * 4) : 0)
      // The posts, each in a padded sleeve, narrowing with every goal.
      const bars = [[0, y + 34, 0, y], [-g, y, g, y], [-g, y, -g + hum(-1), y - 38], [g, y, g + hum(1), y - 38]]
      for (const b of bars) seg(ctx, ...b, C.ink, 12)
      for (const b of bars) seg(ctx, ...b, C.yellow, 6)
      box(ctx, -9, y + 14, 18, 26, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 5 })
      // A windsock: the stronger the wind, the longer it stands out.
      const force = me.wind / 700, dir = Math.sign(me.wind) || 1, len = 10 + Math.abs(force) * 46, flap = Math.sin(this.time * 9) * 3
      seg(ctx, -128, -96, -128, -158, C.ink, 5)
      ctx.beginPath()
      ctx.moveTo(-128, -158)
      ctx.lineTo(-128 + dir * len, -153 + flap)
      ctx.lineTo(-128 + dir * len, -143 + flap)
      ctx.lineTo(-128, -136)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = '#FF8F3A'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      label(ctx, me.wind === 0 ? 'No wind' : `${me.wind > 0 ? '→' : '←'} wind ${Math.abs(Math.round(me.wind / 100))}`, 0, -150, 18)
      runner(ctx, -34, -50, 20, PLAYER_COLOR[pl], { stride: me.ball && me.ball.y < 200 ? Math.PI / 2 : 0 })
      const b = me.ball ?? (this.over ? null : { x: this.W / 2, y: 60 })
      if (b) {
        const lift = me.ball ? Math.sin(Math.min(1, (b.y - 60) / (this.posts - 60)) * Math.PI) : 0, x = b.x - this.W / 2
        ctx.beginPath()
        ctx.ellipse(x + lift * 12, -b.y + lift * 22, 10, 14, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(36,33,59,0.25)'
        ctx.fill()
        ctx.save()
        ctx.translate(x, -b.y)
        ctx.rotate(me.ball ? this.time * 16 : 0)
        ctx.scale(1.25 + lift * 0.8, 1.25 + lift * 0.8)
        ctx.beginPath()
        ctx.moveTo(0, -18)
        ctx.quadraticCurveTo(21, 0, 0, 18)
        ctx.quadraticCurveTo(-21, 0, 0, -18)
        ctx.fillStyle = '#B5651D'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.stroke()
        seg(ctx, 0, -7, 0, 7, C.white, 2.5)
        for (const d of [-4, 0, 4]) seg(ctx, -3, d, 3, d, C.white, 2)
        ctx.restore()
      }
      label(ctx, `You ${me.goals} · them ${this.f[1 - pl].goals}`, 0, -22, 16)
    })
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
