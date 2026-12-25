// Turtle Dash: the little turtles hatch and crawl down to the sea, and the gulls are hungry. Tap a gull to chase it off before it gets
// there. Tap a turtle by mistake and it hides in its shell for a while. Most turtles home in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, box, circle, disc, label, seg } from '../draw.js'

export const DURATION = 45, NEST = 345, SEA = 66, HIDE = 1.2
const FAR = 250

/** What hatches and flies, and when: turtles [t, x, speed] and gulls [t, seconds to strike, angle]. */
export function beach(random = Math.random) {
  const turtles = [], gulls = []
  for (let t = 0; t < DURATION; t += 0.95 + random() * 0.4) turtles.push({ t, x: 50 + random() * 278, v: 44 + random() * 26 })
  for (let t = 1.8; t < DURATION; t += 0.85 - 0.5 * (t / DURATION) + random() * 0.3) gulls.push({ t, need: 1.75 - 0.75 * (t / DURATION), a: random() * Math.PI })
  return { turtles, gulls }
}

export const fresh = () => ({ turtles: [], gulls: [], nt: 0, ng: 0, n: 0 })

/** One moment at time t. Gives what happened: ['home' | 'lost', x, y]. */
export function live(me, all, t, dt) {
  const news = []
  for (; all.turtles[me.nt]?.t <= t; me.nt++) me.turtles.push({ x: all.turtles[me.nt].x, y: NEST, v: all.turtles[me.nt].v, hide: 0 })
  for (; all.gulls[me.ng]?.t <= t; me.ng++) {
    // A gull picks the turtle with the longest way to go that no other gull is after.
    const prey = me.turtles.filter(p => !me.gulls.some(g => g.prey === p)).sort((a, b) => b.y - a.y)[0]
    if (prey) me.gulls.push({ prey, u: 0, need: all.gulls[me.ng].need, a: all.gulls[me.ng].a })
  }
  for (const p of me.turtles) { if (p.hide > 0) p.hide -= dt; else p.y -= p.v * dt }
  for (const g of me.gulls) if ((g.u += dt / g.need) >= 1) { news.push(['lost', g.prey.x, g.prey.y]); g.prey.gone = true }
  for (const p of me.turtles) if (!p.gone && p.y <= SEA) { p.gone = true; me.n++; news.push(['home', p.x, p.y]) }
  me.turtles = me.turtles.filter(p => !p.gone)
  me.gulls = me.gulls.filter(g => !g.prey.gone)
  return news
}

/** Where a gull is: it comes in from the side of the nest. */
export const gullAt = g => ({ x: g.prey.x + Math.cos(g.a) * FAR * (1 - g.u), y: g.prey.y + Math.sin(g.a) * FAR * 0.5 * (1 - g.u) })

export class TurtleDash extends Scene {
  get hint() { return 'Tap the gulls before they reach a turtle · a tapped turtle hides and waits · most turtles in the sea' }

  build() {
    this.timeLeft = DURATION
    this.all = beach()
    this.p = PLAYERS.map(fresh)
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2, NEST + 8, pl)
      // The sea along the player's edge, with wet sand, foam and a few glints.
      this.facing(ctx, 0, 0, pl, () => {
        const left = -this.field.x - 6, wide = this.w + 12, wave = (r, y, col) => { for (let x = left; x < left + wide + r; x += r * 1.5) disc(ctx, x, y + Math.sin(x * 0.05) * 3, r, col, 0, false) }
        wave(17, -SEA + 8, '#E3C07C')
        wave(15, -SEA + 16, C.white)
        wave(15, -SEA + 23, '#5FBDEB')
        box(ctx, left, -SEA + 22, wide, SEA + 40, '#5FBDEB')
        for (let k = 0; k < 9; k++) { const x = left + 20 + ((k * 97) % (wide - 40)), y = -34 + ((k * 13) % 28); seg(ctx, x, y, x + 14, y, 'rgba(255,255,255,0.45)', 3) }
      })
      ctx.beginPath()
      ctx.ellipse(q.x, q.y, 158, 22, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(160,110,60,0.35)'
      ctx.fill()
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const me = this.p[pl], l = this.lp(x, y, pl), g = me.gulls.map(g => [g, gullAt(g)]).filter(([, p]) => Math.hypot(p.x - l.x, p.y - l.y) < 42).sort((a, b) => b[0].u - a[0].u)[0]
    if (g) {
      me.gulls.splice(me.gulls.indexOf(g[0]), 1)
      const p = this.sp(g[1].x, g[1].y, pl)
      this.puff(p.x, p.y, C.white, 14, 8)
      sfx('pop')
      return buzz(8)
    }
    const p = me.turtles.find(p => Math.hypot(p.x - l.x, p.y - l.y) < 26)
    if (p) { p.hide = HIDE; sfx('thud'); buzz(15) }
  }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) for (const [what, x, y] of live(this.p[pl], this.all, DURATION - this.timeLeft, dt)) {
      const p = this.sp(x, y, pl)
      sfx(what === 'home' ? 'splash' : 'splat')
      this.puff(p.x, p.y, what === 'home' ? '#BFE9FF' : '#E5C28C', 14, 7)
      if (what === 'lost') this.pop('Oh no!', { players: [pl], at: { x, y: y + 24 }, size: 20, color: '#FF8A7A', hold: 0.1 })
    }
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  /** A turtle seen from above, on its way to the sea; in its shell while it hides. */
  turtle(ctx, pl, { x, y, hide }) {
    const at = (dx, dy) => { const p = this.sp(x + dx, y + dy, pl); return [p.x, p.y] }, k = Math.sin(this.time * 10 + x) * 4
    if (hide <= 0) {
      for (const s of [-1, 1]) for (const [dy, turn] of [[-7, k * s], [8, -k * s]]) for (const [w, col] of [[10, C.ink], [5, '#8FCB6B']]) seg(ctx, ...at(s * 8, dy), ...at(s * 18, dy - 3 + turn), col, w)
      disc(ctx, ...at(0, -17), 7, '#8FCB6B', 3.5, false)
      for (const s of [-1, 1]) disc(ctx, ...at(s * 3, -20), 1.6, C.ink, 0, false)
    }
    disc(ctx, ...at(0, 0), 14, '#4E9A57', 4)
    disc(ctx, ...at(0, 0), 5.5, '#7CC07A', 2.5, false)
  }

  /** A gull at local l; `flap` -1..1, `way` the side it flies to. */
  gull(ctx, pl, l, flap, way) {
    const at = (x, y) => { const p = this.sp(l.x + x * way, l.y + y, pl); return [p.x, p.y] }, tip = 15 + flap * 11
    for (const [w, col] of [[12, C.ink], [6, '#C9D3E0']]) for (const k of [-1, 1]) { seg(ctx, ...at(k * 4, 2), ...at(k * 17, tip), col, w); seg(ctx, ...at(k * 17, tip), ...at(k * 31, tip - 9), col, w) }
    seg(ctx, ...at(10, -1), ...at(21, -4), C.ink, 10)
    seg(ctx, ...at(10, -1), ...at(20, -4), '#FF9F45', 5)
    disc(ctx, ...at(0, 0), 13, C.white, 4)
    disc(ctx, ...at(6, 3), 2.6, C.ink, 0, false)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      for (const p of me.turtles) this.turtle(ctx, pl, p)
      for (const g of me.gulls) {
        const l = gullAt(g), s = this.sp(g.prey.x, g.prey.y, pl)
        circle(ctx, s.x, s.y, 34 - 14 * g.u)
        ctx.lineWidth = 3
        ctx.strokeStyle = `rgba(224,69,90,${0.3 + 0.7 * g.u})`
        ctx.stroke()
        this.gull(ctx, pl, l, Math.sin(this.time * 11 + g.a * 9), l.x > g.prey.x ? -1 : 1)
      }
      const t = this.sp(this.W / 2, 26, pl)
      label(ctx, `${me.n} in the sea · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
