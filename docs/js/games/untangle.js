// Untangle: a web of knots and strings, all in a tangle. Drag the knots around until no two strings cross. The web
// always comes undone: it is built from straight lines, then shuffled onto a ring. Fastest time wins.

import { buzz, sfx } from '../engine.js'
import { C, disc, shine } from '../draw.js'
import { Solo, face } from '../solo.js'

const LINES = 6, R = 15

/** Knots where LINES random lines meet (`at`, one way to lay them out untangled), and strings between neighboring knots along each line. */
export function makeWeb(random = Math.random) {
  for (;;) {
    const lines = Array.from({ length: LINES }, () => {
      const a = random() * Math.PI, d = (random() - 0.5) * 0.8
      return { nx: Math.cos(a), ny: Math.sin(a), d }
    })
    const knots = [], on = lines.map(() => [])
    let ok = true
    for (let i = 0; i < LINES; i++) for (let j = i + 1; j < LINES; j++) {
      const a = lines[i], b = lines[j], det = a.nx * b.ny - a.ny * b.nx
      if (Math.abs(det) < 0.05) ok = false
      const x = (a.d * b.ny - a.ny * b.d) / det, y = (a.nx * b.d - a.d * b.nx) / det
      const k = knots.push({ x, y }) - 1
      on[i].push(k)
      on[j].push(k)
    }
    if (!ok) continue
    const edges = []
    lines.forEach((l, i) => {
      // Order the knots along the line, then join each to the next.
      const along = k => knots[k].x * -l.ny + knots[k].y * l.nx
      const ks = on[i].sort((p, q) => along(p) - along(q))
      for (let n = 1; n < ks.length; n++) edges.push([ks[n - 1], ks[n]])
    })
    return { count: knots.length, edges, at: knots }
  }
}

/** Whether segments ab and cd cross (sharing an end does not count). */
export function crosses(a, b, c, d) {
  // Rounded to a sign with a little slack, so strings lying along one line never count as crossing.
  const o = (p, q, r) => { const v = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); return Math.abs(v) < 1e-9 ? 0 : Math.sign(v) }
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0
}

/** Indices of the strings that cross another one. */
export function tangled(knots, edges) {
  const bad = new Set()
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const [a, b] = edges[i], [c, d] = edges[j]
    if (a === c || a === d || b === c || b === d) continue
    if (crosses(knots[a], knots[b], knots[c], knots[d])) bad.add(i).add(j)
  }
  return bad
}

export class Untangle extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Drag the knots until no strings cross' }

  build() {
    const a = this.area, web = makeWeb()
    this.web = web
    this.edges = web.edges
    this.box = { x: a.x + R + 4, y: a.y + R + 4, w: a.w - 2 * R - 8, h: a.h - 2 * R - 8 }
    const cx = this.w / 2, cy = a.y + a.h / 2, rad = Math.min(a.w, a.h) * 0.42
    // Shuffled round a ring, so every string starts tangled up.
    const order = [...Array(web.count).keys()].sort(() => Math.random() - 0.5)
    this.knots = order.map(k => ({ x: cx + Math.cos((k / web.count) * Math.PI * 2) * rad, y: cy + Math.sin((k / web.count) * Math.PI * 2) * rad }))
    if (!tangled(this.knots, this.edges).size) this.knots.reverse()
    this.grab = new Map()
    this.twang = this.edges.map(() => -9)
    this.done = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'lab') }

  touchDown(id, x, y) {
    if (this.done) return
    let best = null
    this.knots.forEach((k, i) => {
      const d = Math.hypot(k.x - x, k.y - y)
      if (d < R + 18 && (!best || d < best.d) && ![...this.grab.values()].some(g => g.i === i)) best = { i, d, dx: k.x - x, dy: k.y - y }
    })
    if (!best) return
    this.grab.set(id, best)
    sfx('tick')
  }

  touchMove(id, x, y) {
    const g = this.grab.get(id)
    if (!g) return
    const b = this.box, k = this.knots[g.i]
    k.x = Math.max(b.x, Math.min(b.x + b.w, x + g.dx))
    k.y = Math.max(b.y, Math.min(b.y + b.h, y + g.dy))
  }

  touchUp(id) {
    // Strings hum when their knot is let go.
    const g = this.grab.get(id)
    if (g) this.edges.forEach((e, i) => { if (e.includes(g.i)) this.twang[i] = this.time })
    if (!this.grab.delete(id) || this.done || this.grab.size) return
    buzz(5)
    if (tangled(this.knots, this.edges).size) return
    this.done = true
    this.stopped = this.time
    this.confetti(this.w / 2, this.h / 2, [C.yellow, C.white, '#6CCB5F'], 50)
    this.say('Untangled!', this.w / 2, this.h / 2, { size: 38, color: C.yellow, hold: 0.8 })
    sfx('cheer')
    this.after(1.4, () => this.finish(Math.round(this.elapsed)))
  }

  draw(ctx) {
    const bad = tangled(this.knots, this.edges), held = new Set([...this.grab.values()].map(g => g.i))
    this.edges.forEach(([a, b], i) => {
      const p = this.knots[a], q = this.knots[b]
      const age = this.time - this.twang[i], d = Math.hypot(q.x - p.x, q.y - p.y) || 1, hum = Math.sin(age * 55) * Math.exp(-age * 6) * Math.min(14, d * 0.07)
      const cord = (w, col, dash = []) => { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo((p.x + q.x) / 2 - ((q.y - p.y) / d) * hum * 2, (p.y + q.y) / 2 + ((q.x - p.x) / d) * hum * 2, q.x, q.y); ctx.setLineDash(dash); ctx.lineCap = dash.length ? 'butt' : 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]) }
      // Twisted cord: red while it crosses another, green when it runs free.
      cord(10, C.ink)
      cord(6, bad.has(i) ? '#FF7A85' : '#6CCB5F')
      cord(6, bad.has(i) ? '#D9485C' : '#3F9E48', [3, 6])
    })
    this.knots.forEach((k, i) => {
      const r = held.has(i) ? R * 1.25 : R
      disc(ctx, k.x + 2, k.y + (held.has(i) ? 12 : 5), r, 'rgba(10,8,40,0.35)', 0, false)
      disc(ctx, k.x, k.y, r, held.has(i) ? C.yellow : '#7FB2FF', 3.5)
      shine(ctx, k.x, k.y, r)
      face(ctx, k.x, k.y + 1, r * 0.9, { mood: this.done ? 'happy' : held.has(i) ? 'wow' : 'happy', blink: (this.time + i * 0.7) % 4 > 3.85 })
    })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['CROSSED', `${bad.size}`] })
  }
}
