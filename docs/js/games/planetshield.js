// Planet Shield: stones rain down on your planet from everywhere. Turn the shield to meet each of them. They come quicker and
// quicker, and five that get through are too many. The same stones for both; whoever holds out longer wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const LIVES = 5, HALF = 0.58
const X = 189, Y = 214, PLANET = 40, SHIELD = 76, FAR = 190, TURN = 10

/** The short way round from one angle to another. */
export const turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

/** Stones: when each appears, from which side, and how fast it flies. */
export function stones(n, random = Math.random) {
  const all = []
  for (let i = 0, t = 0.2, a = random() * 6.28; i < n; i++) {
    t += Math.max(0.2, 1.1 - i * 0.015)
    a += (random() - 0.5) * 5
    all.push({ t, a, v: 85 + i * 2.6 })
  }
  return all
}

export class PlanetShield extends Scene {
  get hint() { return 'Slide round your planet to turn the shield · let no more than four stones through · hold out longer than them' }

  build() {
    this.t = 0
    this.all = stones(400)
    this.p = PLAYERS.map(() => ({ a: Math.PI / 2, to: Math.PI / 2, lives: LIVES, met: new Set(), hit: -9, id: null, w: 0, kick: 0, bits: [], scars: [] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    this.p[pl].id = id
    this.touchMove(id, x, y, pl)
  }
  touchMove(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    if (this.p[pl].id === id && Math.hypot(l.x - X, l.y - Y) > 14) this.p[pl].to = Math.atan2(l.y - Y, l.x - X)
  }

  far(o) { return FAR - (this.t - o.t) * o.v }

  tick(dt) {
    this.t += dt
    for (const pl of PLAYERS) {
      const me = this.p[pl], by = turned(me.a, me.to)
      const go = Math.max(-TURN * dt, Math.min(TURN * dt, by))
      me.a += go
      me.w = go / dt
      me.kick *= Math.exp(-9 * dt)
      for (const b of me.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt }
      me.bits = me.bits.filter(b => this.time - b.t < 1.1)
      this.all.forEach((o, i) => {
        if (o.t > this.t || me.met.has(i)) return
        const r = this.far(o), on = Math.abs(turned(me.a, o.a)) < HALF
        // The shield stops a stone while it is passing; behind it only the planet is left.
        if (r < SHIELD + 10 && r > SHIELD - 8 && on) {
          const p = this.sp(X + Math.cos(o.a) * SHIELD, Y + Math.sin(o.a) * SHIELD, pl)
          me.met.add(i)
          this.puff(p.x, p.y, '#BFE9FF')
          // It bounces off, dragged along by the turning shield, and knocks the shield in a little.
          const c = Math.cos(o.a), s = Math.sin(o.a), side = me.w * SHIELD * 0.35 + turned(me.a, o.a) * 260
          me.bits.push({ x: c * (SHIELD + 12), y: s * (SHIELD + 12), vx: c * o.v * 1.3 - s * side, vy: s * o.v * 1.3 + c * side, turn: o.a, spin: side * 0.08 + 3, t: this.time })
          me.kick = 1
          sfx('tap')
        } else if (r < PLANET + 4) {
          me.met.add(i)
          me.lives--
          me.hit = this.time
          me.scars.push(o.a)
          const p = this.sp(X + Math.cos(o.a) * PLANET, Y + Math.sin(o.a) * PLANET, pl)
          this.confetti(p.x, p.y, ['#FF8F3A', '#B98A6A', '#FFD34D'], 16)
          this.shake(4)
          sfx('splat')
          buzz(35)
        }
      })
    }
    const [a, b] = this.p.map(me => me.lives)
    if (Math.min(a, b) <= 0) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  /** A lumpy stone with craters, around the origin. */
  stone(ctx) {
    ctx.beginPath()
    for (let k = 0; k < 8; k++) { const r = [12, 10, 13, 11, 12, 9.5, 12.5, 11][k]; ctx.lineTo(Math.cos(k * 0.785) * r, Math.sin(k * 0.785) * r) }
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#B98A6A'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const [x, y, e] of [[-4, -3, 2.6], [4, 1, 3], [-2, 5, 2]]) disc(ctx, x, y, e, 'rgba(36,33,59,0.35)', 0, false)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), c = this.sp(X, Y, pl), t = this.sp(this.W / 2, 24, pl), hurt = this.time - me.hit < 0.3
      blob(ctx, c.x + (hurt ? Math.sin(this.time * 70) * 4 : 0), c.y, PLANET, hurt ? '#FF8A7A' : '#6CCB6F', { angle: a, mood: hurt ? 'sad' : 'happy' })
      // Land on the planet, its track and the moon that keeps watch.
      this.facing(ctx, X, Y, pl, () => {
        // Air round the planet, and a crater for every stone that got through.
        circle(ctx, 0, 0, PLANET + 9 + Math.sin(this.time * 2) * 1.5)
        ctx.lineWidth = 7
        ctx.strokeStyle = 'rgba(150,220,255,0.3)'
        ctx.stroke()
        for (const s of me.scars) { const x = Math.cos(s) * 31, y = -Math.sin(s) * 31; disc(ctx, x, y, 8, '#7A5236', 2.5, false); disc(ctx, x + 1, y + 1, 4, '#4B2E1E', 0, false) }
        for (const b of me.bits) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - (this.time - b.t) / 1.1); ctx.translate(b.x, -b.y); ctx.rotate(-b.turn); this.stone(ctx); ctx.restore() }
        ctx.globalAlpha = 1
        for (const [x, y, w, h] of [[-27, -20, 15, 10], [17, -28, 18, 9], [20, 18, 14, 9], [-30, 14, 10, 12]]) box(ctx, x - w / 2, y - h / 2, w, h, 'rgba(45,120,70,0.75)', { r: 5 })
        circle(ctx, 0, 0, SHIELD)
        ctx.setLineDash([4, 9])
        ctx.lineWidth = 2.5
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'
        ctx.stroke()
        ctx.setLineDash([])
      })
      for (const [w, col] of [[17, C.ink], [10, PLAYER_COLOR[pl]]]) {
        ctx.beginPath()
        // Local y grows upwards on the screen of the bottom player, so angles run the other way there.
        const m = Math.atan2(this.sp(X, Y + Math.sin(me.a), pl).y - c.y, this.sp(X + Math.cos(me.a), Y, pl).x - c.x)
        ctx.arc(c.x, c.y, SHIELD - me.kick * 6, m - HALF + 0.06, m + HALF - 0.06)
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = col
        ctx.stroke()
        if (w === 10) (ctx.lineWidth = 3, ctx.strokeStyle = `rgba(255,255,255,${0.55 + me.kick * 0.45})`, ctx.stroke())
      }
      this.all.forEach((o, i) => {
        const r = this.far(o)
        if (o.t > this.t || me.met.has(i) || r < PLANET) return
        const p = this.sp(X + Math.cos(o.a) * r, Y + Math.sin(o.a) * r, pl), q = this.sp(X + Math.cos(o.a) * (r + 15), Y + Math.sin(o.a) * (r + 15), pl)
        const dx = (q.x - p.x) / 15, dy = (q.y - p.y) / 15
        for (const [side, len, col] of [[-5, 20, '#FF8F3A'], [5, 20, '#FF8F3A'], [0, 30, C.yellow]]) seg(ctx, p.x - dy * side, p.y + dx * side, p.x + dx * len - dy * side, p.y + dy * len + dx * side, col, 7)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(this.t * (2 + (i % 3)) * (i % 2 ? 1 : -1))
        this.stone(ctx)
        ctx.restore()
      })
      label(ctx, `${'♥'.repeat(me.lives) || '–'} · them ${this.p[1 - pl].lives}`, t.x, t.y, 19, { angle: a, fill: '#FF9DB0' })
    }
  }
}
