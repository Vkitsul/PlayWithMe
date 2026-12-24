// Cut in Half: one straight cut through a strange pie, and both sides should be the same size. Draw the cut with your finger; whoever is nearer
// to half and half gets the point. The same pie for both; first to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const GOAL = 5
const TIME = 9, MIDDLE = { x: 189, y: 212 }

/** The rim of a pie round (0, 0), never the same twice. */
export function pie(random = Math.random) {
  const waves = [1, 2, 3, 4, 5].map(k => ({ k, a: ((random() * 0.5 + 0.15) * (k === 1 ? 0.5 : 1)) / Math.sqrt(k) / 1.7, f: random() * Math.PI * 2 }))
  return Array.from({ length: 72 }, (_, i) => {
    const t = (i * Math.PI) / 36, r = 112 * Math.max(0.35, Math.min(1.42, 1 + waves.reduce((n, w) => n + w.a * Math.cos(w.k * t + w.f), 0)))
    return { x: Math.cos(t) * r, y: Math.sin(t) * r }
  })
}

export const area = l => Math.abs(l.reduce((n, p, i) => { const q = l[(i + 1) % l.length]; return n + p.x * q.y - q.x * p.y }, 0)) / 2

/** The part of the pie on the left of the line from a to b. */
export function side(rim, a, b) {
  const of = p => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x), out = []
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length], u = of(p), v = of(q)
    if (u >= 0) out.push(p)
    if (u >= 0 !== v >= 0) out.push({ x: p.x + ((q.x - p.x) * u) / (u - v), y: p.y + ((q.y - p.y) * u) / (u - v) })
  })
  return out
}

/** The share of the smaller side, in per cent with one decimal. */
export const share = (rim, a, b) => { const s = area(side(rim, a, b)) / area(rim); return Math.round(Math.min(s, 1 - s) * 1000) / 10 }

export class CutInHalf extends Scene {
  get hint() { return 'One straight cut, draw it with your finger · whoever comes nearer to half and half scores · first to five' }

  build() {
    this.n = [0, 0]
    this.fresh()
  }

  fresh() {
    this.rim = pie()
    this.cuts = [null, null]
    this.pull = [null, null]
    this.left = TIME
    this.told = false
  }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  at(x, y, pl) { const l = this.lp(x, y, pl); return { x: l.x - MIDDLE.x, y: l.y - MIDDLE.y } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.told || this.cuts[pl] || this.pull[pl]) return
    const p = this.at(x, y, pl)
    this.pull[pl] = { id, a: p, b: p }
  }

  touchMove(id, x, y, pl) { if (this.pull[pl]?.id === id) this.pull[pl].b = this.at(x, y, pl) }

  touchUp(id, x, y, pl) {
    const d = this.pull[pl]
    if (d?.id !== id) return
    this.pull[pl] = null
    d.b = this.at(x, y, pl)
    if (this.told || this.over || Math.hypot(d.a.x - d.b.x, d.a.y - d.b.y) < 40) return
    this.cuts[pl] = { ...d, share: share(this.rim, d.a, d.b), t: this.time }
    // Crumbs along the cut.
    for (let k = 0; k < 6; k++) { const s = this.sp(MIDDLE.x + (d.b.x - d.a.x) * (k - 2.5) * 0.14 + (d.a.x + d.b.x) / 2, MIDDLE.y + (d.b.y - d.a.y) * (k - 2.5) * 0.14 + (d.a.y + d.b.y) / 2, pl); this.puff(s.x, s.y, '#F7C873', 5, 2) }
    sfx('hit')
    buzz(10)
    if (this.cuts.every(Boolean)) this.tell()
  }

  tick(dt) {
    if (this.told) return
    this.left -= dt
    if (this.left <= 0) this.tell()
  }

  /** Both have cut, or time is up: compare. */
  tell() {
    this.told = true
    const [a, b] = this.cuts.map(c => c?.share ?? -1), won = a === b ? -1 : a > b ? 0 : 1
    if (won >= 0) this.n[won]++
    sfx(won < 0 ? 'tick' : 'cheer')
    this.pop(won < 0 ? 'Level!' : 'Nearer!', { players: won < 0 ? PLAYERS : [won], at: { x: this.W / 2, y: 372 }, size: 28, color: C.yellow, hold: 0.8 })
    this.after(2, () => { if (won >= 0 && this.n[won] === GOAL) this.finish(won); else this.fresh() })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const a = this.angle(pl), t = this.sp(this.W / 2, 24, pl), at = p => this.sp(MIDDLE.x + p.x, MIDDLE.y + p.y, pl), cut = this.cuts[pl], path = (l, fill, line) => {
        ctx.beginPath()
        for (const p of l) { const q = at(p); ctx.lineTo(q.x, q.y) }
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
        if (!line) return
        ctx.lineWidth = line
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      if (this.live || this.over) {
        // The whole pie, or the two pieces that slide apart; crust, lattice and berries are cut along with it.
        const apart = cut ? 11 * (1 - Math.exp(-(this.time - cut.t) * 9)) : 0, len = cut ? Math.hypot(cut.b.x - cut.a.x, cut.b.y - cut.a.y) : 1, nx = cut ? -(cut.b.y - cut.a.y) / len : 0, ny = cut ? (cut.b.x - cut.a.x) / len : 0
        const pieces = cut ? [[side(this.rim, cut.a, cut.b), 1], [side(this.rim, cut.b, cut.a), -1]] : [[this.rim, 0]]
        for (const [l, s] of pieces) {
          if (l.length < 3) continue
          const move = p => ({ x: p.x + nx * s * apart, y: p.y + ny * s * apart })
          path(l.map(p => { const q = move(p); return { x: q.x + 5, y: q.y - 9 } }), 'rgba(36,33,59,0.2)')
          path(l.map(move), '#D98E45', 8)
          ctx.save()
          ctx.beginPath()
          for (const p of l) { const q = at(move(p)); ctx.lineTo(q.x, q.y) }
          ctx.closePath()
          ctx.clip()
          path(this.rim.map(p => move({ x: p.x * 0.86, y: p.y * 0.86 })), '#B8324F')
          ctx.save()
          ctx.clip()
          for (let k = 0; k < 40; k++) { const u = k * 2.4, d = 6 + k * 3.4, q = at(move({ x: Math.cos(u) * d, y: Math.sin(u) * d })); disc(ctx, q.x, q.y, 6, k % 3 ? '#D9476A' : '#7A2A5C', 0, false); disc(ctx, q.x - 2, q.y - 2, 1.8, 'rgba(255,255,255,0.55)', 0, false) }
          for (const [ux, uy] of [[1, 1], [1, -1]]) for (let k = -4; k <= 4; k++) { const m = move({ x: k * 27 * uy, y: -k * 27 * ux }), p = at({ x: m.x - ux * 190, y: m.y - uy * 190 }), q = at({ x: m.x + ux * 190, y: m.y + uy * 190 }); seg(ctx, p.x, p.y, q.x, q.y, '#C98A42', 13); seg(ctx, p.x, p.y, q.x, q.y, '#F7C873', 9) }
          ctx.restore()
          // Pinches round the crust.
          this.rim.forEach((p, k) => { if (k % 3) return; const q = at(move({ x: p.x * 0.88, y: p.y * 0.88 })), r = at(move({ x: p.x * 0.97, y: p.y * 0.97 })); seg(ctx, q.x, q.y, r.x, r.y, 'rgba(140,80,30,0.45)', 3.5) })
          ctx.restore()
          if (cut) path(l.map(move), 'rgba(0,0,0,0)', 5)
        }
        for (const s of [-1, 0, 1]) { const u = (this.time * 0.35 + s * 0.3 + 1) % 1, q = at({ x: s * 42 + Math.sin(u * 7 + s) * 8, y: 30 + u * 60 }); if (!cut) disc(ctx, q.x, q.y, 7 + u * 10, `rgba(255,255,255,${0.4 * (1 - u)})`, 0, false) }
        const d = cut ?? this.pull[pl]
        if (d && !cut && Math.hypot(d.a.x - d.b.x, d.a.y - d.b.y) > 4) {
          const k = 190 / Math.hypot(d.a.x - d.b.x, d.a.y - d.b.y), m = { x: (d.a.x + d.b.x) / 2, y: (d.a.y + d.b.y) / 2 }, e = [-1, 1].map(s => at({ x: m.x + (d.b.x - d.a.x) * k * s, y: m.y + (d.b.y - d.a.y) * k * s }))
          ctx.save()
          const c = [this.sp(0, 44, pl), this.sp(this.W, 392, pl)]
          ctx.beginPath()
          ctx.rect(Math.min(c[0].x, c[1].x), Math.min(c[0].y, c[1].y), this.W, 348)
          ctx.clip()
          for (const [w, col] of [[7, C.ink], [3, PLAYER_COLOR[pl]]]) seg(ctx, e[0].x, e[0].y, e[1].x, e[1].y, col, w)
          ctx.restore()
          // The knife follows the finger, its blade along the cut.
          const tip = at(d.b), from = at(d.a)
          ctx.save()
          ctx.translate(tip.x, tip.y)
          ctx.rotate(Math.atan2(tip.y - from.y, tip.x - from.x))
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.quadraticCurveTo(-14, 11, -52, 11)
          ctx.lineTo(-52, -4)
          ctx.closePath()
          ctx.fillStyle = '#E3E8F2'
          ctx.fill()
          ctx.lineWidth = 3.5
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          for (const [w, col] of [[15, C.ink], [9, PLAYER_COLOR[pl]]]) seg(ctx, -58, 2, -84, 2, col, w)
          ctx.restore()
        }
        if (this.told) { const p = at({ x: 0, y: 0 }); label(ctx, cut ? `${cut.share} : ${(100 - cut.share).toFixed(1)}` : 'No cut', p.x, p.y, 32, { angle: a }) }
      }
      label(ctx, `${this.n[pl]} of ${GOAL} · them ${this.n[1 - pl]}${this.told || !this.live ? '' : ` · ${Math.ceil(Math.max(0, this.left))} s`}`, t.x, t.y, 17, { angle: a })
    }
  }
}
