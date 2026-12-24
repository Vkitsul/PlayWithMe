// Fair Share: a lumpy cake, the same one for both. Swipe one straight cut across it: the closer the two pieces are
// to half and half, the more points (100 for a perfect split). Five cakes; the most points wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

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
    this.cuts[pl] = { a: d.a, b: d.b, pts, t: this.time }
    this.total[pl] += pts
    sfx(pts >= 95 ? 'cheer' : 'splat')
    if (pts >= 95) { const q = this.sp(o.x, o.y, pl); this.confetti(q.x, q.y, [C.yellow, C.white, PLAYER_COLOR[pl]], 24) }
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
      // The cake, and once cut, the two pieces that slide apart, each with its share on it.
      const pieces = cut ? [clip(this.cake, sub(cut.a, o), sub(cut.b, o)), clip(this.cake, sub(cut.b, o), sub(cut.a, o))] : [this.cake]
      const d = this.drag[pl], since = cut ? this.time - cut.t : 0, apart = cut ? 13 * (1 - Math.exp(-since * 7)) : 0
      this.facing(ctx, o.x, o.y, pl, () => {
        ctx.save()
        ctx.scale(1, 0.8)
        disc(ctx, 0, 8, 148, 'rgba(36,33,59,0.18)', 0, false)
        disc(ctx, 0, 0, 148, '#FFFDF7', 5, false)
        disc(ctx, 0, 0, 128, '#EAF2F7', 0, false)
        ctx.restore()
        pieces.forEach((poly, k) => {
          if (poly.length < 3) return
          const mid = poly.reduce((s, p) => ({ x: s.x + p.x / poly.length, y: s.y + p.y / poly.length }), { x: 0, y: 0 })
          let nx = 0, ny = 0
          if (cut) { const dx = cut.b.x - cut.a.x, dy = cut.b.y - cut.a.y, l = Math.hypot(dx, dy); nx = ((k ? 1 : -1) * dy) / l; ny = ((k ? -1 : 1) * dx) / l }
          const path = (w = 0) => { ctx.beginPath(); poly.forEach(p => ctx.lineTo(p.x, -p.y + w)); ctx.closePath() }
          ctx.save()
          ctx.translate(nx * apart, -ny * apart)
          ctx.lineJoin = 'round'
          // Sponge below, a line of jam, icing on top.
          for (const [w, col, line] of [[16, '#C98246', 7], [9, '#E0506A', 0], [5, '#F0B878', 0]]) {
            path(w)
            ctx.fillStyle = ctx.strokeStyle = col
            if (line) (ctx.strokeStyle = C.ink), (ctx.lineWidth = line)
            else ctx.lineWidth = 1
            ctx.stroke()
            ctx.fill()
          }
          path()
          ctx.lineWidth = 7
          ctx.strokeStyle = C.ink
          ctx.stroke()
          ctx.fillStyle = '#FFD0DC'
          ctx.fill()
          ctx.save()
          ctx.clip()
          path()
          ctx.lineWidth = 24
          ctx.strokeStyle = '#FF9EB8'
          ctx.stroke()
          for (let q = 0; q < 60; q++) { const x = ((q * 53) % 230) - 115, y = ((q * 89) % 210) - 105, v = q * 1.7; seg(ctx, x, y, x + Math.cos(v) * 6, y + Math.sin(v) * 6, ['#4FB4FF', '#FFD34D', '#7BD88F', '#FFFFFF', '#A86BF0'][q % 5], 3) }
          ctx.restore()
          if (cut) label(ctx, `${Math.round((100 * area(poly)) / area(this.cake))}%`, mid.x, -mid.y, 22)
          ctx.restore()
        })
        // The knife goes along the swipe, its line runs right across.
        if (d) {
          const p = { x: d.a.x - o.x, y: o.y - d.a.y }, q = { x: d.b.x - o.x, y: o.y - d.b.y }, l = Math.hypot(q.x - p.x, q.y - p.y)
          if (l > 8) {
            const ux = (q.x - p.x) / l, uy = (q.y - p.y) / l
            ctx.setLineDash([7, 9])
            seg(ctx, p.x - ux * 300, p.y - uy * 300, p.x + ux * 300, p.y + uy * 300, 'rgba(36,33,59,0.4)', 3)
            ctx.setLineDash([])
            seg(ctx, p.x, p.y, q.x, q.y, C.white, 4)
          }
          ctx.translate(q.x, q.y)
          ctx.rotate(l > 8 ? Math.atan2(q.y - p.y, q.x - p.x) : 0)
          ctx.beginPath()
          ctx.moveTo(8, 0)
          ctx.quadraticCurveTo(-8, -13, -58, -12)
          ctx.lineTo(-58, 3)
          ctx.closePath()
          ctx.fillStyle = '#E8EDF5'
          ctx.fill()
          ctx.lineWidth = 3.5
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          box(ctx, -96, -13, 40, 17, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 7 })
        }
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Cake ${Math.min(this.round + 1, ROUNDS)} of ${ROUNDS} · ${this.total[pl]} – ${this.total[1 - pl]}`, t.x, t.y, 15, { angle: a })
      if (cut && !this.cuts[1 - pl]) { const w = this.sp(this.W / 2, 80, pl); label(ctx, 'Waiting for them…', w.x, w.y, 16, { angle: a, alpha: 0.8 }) }
    }
  }
}

const sub = (p, o) => ({ x: p.x - o.x, y: p.y - o.y })
