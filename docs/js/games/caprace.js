// Cap Race: an old street game played with bottle caps. Take turns flicking your cap round a winding track; flick
// anywhere in your half and the cap flies that way. A cap that leaves the track goes back to where it was. Caps
// bump each other. First round the lap wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, infield, label, seg, shine } from '../draw.js'

export const M = 160, HALF = 34, R = 12, FRICTION = 1.5, STOP = 10, MAX = 950

/** Steps along a loop of `m` points from index a to index b, the short way round (negative is backwards). */
export const ahead = (a, b, m = M) => ((((b - a) % m) + m + m / 2) % m) - m / 2

export class CapRace extends Scene {
  get countdown() { return false }
  get hint() { return 'Flick anywhere in your half: your cap flies that way · leave the track and it goes back · first round the lap' }

  build() {
    const cx = this.w / 2, cy = this.midY, A = this.w / 2 - 60, B = this.h / 2 - 120
    this.track = [...Array(M).keys()].map(k => {
      const t = Math.PI + (k / M) * Math.PI * 2, r = 1 + 0.13 * Math.sin(3 * t)
      return { x: cx + A * r * Math.cos(t), y: cy - B * r * Math.sin(t) }
    })
    this.caps = PLAYERS.map(pl => {
      const p = this.track[0], q = this.track[1], nx = -(q.y - p.y), ny = q.x - p.x, n = Math.hypot(nx, ny)
      const x = p.x + (nx / n) * (pl ? 14 : -14), y = p.y + (ny / n) * (pl ? 14 : -14)
      return { pl, x, y, vx: 0, vy: 0, home: { x, y }, at: 0, laps: 0 }
    })
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.moving = false
    this.swipe = null
  }

  /** Index of the nearest track point, and how far off the centre line. */
  nearest(x, y) {
    let best = 0, d = Infinity
    this.track.forEach((p, k) => {
      const e = Math.hypot(p.x - x, p.y - y)
      if (e < d) (d = e), (best = k)
    })
    return { k: best, d }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'courtyard')
    infield(ctx, this.track, HALF + 14)
    const loop = [...this.track, this.track[0]]
    // Kerbs in red and white round the tarmac, and a dashed line down the middle.
    for (const [w, c, dash] of [[2 * HALF + 22, C.ink, []], [2 * HALF + 14, C.white, []], [2 * HALF + 14, '#F0566B', [17, 17]], [2 * HALF + 2, C.ink, []], [2 * HALF - 2, '#6E7690', []], [2 * HALF - 16, '#7B849E', []], [3.5, 'rgba(255,255,255,0.7)', [12, 12]]]) {
      ctx.beginPath()
      ctx.setLineDash(dash)
      loop.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.lineWidth = w
      ctx.lineJoin = 'round'
      ctx.strokeStyle = c
      ctx.stroke()
    }
    ctx.setLineDash([])
    // Arrows show the way round.
    for (const k of [20, 60, 100, 140]) { const p = this.track[k], q = this.track[k + 2]; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x)); for (const s of [-1, 1]) seg(ctx, 7, 0, -6, s * 11, C.yellow, 6); ctx.restore() }
    const p = this.track[0], q = this.track[1], nx = -(q.y - p.y), ny = q.x - p.x, n = Math.hypot(nx, ny)
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) { const s = (c - 3.5) * (HALF / 4), t = (r - 0.5) * 7; ctx.save(); ctx.translate(p.x + (nx / n) * s + (ny / n) * t, p.y + (ny / n) * s - (nx / n) * t); ctx.rotate(Math.atan2(ny, nx)); box(ctx, -HALF / 8, -3.5, HALF / 4, 7, (r + c) % 2 ? C.ink : C.white); ctx.restore() }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.moving || pl !== this.turn) return
    this.swipe = { id, x, y, t: this.time }
  }

  touchMove(id, x, y) { if (this.swipe?.id === id) Object.assign(this.swipe, { nx: x, ny: y }) }

  touchUp(id, x, y) {
    const s = this.swipe
    if (!s || s.id !== id) return
    this.swipe = null
    const dt = Math.max(0.05, this.time - s.t), vx = (x - s.x) / dt, vy = (y - s.y) / dt, sp = Math.hypot(vx, vy)
    if (sp < 60 || this.moving) return
    const k = Math.min(1, MAX / sp), cap = this.caps[this.turn]
    for (const c of this.caps) c.home = { x: c.x, y: c.y }
    cap.vx = vx * k
    cap.vy = vy * k
    this.moving = true
    sfx('hit')
    buzz(8)
  }

  tick(dt) {
    if (!this.moving) return
    // Small steps, so a fast cap cannot skip over the narrow grass inside a bend.
    const n = Math.ceil(Math.max(...this.caps.map(c => Math.hypot(c.vx, c.vy))) * dt / 6) || 1
    for (let k = 0; k < n; k++) this.move(dt / n)
    if (this.caps.some(c => c.vx || c.vy)) return
    this.settle()
  }

  move(dt) {
    for (const c of this.caps) {
      c.x += c.vx * dt
      c.y += c.vy * dt
      const f = Math.exp(-FRICTION * dt)
      c.vx *= f
      c.vy *= f
      c.a = (c.a ?? 0) + (c.vx + c.vy) * dt * 0.03
      if (Math.hypot(c.vx, c.vy) < STOP) c.vx = c.vy = 0
      // Off the track: back to where it stood before this flick.
      if (this.nearest(c.x, c.y).d > HALF) {
        this.puff(c.x, c.y, C.white, 10, 5)
        Object.assign(c, { ...c.home, vx: 0, vy: 0 })
        if (c.pl === this.turn) this.pop('Off the track!', { players: [c.pl], size: 28, hold: 0.3 })
        sfx('thud')
      }
    }
    const [a, b] = this.caps, dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy)
    if (dist < 2 * R && dist) {
      const nx = dx / dist, ny = dy / dist, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
      if (rel > 0) (a.vx -= rel * nx), (a.vy -= rel * ny), (b.vx += rel * nx), (b.vy += rel * ny), sfx('tap'), this.spark(a.x + nx * R, a.y + ny * R, Math.min(1, rel / 500), C.yellow)
      const push = (2 * R - dist) / 2
      a.x -= nx * push; a.y -= ny * push
      b.x += nx * push; b.y += ny * push
    }
  }

  settle() {
    this.moving = false
    for (const c of this.caps) {
      const k = this.nearest(c.x, c.y).k
      c.laps += ahead(c.at, k) / M
      c.at = k
    }
    const done = this.caps.filter(c => c.laps >= 1)
    if (done.length) return this.finish(done.length > 1 ? (this.caps[0].laps >= this.caps[1].laps ? 0 : 1) : done[0].pl)
    this.turn = 1 - this.turn
  }

  draw(ctx) {
    const w = this.swipe
    if (w?.nx !== undefined) { const c = this.caps[this.turn], dx = w.nx - w.x, dy = w.ny - w.y, d = Math.hypot(dx, dy); if (d > 8) for (let k = 1; k < 7; k++) disc(ctx, c.x + (dx / d) * k * 15, c.y + (dy / d) * k * 15, 4.5 - k * 0.5, C.white, 2, false) }
    for (const c of this.caps) {
      const v = Math.hypot(c.vx, c.vy), r = R + (!this.moving && !this.over && c.pl === this.turn ? 1 + Math.sin(this.time * 6) : 0)
      if (v > 60) for (const s of [-1, 1]) seg(ctx, c.x - (c.vy / v) * 7 * s, c.y + (c.vx / v) * 7 * s, c.x - (c.vy / v) * 7 * s - c.vx * 0.06, c.y + (c.vx / v) * 7 * s - c.vy * 0.06, 'rgba(255,255,255,0.4)', 3)
      disc(ctx, c.x + 2, c.y + 5, r + 1, 'rgba(20,18,40,0.35)', 0, false)
      // A bottle cap: crimped all round, with a star stamped on it.
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(c.a ?? 0)
      ctx.beginPath()
      for (let k = 0; k <= 56; k++) { const a = (k / 56) * Math.PI * 2, q = r + 1.2 * Math.sin(a * 14); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
      ctx.closePath()
      ctx.fillStyle = PLAYER_COLOR[c.pl]
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      disc(ctx, 0, 0, r * 0.68, 'rgba(255,255,255,0.3)', 1.5, false)
      label(ctx, '★', 0, 0.5, 12, { fill: C.white, outline: null })
      ctx.restore()
      shine(ctx, c.x, c.y, r)
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), s = this.sp(this.W / 2, 72, pl), share = c => Math.max(0, Math.min(99, Math.floor(c.laps * 100)))
      label(ctx, `Lap ${share(this.caps[pl])}% · them ${share(this.caps[1 - pl])}%`, s.x, s.y, 15, { angle: a, alpha: 0.85 })
    }
    const turn = this.over || this.moving ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, 'Flick your cap')
  }
}
