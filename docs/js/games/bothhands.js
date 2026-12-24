// Both Hands: two lights glide about, one on the left, one on the right. Keep a finger on each of them; time runs only while
// both are covered. They get quicker. The same ways for both players. First to fifteen seconds.

import { Scene, PLAYERS, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, label } from '../draw.js'

export const GOAL = 15, REACH = 38

/** Where the light on `side` (0 left, 1 right) is after t; `s` is where this game's waves begin. */
export function light(side, t, s) {
  // Their own clock, so that they speed up smoothly.
  const u = t + t * t * 0.012, q = s + side * 2.4
  return { x: 105 + side * 168 + 48 * Math.sin(u * 0.9 + q), y: 208 + 100 * Math.sin(u * (side ? 0.62 : 0.74) + q * 1.7) + 34 * Math.sin(u * 1.7 + q * 3) }
}

export class BothHands extends Scene {
  get hint() { return 'A finger on each light, both at once, and follow them · first to fifteen seconds' }

  build() {
    this.s = Math.random() * 6.28
    this.t = 0
    this.p = PLAYERS.map(() => ({ time: 0, hands: new Map(), on: [false, false] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) { this.p[pl].hands.set(id, this.lp(x, y, pl)) }
  touchMove(id, x, y, pl) { if (this.p[pl].hands.has(id)) this.p[pl].hands.set(id, this.lp(x, y, pl)) }
  touchUp(id, x, y, pl) { this.p[pl].hands.delete(id) }

  tick(dt) {
    this.t += dt
    for (const me of this.p) {
      const was = me.on.every(Boolean)
      me.on = [0, 1].map(k => { const l = light(k, this.t, this.s); return [...me.hands.values()].some(h => Math.hypot(h.x - l.x, h.y - l.y) < REACH) })
      if (me.on.every(Boolean)) {
        me.time += dt
        // Stars rain off them for as long as both are held.
        if (Math.floor(this.t * 5) !== Math.floor((this.t - dt) * 5)) { const l = light(Math.floor(this.t * 5) % 2, this.t, this.s), q = this.sp(l.x, l.y, this.p.indexOf(me)); this.spark(q.x, q.y, 0.35, C.yellow) }
      }
      if (was !== me.on.every(Boolean)) sfx(was ? 'tick' : 'pop')
    }
    const [a, b] = this.p.map(me => me.time)
    if (Math.max(a, b) >= GOAL) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], both = me.on.every(Boolean), t = this.sp(this.W / 2, 28, pl)
      const at = [0, 1].map(k => light(k, this.t, this.s)), p = at.map(l => this.sp(l.x, l.y, pl))
      // A spotlight from the player's edge follows each star across the stage.
      for (const k of [0, 1]) {
        const from = this.sp(k ? this.W - 16 : 16, -6, pl), dx = p[k].x - from.x, dy = p[k].y - from.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, r = REACH + 8
        const g = ctx.createLinearGradient(from.x, from.y, p[k].x, p[k].y), col = me.on[k] ? '255,226,120' : '255,255,255'
        g.addColorStop(0, `rgba(${col},${me.on[k] ? 0.5 : 0.22})`)
        g.addColorStop(1, `rgba(${col},${me.on[k] ? 0.2 : 0.06})`)
        ctx.beginPath()
        ctx.moveTo(from.x + nx * 8, from.y + ny * 8)
        ctx.lineTo(p[k].x + nx * r, p[k].y + ny * r)
        ctx.arc(p[k].x, p[k].y, r, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true)
        ctx.lineTo(from.x - nx * 8, from.y - ny * 8)
        ctx.fillStyle = g
        ctx.fill()
      }
      // A trail behind each star, and a rainbow between them while both are held.
      for (const k of [0, 1]) for (let i = 1; i < 7; i++) {
        const l = light(k, Math.max(0, this.t - i * 0.09), this.s), q = this.sp(l.x, l.y, pl)
        circle(ctx, q.x, q.y, 17 - i * 2)
        ctx.fillStyle = `rgba(255,236,160,${0.26 - i * 0.035})`
        ctx.fill()
      }
      if (both) ['#FF5A6B', '#FFC93D', '#37B26C', '#3E8BFF'].forEach((col, i) => {
        const dx = p[1].x - p[0].x, dy = p[1].y - p[0].y, d = Math.hypot(dx, dy) || 1, off = (i - 1.5) * 5, sway = Math.sin(this.time * 9 + i) * 8
        ctx.beginPath()
        ctx.moveTo(p[0].x - (dy / d) * off, p[0].y + (dx / d) * off)
        ctx.quadraticCurveTo((p[0].x + p[1].x) / 2 - (dy / d) * (off + sway), (p[0].y + p[1].y) / 2 + (dx / d) * (off + sway), p[1].x - (dy / d) * off, p[1].y + (dx / d) * off)
        ctx.lineWidth = 5
        ctx.strokeStyle = col
        ctx.stroke()
      })
      for (const k of [0, 1]) {
        circle(ctx, p[k].x, p[k].y, REACH + (both ? Math.sin(this.time * 10) * 3 : 0))
        ctx.fillStyle = both ? 'rgba(255,221,90,0.45)' : me.on[k] ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.14)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.setLineDash(me.on[k] ? [] : [7, 8])
        ctx.strokeStyle = me.on[k] ? C.yellow : 'rgba(255,255,255,0.6)'
        ctx.stroke()
        ctx.setLineDash([])
        blob(ctx, p[k].x, p[k].y, 25, me.on[k] ? C.yellow : PLAYER_COLOR[pl], { angle: this.angle(pl), look: p[1 - k], mood: both ? 'happy' : me.on[k] ? 'wow' : 'sad' })
      }
      // How close each player is to fifteen seconds.
      this.facing(ctx, this.W / 2, 54, pl, () => {
        for (const [k, who] of [pl, 1 - pl].entries()) {
          box(ctx, -85, k * 9 - 5, 170, 8, C.ink, { r: 4 })
          box(ctx, -83, k * 9 - 3, Math.max(4, 166 * Math.min(1, this.p[who].time / GOAL)), 4, PLAYER_COLOR[who], { r: 2 })
        }
      })
      label(ctx, `You ${me.time.toFixed(1)} s · them ${this.p[1 - pl].time.toFixed(1)} · first to ${GOAL}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
  }
}
