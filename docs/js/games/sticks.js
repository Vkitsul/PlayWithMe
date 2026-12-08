// Pick-up Sticks: a heap of colored sticks in the middle. On your turn tap a stick to lift it. If no other stick lies
// across it you keep it and go again; if one is on top the heap wobbles and the turn passes. Most points wins.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, label, seg } from '../draw.js'

export const KINDS = [
  { color: '#FFC93D', points: 1, count: 10 },
  { color: '#6CCB5F', points: 2, count: 7 },
  { color: '#B98CFF', points: 3, count: 5 },
  { color: '#3A3456', points: 5, count: 1 },
]
const THICK = 5

/** Distance between two segments (zero when they cross). */
export function segDist(a, b) {
  const cross = (o, p, q) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x)
  const d1 = cross(a.p, a.q, b.p), d2 = cross(a.p, a.q, b.q), d3 = cross(b.p, b.q, a.p), d4 = cross(b.p, b.q, a.q)
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0
  const pt = (s, x, y) => {
    const dx = s.q.x - s.p.x, dy = s.q.y - s.p.y, l2 = dx * dx + dy * dy, k = l2 ? Math.max(0, Math.min(1, ((x - s.p.x) * dx + (y - s.p.y) * dy) / l2)) : 0
    return Math.hypot(s.p.x + dx * k - x, s.p.y + dy * k - y)
  }
  return Math.min(pt(a, b.p.x, b.p.y), pt(a, b.q.x, b.q.y), pt(b, a.p.x, a.p.y), pt(b, a.q.x, a.q.y))
}

/** Whether stick i (in a heap listed bottom to top) has another lying on it. */
export const covered = (sticks, i) => sticks.some((o, j) => j > i && !o.gone && segDist(sticks[i], o) < THICK * 2)

export class PickUpSticks extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap a stick with nothing on top of it · a wobble ends your turn' }

  build() {
    this.score = [0, 0]
    this.turn = Math.random() < 0.5 ? 0 : 1
    const len = Math.min(this.W * 0.72, 250), rx = this.W * 0.2, ry = this.H * 0.42
    const list = KINDS.flatMap(k => Array(k.count).fill(k))
    // Dropped in a random order, so the heap is listed bottom to top.
    this.sticks = list.sort(() => Math.random() - 0.5).map(kind => {
      const a = Math.random() * Math.PI, r = Math.sqrt(Math.random()), b = Math.random() * Math.PI * 2
      const cx = this.w / 2 + Math.cos(b) * r * rx, cy = this.midY + Math.sin(b) * r * ry, dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2
      return { kind, p: { x: cx - dx, y: cy - dy }, q: { x: cx + dx, y: cy + dy }, gone: false, shake: -9 }
    })
    this.busy = false
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  touchDown(id, x, y) {
    // Whoever's turn it is may reach across the middle: the heap lies over both halves.
    if (this.over || this.busy) return
    const pl = this.turn
    // The topmost stick under the finger.
    const tap = { p: { x, y }, q: { x, y } }
    let i = -1
    this.sticks.forEach((s, j) => { if (!s.gone && segDist(s, tap) < 16) i = j })
    if (i < 0) return
    const s = this.sticks[i]
    if (covered(this.sticks, i)) {
      for (const o of this.sticks) if (!o.gone && segDist(s, o) < 60) o.shake = this.time
      this.pop('Wobble!', { players: [pl], size: 34, color: '#FF7A85', at: { x: this.W / 2, y: this.H * 0.5 }, hold: 0.4 })
      sfx('splat')
      buzz(30)
      this.busy = true
      return this.after(0.9, () => {
        this.busy = false
        this.turn = other(pl)
      })
    }
    s.gone = true
    s.by = pl
    s.at = this.time
    this.score[pl] += s.kind.points
    const m = { x: (s.p.x + s.q.x) / 2, y: (s.p.y + s.q.y) / 2 }
    this.confetti(m.x, m.y, [s.kind.color, C.white], 8)
    sfx('pop')
    buzz(10)
    if (this.sticks.every(o => o.gone)) this.after(0.6, () => this.finish(leader(this.score)))
  }

  draw(ctx) {
    const t = this.time
    for (const s of this.sticks) {
      let { p, q } = s
      if (s.gone) {
        // A lifted stick flies to its new owner's edge and fades.
        const k = Math.min(1, (t - s.at) / 0.5)
        if (k >= 1) continue
        const dest = this.sp(this.W / 2, -20, s.by), m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
        const off = { x: (dest.x - m.x) * k * k, y: (dest.y - m.y) * k * k - Math.sin(k * Math.PI) * 40 }
        p = { x: p.x + off.x, y: p.y + off.y }
        q = { x: q.x + off.x, y: q.y + off.y }
        ctx.globalAlpha = 1 - k
      }
      const w = t - s.shake < 0.5 ? Math.sin(t * 50) * 3 * (1 - (t - s.shake) / 0.5) : 0
      seg(ctx, p.x + w, p.y + 2, q.x + w, q.y + 2, 'rgba(36,33,59,0.35)', THICK * 2 + 2)
      seg(ctx, p.x + w, p.y, q.x + w, q.y, C.ink, THICK * 2 + 2)
      seg(ctx, p.x + w, p.y, q.x + w, q.y, s.kind.color, THICK * 2 - 3)
      seg(ctx, p.x + w, p.y - 1.5, q.x + w, q.y - 1.5, 'rgba(255,255,255,0.35)', 2)
      ctx.globalAlpha = 1
    }
    this.drawTurnBar(ctx, this.turn)
    this.drawTurnText(ctx, this.turn, 70, 'Pick a stick')
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      KINDS.forEach((k, i) => {
        const c = this.sp(this.W / 2 + (i - 1.5) * 70 - 6, 30, pl)
        seg(ctx, c.x - 11, c.y, c.x + 11, c.y, C.ink, 9)
        seg(ctx, c.x - 11, c.y, c.x + 11, c.y, k.color, 5)
        const l = this.sp(this.W / 2 + (i - 1.5) * 70 + 18, 30, pl)
        label(ctx, `${k.points}`, l.x, l.y, 15, { angle: a })
      })
    }
    this.drawScore(ctx, this.score, 104, 22, this.W / 2)
  }
}
