// Steady Hand: guide the ring along the wavy wire from your edge to the middle without touching it. Touch the
// wire and you go back to the last flag. First to the end wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, label, seg } from '../draw.js'

const TOL = 21, GRAB = 46, AHEAD = 18, FLAGS = 4

/** A wavy wire in local coordinates, the same for both players. */
export function wire(W, H, random = Math.random) {
  const pts = [], f = (Math.PI * 2) / (110 + random() * 50), ph = random() * Math.PI * 2
  for (let y = 70; y <= H - 34; y += 4) {
    const amp = W * 0.3 * Math.min(1, 0.25 + ((y - 70) / (H - 100)) * 0.9)
    pts.push({ x: W / 2 + amp * Math.sin(ph + y * f) * (0.8 + 0.2 * Math.sin(y * f * 0.37)), y })
  }
  return pts
}

export class SteadyHand extends Scene {
  get hint() { return 'Hold the ring and slide it along the wire · touch the wire and you go back' }

  build() {
    this.path = wire(this.W, this.H)
    this.k = [0, 0]
    this.flag = [0, 0]
    this.grab = [null, null]
    this.every = Math.floor(this.path.length / FLAGS)
  }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    for (const pl of PLAYERS) {
      for (const [width, color] of [[11, C.ink], [6, '#FFC93D']]) {
        ctx.beginPath()
        this.path.forEach((q, k) => {
          const p = this.sp(q.x, q.y, pl)
          k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)
        })
        ctx.lineWidth = width
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = color
        ctx.stroke()
      }
      const end = this.path[this.path.length - 1], e = this.sp(end.x, end.y, pl)
      label(ctx, '★', e.x, e.y, 30, { fill: C.yellow })
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const p = this.lp(x, y, pl), q = this.path[this.k[pl]]
    if (Math.hypot(p.x - q.x, p.y - q.y) < GRAB) this.grab[pl] = id
  }

  touchMove(id, x, y) {
    const pl = this.grab.indexOf(id)
    if (pl < 0 || this.over) return
    const p = this.lp(x, y, pl), path = this.path
    let best = -1, bd = Infinity
    for (let j = Math.max(0, this.k[pl] - 6); j <= Math.min(path.length - 1, this.k[pl] + AHEAD); j++) {
      const d = Math.hypot(p.x - path[j].x, p.y - path[j].y)
      if (d < bd) (bd = d), (best = j)
    }
    if (bd > TOL) return this.zap(pl)
    this.k[pl] = best
    this.flag[pl] = Math.max(this.flag[pl], Math.floor(best / this.every) * this.every)
    if (best === path.length - 1) {
      const e = this.sp(path[best].x, path[best].y, pl)
      this.confetti(e.x, e.y, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      this.finish(pl)
    }
  }

  touchUp(id) {
    const pl = this.grab.indexOf(id)
    if (pl >= 0) this.grab[pl] = null
  }

  zap(pl) {
    const q = this.path[this.k[pl]], p = this.sp(q.x, q.y, pl)
    this.spark(p.x, p.y, 0.9)
    this.k[pl] = this.flag[pl]
    this.grab[pl] = null
    buzz(40)
    sfx('splat')
    this.shake(3)
    this.pop('Bzzt!', { players: [pl], size: 34, color: '#FFB3BB', hold: 0.15, at: { x: this.W / 2, y: this.H * 0.45 } })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      // Flags along the wire take the player's color once they are reached.
      for (let f = 1; f < FLAGS; f++) {
        const q = this.path[f * this.every], done = this.k[pl] >= f * this.every
        this.facing(ctx, q.x + 30, q.y, pl, () => {
          seg(ctx, 0, 14, 0, -18, C.ink, 6)
          ctx.beginPath()
          for (const [x, y] of [[1, -18], [20 + Math.sin(this.time * 5 + f) * 2, -10], [1, -2]]) ctx.lineTo(x, y)
          ctx.closePath()
          ctx.lineJoin = 'round'
          ctx.fillStyle = done ? PLAYER_COLOR[pl] : C.white
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
        })
      }
      const q = this.path[this.k[pl]], p = this.sp(q.x, q.y, pl), held = this.grab[pl] !== null
      // The ring has a handle, and the mascot holds on to it.
      this.facing(ctx, q.x, q.y, pl, () => {
        const side = q.x < this.W / 2 ? 1 : -1
        for (const [w, col] of [[11, C.ink], [6, '#8A5230']]) seg(ctx, side * 22, 0, side * 38, 0, col, w)
        blob(ctx, side * 50, 0, 14, PLAYER_COLOR[pl], { look: { x: 0, y: 0 }, mood: held ? 'wow' : 'happy' })
      })
      circle(ctx, p.x, p.y, 19)
      ctx.lineWidth = 11
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.lineWidth = 6
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
      if (!held && !this.over) {
        circle(ctx, p.x, p.y, 28 + Math.sin(this.time * 5) * 4)
        ctx.lineWidth = 3
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'
        ctx.stroke()
      }
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, held ? `${Math.round((this.k[pl] / (this.path.length - 1)) * 100)}%` : 'Hold the ring', t.x, t.y, 18, { angle: this.angle(pl), alpha: 0.85 })
    }
  }
}
