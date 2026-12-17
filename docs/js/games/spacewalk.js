// Space Walk: your astronaut floats with nothing to stop it. Tap and the jetpack gives a puff towards your finger;
// the push adds to how you are already moving, so plan your stops. Grab the stars as they appear, both of you get
// them in the same places. First to ten stars wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const GOAL = 10, PUFF = 70, MAX = 260, DRAG = 0.05, REST = 0.4, GRAB = 30, EDGE = 26

/** The new velocity after a puff towards (tx, ty) from (x, y), no faster than MAX. */
export function puff(vx, vy, x, y, tx, ty) {
  const d = Math.hypot(tx - x, ty - y) || 1
  vx += ((tx - x) / d) * PUFF
  vy += ((ty - y) / d) * PUFF
  const v = Math.hypot(vx, vy)
  return v > MAX ? [(vx / v) * MAX, (vy / v) * MAX] : [vx, vy]
}

export class SpaceWalk extends Scene {
  get hint() { return 'Tap to puff towards your finger · you keep drifting · first to ten stars' }

  build() {
    this.stars = Array.from({ length: GOAL }, () => ({ x: 50 + Math.random() * (this.W - 100), y: 70 + Math.random() * (this.H - 150) }))
    this.p = PLAYERS.map(() => ({ x: this.W / 2, y: 110, vx: 0, vy: 0, got: 0, ready: 0, puffAt: -9, dir: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time < me.ready) return
    ;[me.vx, me.vy] = puff(me.vx, me.vy, me.x, me.y, l.x, l.y)
    me.dir = Math.atan2(l.y - me.y, l.x - me.x)
    me.ready = this.time + REST
    me.puffAt = this.time
    sfx('tap')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.vx *= 1 - DRAG * dt
      me.vy *= 1 - DRAG * dt
      me.x += me.vx * dt
      me.y += me.vy * dt
      // Bounce softly off the edges of your half.
      if (me.x < EDGE || me.x > this.W - EDGE) (me.vx *= -0.6), (me.x = Math.max(EDGE, Math.min(this.W - EDGE, me.x)))
      if (me.y < EDGE + 30 || me.y > this.H - EDGE) (me.vy *= -0.6), (me.y = Math.max(EDGE + 30, Math.min(this.H - EDGE, me.y)))
      const star = this.stars[me.got]
      if (star && Math.hypot(star.x - me.x, star.y - me.y) < GRAB) {
        me.got++
        sfx('note' + (me.got % 4))
        buzz(10)
        if (me.got >= GOAL) return this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), star = this.stars[me.got]
      if (star) {
        const s = this.sp(star.x, star.y, pl)
        this.star(ctx, s.x, s.y, 16 + Math.sin(this.time * 5) * 2)
      }
      const p = this.sp(me.x, me.y, pl)
      if (this.time - me.puffAt < 0.25) {
        for (let k = 0; k < 3; k++) { const q = this.sp(me.x - Math.cos(me.dir + (k - 1) * 0.35) * (30 + k * 7), me.y - Math.sin(me.dir + (k - 1) * 0.35) * (30 + k * 7), pl); disc(ctx, q.x, q.y, 9 * (1 - (this.time - me.puffAt) / 0.25) + 3, k === 1 ? C.yellow : '#FFFDF7', 2, false) }
      }
      // The line back to the ship, a suit with a pack, and the face behind the visor.
      const ship = this.sp(this.W / 2, 44, pl), bend = this.sp((this.W / 2 + me.x) / 2 + Math.sin(this.time) * 30, (44 + me.y) / 2, pl)
      for (const [w, col] of [[6, C.ink], [3, '#DCE3EA']]) {
        ctx.beginPath()
        ctx.moveTo(ship.x, ship.y)
        ctx.quadraticCurveTo(bend.x, bend.y, p.x, p.y)
        ctx.lineWidth = w
        ctx.strokeStyle = col
        ctx.stroke()
      }
      this.facing(ctx, me.x, me.y, pl, () => {
        ctx.rotate(Math.max(-0.5, Math.min(0.5, me.vx / 300)) + Math.sin(this.time * 1.5) * 0.06)
        const swim = Math.sin(this.time * 2.4) * 3
        box(ctx, -19, 6, 38, 22, '#9AA3B8', { stroke: C.ink, line: 3, r: 6 })
        for (const side of [-1, 1]) {
          box(ctx, side * 22 - 7, 4 + side * swim, 14, 12, C.white, { stroke: C.ink, line: 3, r: 6 })
          box(ctx, side * 8 - 7, 28 - side * swim, 14, 15, C.white, { stroke: C.ink, line: 3, r: 6 })
        }
        box(ctx, -16, 8, 32, 25, C.white, { stroke: C.ink, line: 3, r: 10 })
        box(ctx, -7, 24, 14, 5, PLAYER_COLOR[pl], { r: 2 })
        disc(ctx, 0, -2, 21, C.white, 4, false)
        blob(ctx, 0, -2, 14.5, PLAYER_COLOR[pl], { mood: Math.hypot(me.vx, me.vy) > 190 ? 'wow' : 'happy' })
        ctx.beginPath()
        ctx.arc(0, -2, 16.5, 3.6, 4.6)
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'
        ctx.stroke()
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Stars ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }

  star(ctx, x, y, r) {
    ctx.beginPath()
    for (let k = 0; k < 10; k++) {
      const q = (k * Math.PI) / 5 - Math.PI / 2, d = k % 2 ? r * 0.45 : r
      ctx.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d)
    }
    ctx.closePath()
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }
}
