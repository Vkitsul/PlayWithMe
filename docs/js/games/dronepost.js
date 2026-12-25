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
          // A house with windows, a flat roof to land on and a lamp at each corner of it.
          box(ctx, r.x - 25, r.y - 52, 50, 40, ['#E8BE8A', '#BFD6E8', '#F0B9A8', '#CFE0B4', '#E3C6EC', '#F3DC9A'][i], { stroke: C.ink, line: 3.5, r: 4 })
          for (const x of [-15, 5]) box(ctx, r.x + x, r.y - 36, 10, 11, lit || (i + Math.floor(this.time)) % 3 === 0 ? '#FFF3B0' : '#7FA6C9', { stroke: C.ink, line: 2, r: 2 })
          box(ctx, r.x - 4.5, r.y - 51, 9, 11, '#8A5230', { stroke: C.ink, line: 2, r: 1 })
          box(ctx, r.x - 31, r.y - 18, 62, 12, lit ? C.yellow : '#C95B4A', { stroke: C.ink, line: 3.5, r: 4 })
          for (const x of [-26, 26]) circle(ctx, r.x + x, r.y - 4, lit && Math.sin(this.time * 9) > 0 ? 4.5 : 3), (ctx.fillStyle = lit ? '#FFFBD6' : '#7C748F'), ctx.fill(), (ctx.lineWidth = 2), (ctx.strokeStyle = C.ink), ctx.stroke()
        })
        box(ctx, DEPOT.x * this.W - 36, DEPOT.y - 36, 72, 24, me.box ? '#B8BFCE' : C.yellow, { stroke: C.ink, line: 4, r: 6 })
        for (const [x, y, w] of [[-27, 0, 15], [-11, 0, 17], [8, 0, 15], [-19, 13, 14]]) box(ctx, DEPOT.x * this.W + x, DEPOT.y - 33 + y, w, 13, '#C98F5A', { stroke: C.ink, line: 2.5, r: 2 })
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
      // The wind, as streaks that drift over the town.
      for (let k = 0; k < 6; k++) { const x = ((k * 97 + this.time * gust * 60 + 4000) % (this.W + 80)) - 40, w = this.sp(x, 120 + ((k * 71) % 230), pl), e = this.sp(x + gust * 46, 120 + ((k * 71) % 230), pl); if (Math.abs(gust) > 0.12) seg(ctx, w.x, w.y, e.x, e.y, 'rgba(255,255,255,0.5)', 3) }
      const d = this.sp(me.x, me.y, pl), low = this.sp(me.x, me.y - 26, pl)
      ctx.beginPath()
      ctx.ellipse(low.x, low.y, 20, 6, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(20,16,40,0.28)'
      ctx.fill()
      ctx.save()
      ctx.translate(d.x, d.y)
      ctx.rotate(a + Math.max(-0.35, Math.min(0.35, (me.vx * s) / 600)) * s)
      if (me.box) {
        // The parcel hangs from a line and swings behind.
        ctx.save()
        ctx.rotate(Math.sin(this.time * 6) * 0.1 - Math.max(-0.5, Math.min(0.5, (me.vx * s) / 420)) * s)
        seg(ctx, 0, 6, 0, 16, C.ink, 2.5)
        box(ctx, -10, 14, 20, 17, '#C98F5A', { stroke: C.ink, line: 3, r: 3 })
        box(ctx, -2.5, 15, 5, 15, '#FFE39A')
        ctx.restore()
      }
      for (const x of [-15, 15]) seg(ctx, x * 0.6, 8, x, 13, C.ink, 3)
      seg(ctx, -25, -6, 25, -6, C.ink, 7)
      seg(ctx, -24, -6, 24, -6, '#DDE3EE', 2.5)
      for (const x of [-25, 25]) {
        seg(ctx, x, -6, x, -13, C.ink, 4)
        ctx.beginPath()
        ctx.ellipse(x, -14, 15, 3.5, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        ctx.fill()
        seg(ctx, x - 14 * Math.cos(this.time * 40), -14, x + 14 * Math.cos(this.time * 40), -14, C.ink, 3)
      }
      box(ctx, -15, -14, 30, 22, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 10 })
      for (const x of [-5.5, 5.5]) { circle(ctx, x, -3, 4.5); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.ink; ctx.stroke(); circle(ctx, x + Math.max(-1.5, Math.min(1.5, me.vx * s / 120)) * s, -3, 2); ctx.fillStyle = C.ink; ctx.fill() }
      ctx.restore()
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Parcels ${me.n} of ${GOAL} · them ${this.p[1 - pl].n} · wind ${gust > 0.12 ? '→' : gust < -0.12 ? '←' : '·'}`, t.x, t.y, 17, { angle: a })
    }
  }
}
