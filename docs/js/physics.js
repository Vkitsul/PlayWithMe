// Tiny 2D physics for the games: moving circles, static circles (m = Infinity) and static line segments.
// Fixed small substeps keep fast balls from tunnelling through walls.

export class World {
  constructor() {
    this.bodies = []
    this.segs = []
    /** Called as (x, y, speed, body, other body or null) when things bump into each other. */
    this.onHit = null
  }

  /** cat/mask work like collision bit masks: two bodies collide when each one's mask includes the other's cat. */
  body(o) {
    const b = { x: 0, y: 0, vx: 0, vy: 0, r: 10, m: 1, e: 0.5, damping: 0, a: 0, spin: 0, grip: 0.12, cat: 1, mask: 0xffff, on: true, ...o }
    this.bodies.push(b)
    return b
  }

  seg(ax, ay, bx, by, cat = 1) {
    const s = { ax, ay, bx, by, cat }
    this.segs.push(s)
    return s
  }

  step(dt) {
    const n = Math.max(1, Math.ceil(dt * 480))
    const h = dt / n
    const bs = this.bodies
    for (let k = 0; k < n; k++) {
      for (const b of bs) {
        if (!b.on || b.m === Infinity) continue
        b.x += b.vx * h
        b.y += b.vy * h
        b.a += b.spin * h
        b.spin *= Math.exp(-(b.damping + 0.4) * h)
        if (b.damping) {
          const f = Math.exp(-b.damping * h)
          b.vx *= f
          b.vy *= f
        }
      }
      for (let i = 0; i < bs.length; i++) {
        const a = bs[i]
        if (!a.on) continue
        for (let j = i + 1; j < bs.length; j++) {
          const b = bs[j]
          if (b.on && (a.mask & b.cat) && (b.mask & a.cat)) collide(a, b, this.onHit)
        }
        if (a.m !== Infinity) for (const s of this.segs) if (a.mask & s.cat) hitSeg(a, s, this.onHit)
      }
    }
  }
}

function collide(a, b, onHit) {
  const dx = b.x - a.x, dy = b.y - a.y
  const dist = Math.hypot(dx, dy)
  const overlap = a.r + b.r - dist
  if (overlap <= 0 || dist === 0) return
  const nx = dx / dist, ny = dy / dist
  const ia = a.m === Infinity ? 0 : 1 / a.m
  const ib = b.m === Infinity ? 0 : 1 / b.m
  const total = ia + ib
  if (total === 0) return
  a.x -= nx * overlap * ia / total
  a.y -= ny * overlap * ia / total
  b.x += nx * overlap * ib / total
  b.y += ny * overlap * ib / total
  const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
  if (rv >= 0) return
  onHit?.(a.x + nx * a.r, a.y + ny * a.r, -rv, a, b)
  const j = -(1 + (a.e + b.e) / 2) * rv / total
  a.vx -= j * nx * ia
  a.vy -= j * ny * ia
  b.vx += j * nx * ib
  b.vy += j * ny * ib
  rub(a, b, -ny, nx, j, ia, ib)
}

/** Skin drags on skin: along the touch each one slows the other's slide and sets it turning (Coulomb friction on solid discs). */
function rub(a, b, tx, ty, push, ia, ib) {
  const slide = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty - (a.spin * a.r + b.spin * b.r)
  const most = push * Math.min(a.grip, b.grip), f = Math.max(-most, Math.min(most, -slide / (3 * (ia + ib))))
  a.vx -= f * tx * ia
  a.vy -= f * ty * ia
  b.vx += f * tx * ib
  b.vy += f * ty * ib
  if (ia) a.spin -= (2 * f * ia) / a.r
  if (ib) b.spin -= (2 * f * ib) / b.r
}

function hitSeg(b, s, onHit) {
  const ex = s.bx - s.ax, ey = s.by - s.ay
  const len2 = ex * ex + ey * ey
  const t = len2 ? Math.max(0, Math.min(1, ((b.x - s.ax) * ex + (b.y - s.ay) * ey) / len2)) : 0
  const px = s.ax + ex * t, py = s.ay + ey * t
  let nx = b.x - px, ny = b.y - py
  const d = Math.hypot(nx, ny)
  if (d >= b.r) return
  if (d === 0) {
    nx = -ey
    ny = ex
  }
  const l = Math.hypot(nx, ny) || 1
  nx /= l
  ny /= l
  b.x = px + nx * b.r
  b.y = py + ny * b.r
  const vn = b.vx * nx + b.vy * ny
  if (vn < 0) {
    onHit?.(px, py, -vn, b, null)
    b.vx -= (1 + b.e) * vn * nx
    b.vy -= (1 + b.e) * vn * ny
    rub(WALL, b, -ny, nx, -(1 + b.e) * vn * b.m, 0, 1 / b.m)
  }
}

const WALL = { vx: 0, vy: 0, spin: 0, r: 0, grip: 1 }

export const speed = b => Math.hypot(b.vx, b.vy)

export function clampSpeed(b, max) {
  const s = speed(b)
  if (s > max) {
    b.vx *= max / s
    b.vy *= max / s
  }
}
