// Hot Potato: the potato lands in a half and bounces about. Its player must tap it to grab it, then swipe it toward
// the other side. A hidden fuse is burning: whoever has it in their half when it bursts loses a heart. Three hearts.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const HEARTS = 3, FLY = 0.45, GRAB = 34, FUSE = [5, 11]

export class HotPotato extends Scene {
  get hint() { return 'Tap the potato to grab it, then swipe it to the other side · whoever has it when it bursts loses a heart' }

  build() {
    this.hearts = [HEARTS, HEARTS]
    this.serve(Math.random() < 0.5 ? 0 : 1)
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  /** A new potato drops into `pl`'s half with a fresh fuse. */
  serve(pl) {
    this.fuse = FUSE[0] + Math.random() * (FUSE[1] - FUSE[0])
    this.lit = this.time
    this.land(pl)
  }

  land(pl) {
    this.tater = { pl, x: 60 + Math.random() * (this.W - 120), y: 120 + Math.random() * (this.H - 220), vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, held: null, fly: null }
  }

  touchDown(id, x, y, pl) {
    const p = this.tater
    if (!this.live || this.over || !p || p.fly || p.pl !== pl || p.held) return
    const l = this.lp(x, y, pl)
    if (Math.hypot(l.x - p.x, l.y - p.y) > GRAB + 10) return
    p.held = { id, y: l.y, t: this.time }
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const p = this.tater
    if (!p || p.held?.id !== id) return
    const l = this.lp(x, y, pl), up = l.y - p.held.y
    p.held = null
    // A swipe toward the middle throws it over; anything else just drops it again.
    if (up < 40) return
    p.fly = { t0: this.time, from: { x: p.x, y: p.y } }
    sfx('shoot')
    buzz(8)
  }

  tick(dt) {
    const p = this.tater
    if (!p || this.over) return
    if (p.fly && this.time - p.fly.t0 >= FLY) this.land(1 - p.pl)
    else if (!p.fly && !p.held) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.x < 30 || p.x > this.W - 30) p.vx *= -1
      if (p.y < 60 || p.y > this.H - 40) p.vy *= -1
      p.x = Math.max(30, Math.min(this.W - 30, p.x))
      p.y = Math.max(60, Math.min(this.H - 40, p.y))
    }
    if (this.time - this.lit < this.fuse) return
    // A potato in the air bursts over the thrower's half.
    const loser = p.pl
    this.hearts[loser]--
    const s = this.sp(p.x, p.y, loser)
    this.puff(s.x, s.y, '#FFB347', 24, 10)
    sfx('boom')
    buzz(60)
    this.tater = null
    if (this.hearts[loser] <= 0) return this.finish(1 - loser)
    this.pop('Boom! Lost a heart', { players: [loser], size: 30, color: '#FFB3BB', hold: 0.5 })
    this.after(1.2, () => this.serve(loser))
  }

  draw(ctx) {
    const p = this.tater, hot = p ? (this.time - this.lit) / this.fuse : 0
    if (p) {
      let x = p.x, y = p.y, pl = p.pl
      if (p.fly) {
        // Across the middle: up to the line in the thrower's half, then down into the other.
        const f = (this.time - p.fly.t0) / FLY
        if (f < 0.5) y = p.fly.from.y + (this.H - p.fly.from.y) * f * 2
        else (pl = 1 - pl), (x = this.W - p.fly.from.x), (y = this.H - (this.H - 200) * (f - 0.5) * 2)
      }
      const s = this.sp(x, y, pl), wob = hot > 0.6 ? Math.sin(this.time * 40) * 3 * hot : 0
      disc(ctx, s.x + wob, s.y, GRAB * 0.75, hot > 0.7 ? '#E0743A' : '#C9935A', 3)
      if (p.held) disc(ctx, s.x, s.y, GRAB, 'rgba(255,255,255,0.25)', 0, false)
    }
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 34, pl), mine = p && !p.fly && p.pl === pl
      label(ctx, `${'♥'.repeat(this.hearts[pl])}${mine ? ' · grab it and swipe!' : ''}`, t.x, t.y, 20, { angle: this.angle(pl), fill: mine ? C.yellow : C.white })
    }
  }
}
