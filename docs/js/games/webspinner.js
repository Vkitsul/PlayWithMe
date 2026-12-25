// Web Spinner: flies cross the garden. Draw a short thread in their way and they stick to it. A thread holds three flies, then it
// tears; a new one takes the place of the old. The same flies for both. Most flies in 40 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label, seg } from '../draw.js'

export const TIME = 40, LONG = 120, HOLDS = 3
const LOW = 84, HIGH = 384

/** Every fly: when it comes, from which side, at what heights, and how long it takes. */
export function flies(random = Math.random) {
  const out = []
  for (let t = 0.6; t < TIME - 1.5; t += 1.05 - t * 0.012) out.push({ t, left: random() < 0.5, a: LOW + random() * (HIGH - LOW), b: LOW + random() * (HIGH - LOW), take: 4.2 - t * 0.04 + random() * 0.8, wave: random() * 6 })
  return out
}

export function flyAt(f, t) {
  const u = (t - f.t) / f.take, x = -15 + u * 408
  return u < 0 || u > 1 ? null : { x: f.left ? x : 378 - x, y: f.a + (f.b - f.a) * u + Math.sin(u * 14 + f.wave) * 9 }
}

/** How far a point is from the thread between a and b. */
export function away(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p.x - a.x - dx * u, p.y - a.y - dy * u)
}

export class WebSpinner extends Scene {
  get hint() { return 'Draw a short thread across a fly’s way · it holds three flies · most flies in 40 seconds' }

  build() {
    this.t = 0
    this.all = flies()
    this.p = PLAYERS.map(() => ({ id: null, from: null, to: null, web: null, got: new Set(), n: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    this.vista(ctx, 52)
    // Twigs reach in from both sides, with leaves on them.
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      for (const [x, y, dx, dy] of [[0, -150, 62, -26], [0, -290, 84, 18], [this.W, -196, -74, -30], [this.W, -336, -58, 26]]) {
        for (const [w, col] of [[13, C.ink], [7, '#8A5A34']]) { ctx.beginPath(); ctx.moveTo(x - Math.sign(dx) * 90, y - 4); ctx.quadraticCurveTo(x + dx * 0.5, y + 6, x + dx, y + dy); ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
        for (const [u, s] of [[0.35, -1], [0.62, 1], [0.8, -1], [1, 0]]) {
          ctx.save()
          ctx.translate(x + dx * u, y + dy * u * u + (1 - u) * 4 + s * 9)
          ctx.rotate(Math.atan2(dy, dx) + s * 0.9)
          ctx.beginPath()
          ctx.ellipse(6, 0, 13, 7, 0, 0, Math.PI * 2)
          ctx.fillStyle = u > 0.7 ? '#8FD46B' : '#5DB85F'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
          ctx.restore()
        }
      }
    })
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (this.live && !this.over && me.id === null && l.y > 66) Object.assign(me, { id, from: l, to: l })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const l = this.lp(x, y, pl), d = Math.hypot(l.x - me.from.x, l.y - me.from.y), f = Math.min(1, LONG / (d || 1))
    me.to = { x: me.from.x + (l.x - me.from.x) * f, y: me.from.y + (l.y - me.from.y) * f }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.over || Math.hypot(me.to.x - me.from.x, me.to.y - me.from.y) < 25) return
    me.web = { a: me.from, b: me.to, stuck: [], s: 0, v: 90 }
    sfx('tap')
    buzz(5)
  }

  tick(dt) {
    this.t += dt
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // The thread twangs like a string.
      if (me.web) (me.web.v += (-me.web.s * 420 - me.web.v * 4) * dt), (me.web.s += me.web.v * dt)
      this.all.forEach((f, i) => {
        if (!me.web || me.got.has(i)) return
        const p = flyAt(f, this.t)
        if (!p || away(p, me.web.a, me.web.b) > 11) return
        me.got.add(i)
        // Where along the thread it stuck, and its push.
        const { a, b } = me.web, dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy, before = flyAt(f, this.t - 0.02) ?? p
        me.web.stuck.push({ ...p, u: Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) })
        me.web.v += Math.max(-1, Math.min(1, ((p.y - before.y) * dx - (p.x - before.x) * dy) / Math.sqrt(l2) / 1.2)) * 330
        me.n++
        sfx('pop')
        buzz(10)
        if (me.web.stuck.length < HOLDS) return
        for (const s of me.web.stuck) { const q = this.sp(s.x, s.y, pl); this.puff(q.x, q.y, C.white, 5, 4) }
        me.web = null
        this.pop('Full!', { players: [pl], size: 28, color: C.yellow, hold: 0.2 })
      })
    }
    if (this.t >= TIME) { const [a, b] = this.p; this.finish(a.n === b.n ? null : a.n > b.n ? 0 : 1) }
  }

  fly(ctx, p, a, beat) {
    for (const k of [-1, 1]) { circle(ctx, p.x + Math.cos(a) * k * 7, p.y + Math.sin(a) * k * 7 - Math.cos(a) * (4 + beat), 6); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill() }
    disc(ctx, p.x, p.y, 8, '#4B4468', 3, false)
    for (const k of [-1, 1]) disc(ctx, p.x + Math.cos(a) * k * 3, p.y + Math.sin(a) * k * 3, 2.2, C.white, 0, false)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 34, pl)
      if (me.web) {
        const p = this.sp(me.web.a.x, me.web.a.y, pl), q = this.sp(me.web.b.x, me.web.b.y, pl)
        const l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / l, ny = (q.x - p.x) / l
        // A point along the thread, bent by its swing; screen and local turn the same way, so `s` keeps its side.
        const on = u => { const o = -me.web.s * Math.sin(u * Math.PI); return { x: p.x + (q.x - p.x) * u + nx * -o, y: p.y + (q.y - p.y) * u + ny * -o } }
        for (const [w, col] of [[8, C.ink], [4, C.white]]) for (let k = 0; k < 10; k++) { const e = on(k / 10), f = on((k + 1) / 10); seg(ctx, e.x, e.y, f.x, f.y, col, w) }
        // Short threads across the long one, like a web.
        for (let k = 1; k < 8; k++) { const { x, y } = on(k / 8), d = 5 + 9 * Math.sin((k / 8) * Math.PI); seg(ctx, x - nx * d, y - ny * d, x + nx * d, y + ny * d, 'rgba(255,255,255,0.85)', 2) }
        for (const e of [p, q]) disc(ctx, e.x, e.y, 7, PLAYER_COLOR[pl], 3, false)
        for (const s of me.web.stuck) this.fly(ctx, on(s.u), a + Math.sin(this.time * 17 + s.u * 9) * 0.35, Math.sin(this.time * 50) * 2)
      }
      if (me.id !== null) { const p = this.sp(me.from.x, me.from.y, pl), q = this.sp(me.to.x, me.to.y, pl); seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.7)', 4) }
      // The spider waits at the end of its last thread.
      const home = me.web ? me.web.b : { x: this.W / 2, y: LOW - 6 }
      this.facing(ctx, home.x, home.y, pl, () => {
        for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
          const y = -8 + k * 5, up = y - 6 + Math.sin(this.time * 6 + k * 2) * 1.5
          seg(ctx, side * 9, y, side * 21, up, C.ink, 4)
          seg(ctx, side * 21, up, side * 26, up + 10, C.ink, 4)
        }
        blob(ctx, 0, 0, 14, PLAYER_COLOR[pl])
      })
      if (this.live) this.all.forEach((f, i) => { const p = !me.got.has(i) && flyAt(f, this.t); if (p) this.fly(ctx, this.sp(p.x, p.y, pl), a, Math.sin(this.time * 40 + i) * 2) })
      label(ctx, `You ${me.n} · them ${this.p[1 - pl].n} · ${Math.max(0, Math.ceil(TIME - this.t))} s`, t.x, t.y, 19, { angle: a })
    }
  }
}
