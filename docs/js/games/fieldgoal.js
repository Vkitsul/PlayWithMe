// Field Goal: flick the ball at the posts at the far end of your field. The wind pushes it sideways, and every goal
// narrows your posts. Most goals in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const TIME = 45, WIDE = 70, NARROW = 0.88, MIN_POWER = 520

export class FieldGoal extends Scene {
  get hint() { return 'Flick the ball at the posts · watch the wind · each goal narrows your posts' }

  build() {
    this.left = TIME
    this.f = PLAYERS.map(() => ({ gap: WIDE, goals: 0, ball: null, wind: 0 }))
    for (const pl of PLAYERS) this.newWind(pl)
    this.swipe = new Map()
  }

  newWind(pl) { this.f[pl].wind = Math.round((Math.random() - 0.5) * 1400) }
  get posts() { return this.H - 50 }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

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
      if (b.y < this.posts) continue
      const good = b.power >= MIN_POWER && Math.abs(b.x - this.W / 2) < me.gap / 2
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
    for (const pl of PLAYERS) {
      const me = this.f[pl], a = this.angle(pl), y = this.posts
      const l = this.sp(this.W / 2 - me.gap / 2, y, pl), r = this.sp(this.W / 2 + me.gap / 2, y, pl)
      const lt = this.sp(this.W / 2 - me.gap / 2, y + 40, pl), rt = this.sp(this.W / 2 + me.gap / 2, y + 40, pl), base = this.sp(this.W / 2, y - 30, pl)
      seg(ctx, l.x, l.y, r.x, r.y, C.yellow, 6)
      seg(ctx, l.x, l.y, lt.x, lt.y, C.yellow, 6)
      seg(ctx, r.x, r.y, rt.x, rt.y, C.yellow, 6)
      seg(ctx, (l.x + r.x) / 2, (l.y + r.y) / 2, base.x, base.y, C.yellow, 6)
      const w = this.sp(this.W / 2, 130, pl)
      label(ctx, me.wind === 0 ? 'No wind' : `${me.wind > 0 ? '→' : '←'} wind ${Math.abs(Math.round(me.wind / 100))}`, w.x, w.y, 17, { angle: a, fill: C.white })
      const b = me.ball ?? (this.over ? null : { x: this.W / 2, y: 60 })
      if (b) {
        const p = this.sp(b.x, b.y, pl), lift = me.ball ? 1 + Math.sin(Math.min(1, (b.y - 60) / (y - 60)) * Math.PI) * 0.5 : 1
        disc(ctx, p.x, p.y, 11 * lift, '#B5651D', 3)
      }
      const s = this.sp(40, 46, pl)
      label(ctx, `${me.goals}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
