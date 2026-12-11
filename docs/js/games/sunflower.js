// Sunflower: tap the watering can to water your sunflower. It grows fastest while the soil is in the green band;
// too dry or too wet and it slows, and at either end it stops. The weather is the same for both: sun dries the soil
// faster, rain waters it for you, and each is shown a moment before it comes. Tallest after 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ wet: 0.55, tall: 0 }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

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
      seg(ctx, base.x, base.y, top.x, top.y, '#5FA35A', 7)
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2
        disc(ctx, top.x + Math.cos(ang) * 16, top.y + Math.sin(ang) * 16, 9, '#FFC93D', 2, false)
      }
      disc(ctx, top.x, top.y, 13, '#7A4A2A', 2.5)
      const can = this.sp(this.W - 80, 90, pl)
      disc(ctx, can.x, can.y, 34, '#4FB4FF', 3.5)
      label(ctx, 'Water', can.x, can.y, 14, { angle: a, outline: null, fill: C.white })
      // The soil gauge, with the green band.
      const g = this.sp(40, 60, pl), gt = this.sp(40, 280, pl), hgt = 220, y0 = Math.min(g.y, gt.y)
      box(ctx, g.x - 12, y0, 24, hgt, '#8A5A2B', { stroke: C.ink, line: 2.5, r: 10 })
      const band = this.sp(40, 60 + hgt * ((BAND[0] + BAND[1]) / 2), pl)
      box(ctx, g.x - 12, band.y - (hgt * (BAND[1] - BAND[0])) / 2, 24, hgt * (BAND[1] - BAND[0]), 'rgba(155,211,126,0.8)', { r: 4 })
      const m = this.sp(40, 60 + hgt * me.wet, pl)
      box(ctx, g.x - 16, m.y - 3, 32, 6, C.white, { stroke: C.ink, line: 2, r: 3 })
      const w = this.sp(this.W - 80, 190, pl)
      label(ctx, now === 'sun' ? 'Hot sun!' : now === 'rain' ? 'Raining' : soon ? `${soon === 'sun' ? 'Sun' : 'Rain'} coming…` : '', w.x, w.y, 16, { angle: a, fill: now || soon ? C.yellow : C.white })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${(me.tall * 5).toFixed(0)} cm · them ${(this.p[1 - pl].tall * 5).toFixed(0)} cm · ${Math.ceil(Math.max(0, TIME - t))} s`, l.x, l.y, 15, { angle: a })
    }
  }
}
