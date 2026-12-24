// Paper Football: take turns flicking a folded paper triangle across the table. Stop it hanging over the far edge
// for a touchdown (3), or inside the end zone for 1; off the table scores nothing. Five flicks each; most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const FLICKS = 5, ZONE = 150, EDGE = 34
const FRICTION = 1.3, DRAG = 130, STOP = 14

/** Points for a paper that stopped `d` px from the far edge (negative: off the table). */
export const points = d => (d < 0 ? 0 : d <= EDGE ? 3 : d <= ZONE ? 1 : 0)

export class PaperFootball extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick the paper toward the far edge · hanging over it is a touchdown' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.score = [0, 0]
    this.flicks = [0, 0]
    this.paper = null
    this.swipe = null
  }

  /** The far edge of the table, in the flicker's own coordinates. */
  get far() { return this.H * 2 }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    // A field chalked on green felt, with yard lines and a goal at each end.
    const x0 = this.field.x + 10, w0 = this.w - 20, top = this.midY - this.H + 8, tall = this.H * 2 - 16
    box(ctx, x0, top + 6, w0, tall, 'rgba(10,8,40,0.4)', { r: 18 })
    box(ctx, x0, top, w0, tall, '#3E9A5B', { stroke: C.ink, line: 5, r: 18 })
    for (let k = -3; k <= 3; k++) { if (k % 2) box(ctx, x0 + 4, this.midY + k * 62 - 31, w0 - 8, 62, 'rgba(255,255,255,0.06)'); seg(ctx, x0 + 14, this.midY + k * 62, x0 + w0 - 14, this.midY + k * 62, `rgba(255,255,255,${k ? 0.28 : 0.7})`, k ? 3 : 5) }
    ctx.beginPath()
    ctx.arc(this.w / 2, this.midY, 44, 0, Math.PI * 2)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.stroke()
    for (const pl of PLAYERS) {
      const z = this.sp(this.W / 2, this.far - ZONE / 2, pl), e = this.sp(this.W / 2, this.far - EDGE / 2, pl)
      box(ctx, x0 + 5, z.y - ZONE / 2 + 5, w0 - 10, ZONE - 5, `${PLAYER_COLOR[1 - pl]}66`, { stroke: 'rgba(255,255,255,0.75)', line: 3, r: 14 })
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) seg(ctx, z.x + s * (34 + k * 30), z.y - 28, z.x + s * (54 + k * 30), z.y + 28, 'rgba(255,255,255,0.14)', 9)
      box(ctx, this.field.x + 10, e.y - EDGE / 2, this.w - 20, EDGE, 'rgba(255,201,61,0.55)', { r: 6 })
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.paper || pl !== this.turn) return
    this.swipe = { id, x, y, t: this.time }
  }

  touchMove(id, x, y) { if (this.swipe?.id === id) Object.assign(this.swipe, { nx: x, ny: y }) }

  touchUp(id, x, y) {
    const s = this.swipe
    if (!s || s.id !== id) return
    this.swipe = null
    const pl = this.turn, dt = Math.max(0.05, this.time - s.t)
    const a = this.lp(s.x, s.y, pl), b = this.lp(x, y, pl)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt
    if (vy < 100) return
    const k = Math.min(1, 2600 / Math.hypot(vx, vy))
    this.paper = { pl, x: this.W / 2, y: 70, vx: vx * k, vy: vy * k, spin: 0 }
    sfx('tap')
    buzz(8)
  }

  tick(dt) {
    const p = this.paper
    if (!p) return
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.spin += (Math.abs(p.vx) + p.vy) * dt * 0.01
    const v = Math.hypot(p.vx, p.vy), f = v ? Math.exp(-FRICTION * dt) * Math.max(0, 1 - (DRAG * dt) / v) : 0
    p.vx *= f
    p.vy *= f
    const off = p.y > this.far + 6 || p.x < 0 || p.x > this.W
    if (!off && Math.hypot(p.vx, p.vy) > STOP) return
    const pts = off ? 0 : points(this.far - p.y)
    this.paper = null
    this.rest = { ...p, off, pts, t: this.time }
    this.score[p.pl] += pts
    this.flicks[p.pl]++
    sfx(pts === 3 ? 'cheer' : pts ? 'pop' : 'splat')
    this.pop(off ? 'Off the table' : pts === 3 ? 'Touchdown! +3' : pts ? '+1' : 'Short', { players: PLAYERS, size: 30, color: pts ? PLAYER_COLOR[p.pl] : C.white, hold: 0.4 })
    if (this.flicks.every(n => n >= FLICKS)) {
      const [a, b] = this.score
      return this.after(1, () => this.finish(a === b ? null : a > b ? 0 : 1))
    }
    this.turn = 1 - p.pl
  }

  /** A folded paper triangle: two flaps, a crease and a stripe in its owner's color. */
  fold(ctx, x, y, a, size, pl) {
    ctx.save()
    ctx.translate(x + 3, y + 6)
    ctx.rotate(a)
    ctx.scale(size, size)
    const tri = k => { ctx.beginPath(); ctx.moveTo(0, -26 * k); ctx.lineTo(24 * k, 17 * k); ctx.lineTo(-24 * k, 17 * k); ctx.closePath() }
    tri(1)
    ctx.fillStyle = 'rgba(12,30,20,0.35)'
    ctx.fill()
    ctx.restore()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(size, size)
    tri(1)
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#FFFDF7'
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = '#E3E0EE'
    ctx.beginPath()
    ctx.moveTo(0, -26)
    ctx.lineTo(24, 17)
    ctx.lineTo(0, 5)
    ctx.fill()
    box(ctx, -26, 8, 52, 5, PLAYER_COLOR[pl])
    ctx.restore()
    for (const [q, r] of [[0, -26], [24, 17], [-24, 17]]) seg(ctx, 0, 4, q, r, 'rgba(36,33,59,0.35)', 2)
    tri(1)
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    const p = this.paper
    const show = p ?? (this.over ? null : { pl: this.turn, x: this.W / 2, y: 70, spin: 0 })
    if (show) {
      const q = this.sp(show.x, show.y, show.pl), v = p ? Math.hypot(p.vx, p.vy) : 0, w = this.swipe
      if (v > 120) for (const k of [3, 2, 1]) { const g = this.sp(p.x - p.vx * k * 0.02, p.y - p.vy * k * 0.02, p.pl); ctx.globalAlpha = 0.16; this.fold(ctx, g.x, g.y, this.angle(p.pl) + p.spin - k * 0.25, 1, p.pl); ctx.globalAlpha = 1 }
      if (w?.nx !== undefined) { const dx = w.nx - w.x, dy = w.ny - w.y, d = Math.hypot(dx, dy); if (d > 8) for (let k = 2; k < 8; k++) disc(ctx, q.x + (dx / d) * k * 17, q.y + (dy / d) * k * 17, 5 - k * 0.4, C.white, 2, false) }
      this.fold(ctx, q.x, q.y, this.angle(show.pl) + show.spin, 1, show.pl)
    }
    // Where the last one came to rest: it teeters on the edge, or tumbles off the table.
    const r = this.rest, u = r ? (this.time - r.t) / 0.9 : 1
    if (u < 1) {
      const q = this.sp(r.x + (r.off ? r.vx * u * 0.15 : 0), r.y + (r.off ? r.vy * u * 0.15 : 0), r.pl)
      ctx.globalAlpha = Math.min(1, (1 - u) * 3)
      this.fold(ctx, q.x, q.y, this.angle(r.pl) + r.spin + (r.off ? u * 5 : r.pts === 3 ? Math.sin(u * 26) * 0.2 * (1 - u) : 0), r.off ? 1 - u * 0.7 : 1, r.pl)
      ctx.globalAlpha = 1
    }
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 128, pl), a = this.angle(pl)
      label(ctx, `${this.score[pl]} pts · ${FLICKS - this.flicks[pl]} flicks left`, t.x, t.y, 16, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, p ? 'Sliding…' : 'Flick it!')
  }
}
