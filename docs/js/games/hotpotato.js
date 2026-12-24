// Hot Potato: the potato lands in a half and bounces about. Its player must tap it to grab it, then swipe it toward
// the other side. A hidden fuse is burning: whoever has it in their half when it bursts loses a heart. Three hearts.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const HEARTS = 3, FLY = 0.45, GRAB = 40, G = 1500, FUSE = [5, 11]

export class HotPotato extends Scene {
  get hint() { return 'Tap the potato to grab it, then swipe it to the other side · whoever has it when it bursts loses a heart' }

  build() {
    this.marks = []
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
    this.tater = { pl, x: 60 + Math.random() * (this.W - 120), y: 120 + Math.random() * (this.H - 220), vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, held: null, fly: null, z: 60, vz: 0, a: 0, w: 0, flat: 0 }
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
    p.flat *= Math.exp(-9 * dt)
    if (!p.fly && !p.held) {
      // It hops along on the table: gravity, a hard landing, a new kick, and a roll that matches the way it goes.
      p.vz -= G * dt
      p.z += p.vz * dt
      p.a += p.w * dt
      if (p.z < 0) {
        p.z = 0
        p.vz = 330 + Math.random() * 150
        p.flat = 0.28
        const turn = (Math.random() - 0.5) * 1.6, c = Math.cos(turn), s = Math.sin(turn)
        ;[p.vx, p.vy] = [p.vx * c - p.vy * s, p.vx * s + p.vy * c]
        p.w = p.vx * 0.012
        const q = this.sp(p.x, p.y - 20, p.pl)
        this.puff(q.x, q.y, '#FFF1D6', 7, 4)
        this.marks.push({ x: p.x, y: p.y, pl: p.pl, at: this.time })
        sfx('tap')
      }
    }
    this.marks = this.marks.filter(m => this.time - m.at < 2.4)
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
    // Scorched rings where it touched the cloth.
    for (const m of this.marks) {
      const q = this.sp(m.x, m.y - 24, m.pl), k = (this.time - m.at) / 2.4
      ctx.beginPath()
      ctx.ellipse(q.x, q.y, 24, 12, 0, 0, Math.PI * 2)
      ctx.lineWidth = 6
      ctx.strokeStyle = `rgba(120,62,20,${0.4 * (1 - k)})`
      ctx.stroke()
    }
    if (p) {
      let x = p.x, y = p.y, pl = p.pl, high = 0
      if (p.fly) {
        // Across the middle: up to the line in the thrower's half, then down into the other.
        const f = (this.time - p.fly.t0) / FLY
        high = Math.sin(Math.PI * Math.min(1, f))
        if (f < 0.5) y = p.fly.from.y + (this.H - p.fly.from.y) * f * 2
        else (pl = 1 - pl), (x = this.W - p.fly.from.x), (y = this.H - (this.H - 200) * (f - 0.5) * 2)
      }
      const r = GRAB * 0.8 * (1 + high * 0.35), wob = hot > 0.6 ? Math.sin(this.time * 40) * 3 * hot : 0
      this.facing(ctx, x, y, pl, () => {
        ctx.fillStyle = 'rgba(36,33,59,0.22)'
        ctx.beginPath()
        ctx.ellipse(0, r * 0.95 + high * 26, r * (0.95 - p.z * 0.003), r * 0.3, 0, 0, Math.PI * 2)
        ctx.fill()
        // Oven gloves under a potato that is held.
        if (p.held) for (const side of [-1, 1]) {
          box(ctx, side * r * 0.95 - 13, -2, 26, 32, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 12 })
          box(ctx, side * r * 0.95 - 15, 22, 30, 10, C.white, { stroke: C.ink, line: 3, r: 4 })
        }
        ctx.translate(wob, p.held ? 0 : -p.z)
        ctx.scale(1 + p.flat, 1 - p.flat)
        ctx.rotate(high ? high * 2.4 : p.held ? 0 : Math.sin(p.a) * 0.5)
        // Steam, then the stalk that burns down like a fuse.
        for (let k = 0; k < 3; k++) {
          const u = (this.time * 0.7 + k / 3) % 1
          circle(ctx, (k - 1) * 15 + Math.sin(u * 6 + k) * 4, -r - 8 - u * 24, 4 + u * 5)
          ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - u)})`
          ctx.fill()
        }
        const long = 20 * (1 - Math.min(1, hot)) + 5
        seg(ctx, 0, -r + 3, 5, -r - long, C.ink, 7)
        seg(ctx, 0, -r + 3, 5, -r - long, '#F2E3C4', 3)
        disc(ctx, 5, -r - long, 5 + Math.sin(this.time * 30) * 2, C.yellow, 2.5, false)
        ctx.scale(1.16, 1)
        blob(ctx, 0, 0, r, hot > 0.7 ? '#E8733C' : hot > 0.4 ? '#D98A4A' : '#CF9C62', { mood: hot > 0.7 ? 'sad' : hot > 0.4 || p.fly ? 'wow' : 'happy' })
        for (const [u, v] of [[-0.62, -0.5], [0.66, -0.42], [0.1, 0.72], [-0.5, 0.6]]) disc(ctx, u * r, v * r, 2.2, 'rgba(92,52,28,0.55)', 0, false)
      })
    }
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 34, pl), mine = p && !p.fly && p.pl === pl
      label(ctx, `${'♥'.repeat(this.hearts[pl])}${mine ? ' · grab it and swipe!' : ''}`, t.x, t.y, 20, { angle: this.angle(pl), fill: mine ? C.yellow : C.white })
    }
  }
}
