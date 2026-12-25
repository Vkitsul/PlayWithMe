// Sunflower: tap the watering can to water your sunflower. It grows fastest while the soil is in the green band;
// too dry or too wet and it slows, and at either end it stops. The weather is the same for both: sun dries the soil
// faster, rain waters it for you, and each is shown a moment before it comes. Tallest after 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, blob, box, disc, label, seg } from '../draw.js'

export const TIME = 40, POUR = 0.09, DRY = 0.06, HOT = 0.16, RAIN = 0.12, BAND = [0.45, 0.75], WARN = 2.5

/** Growth per second at soil wetness w. */
export const growth = w => (w >= BAND[0] && w <= BAND[1] ? 1 : w > 0.15 && w < 0.92 ? 0.35 : 0)

/** The weather: spells of sun or rain, the same for both gardens. */
export function forecast(random = Math.random) {
  const out = []
  for (let t = 4; t < TIME - 3; t += 4 + random() * 4) out.push({ at: t, kind: random() < 0.5 ? 'sun' : 'rain', len: 2.5 + random() * 2 })
  return out
}

export class Sunflower extends Scene {
  get hint() { return 'Tap the can to water · keep the soil in the green band · sun dries it, rain waters it · tallest wins' }

  build() {
    this.wx = forecast()
    this.p = PLAYERS.map(() => ({ wet: 0.55, tall: 0, at: -9 }))
    this.t0 = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    this.vista(ctx, 48, false)
  }

  /** The weather now: 'sun', 'rain' or null, and what is coming soon. */
  sky(t) {
    const now = this.wx.find(w => t >= w.at && t < w.at + w.len), soon = this.wx.find(w => t < w.at && t >= w.at - WARN)
    return { now: now?.kind ?? null, soon: soon?.kind ?? null }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl)
    if (Math.hypot(l.x - (this.W - 80), l.y - 90) > 60) return
    const me = this.p[pl]
    me.wet = Math.min(1, me.wet + POUR)
    me.at = this.time
    sfx('splash')
    buzz(5)
  }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    const t = this.time - this.t0, { now } = this.sky(t)
    for (const me of this.p) {
      me.wet = Math.max(0, Math.min(1, me.wet - (now === 'sun' ? HOT : DRY) * dt + (now === 'rain' ? RAIN * dt : 0)))
      me.tall += growth(me.wet) * dt
    }
    if (t >= TIME && !this.over) {
      const [a, b] = this.p.map(m => m.tall)
      this.finish(Math.abs(a - b) < 0.05 ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    const t = this.t0 === null ? 0 : this.time - this.t0, { now, soon } = this.sky(t)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), base = this.sp(this.W / 2 - 40, 60, pl), top = this.sp(this.W / 2 - 40, 60 + 8 + me.tall * 7.5, pl)
      const happy = growth(me.wet) === 1
      for (const [w, col] of [[12, C.ink], [7, '#5FB84E']]) seg(ctx, base.x, base.y, top.x, top.y, col, w)
      this.facing(ctx, this.W / 2 - 40, 60, pl, () => {
        // Leaves come out as it grows; the pot darkens with the water.
        for (let y = 26; y < me.tall * 7.5 - 22; y += 34) for (const e of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(0, -y)
          ctx.quadraticCurveTo(e * 16, -y - 20, e * 34, -y - 12)
          ctx.quadraticCurveTo(e * 20, -y + 8, 0, -y)
          ctx.lineJoin = 'round'
          ctx.fillStyle = '#7CCB5F'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        box(ctx, -24, 2, 48, 22, '#E08A5B', { stroke: C.ink, line: 3.5, r: 6 })
        box(ctx, -28, -6, 56, 12, me.wet > BAND[1] ? '#6B4128' : me.wet < BAND[0] ? '#D9A877' : '#A8642F', { stroke: C.ink, line: 3.5, r: 6 })
      })
      for (let k = 0; k < 12; k++) { const u = (k / 12) * Math.PI * 2 + Math.sin(this.time) * 0.1; disc(ctx, top.x + Math.cos(u) * 20, top.y + Math.sin(u) * 20, 9, C.yellow, 3, false) }
      blob(ctx, top.x, top.y, 17, '#B9763F', { angle: a, mood: happy ? 'happy' : growth(me.wet) ? 'wow' : 'sad' })
      const can = this.sp(this.W - 80, 90, pl)
      this.facing(ctx, this.W - 80, 90, pl, () => {
        // The can: its spout, handle and rose; it tips a little while it rains from it.
        const tip = Math.max(0, 1 - (this.time - me.at) * 4)
        ctx.rotate(-tip * 0.5)
        for (const [w, col] of [[14, C.ink], [8, '#3E8BFF']]) seg(ctx, -20, 8, -46, -18, col, w)
        box(ctx, -56, -27, 18, 12, '#8A93B8', { stroke: C.ink, line: 3, r: 4 })
        ctx.beginPath()
        ctx.arc(22, -2, 20, -1.4, 1.4)
        for (const [w, col] of [[12, C.ink], [6, '#3E8BFF']]) (ctx.lineWidth = w), (ctx.strokeStyle = col), ctx.stroke()
        box(ctx, -28, -24, 54, 48, '#4FB4FF', { stroke: C.ink, line: 4, r: 12 })
        if (tip) for (let k = 0; k < 5; k++) disc(ctx, -62 - k * 5, -6 + ((k * 13) % 26) + (1 - tip) * 30, 4, '#BFE6FF', 2, false)
      })
      label(ctx, 'Water', can.x, can.y, 15, { angle: a, plate: false, fill: C.white })
      // The soil gauge, with the green band.
      const g = this.sp(40, 60, pl), gt = this.sp(40, 280, pl), hgt = 220, y0 = Math.min(g.y, gt.y)
      box(ctx, g.x - 12, y0, 24, hgt, '#8A5A2B', { stroke: C.ink, line: 2.5, r: 10 })
      const band = this.sp(40, 60 + hgt * ((BAND[0] + BAND[1]) / 2), pl)
      box(ctx, g.x - 12, band.y - (hgt * (BAND[1] - BAND[0])) / 2, 24, hgt * (BAND[1] - BAND[0]), 'rgba(155,211,126,0.8)', { r: 4 })
      const m = this.sp(40, 60 + hgt * me.wet, pl)
      box(ctx, g.x - 16, m.y - 3, 32, 6, C.white, { stroke: C.ink, line: 2, r: 3 })
      // The sky: a sun or a cloud, small while it is only on its way.
      if (now || soon) this.facing(ctx, this.W - 80, 234, pl, () => {
        const k = now ? 1 : 0.65
        ctx.scale(k, k)
        if ((now ?? soon) === 'sun') { for (let i = 0; i < 8; i++) { const u = i * 0.785 + this.time; seg(ctx, Math.cos(u) * 26, Math.sin(u) * 26, Math.cos(u) * 36, Math.sin(u) * 36, C.orange, 6) } return blob(ctx, 0, 0, 21, C.yellow) }
        for (const ink of [4, 0]) for (const [x, y, r] of [[-18, 4, 13], [0, -5, 18], [19, 4, 13]]) disc(ctx, x, y, r + ink, ink ? C.ink : '#DCE8F7', 0, false)
        if (now) for (let i = 0; i < 4; i++) { const v = (this.time * 2 + i * 0.3) % 1; seg(ctx, -18 + i * 12, 22 + v * 16, -20 + i * 12, 29 + v * 16, '#4FB4FF', 4) }
      })
      const w = this.sp(this.W - 80, 190, pl)
      label(ctx, now === 'sun' ? 'Hot sun!' : now === 'rain' ? 'Raining' : soon ? `${soon === 'sun' ? 'Sun' : 'Rain'} coming…` : '', w.x, w.y, 16, { angle: a, fill: now || soon ? C.yellow : C.white })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${(me.tall * 5).toFixed(0)} cm · them ${(this.p[1 - pl].tall * 5).toFixed(0)} cm · ${Math.ceil(Math.max(0, TIME - t))} s`, l.x, l.y, 15, { angle: a })
    }
  }
}
