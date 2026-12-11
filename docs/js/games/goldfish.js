// Goldfish Scoop, the summer-fair game: dip your paper scoop ahead of a fish (the splash scares fish close by), let it
// swim over the scoop, and let go to lift it out.
// The paper soaks through the longer it stays in and the faster you sweep it, and a torn scoop takes a moment to
// replace. Most fish in 45 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const TIME = 45, FISH = 7, SCOOP = 34, FISH_R = 12, SPARE = 2

/** Paper left after dt seconds under water moving at `speed` px/s (1 is fresh). */
export const soak = (paper, dt, speed) => paper - dt * (0.18 + Math.min(speed, 2000) / 900)

export class Goldfish extends Scene {
  get hint() { return 'Dip ahead of a fish, let it swim over, let go to lift it · move slowly, the paper tears · most fish in 45 s' }

  build() {
    this.p = PLAYERS.map(() => ({ got: 0, paper: 1, at: null, id: null, moved: 0, wait: 0, scared: [] }))
    this.fish = PLAYERS.map(() => Array.from({ length: FISH }, () => this.newFish()))
  }

  newFish() {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 50
    return { x: 40 + Math.random() * (this.W - 80), y: 70 + Math.random() * (this.H - 150), vx: Math.cos(a) * v, vy: Math.sin(a) * v, gold: Math.random() < 0.8 }
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || this.time < me.wait) return
    Object.assign(me, { id, at: this.lp(x, y, pl), moved: 0 })
    // The splash scares off the fish close by: dip ahead of a fish and let it swim over.
    me.scared = this.fish[pl].filter(f => Math.hypot(f.x - me.at.x, f.y - me.at.y) < SCOOP * 1.6)
    for (const f of me.scared) {
      const dx = f.x - me.at.x, dy = f.y - me.at.y, d = Math.hypot(dx, dy) || 1, v = Math.hypot(f.vx, f.vy)
      f.vx = (dx / d) * v
      f.vy = (dy / d) * v
    }
    sfx('splash')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id || !me.at) return
    const l = this.lp(x, y, pl)
    me.moved += Math.hypot(l.x - me.at.x, l.y - me.at.y)
    me.at = l
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (!me.at || this.over) return void (me.at = null)
    // Lift: the fish wholly inside the scoop come out with it.
    const caught = this.fish[pl].filter(f => !me.scared.includes(f) && Math.hypot(f.x - me.at.x, f.y - me.at.y) < SCOOP - FISH_R * 0.5)
    for (const f of caught) {
      me.got++
      Object.assign(f, this.newFish())
      const p = this.sp(me.at.x, me.at.y, pl)
      this.puff(p.x, p.y, '#FF8F3A', 10, 5)
    }
    if (caught.length) {
      sfx('pop')
      buzz(10)
    }
    me.at = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      for (const f of this.fish[pl]) {
        f.x += f.vx * dt
        f.y += f.vy * dt
        if (f.x < 30 || f.x > this.W - 30) f.vx *= -1
        if (f.y < 60 || f.y > this.H - 60) f.vy *= -1
        if (Math.random() < dt * 0.5) {
          const a = Math.atan2(f.vy, f.vx) + (Math.random() - 0.5) * 2, v = Math.hypot(f.vx, f.vy)
          ;(f.vx = Math.cos(a) * v), (f.vy = Math.sin(a) * v)
        }
        // Fish shy away from a scoop moving about.
        if (me.at && Math.hypot(f.x - me.at.x, f.y - me.at.y) < SCOOP * 2.2 && Math.random() < dt * 0.6) (f.vx *= -1), (f.vy *= -1)
      }
      if (me.at) {
        me.paper = soak(me.paper, dt, me.moved / dt)
        me.moved = 0
        if (me.paper <= 0) {
          Object.assign(me, { at: null, id: null, paper: 1, wait: this.time + SPARE })
          sfx('splat')
          buzz(30)
          this.pop('Torn!', { players: [pl], size: 34, color: '#FFB3BB', hold: 0.4 })
        }
      }
    }
    if (this.time >= TIME && !this.over) {
      const [a, b] = this.p.map(p => p.got)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const f of this.fish[pl]) {
        const p = this.sp(f.x, f.y, pl), q = this.sp(f.x - Math.sign(f.vx) * 13, f.y - f.vy / Math.max(1, Math.abs(f.vx)) * 6, pl)
        disc(ctx, q.x, q.y, FISH_R * 0.6, f.gold ? '#FF8F3A' : '#F2F2F2', 2)
        disc(ctx, p.x, p.y, FISH_R, f.gold ? '#FF7A2B' : '#FFFDF7', 2.5)
      }
      if (me.at) {
        const p = this.sp(me.at.x, me.at.y, pl)
        disc(ctx, p.x, p.y, SCOOP, `rgba(255,253,247,${0.15 + 0.45 * me.paper})`, 4)
      }
      const t = this.sp(this.W / 2, 30, pl), left = Math.max(0, TIME - this.time)
      const status = this.time < me.wait ? 'New scoop coming…' : `Fish ${me.got} · them ${this.p[1 - pl].got} · ${Math.ceil(left)} s`
      label(ctx, status, t.x, t.y, 17, { angle: a, fill: this.time < me.wait ? '#FFB3BB' : C.white })
      if (me.at) {
        const b = this.sp(this.W / 2, 52, pl)
        label(ctx, 'Paper ' + '▮'.repeat(Math.max(0, Math.ceil(me.paper * 5))), b.x, b.y, 14, { angle: a, fill: PLAYER_COLOR[pl] })
      }
    }
  }
}
