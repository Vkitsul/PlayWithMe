// Rain Cloud: move your cloud over the buds and they grow; a full one blooms for a point. The cloud runs dry, so fetch water from the
// pond. Buds wither in the sun, and a withered one costs a point. The same garden for both; most points in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, circle, disc, label, seg } from '../draw.js'

export const DURATION = 45, BUDS = 5
const POND = 62, HIGH = 296, SOIL = 84, TINT = ['#FF7B9C', '#FFC93D', '#B07CE8', '#FF9F45', '#6FC7F2'], NEW = 0.4
export const place = k => 118 + k * 56

/** How fast each bud dries, one value for every bloom it gets to. */
export const garden = (random = Math.random) => Array.from({ length: BUDS }, () => Array.from({ length: 40 }, () => 0.012 + random() * 0.032))

export const fresh = () => ({ x: 189, want: 189, water: 1, buds: Array.from({ length: BUDS }, () => ({ full: NEW, k: 0 })), n: 0 })

/** One moment. Gives the buds that bloomed or withered: [bud, 1 or -1]. */
export function rain(me, all, dt) {
  const news = []
  me.x += Math.max(-260 * dt, Math.min(260 * dt, me.want - me.x))
  if (me.x < POND) me.water = Math.min(1, me.water + 1.1 * dt)
  me.wet = me.buds.findIndex((_, k) => Math.abs(place(k) - me.x) < 24 && me.water > 0)
  me.buds.forEach((b, k) => {
    b.full -= all[k][b.k % all[k].length] * dt
    if (k === me.wet) { b.full += 0.62 * dt; me.water = Math.max(0, me.water - 0.42 * dt) }
    if (b.full > 0 && b.full < 1) return
    news.push([k, b.full < 1 ? -1 : 1])
    me.n = Math.max(0, me.n + news.at(-1)[1])
    me.buds[k] = { full: NEW, k: b.k + 1 }
  })
  return news
}

export class RainCloud extends Scene {
  get hint() { return 'Slide the cloud over the buds · fill it again over the pond · blooms +1, withered −1' }

  build() {
    this.timeLeft = DURATION
    this.all = garden()
    this.p = PLAYERS.map(() => ({ ...fresh(), id: null }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    this.vista(ctx, 98, false)
    for (const pl of PLAYERS) { const p = this.sp(26, 92, pl); ctx.beginPath(); ctx.ellipse(p.x, p.y, 48, 34, 0, 0, 7); ctx.fillStyle = '#5FB9EE'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke(); for (const [r, y] of [[30, -4], [18, 5]]) { ctx.beginPath(); ctx.ellipse(p.x, p.y + y, r, r * 0.4, 0, 0.3, 2.6); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke() } disc(ctx, p.x + (pl ? -26 : 26), p.y + 12, 8, '#5FA844', 3, false) }
  }

  go(pl, x, y) { this.p[pl].want = Math.max(26, Math.min(this.W - 26, this.lp(x, y, pl).x)) }
  touchDown(id, x, y, pl) { if (this.p[pl].id === null) { this.p[pl].id = id; this.go(pl, x, y) } }
  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.go(pl, x, y) }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) for (const [k, n] of rain(this.p[pl], this.all, dt)) {
      const p = this.sp(place(k), SOIL + 60, pl)
      sfx(n > 0 ? 'pop' : 'splat')
      buzz(n > 0 ? 10 : 25)
      this.puff(p.x, p.y, n > 0 ? TINT[k] : '#A08B6B', 14, 8)
      this.pop(n > 0 ? '+1' : '−1', { players: [pl], size: 28, color: n > 0 ? C.yellow : '#FF8A7A', hold: 0.15 })
    }
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = (x, y) => this.sp(x, y, pl), t = at(this.W / 2, 24)
      me.buds.forEach((b, k) => {
        const x = place(k), tall = 26 + b.full * 66, p = at(x, SOIL - 22), q = at(x, SOIL - 22 + tall), dry = b.full < 0.25
        // A mound, a stalk that sways and droops when it is dry, leaves, and petals that open as it fills.
        const wet = this.live && me.wet === k, bend = Math.sin(this.time * 2 + k) * 3 + (dry ? 16 : 0), stem = dry ? '#B59A5B' : '#5FA844', bloom = Math.max(0.2, b.full)
        this.facing(ctx, x, SOIL - 22, pl, () => {
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.ellipse(0, 3, 21, 9, 0, 0, Math.PI * 2)
          ctx.fillStyle = b.full > 0.5 ? '#6B4326' : '#9A6B42'
          ctx.fill()
          ctx.lineWidth = 3.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          for (const [w, col] of [[9, C.ink], [4.5, stem]]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, -tall * 0.7, bend, -tall + (dry ? 9 : 0)); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
          for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(e * 9, -tall * (e > 0 ? 0.42 : 0.28), 9, 4.5, e * (dry ? 0.7 : -0.5), 0, Math.PI * 2); ctx.fillStyle = stem; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke() }
          ctx.translate(bend, -tall + (dry ? 9 : 0))
          ctx.scale(1.4 + (wet ? Math.sin(this.time * 18) * 0.08 : 0), 1.4)
          for (let n = 0; n < 7; n++) { const t = (n / 7) * Math.PI * 2; disc(ctx, Math.cos(t) * (3 + bloom * 9), Math.sin(t) * (3 + bloom * 9), 4 + bloom * 4.5, dry ? '#C9B58A' : TINT[k], 3, false) }
          disc(ctx, 0, 0, 4 + bloom * 4, dry ? '#A08B6B' : '#FFE27A', 3, false)
          if (!dry) for (const e of [-1, 1]) disc(ctx, e * (1.4 + bloom * 1.4), -0.5, 1.1 + bloom * 0.5, C.ink, 0, false)
        })
        // How much is still missing.
        const g = at(x, SOIL - 36)
        seg(ctx, g.x - 17, g.y, g.x + 17, g.y, C.ink, 9)
        const w = 34 * Math.max(0, Math.min(1, b.full)), s = pl ? -1 : 1
        seg(ctx, g.x - 17 * s, g.y, g.x + (w - 17) * s, g.y, dry ? '#FF5A5A' : '#6FC7F2', 4)
      })
      if (me.wet >= 0 && this.live) for (let k = 0; k < 7; k++) { const u = (this.time * 1.7 + k / 7) % 1, d = at(me.x - 18 + ((k * 5) % 7) * 6, HIGH - 22 - u * (HIGH - SOIL - 80)); seg(ctx, d.x, d.y, d.x, d.y + (pl ? -8 : 8), '#4BA9E0', 3) }
      if (me.x < POND && me.water < 1) for (let k = 0; k < 5; k++) { const u = (this.time * 1.5 + k / 5) % 1, d = at(me.x - 12 + k * 6, 112 + u * (HIGH - 140)); circle(ctx, d.x, d.y, 4); ctx.fillStyle = '#CFEBFA'; ctx.fill() }
      const shade = 1 - me.water
      for (const [ink, r] of [[true, 4], [false, 0]]) for (const [dx, dy, s] of [[-24, -4, 17], [0, 6, 23], [24, -4, 17]]) { const c = at(me.x + dx, HIGH + dy); circle(ctx, c.x, c.y, s + r); ctx.fillStyle = ink ? C.ink : `rgb(${150 + shade * 105},${178 + shade * 77},${215 + shade * 40})`; ctx.fill() }
      // Its face: puffed cheeks while it rains, worried once it is dry.
      this.facing(ctx, me.x, HIGH + 9, pl, () => {
        const low = me.water < 0.2, wet = me.wet >= 0
        for (const e of [-1, 1]) { disc(ctx, e * 9, -3, 3, C.ink, 0, false); disc(ctx, e * 9 - 1, -4, 1, C.white, 0, false); disc(ctx, e * 16, 2, 3.5, 'rgba(255,130,160,0.6)', 0, false) }
        ctx.beginPath()
        if (wet) ctx.arc(0, 3, 2.8, 0, Math.PI * 2)
        else ctx.arc(0, low ? 7 : 1, 4, low ? Math.PI * 1.15 : 0.2, low ? Math.PI * 1.85 : Math.PI - 0.2)
        ctx.lineWidth = 2.5
        ctx.lineCap = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
      })
      const w = at(me.x, HIGH - 14)
      label(ctx, me.water > 0 ? `${Math.round(me.water * 100)}%` : 'dry!', w.x, w.y, 16, { angle: a, fill: me.water > 0.2 ? C.white : '#FF8A7A' })
      label(ctx, `${me.n} blooms · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
