// Space Walk: your astronaut floats with nothing to stop it. Tap and the jetpack gives a puff towards your finger; the
// push adds to how you are already moving. A little moon pulls you in: let it swing you round, but do not bump into it.
// Grab the stars as they appear, both of you get them in the same places. First to ten stars wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 10, PUFF = 70, MAX = 260, DRAG = 0.05, REST = 0.4, GRAB = 30, EDGE = 26, MOON = 30, PULL = 260000

/** The new velocity after a puff towards (tx, ty) from (x, y), no faster than MAX. */
export function puff(vx, vy, x, y, tx, ty) {
  const d = Math.hypot(tx - x, ty - y) || 1
  vx += ((tx - x) / d) * PUFF
  vy += ((ty - y) / d) * PUFF
  const v = Math.hypot(vx, vy)
  return v > MAX ? [(vx / v) * MAX, (vy / v) * MAX] : [vx, vy]
}

export class SpaceWalk extends Scene {
  get hint() { return 'Tap to puff towards your finger · you keep drifting · the moon pulls you · first to ten stars' }

  build() {
    this.moon = { x: this.W / 2, y: this.H * 0.62 }
    this.stars = []
    while (this.stars.length < GOAL) {
      const s = { x: 50 + Math.random() * (this.W - 100), y: 80 + Math.random() * (this.H - 150) }, last = this.stars.at(-1)
      if (Math.hypot(s.x - this.moon.x, s.y - this.moon.y) > MOON + 34 && (!last || Math.hypot(s.x - last.x, s.y - last.y) > 90)) this.stars.push(s)
    }
    this.p = PLAYERS.map(() => ({ x: this.W / 2, y: 90, vx: 0, vy: 0, a: 0, w: 0, got: 0, ready: 0, puffAt: -9, dir: 0, gas: [], bump: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time < me.ready) return
    ;[me.vx, me.vy] = puff(me.vx, me.vy, me.x, me.y, l.x, l.y)
    me.dir = Math.atan2(l.y - me.y, l.x - me.x)
    me.w += Math.cos(me.dir) * 1.6
    me.ready = this.time + REST
    me.puffAt = this.time
    // The gas goes the other way and keeps going: nothing stops it either.
    for (let k = 0; k < 9; k++) {
      const a = me.dir + Math.PI + (Math.random() - 0.5) * 0.8, v = 60 + Math.random() * 90
      me.gas.push({ x: me.x, y: me.y, vx: me.vx + Math.cos(a) * v, vy: me.vy + Math.sin(a) * v, at: this.time, r: 5 + Math.random() * 6 })
    }
    sfx('tap')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], mx = this.moon.x - me.x, my = this.moon.y - me.y, d = Math.hypot(mx, my) || 1, pull = PULL / Math.max(60, d) ** 2
      me.vx = (me.vx + (mx / d) * pull * dt) * (1 - DRAG * dt)
      me.vy = (me.vy + (my / d) * pull * dt) * (1 - DRAG * dt)
      me.x += me.vx * dt
      me.y += me.vy * dt
      // Turning is slowly corrected, as if swimming upright again.
      me.w += (-me.a * 3 - me.w * 1.1) * dt
      me.a += me.w * dt
      me.gas = me.gas.filter(g => this.time - g.at < 0.8)
      for (const g of me.gas) (g.x += g.vx * dt), (g.y += g.vy * dt)
      if (d < MOON + 18) {
        const vn = (me.vx * mx + me.vy * my) / d
        me.x = this.moon.x - (mx / d) * (MOON + 18)
        me.y = this.moon.y - (my / d) * (MOON + 18)
        if (vn > 0) {
          me.vx -= (1.6 * vn * mx) / d
          me.vy -= (1.6 * vn * my) / d
          me.w += (me.vx * my - me.vy * mx) / d / 40
          if (vn > 25) {
            me.bump = this.time
            const q = this.sp(this.moon.x - (mx / d) * MOON, this.moon.y - (my / d) * MOON, pl)
            this.puff(q.x, q.y, '#D9D3C4', 10, 6)
            sfx('thud')
            buzz(12)
          }
        }
      }
      // Bounce softly off the edges of your half.
      if (me.x < EDGE || me.x > this.W - EDGE) (me.vx *= -0.6), (me.w -= me.vx * 0.012), (me.x = Math.max(EDGE, Math.min(this.W - EDGE, me.x)))
      if (me.y < EDGE + 30 || me.y > this.H - EDGE) (me.vy *= -0.6), (me.y = Math.max(EDGE + 30, Math.min(this.H - EDGE, me.y)))
      const star = this.stars[me.got]
      if (star && Math.hypot(star.x - me.x, star.y - me.y) < GRAB) {
        me.got++
        const q = this.sp(star.x, star.y, pl)
        this.spark(q.x, q.y, 1, C.yellow)
        sfx('note' + (me.got % 4))
        buzz(10)
        if (me.got >= GOAL) return this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], star = this.stars[me.got], far = this.stars[me.got + 1], m = this.sp(this.moon.x, this.moon.y, pl)
      // The reach of the moon's pull, then the moon with its craters and a sleepy face.
      for (const k of [0, 1, 2]) {
        const r = MOON + 70 * (1 - ((this.time * 0.25 + k / 3) % 1))
        ctx.beginPath()
        ctx.arc(m.x, m.y, r, 0, Math.PI * 2)
        ctx.lineWidth = 2
        ctx.strokeStyle = `rgba(255,255,255,${0.22 * (1 - (r - MOON) / 70)})`
        ctx.stroke()
      }
      this.facing(ctx, this.moon.x, this.moon.y, pl, () => {
        disc(ctx, 0, 0, MOON, '#E9DFC3', 3.5, false)
        for (const [x, y, r] of [[-15, -10, 6], [14, -15, 4], [16, 10, 6], [-10, 17, 4]]) disc(ctx, x, y, r, '#CFC2A0', 0, false)
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 7, 0, 3.5, 0.2, Math.PI - 0.2); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke() }
      })
      if (far) { const s = this.sp(far.x, far.y, pl); ctx.globalAlpha = 0.3; this.star(ctx, s.x, s.y, 9); ctx.globalAlpha = 1 }
      if (star) {
        const s = this.sp(star.x, star.y, pl), g = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, 40)
        g.addColorStop(0, 'rgba(255,214,90,0.55)')
        g.addColorStop(1, 'rgba(255,214,90,0)')
        ctx.fillStyle = g
        ctx.fillRect(s.x - 40, s.y - 40, 80, 80)
        this.star(ctx, s.x, s.y, 18 + Math.sin(this.time * 5) * 2, Math.sin(this.time * 1.5) * 0.25)
      }
      const p = this.sp(me.x, me.y, pl)
      for (const g of me.gas) {
        const q = this.sp(g.x, g.y, pl), k = (this.time - g.at) / 0.8
        ctx.globalAlpha = 1 - k
        disc(ctx, q.x, q.y, g.r * (1 + k), k < 0.2 ? C.yellow : '#FFFDF7', 0, false)
      }
      ctx.globalAlpha = 1
      // The line back to the ship, a suit with a pack, and the face behind the visor.
      const ship = this.sp(this.W / 2, 52, pl), bend = this.sp((this.W / 2 + me.x) / 2 + Math.sin(this.time) * 30, (44 + me.y) / 2, pl)
      for (const [w, col] of [[6, C.ink], [3, '#DCE3EA']]) {
        ctx.beginPath()
        ctx.moveTo(ship.x, ship.y)
        ctx.quadraticCurveTo(bend.x, bend.y, p.x, p.y)
        ctx.lineWidth = w
        ctx.strokeStyle = col
        ctx.stroke()
      }
      this.facing(ctx, this.W / 2, 46, pl, () => {
        for (const s of [-1, 1]) { seg(ctx, s * 30, 0, s * 44, 0, C.ink, 6); box(ctx, s * 66 - 22, -12, 44, 24, '#4C7DD9', { stroke: C.ink, line: 3, r: 4 }); for (const x of [-10, 0, 10]) seg(ctx, s * 66 + x, -10, s * 66 + x, 10, 'rgba(255,255,255,0.4)', 1.5) }
        box(ctx, -34, -14, 68, 28, '#E8ECF3', { stroke: C.ink, line: 3.5, r: 13 })
        box(ctx, -34, 2, 68, 5, PLAYER_COLOR[pl], {})
      })
      this.facing(ctx, me.x, me.y, pl, () => {
        ctx.rotate(me.a)
        ctx.scale(1.12, 1.12)
        const swim = Math.sin(this.time * 2.4) * 3
        box(ctx, -19, 6, 38, 22, '#9AA3B8', { stroke: C.ink, line: 3, r: 6 })
        for (const side of [-1, 1]) {
          box(ctx, side * 22 - 7, 4 + side * swim, 14, 12, C.white, { stroke: C.ink, line: 3, r: 6 })
          box(ctx, side * 8 - 7, 28 - side * swim, 14, 15, C.white, { stroke: C.ink, line: 3, r: 6 })
        }
        box(ctx, -16, 8, 32, 25, C.white, { stroke: C.ink, line: 3, r: 10 })
        box(ctx, -7, 24, 14, 5, PLAYER_COLOR[pl], { r: 2 })
        disc(ctx, 0, -2, 21, C.white, 4, false)
        blob(ctx, 0, -2, 14.5, PLAYER_COLOR[pl], { mood: this.time - me.bump < 0.7 || Math.hypot(me.vx, me.vy) > 190 ? 'wow' : 'happy' })
        ctx.beginPath()
        ctx.arc(0, -2, 16.5, 3.6, 4.6)
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'
        ctx.stroke()
      })
      const t = this.sp(this.W / 2, 18, pl)
      label(ctx, `Stars ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, t.x, t.y, 15, { angle: this.angle(pl) })
    }
  }

  star(ctx, x, y, r, turn = 0) {
    ctx.beginPath()
    for (let k = 0; k < 10; k++) {
      const q = (k * Math.PI) / 5 - Math.PI / 2 + turn, d = k % 2 ? r * 0.5 : r
      ctx.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d)
    }
    ctx.closePath()
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
    disc(ctx, x - r * 0.2, y - r * 0.25, r * 0.17, 'rgba(255,255,255,0.8)', 0, false)
  }
}
