// Pumpkin Cart: hold to drive, let go to brake. Too fast over a bump and pumpkins fall off; the higher the bump, the slower
// you have to be. The same roads for both. First to bring home fifteen pumpkins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, scenery, seg } from '../draw.js'

export const GOAL = 15, LOAD = 6, LONG = 62, TOP = 10
/** The speed at which a bump of size 0, 1 or 2 can just be taken. */
export const SAFE = [7, 5, 3.2]
const SCALE = 21, CART = 92, ROAD = 168, PAINT = ['#7BD88F', '#FFD34D', '#FF6B5A']

/** Pumpkins that fall off at speed v. */
export const lost = (size, v) => (v <= SAFE[size] ? 0 : Math.ceil((v - SAFE[size]) / 1.5))

/** The bumps of a road, as [metre, size]. */
export function road(random = Math.random) {
  const out = []
  for (let x = 11; x < LONG - 5; x += 7 + random() * 5) out.push([x, Math.floor(random() * 3)])
  return out
}

export class PumpkinCart extends Scene {
  get hint() { return 'Hold to drive, let go to brake · slow down for the bumps or pumpkins fall off · first to bring fifteen home' }

  build() {
    this.roads = []
    this.p = PLAYERS.map(() => ({ x: 0, v: 0, n: 0, load: LOAD, home: 0, held: new Set(), fallen: [], y: 0, vy: 0, tip: 0, tipV: 0 }))
  }

  way(n) { while (this.roads.length <= n) this.roads.push(road()); return this.roads[n] }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) { this.p[pl].held.add(id) }
  touchUp(id, x, y, pl) { this.p[pl].held.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], was = me.x
      me.v = Math.max(0, Math.min(TOP, me.v + (me.held.size ? 4.2 : -6.5) * dt))
      me.x += me.v * dt
      // The cart rides on springs: it rises late over a bump, drops late behind it, and rocks as it goes.
      const ground = this.high(this.way(me.n), me.x), slope = this.high(this.way(me.n), me.x + 1) - this.high(this.way(me.n), me.x - 1.1)
      me.vy += ((ground - me.y) * 420 - me.vy * 11) * dt
      me.y += me.vy * dt
      me.tipV += ((slope / 46 + (me.held.size && me.v < TOP ? 0.06 : me.v > 0.2 && !me.held.size ? -0.09 : 0) - me.tip) * 260 - me.tipV * 9) * dt
      me.tip += me.tipV * dt
      for (const f of me.fallen) (f.x += f.vx * dt, f.y += f.vy * dt, f.vy -= 700 * dt, f.a = (f.a ?? 0) - 7 * dt, f.y < ROAD + 8 && f.vy < 0 && f.y > ROAD - 14 ? (f.vy *= -0.5, f.vx = -me.v * SCALE) : 0)
      me.fallen = me.fallen.filter(f => f.y > 0)
      for (const [at, size] of this.way(me.n)) if (was < at && me.x >= at) {
        const n = Math.min(me.load, lost(size, me.v))
        if (!n) { sfx('tick'); continue }
        me.load -= n
        for (let k = 0; k < n; k++) me.fallen.push({ x: CART - 10 - k * 12, y: ROAD + 50, vx: -30 - k * 30, vy: 190 + k * 25 })
        sfx('thud')
        buzz(20)
      }
      if (me.x < LONG) continue
      me.home += me.load
      sfx(me.load ? 'cheer' : 'splat')
      this.pop(me.load ? `+${me.load}` : 'Empty!', { players: [pl], size: 38, color: PLAYER_COLOR[pl], hold: 0.1 })
      Object.assign(me, { x: 0, v: Math.min(me.v, 4), n: me.n + 1, load: LOAD })
    }
    const [a, b] = this.p.map(p => p.home)
    if (Math.max(a, b) >= GOAL) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  /** Height of the road at metre x. */
  high(road, x) { const b = road.find(([at]) => Math.abs(at - x) < 0.9); return b ? (6 + b[1] * 8) * (1 + Math.cos(((x - b[0]) / 0.9) * Math.PI)) * 0.5 : 0 }

  pumpkin(ctx, x, y, r, turn) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    seg(ctx, 0, -r + 2, 2, -r - 5, C.ink, 6)
    seg(ctx, 0, -r + 2, 2, -r - 4, '#5DA84E', 3)
    disc(ctx, 0, 0, r, '#FF8A3D', 3.5, false)
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 0.45, r * 0.9, 0, s * 1.57 - 1.57, s * 1.57 + 1.57)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(150,62,10,0.6)'
      ctx.stroke()
    }
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const x0 = -this.field.x - 6, x1 = this.w - this.field.x + 6
      this.facing(ctx, 0, 0, pl, () => scenery(ctx, x0, x1, -this.H, -ROAD + 20, this.p[pl].x * SCALE))
      const me = this.p[pl], a = this.angle(pl), way = this.way(me.n), px = m => CART + (m - me.x) * SCALE, up = m => ROAD + this.high(way, m)
      for (const [w, col, d] of [[26, '#8A5A34', -12], [5, C.ink, 2]]) {
        let last = null
        for (let x = x0; x <= x1; x += 5) { const m = me.x + (x - CART) / SCALE, q = this.sp(x, up(m) + d, pl); if (last) seg(ctx, last.x, last.y, q.x, q.y, col, w); last = q }
      }
      for (const [at, size] of way) if (px(at) > 10 && px(at) < this.W - 10) {
        const s = this.sp(px(at), ROAD + 78, pl), f = this.sp(px(at), ROAD + 30 + size * 8, pl)
        seg(ctx, s.x, s.y, f.x, f.y, C.ink, 4)
        disc(ctx, s.x, s.y, 14, PAINT[size], 4, false)
        label(ctx, '!'.repeat(size + 1), s.x, s.y, 14, { angle: a })
      }
      if (px(LONG) < this.W + 20) { const h = this.sp(px(LONG) + 4, ROAD + 34, pl); box(ctx, h.x - 24, h.y - 30, 48, 60, '#FF8A3D', { stroke: C.ink, line: 4, r: 8 }) }
      const w1 = this.sp(CART - 24, up(me.x - 1.1) + 12, pl), w2 = this.sp(CART + 22, up(me.x + 1.05) + 12, pl), ride = ROAD + me.y
      this.facing(ctx, CART - 6, ride + 24, pl, () => {
        ctx.rotate(-me.tip)
        for (let k = 0; k < me.load; k++) this.pumpkin(ctx, -32 + (k % 3) * 21 + (k > 2 ? 8 : 0), -20 - (k > 2 ? 16 : 0) - me.vy * 0.02 * (k > 2 ? 1.6 : 1), 12.5, Math.sin(k * 5) * 0.3 - me.tip)
        blob(ctx, 36, -18, 18, PLAYER_COLOR[pl], { mood: me.fallen.length ? 'wow' : 'happy' })
        box(ctx, -46, -11, 94, 21, '#B98A5E', { stroke: C.ink, line: 4, r: 6 })
        for (const x of [-26, 0, 26]) seg(ctx, x, -7, x, 6, 'rgba(92,52,28,0.45)', 2.5)
      })
      for (const w of [w1, w2]) {
        disc(ctx, w.x, w.y, 13, '#8A5A34', 4, false)
        for (let k = 0; k < 3; k++) { const q = (me.x * SCALE) / 13 + (k * Math.PI) / 3; seg(ctx, w.x - Math.cos(q) * 9, w.y - Math.sin(q) * 9, w.x + Math.cos(q) * 9, w.y + Math.sin(q) * 9, C.ink, 2.5) }
        disc(ctx, w.x, w.y, 4, '#E8C27A', 2, false)
      }
      for (const f of me.fallen) this.facing(ctx, f.x, f.y, pl, () => this.pumpkin(ctx, 0, 0, 12.5, f.a ?? 0))
      // The gauge takes the colour of the highest bump that can be taken at this speed.
      const g = this.sp(this.W / 2, 92, pl), fill = me.v / TOP, side = pl ? 1 : -1
      box(ctx, g.x - 120, g.y - 13, 240, 26, C.cream, { stroke: C.ink, line: 4, r: 12 })
      if (fill > 0.04) box(ctx, g.x + (side < 0 ? -116 : 116 - 232 * fill), g.y - 9, 232 * fill, 18, me.v <= SAFE[2] ? PAINT[2] : me.v <= SAFE[1] ? PAINT[1] : me.v <= SAFE[0] ? PAINT[0] : '#A7A3B8', { r: 8 })
      const t = this.sp(this.W / 2, 34, pl), r = this.sp(this.W / 2, 300, pl)
      label(ctx, `${me.home} of ${GOAL} home · them ${this.p[1 - pl].home}`, t.x, t.y, 18, { angle: a })
      if (this.live || this.over) label(ctx, `${Math.max(0, Math.ceil(LONG - me.x))} m to the barn`, r.x, r.y, 16, { angle: a })
    }
  }
}
