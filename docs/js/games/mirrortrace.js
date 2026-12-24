// Mirror Trace: lead your dot along the winding path, but left and right are swapped: move your finger left and the
// dot goes right. Leave the path and the dot goes back to the last flag. The same path for both; first to the end
// wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const WIDE = 22, FLAGS = 4

/** A winding path from near your edge to near the middle: a list of points in local coordinates. */
export function path(W, random = Math.random) {
  const pts = [{ x: W / 2, y: 60 }]
  for (let k = 1; k <= 6; k++) pts.push({ x: 50 + random() * (W - 100), y: 60 + k * 50 })
  return pts
}

/** The nearest point of the path to p: how far along it is and how far off it p is. */
export function nearest(pts, p) {
  let best = { off: Infinity, along: 0 }, run = 0
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1], len = Math.hypot(b.x - a.x, b.y - a.y)
    const f = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)))
    const off = Math.hypot(a.x + (b.x - a.x) * f - p.x, a.y + (b.y - a.y) * f - p.y)
    if (off < best.off) best = { off, along: run + f * len }
    run += len
  }
  return { ...best, total: run }
}

/** The point `along` the path. */
export function pointAt(pts, along) {
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1], len = Math.hypot(b.x - a.x, b.y - a.y)
    if (along <= len) return { x: a.x + ((b.x - a.x) * along) / len, y: a.y + ((b.y - a.y) * along) / len }
    along -= len
  }
  return pts.at(-1)
}

export class MirrorTrace extends Scene {
  get hint() { return 'Drag to lead your dot along the path · left and right are swapped! · first to the end' }

  build() {
    this.pts = path(this.W)
    this.dot = PLAYERS.map(() => ({ ...this.pts[0], flag: 0, finger: null, best: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) { if (this.live && !this.over) this.dot[pl].finger = { id, ...this.lp(x, y, pl) } }

  touchMove(id, x, y, pl) {
    const d = this.dot[pl], f = d.finger
    if (!f || f.id !== id || !this.live || this.over) return
    const l = this.lp(x, y, pl)
    // Mirrored: the dot moves the other way across, the same way up and down.
    d.x -= l.x - f.x
    d.y += l.y - f.y
    d.finger = { id, ...l }
    const n = nearest(this.pts, d)
    if (n.off > WIDE) {
      const back = pointAt(this.pts, (d.flag * n.total) / FLAGS)
      d.x = back.x
      d.y = back.y
      d.trail = []
      d.fell = this.time
      d.finger = null
      sfx('splat')
      return buzz(25)
    }
    d.trail = [...(d.trail ?? []).slice(-40), { x: d.x, y: d.y }]
    d.best = Math.max(d.best, n.along)
    const flag = Math.floor((d.best / n.total) * FLAGS)
    if (flag > d.flag && flag < FLAGS) { d.flag = flag; sfx('tick') }
    if (n.along >= n.total - 8) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  touchUp(id, x, y, pl) { if (this.dot[pl].finger?.id === id) this.dot[pl].finger = null }

  draw(ctx) {
    const total = nearest(this.pts, this.pts[0]).total
    for (const pl of PLAYERS) {
      const a = this.angle(pl), d = this.dot[pl]
      for (const [w, col] of [[WIDE * 2 + 20, 'rgba(120,150,200,0.35)'], [WIDE * 2 + 13, '#FFFFFF'], [WIDE * 2 + 5, C.ink], [WIDE * 2, '#A9DDF5'], [WIDE * 2 - 12, '#C4EAFA']])
        for (let k = 0; k + 1 < this.pts.length; k++) {
          const p = this.sp(this.pts[k].x, this.pts[k].y, pl), q = this.sp(this.pts[k + 1].x, this.pts[k + 1].y, pl)
          seg(ctx, p.x, p.y, q.x, q.y, col, w)
          disc(ctx, q.x, q.y, w / 2, col, 0, false)
        }
      for (let f = 1; f < FLAGS; f++) {
        const p = pointAt(this.pts, (f * total) / FLAGS), q = this.sp(p.x, p.y, pl)
        const on = f <= d.flag, wave = Math.sin(this.time * 5 + f) * 2
        this.facing(ctx, p.x, p.y, pl, () => { seg(ctx, 0, 7, 0, -20, C.ink, 5); ctx.beginPath(); ctx.moveTo(1, -20); ctx.quadraticCurveTo(9, -22 + wave, 18, -14 + wave); ctx.quadraticCurveTo(9, -11 + wave, 1, -7); ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = on ? PLAYER_COLOR[pl] : C.white; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke() })
        disc(ctx, q.x, q.y, 4, C.ink, 0, false)
      }
      const end = this.sp(this.pts.at(-1).x, this.pts.at(-1).y, pl)
      label(ctx, '★', end.x, end.y, 28 + Math.sin(this.time * 5) * 3, { fill: C.yellow, angle: a })
      // Two scratches behind the skates.
      ctx.lineCap = 'round'
      for (const s of [-3.5, 3.5]) { ctx.beginPath(); for (const t of d.trail ?? []) { const q = this.sp(t.x + s, t.y, pl); ctx.lineTo(q.x, q.y) } ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke() }
      const other = this.dot[1 - pl], o = this.sp(other.x, other.y, pl)
      disc(ctx, o.x, o.y, 7, PLAYER_COLOR[1 - pl] + '88', 0, false)
      const p = this.sp(d.x, d.y, pl)
      const far = d.trail?.length > 3 ? d.x - d.trail.at(-4).x : 0, spill = Math.max(0, 1 - (this.time - (d.fell ?? -9)) / 0.6)
      this.facing(ctx, d.x, d.y, pl, () => {
        ctx.rotate(Math.max(-0.5, Math.min(0.5, far * 0.04)) + spill * 9)
        for (const s of [-1, 1]) { seg(ctx, s * 5 - 6, 15, s * 5 + 6, 15, C.ink, 3); seg(ctx, s * 5, 8, s * 5, 14, C.ink, 5) }
      })
      blob(ctx, p.x, p.y, 13, PLAYER_COLOR[pl], { angle: a + Math.max(-0.5, Math.min(0.5, far * 0.04)) + spill * 9, mood: spill ? 'wow' : 'happy' })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${Math.round((100 * d.best) / total)}% of the way · them ${Math.round((100 * other.best) / total)}%`, t.x, t.y, 15, { angle: a })
    }
  }
}
