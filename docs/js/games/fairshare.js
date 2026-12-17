// Fair Share: a lumpy cake, the same one for both. Swipe one straight cut across it: the closer the two pieces are
// to half and half, the more points (100 for a perfect split). Five cakes; the most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label, seg } from '../draw.js'

export const ROUNDS = 5, CY = 240

/** A lumpy cake: corners round a circle at different distances, local coordinates around (0, 0). */
export function cake(random = Math.random) {
  const n = 9 + Math.floor(random() * 5), turn = random() * Math.PI * 2
  return Array.from({ length: n }, (_, k) => { const t = turn + (k / n) * Math.PI * 2, r = 60 + random() * 70; return { x: Math.cos(t) * r, y: Math.sin(t) * r * 0.9 } })
}

export const area = poly => Math.abs(poly.reduce((s, p, k) => { const q = poly[(k + 1) % poly.length]; return s + p.x * q.y - q.x * p.y }, 0)) / 2

/** The part of the polygon on the left of the line a→b. */
export function clip(poly, a, b) {
  const side = p => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x), out = []
  poly.forEach((p, k) => {
    const q = poly[(k + 1) % poly.length], sp = side(p), sq = side(q)
    if (sp >= 0) out.push(p)
    if (sp >= 0 !== sq >= 0) { const f = sp / (sp - sq); out.push({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }) }
  })
  return out
}

/** Points for a cut a→b: 100 for exactly half and half, 0 if it misses. */
export function judge(poly, a, b) {
  if (Math.hypot(b.x - a.x, b.y - a.y) < 10) return 0
  const part = area(clip(poly, a, b)) / area(poly)
  return Math.round(Math.min(part, 1 - part) * 200)
}

export class FairShare extends Scene {
  get hint() { return 'Swipe one straight cut: two equal halves score 100 · five cakes' }

  build() {
    this.total = [0, 0]
    this.round = 0
    this.serve()
  }

  serve() {
    this.cake = cake()
    this.cuts = [null, null]
    this.drag = [null, null]
  }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) {
    if (this.live && !this.over && !this.cuts[pl]) this.drag[pl] = { id, a: this.lp(x, y, pl), b: this.lp(x, y, pl) }
  }

  touchMove(id, x, y, pl) { if (this.drag[pl]?.id === id) this.drag[pl].b = this.lp(x, y, pl) }

  touchUp(id, x, y, pl) {
    const d = this.drag[pl]
    if (d?.id !== id || this.cuts[pl]) return
    this.drag[pl] = null
    // A tap or a tiny swipe is no cut. The line through the swipe decides, wherever its ends are.
    if (Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) < 30) return
    const o = { x: this.W / 2, y: CY }, pts = judge(this.cake, sub(d.a, o), sub(d.b, o))
    this.cuts[pl] = { a: d.a, b: d.b, pts }
    this.total[pl] += pts
    sfx(pts >= 95 ? 'cheer' : 'splat')
    buzz(10)
    this.pop(`${pts}`, { players: [pl], size: 40, color: pts >= 95 ? C.yellow : C.white, hold: 0.4 })
    if (this.cuts.every(Boolean)) this.after(2, () => {
      if (++this.round >= ROUNDS) {
        const [a, b] = this.total
        return this.finish(a === b ? null : a > b ? 0 : 1)
      }
      this.serve()
    })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const a = this.angle(pl), cut = this.cuts[pl], o = { x: this.W / 2, y: CY }
      // The cake, and once cut, the two pieces in two colours.
      const pieces = cut ? [clip(this.cake, sub(cut.a, o), sub(cut.b, o)), clip(this.cake, sub(cut.b, o), sub(cut.a, o))] : [this.cake]
      pieces.forEach((poly, k) => {
        ctx.beginPath()
        poly.forEach((p, j) => { const q = this.sp(o.x + p.x, o.y + p.y, pl); ctx[j ? 'lineTo' : 'moveTo'](q.x, q.y) })
        ctx.closePath()
        ctx.fillStyle = k ? '#F7C6A3' : '#E9A06A'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
      })
      const d = this.drag[pl]
      if (d) {
        const p = this.sp(d.a.x, d.a.y, pl), q = this.sp(d.b.x, d.b.y, pl)
        seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 4)
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Cake ${Math.min(this.round + 1, ROUNDS)} of ${ROUNDS} · ${this.total[pl]} – ${this.total[1 - pl]}`, t.x, t.y, 15, { angle: a })
      if (cut && !this.cuts[1 - pl]) { const w = this.sp(this.W / 2, 80, pl); label(ctx, 'Waiting for them…', w.x, w.y, 16, { angle: a, alpha: 0.8 }) }
    }
  }
}

const sub = (p, o) => ({ x: p.x - o.x, y: p.y - o.y })
