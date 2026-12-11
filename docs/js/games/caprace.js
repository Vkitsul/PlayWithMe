// Cap Race: an old street game played with bottle caps. Take turns flicking your cap round a winding track; flick
// anywhere in your half and the cap flies that way. A cap that leaves the track goes back to where it was. Caps
// bump each other. First round the lap wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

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
    const loop = [...this.track, this.track[0]]
    for (const [w, c] of [[2 * HALF + 10, C.ink], [2 * HALF, '#9AA3B5'], [4, 'rgba(255,255,255,0.6)']]) {
      ctx.beginPath()
      loop.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.lineWidth = w
      ctx.lineJoin = 'round'
      ctx.strokeStyle = c
      ctx.stroke()
    }
    const p = this.track[0], q = this.track[1], nx = -(q.y - p.y), ny = q.x - p.x, n = Math.hypot(nx, ny)
    seg(ctx, p.x - (nx / n) * HALF, p.y - (ny / n) * HALF, p.x + (nx / n) * HALF, p.y + (ny / n) * HALF, C.white, 6)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.moving || pl !== this.turn) return
    this.swipe = { id, x, y, t: this.time }
  }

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
      if (rel > 0) (a.vx -= rel * nx), (a.vy -= rel * ny), (b.vx += rel * nx), (b.vy += rel * ny), sfx('tap')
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
    for (const c of this.caps) {
      disc(ctx, c.x, c.y, R, PLAYER_COLOR[c.pl], 3)
      disc(ctx, c.x, c.y, R * 0.6, 'rgba(255,255,255,0.35)', 0, false)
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
