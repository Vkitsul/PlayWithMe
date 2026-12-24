// Popcorn: kernels pop out of the pot and fall toward you. Drag your bucket left and right to catch the fluffy white
// ones; the burnt brown ones cost two. Both pots pop the same kernels; most points after 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const TIME = 40, GRAV = 260, BUCKET = 46, BURNT = 0.18, LINE = 70

/** The pops: when, which way and how fast, and whether burnt. Same list for both pots. */
export function pops(W, random = Math.random) {
  const out = []
  for (let t = 0.6; t < TIME - 1.5; t += 0.25 + random() * 0.45) out.push({ t, vx: (random() - 0.5) * W * 0.9, vy: 60 + random() * 100, burnt: random() < BURNT })
  return out
}

export class Popcorn extends Scene {
  get hint() { return 'Drag your bucket to catch the white popcorn · burnt brown pieces cost two · 40 seconds' }

  build() {
    this.list = pops(this.W)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, score: 0, next: 0, air: [], to: this.W / 2, v: 0, gulp: 0 }))
    this.clock = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  get now() { return this.clock === null ? 0 : this.time - this.clock }
  get pot() { return { x: this.W / 2, y: this.H - 40 } }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live) this.p[pl].to = Math.max(BUCKET, Math.min(this.W - BUCKET, this.lp(x, y, pl).x)) }

  tick(dt) {
    this.clock ??= this.time
    const now = this.now
    for (const pl of PLAYERS) {
      const me = this.p[pl], was = me.x
      me.x += (me.to - me.x) * Math.min(1, dt * 18)
      me.v = (me.x - was) / dt
      me.gulp *= Math.exp(-8 * dt)
      while (me.next < this.list.length && this.list[me.next].t <= now) {
        const k = this.list[me.next++]
        me.air.push({ x: this.pot.x, y: this.pot.y, vx: k.vx, vy: k.vy, burnt: k.burnt })
      }
      for (const k of me.air) {
        // Up out of the pot first, then down toward the player's edge.
        k.vy -= GRAV * dt
        k.x += k.vx * dt
        k.y += k.vy * dt
        if (k.x < 10 || k.x > this.W - 10) k.vx *= -1
        k.turn = (k.turn ?? k.vx) + (k.spin ?? k.vx * 0.03) * dt
        // The rim knocks a piece away; the table lets it hop once or twice.
        const off = k.x - me.x
        if (k.vy < 0 && Math.abs(k.y - LINE - 6) < 9 && Math.abs(Math.abs(off) - BUCKET) < 8) {
          k.vy = 95
          k.vx = Math.sign(off) * 70 + me.v * 0.3
          k.spin = -k.spin || 6
          sfx('tick')
        }
        if (k.y < 34 && k.vy < 0 && !k.done) {
          k.vy = -k.vy * 0.42
          k.vx *= 0.6
          k.hops = (k.hops ?? 0) + 1
          if (k.hops > 3) k.done = true
        }
        if (k.y <= LINE && k.y > LINE - 20 && k.vy < 0 && !k.hops && Math.abs(off) < BUCKET && !k.done) {
          me.gulp = 1
          const q = this.sp(k.x, LINE + 6, pl)
          this.puff(q.x, q.y, k.burnt ? '#8A6A58' : '#FFF6D6', 7, 3)
          k.done = true
          me.score += k.burnt ? -2 : 1
          sfx(k.burnt ? 'splat' : 'pop')
          if (k.burnt) buzz(20)
        }
      }
      me.air = me.air.filter(k => !k.done && k.y > -20)
    }
    if (now >= TIME && !this.over) {
      const [a, b] = this.p.map(m => m.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), bad = me.air.some(k => k.burnt && Math.abs(k.x - me.x) < BUCKET && k.y < LINE + 70)
      this.facing(ctx, this.pot.x, this.pot.y, pl, () => {
        // A pot with a lid that rattles as the corn pops, over small flames.
        const jump = Math.abs(Math.sin(this.time * 22)) * 3
        for (const x of [-24, -8, 8, 24]) disc(ctx, x, 25 + Math.sin(this.time * 20 + x) * 1.5, 5, x % 16 ? C.yellow : C.orange, 2, false)
        // Steam curls up from the lid.
        for (const s of [-1, 1]) { const u = (this.time * 0.6 + s * 0.25 + 1) % 1; disc(ctx, s * 24 + Math.sin(u * 7) * 6, -34 - u * 26, 5 + u * 7, `rgba(255,255,255,${0.45 * (1 - u)})`, 0, false) }
        for (const side of [-1, 1]) box(ctx, side * 48 - 9, -10, 18, 10, C.ink, { r: 5 })
        box(ctx, -43, -18, 86, 40, '#5B6076', { stroke: C.ink, line: 3.5, r: 12 })
        box(ctx, -34, -11, 10, 22, 'rgba(255,255,255,0.3)', { r: 5 })
        box(ctx, -47, -25 - jump, 94, 11, '#7D849C', { stroke: C.ink, line: 3.5, r: 5 })
        disc(ctx, 0, -28 - jump, 5, C.red, 3, false)
      })
      for (const k of me.air) this.facing(ctx, k.x, k.y, pl, () => {
        ctx.globalAlpha = k.hops > 2 ? 0.5 : 1
        ctx.scale(1.2, 1.2)
        ctx.rotate(k.turn ?? 0)
        for (const ink of [true, false]) for (const [x, y, r] of [[-5, -3, 6], [5, -4, 6.5], [0, 5, 6.5]]) disc(ctx, x, y, ink ? r + 2 : r, ink ? C.ink : k.burnt ? '#6B3A1E' : '#FFF6D6', 0, false)
        disc(ctx, 0, 0, 2.5, k.burnt ? '#2E1A10' : '#FFC93D', 0, false)
      })
      this.facing(ctx, me.x, LINE - 14, pl, () => {
        // It leans as it runs and squashes at a catch.
        ctx.rotate(Math.max(-0.22, Math.min(0.22, me.v * 0.0006)))
        ctx.scale(1 + me.gulp * 0.09, 1 - me.gulp * 0.12)
        // A striped bucket, with what has been caught showing at the top.
        const full = Math.max(0, Math.min(9, me.score))
        for (let k = 0; k < full; k++) disc(ctx, -32 + k * 8, -22 - (k % 2) * 5, 8, '#FFF6D6', 2.5, false)
        const side = (u, v) => u * (BUCKET - 8 * v)
        ctx.beginPath()
        for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) ctx.lineTo(side(u, v), -22 + 44 * v)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.fillStyle = C.white
        for (const u of [-0.78, -0.2, 0.42]) {
          ctx.beginPath()
          for (const [d, v] of [[0, 0], [0.28, 0], [0.28, 1], [0, 1]]) ctx.lineTo(side(u + d, v), -22 + 44 * v)
          ctx.fill()
        }
        ctx.beginPath()
        for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) ctx.lineTo(side(u, v), -22 + 44 * v)
        ctx.closePath()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        blob(ctx, 0, 0, 14, PLAYER_COLOR[pl], { mood: bad ? 'wow' : 'happy' })
      })
      const t = this.sp(this.W / 2, 18, pl)
      label(ctx, `${me.score} · them ${this.p[1 - pl].score} · ${Math.max(0, Math.ceil(TIME - this.now))} s`, t.x, t.y, 15, { angle: a })
    }
  }
}
