// Crokinole: take turns flicking discs from your edge of the round board towards the middle. Discs knock each other
// about; eight pegs guard the inner ring. A disc that drops in the centre hole scores 20 at once; at the end of a
// round discs score 15, 10 or 5 by ring, and any outside the last ring are gone. Three rounds of four discs each.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg, shine } from '../draw.js'

export const DISCS = 4, ROUNDS = 3, R = 11, PEG = 5
const FRICTION = 0.75, DRAG = 105, STOP = 8, HOLE = 0.06, RINGS = [0.3, 0.6, 0.9]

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
    disc(ctx, x, y, B + 13, '#6E3F22', 5)
    disc(ctx, x, y, B + 6, '#A5693B', 0, false)
    // The ditch, then the playing field in rings of lighter and darker maple.
    for (const [f, col] of [[1, '#C98F55'], [RINGS[2], '#F2D9AE'], [RINGS[1], '#E9C48D'], [RINGS[0], '#F7E4C2']]) disc(ctx, x, y, B * f, col, 3, false)
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, B, 0, Math.PI * 2)
    ctx.clip()
    for (let k = 0; k < 15; k++) { const gy = y - B + (k + 0.5) * (B / 7.5); ctx.beginPath(); ctx.moveTo(x - B, gy); ctx.bezierCurveTo(x - B * 0.3, gy + 9 * Math.sin(k), x + B * 0.3, gy - 9 * Math.cos(k * 2), x + B, gy + 3); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(140,84,40,0.16)'; ctx.stroke() }
    ctx.restore()
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; seg(ctx, x + Math.cos(a) * B * RINGS[1], y + Math.sin(a) * B * RINGS[1], x + Math.cos(a) * B * RINGS[2], y + Math.sin(a) * B * RINGS[2], 'rgba(36,33,59,0.6)', 2.5) }
    for (const pl of PLAYERS) for (const [f, n] of [[0.17, 15], [0.45, 10], [0.75, 5]]) { const p = { x, y: y + (pl ? -1 : 1) * B * f }; label(ctx, `${n}`, p.x, p.y, 16, { angle: this.angle(pl), fill: 'rgba(120,70,34,0.55)', outline: null }) }
    disc(ctx, x, y, B * HOLE + 3, '#8A5230', 0, false)
    disc(ctx, x, y, B * HOLE, '#2B2838', 3, false)
    for (const p of this.pegs()) { disc(ctx, p.x + 2, p.y + 4, PEG + 1, 'rgba(36,33,59,0.25)', 0, false); disc(ctx, p.x, p.y, PEG + 1, '#8E97AB', 2.5, false); disc(ctx, p.x - 1.5, p.y - 2, 1.8, C.white, 0, false) }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.moving || pl !== this.turn || !this.left[pl]) return
    this.swipe = { id, x, y, t: this.time }
  }

  touchMove(id, x, y) { if (this.swipe?.id === id) Object.assign(this.swipe, { nx: x, ny: y }) }

  /** The disc starts on the shooting line on the player's side, below the touch. */
  startAt(s, pl) {
    const { x: cx, y: cy } = this.c, side = pl ? -1 : 1, ang = Math.atan2(Math.max(0.2, (s.y - cy) * side) * side, s.x - cx)
    return { x: cx + Math.cos(ang) * this.B * 0.92, y: cy + Math.sin(ang) * this.B * 0.92 }
  }

  touchUp(id, x, y) {
    const s = this.swipe
    if (!s || s.id !== id) return
    this.swipe = null
    const pl = this.turn, dt = Math.max(0.05, this.time - s.t), vx = (x - s.x) / dt, vy = (y - s.y) / dt, sp = Math.hypot(vx, vy)
    if (sp < 80 || this.moving) return
    const start = this.startAt(s, pl), k = Math.min(1, 1100 / sp)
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
      // Waxed wood: a little air, and a steady drag that brings a slow disc to a stop.
      const v = Math.hypot(d.vx, d.vy), f = v ? Math.exp(-FRICTION * dt) * Math.max(0, 1 - (DRAG * dt) / v) : 0
      d.vx *= f
      d.vy *= f
      if (Math.hypot(d.vx, d.vy) < STOP) d.vx = d.vy = 0
      for (const p of this.pegs()) {
        const dx = d.x - p.x, dy = d.y - p.y, dist = Math.hypot(dx, dy)
        if (dist < R + PEG && dist > 0) {
          const nx = dx / dist, ny = dy / dist, dot = d.vx * nx + d.vy * ny
          if (dot < 0) (d.vx -= 1.8 * dot * nx), (d.vy -= 1.8 * dot * ny), dot < -60 && (sfx('tick'), this.spark(p.x, p.y, 0.25, C.white))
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
        // Hardwood gives back most of the push.
        const j = rel * 0.95
        a.vx -= j * nx; a.vy -= j * ny
        b.vx += j * nx; b.vy += j * ny
        sfx('tap')
        if (rel > 120) this.spark(a.x + nx * R, a.y + ny * R, Math.min(1, rel / 700), C.white)
      }
      const push = (2 * R - dist) / 2
      a.x -= nx * push; a.y -= ny * push
      b.x += nx * push; b.y += ny * push
    }
    this.discs = this.discs.filter(d => {
      const dist = Math.hypot(d.x - cx, d.y - cy)
      if (dist < B * HOLE && Math.hypot(d.vx, d.vy) < 400) {
        this.score[d.pl] += 20
        this.sunk = { pl: d.pl, x: d.x, y: d.y, t: this.time }
        this.confetti(cx, cy, [PLAYER_COLOR[d.pl], C.yellow, C.white], 18)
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
    const piece = (x, y, pl, r = R) => {
      disc(ctx, x, y, r, PLAYER_COLOR[pl], 3, false)
      disc(ctx, x, y, r * 0.62, 'rgba(255,255,255,0.28)', 1.5, false)
      shine(ctx, x, y, r)
    }
    for (const d of this.discs) {
      const v = Math.hypot(d.vx, d.vy)
      if (v > 90) for (const k of [3, 2, 1]) disc(ctx, d.x - d.vx * k * 0.014, d.y - d.vy * k * 0.014, R - k * 1.5, PLAYER_COLOR[d.pl] + '33', 0, false)
      disc(ctx, d.x + 2, d.y + 5, R, 'rgba(36,33,59,0.28)', 0, false)
      piece(d.x, d.y, d.pl)
    }
    const fall = this.sunk ? (this.time - this.sunk.t) / 0.3 : 1, w = this.swipe
    if (fall < 1) piece(this.sunk.x + (this.c.x - this.sunk.x) * fall, this.sunk.y + (this.c.y - this.sunk.y) * fall, this.sunk.pl, R * (1 - fall * 0.6))
    // Under the finger: the disc to flick and the way it will go.
    if (w) {
      const p = this.startAt(w, this.turn), dx = (w.nx ?? w.x) - w.x, dy = (w.ny ?? w.y) - w.y, d = Math.hypot(dx, dy)
      if (d > 8) for (let k = 1; k < 7; k++) disc(ctx, p.x + (dx / d) * k * 15, p.y + (dy / d) * k * 15, 4 - k * 0.4, C.white, 2, false)
      piece(p.x, p.y, this.turn, R + 1 + Math.sin(this.time * 9))
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), s = this.sp(this.W / 2, 76, pl)
      label(ctx, `${this.score[pl]} pts · ${this.left[pl]} discs · round ${Math.min(ROUNDS, this.round + 1)} of ${ROUNDS}`, s.x, s.y, 15, { angle: a, alpha: 0.85 })
    }
    const turn = this.over || this.moving ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, 'Flick a disc')
  }
}
