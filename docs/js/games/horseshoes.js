// Horseshoes: flick the shoe toward the stake at the far end of your pit. The faster the flick the further it flies,
// and its slant sets the side. A ringer (round the stake) scores 3, a shoe within a shoe's width of it scores 1.
// Both pits have the stake at the same spot, which changes every throw. Six shoes each; most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

export const SHOES = 6, RINGER = 10, CLOSE = 34, SPEED = 0.16, FLIGHT = 0.9

/** Points for a shoe landing `off` px from the stake. */
export const points = off => (off < RINGER ? 3 : off < CLOSE ? 1 : 0)

export class Horseshoes extends Scene {
  get hint() { return 'Flick the horseshoe toward the stake · faster flies further · a ringer scores 3, close scores 1 · six shoes' }

  build() {
    this.stakes = Array.from({ length: SHOES }, () => ({ x: this.W / 2 + (Math.random() - 0.5) * 120, y: 230 + Math.random() * 120 }))
    this.p = PLAYERS.map(() => ({ shoes: [], swipe: null, fly: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'western') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.fly || me.shoes.length >= SHOES) return
    me.swipe = { id, ...this.lp(x, y, pl), t: this.time }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], s = me.swipe
    if (s?.id !== id) return
    me.swipe = null
    const l = this.lp(x, y, pl), dt = Math.max(0.04, this.time - s.t), vx = (l.x - s.x) / dt, vy = (l.y - s.y) / dt
    if (vy < 200) return
    // Flick speed sets the distance from the throwing line; the slant carries on sideways.
    const land = { x: this.W / 2 + (vx / vy) * (60 + vy * SPEED), y: 60 + vy * SPEED }
    me.fly = { land, t0: this.time }
    sfx('shoot')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], f = me.fly
      if (!f || this.time - f.t0 < FLIGHT) continue
      const st = this.stakes[me.shoes.length], off = Math.hypot(f.land.x - st.x, f.land.y - st.y), got = points(off)
      me.shoes.push({ ...f.land, got })
      me.fly = null
      sfx(got === 3 ? 'cheer' : got ? 'hit' : 'thud')
      buzz(got ? 20 : 6)
      this.pop(got === 3 ? 'Ringer!' : got ? 'Close · 1' : 'Miss', { players: [pl], size: 30, color: got ? C.yellow : '#FFB3BB', hold: 0.4 })
    }
    if (this.over || !this.p.every(m => m.shoes.length >= SHOES && !m.fly)) return
    const [a, b] = this.p.map(m => m.shoes.reduce((s, q) => s + q.got, 0))
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  shoe(ctx, x, y, a, color) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.beginPath()
    ctx.arc(0, 0, 11, Math.PI * 0.15, Math.PI * 1.85, true)
    ctx.lineWidth = 6
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), k = Math.min(me.shoes.length, SHOES - 1), st = this.stakes[k]
      const pit = this.sp(this.W / 2, 290, pl)
      box(ctx, pit.x - 90, pit.y - 85, 180, 170, '#D9B27A', { stroke: C.ink, line: 3, r: 12 })
      const s = this.sp(st.x, st.y, pl)
      disc(ctx, s.x, s.y, CLOSE, 'rgba(255,255,255,0.25)', 0, false)
      // Raked sand, then the stake standing in it with a ribbon.
      this.facing(ctx, this.W / 2, 290, pl, () => { for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(0, 110, 60 + k * 30, Math.PI * 1.3, Math.PI * 1.7); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(138,82,48,0.25)'; ctx.stroke() } })
      this.facing(ctx, st.x, st.y, pl, () => {
        for (const [w, col] of [[11, C.ink], [6, '#B9C2D0']]) seg(ctx, 0, 0, 0, -32, col, w)
        box(ctx, 1, -34, 18 + Math.sin(this.time * 5) * 2, 11, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 3 })
      })
      const line0 = this.sp(40, 60, pl), line1 = this.sp(this.W - 40, 60, pl)
      seg(ctx, line0.x, line0.y, line1.x, line1.y, 'rgba(255,255,255,0.7)', 4)
      const last = me.shoes.at(-1)
      if (last && !me.fly && me.shoes.length < SHOES) {
        const p = this.sp(last.x, last.y, pl)
        this.shoe(ctx, p.x, p.y, a, '#8A8FA0')
      }
      if (me.fly) {
        const f = Math.min(1, (this.time - me.fly.t0) / FLIGHT), x = this.W / 2 + (me.fly.land.x - this.W / 2) * f, y = 50 + (me.fly.land.y - 50) * f
        const p = this.sp(x, y, pl)
        this.shoe(ctx, p.x, p.y - Math.sin(f * Math.PI) * 30, a + f * 9, PLAYER_COLOR[pl])
      } else if (me.shoes.length < SHOES) {
        const p = this.sp(this.W / 2, 50, pl)
        this.facing(ctx, this.W / 2 - 46, 70, pl, () => {
          runner(ctx, 0, 0, 18, PLAYER_COLOR[pl], { stride: 0.5, look: { x: 60, y: -180 } })
          box(ctx, -24, -20, 48, 8, '#A8642F', { stroke: C.ink, line: 3, r: 4 })
          box(ctx, -13, -33, 26, 16, '#A8642F', { stroke: C.ink, line: 3, r: 7 })
        })
        this.shoe(ctx, p.x, p.y, a, PLAYER_COLOR[pl])
      }
      const t = this.sp(this.W / 2, 22, pl), sum = m => m.shoes.reduce((s, q) => s + q.got, 0)
      label(ctx, `Shoe ${Math.min(SHOES, me.shoes.length + 1)} of ${SHOES} · ${sum(me)} · them ${sum(this.p[1 - pl])}`, t.x, t.y, 15, { angle: a })
    }
  }
}
