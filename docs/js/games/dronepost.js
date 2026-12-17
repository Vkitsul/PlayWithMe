// Drone Post: your drone flies to your finger, but it swings and the wind pushes it. Fetch a parcel at the depot, then
// hover over the roof that is lit until it is dropped. The same roofs and the same wind for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'

export const GOAL = 5, HOVER = 0.45, ZONE = 25, PULL = 11, DRAG = 2.6, WIND = 190, ABOVE = 46
const DEPOT = { x: 0.5, y: 88 }, ROOFS = [[0.14, 170], [0.36, 250], [0.64, 190], [0.86, 270], [0.5, 340], [0.14, 320]]

/** Wind at time t, sideways: gusts that change their mind. */
export const wind = t => WIND * Math.sin(t * 0.9) * Math.sin(t * 2.3 + 1)

/** One step of a drone towards its target. */
export function fly(d, to, gust, dt) {
  d.vx += (PULL * (to.x - d.x) - DRAG * d.vx + gust) * dt
  d.vy += (PULL * (to.y - d.y) - DRAG * d.vy) * dt
  d.x += d.vx * dt
  d.y += d.vy * dt
}

export class DronePost extends Scene {
  get hint() { return 'Lead the drone with your finger: parcel from the depot, then hover over the lit roof · first to five' }

  build() {
    let last = -1
    this.route = Array.from({ length: GOAL }, () => (last = (last + 1 + Math.floor(Math.random() * (ROOFS.length - 1))) % ROOFS.length))
    this.p = PLAYERS.map(() => ({ x: this.W / 2, y: 190, vx: 0, vy: 0, to: { x: this.W / 2, y: 190 }, id: null, box: false, over: 0, n: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  roof(i) { return { x: ROOFS[i][0] * this.W, y: ROOFS[i][1] } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    // It flies above the finger, so you can see it.
    if (me.id === id) me.to = { x: Math.max(20, Math.min(this.W - 20, l.x)), y: Math.max(60, Math.min(this.H - 16, l.y + ABOVE)) }
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      fly(me, me.to, wind(this.time), dt)
      const goal = me.box ? this.roof(this.route[me.n]) : { x: DEPOT.x * this.W, y: DEPOT.y }
      me.over = Math.hypot(me.x - goal.x, me.y - goal.y) < ZONE ? me.over + dt : 0
      if (me.over < (me.box ? HOVER : HOVER / 2)) continue
      me.over = 0
      me.box = !me.box
      buzz(10)
      if (me.box) {
        sfx('tap')
        continue
      }
      sfx('pop')
      const p = this.sp(goal.x, goal.y, pl)
      this.spark(p.x, p.y, 0.6, C.yellow)
      if (++me.n >= GOAL) return this.finish(pl)
    }
  }

  draw(ctx) {
    const gust = wind(this.time) / WIND
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), s = pl ? -1 : 1
      this.local(ctx, pl, () => {
        ROOFS.forEach((_, i) => {
          const r = this.roof(i), lit = me.box && this.route[me.n] === i
          box(ctx, r.x - 24, r.y - 40, 48, 26, '#E8BE8A', { stroke: C.ink, line: 4, r: 4 })
          box(ctx, r.x - 30, r.y - 16, 60, 10, lit ? C.yellow : '#C95B4A', { stroke: C.ink, line: 4, r: 4 })
        })
        box(ctx, DEPOT.x * this.W - 36, DEPOT.y - 36, 72, 24, me.box ? '#B8BFCE' : C.yellow, { stroke: C.ink, line: 4, r: 6 })
      })
      const g = me.box ? this.roof(this.route[me.n]) : { x: DEPOT.x * this.W, y: DEPOT.y }, z = this.sp(g.x, g.y, pl)
      circle(ctx, z.x, z.y, ZONE)
      ctx.lineWidth = 3
      ctx.strokeStyle = C.yellow
      ctx.stroke()
      if (me.over) {
        ctx.globalAlpha = 0.5
        disc(ctx, z.x, z.y, ZONE * Math.min(1, me.over / HOVER), C.yellow, 0, false)
        ctx.globalAlpha = 1
      }
      const d = this.sp(me.x, me.y, pl)
      ctx.save()
      ctx.translate(d.x, d.y)
      ctx.rotate(a + Math.max(-0.35, Math.min(0.35, (me.vx * s) / 600)) * s)
      if (me.box) box(ctx, -9, 6, 18, 16, '#C98F5A', { stroke: C.ink, line: 3, r: 3 })
      seg(ctx, -22, -4, 22, -4, C.ink, 5)
      for (const x of [-22, 22]) seg(ctx, x - 11 * Math.cos(this.time * 40), -10, x + 11 * Math.cos(this.time * 40), -10, C.ink, 4)
      box(ctx, -13, -11, 26, 18, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 8 })
      ctx.restore()
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Parcels ${me.n} of ${GOAL} · them ${this.p[1 - pl].n} · wind ${gust > 0.12 ? '→' : gust < -0.12 ? '←' : '·'}`, t.x, t.y, 17, { angle: a })
    }
  }
}
