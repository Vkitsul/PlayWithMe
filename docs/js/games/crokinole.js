// Crokinole: take turns flicking discs from your edge of the round board towards the middle. Discs knock each other
// about; eight pegs guard the inner ring. A disc that drops in the centre hole scores 20 at once; at the end of a
// round discs score 15, 10 or 5 by ring, and any outside the last ring are gone. Three rounds of four discs each.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const DISCS = 4, ROUNDS = 3, R = 11, PEG = 5
const FRICTION = 1.4, STOP = 8, HOLE = 0.06, RINGS = [0.3, 0.6, 0.9]

/** Ring points for a disc at distance d from the centre of a board of radius B. */
export const ringPoints = (d, B) => (d < RINGS[0] * B ? 15 : d < RINGS[1] * B ? 10 : d < RINGS[2] * B ? 5 : 0)

export class Crokinole extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick a disc from your edge of the board · centre hole 20, then 15, 10, 5 · discs outside the last ring are lost' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.newRound()
    this.swipe = null
  }

  newRound() {
    this.discs = []
    this.left = [DISCS, DISCS]
    this.moving = false
  }

  get B() { return Math.min(this.w / 2 - 12, this.h * 0.36) }
  get c() { return { x: this.w / 2, y: this.midY } }
  pegs() { return [...Array(8).keys()].map(k => ({ x: this.c.x + Math.cos(Math.PI / 8 + (k * Math.PI) / 4) * this.B * RINGS[0], y: this.c.y + Math.sin(Math.PI / 8 + (k * Math.PI) / 4) * this.B * RINGS[0] })) }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const { x, y } = this.c, B = this.B
    disc(ctx, x, y, B + 10, '#8A5230', 4)
    disc(ctx, x, y, B, '#F2D9AE', 3)
    for (const f of RINGS) disc(ctx, x, y, B * f, 'rgba(0,0,0,0)', 2.5)
    disc(ctx, x, y, B * HOLE, '#2B2838', 3)
    for (const p of this.pegs()) disc(ctx, p.x, p.y, PEG, '#5C6370', 2)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.moving || pl !== this.turn || !this.left[pl]) return
    this.swipe = { id, x, y, t: this.time }
  }

  touchUp(id, x, y) {
    const s = this.swipe
    if (!s || s.id !== id) return
    this.swipe = null
    const pl = this.turn, dt = Math.max(0.05, this.time - s.t), vx = (x - s.x) / dt, vy = (y - s.y) / dt, sp = Math.hypot(vx, vy)
    if (sp < 80 || this.moving) return
    // The disc starts on the shooting line on the player's side, below the touch.
    const { x: cx, y: cy } = this.c, side = pl ? -1 : 1, ang = Math.atan2(Math.max(0.2, (s.y - cy) * side) * side, s.x - cx)
    const start = { x: cx + Math.cos(ang) * this.B * 0.92, y: cy + Math.sin(ang) * this.B * 0.92 }
    const k = Math.min(1, 1100 / sp)
    this.discs.push({ pl, x: start.x, y: start.y, vx: vx * k, vy: vy * k })
    this.left[pl]--
    this.moving = true
    sfx('hit')
    buzz(8)
  }

  tick(dt) {
    if (!this.moving) return
    const { x: cx, y: cy } = this.c, B = this.B
    for (const d of this.discs) {
      d.x += d.vx * dt
      d.y += d.vy * dt
      const f = Math.exp(-FRICTION * dt)
      d.vx *= f
      d.vy *= f
      if (Math.hypot(d.vx, d.vy) < STOP) d.vx = d.vy = 0
      for (const p of this.pegs()) {
        const dx = d.x - p.x, dy = d.y - p.y, dist = Math.hypot(dx, dy)
        if (dist < R + PEG && dist > 0) {
          const nx = dx / dist, ny = dy / dist, dot = d.vx * nx + d.vy * ny
          if (dot < 0) (d.vx -= 2 * dot * nx), (d.vy -= 2 * dot * ny)
          d.x = p.x + nx * (R + PEG)
          d.y = p.y + ny * (R + PEG)
        }
      }
    }
    // Equal discs: swap the velocity along the line between them.
    for (let i = 0; i < this.discs.length; i++) for (let j = i + 1; j < this.discs.length; j++) {
      const a = this.discs[i], b = this.discs[j], dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy)
      if (dist >= 2 * R || !dist) continue
      const nx = dx / dist, ny = dy / dist, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
      if (rel > 0) {
        a.vx -= rel * nx; a.vy -= rel * ny
        b.vx += rel * nx; b.vy += rel * ny
        sfx('tap')
      }
      const push = (2 * R - dist) / 2
      a.x -= nx * push; a.y -= ny * push
      b.x += nx * push; b.y += ny * push
    }
    this.discs = this.discs.filter(d => {
      const dist = Math.hypot(d.x - cx, d.y - cy)
      if (dist < B * HOLE && Math.hypot(d.vx, d.vy) < 400) {
        this.score[d.pl] += 20
        sfx('cheer')
        this.pop('20!', { players: PLAYERS, size: 34, color: PLAYER_COLOR[d.pl], hold: 0.3 })
        return false
      }
      return dist < B + R
    })
    if (this.discs.some(d => d.vx || d.vy)) return
    this.moving = false
    this.discs = this.discs.filter(d => Math.hypot(d.x - cx, d.y - cy) < B * RINGS[2])
    if (this.left[0] || this.left[1]) return void (this.turn = this.left[1 - this.turn] ? 1 - this.turn : this.turn)
    for (const d of this.discs) this.score[d.pl] += ringPoints(Math.hypot(d.x - cx, d.y - cy), B)
    this.pop(`${this.score[0]} – ${this.score[1]}`, { players: PLAYERS, size: 34, color: C.white, hold: 0.6 })
    this.round++
    if (this.round >= ROUNDS) return this.after(1, () => this.finish(this.score[0] === this.score[1] ? null : this.score[0] > this.score[1] ? 0 : 1))
    this.moving = true
    this.after(1.5, () => {
      this.newRound()
      this.turn = this.round % 2 ? 1 - this.turn : this.turn
    })
  }

  draw(ctx) {
    for (const d of this.discs) disc(ctx, d.x, d.y, R, PLAYER_COLOR[d.pl], 3)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), s = this.sp(this.W / 2, 76, pl)
      label(ctx, `${this.score[pl]} pts · ${this.left[pl]} discs · round ${Math.min(ROUNDS, this.round + 1)} of ${ROUNDS}`, s.x, s.y, 15, { angle: a, alpha: 0.85 })
    }
    const turn = this.over || this.moving ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, 'Flick a disc')
  }
}
