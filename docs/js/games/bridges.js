// Bridges: join the islands with bridges so each one has as many as its number says. Bridges run straight across
// or down, never cross, at most two between the same islands, and every island must end up connected. Tap one
// island and then a neighbour to add a bridge; a third tap takes them away.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, label, seg } from '../draw.js'
import { Solo } from '../solo.js'

export const COLS = 7, ROWS = 9
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

/** A random puzzle: islands grown one bridge at a time from a single island, so a solution always exists. */
export function makeBridges(target = 14, random = Math.random) {
  for (;;) {
    const cell = Array(COLS * ROWS).fill(null), islands = [], links = []
    const add = (c, r) => {
      islands.push({ c, r, n: 0 })
      cell[r * COLS + c] = 'i'
    }
    add(Math.floor(random() * COLS), Math.floor(random() * ROWS))
    for (let tries = 0; tries < 600 && islands.length < target; tries++) {
      const a = Math.floor(random() * islands.length), [dc, dr] = DIRS[Math.floor(random() * 4)], len = 2 + Math.floor(random() * 3)
      const { c, r } = islands[a], tc = c + dc * len, tr = r + dr * len
      if (tc < 0 || tr < 0 || tc >= COLS || tr >= ROWS || cell[tr * COLS + tc]) continue
      let clear = true
      for (let k = 1; k < len; k++) if (cell[(r + dr * k) * COLS + c + dc * k]) clear = false
      // No island right next to another one, so every pair of neighbours has room for a bridge.
      for (const [ec, er] of DIRS) {
        const nc = tc + ec, nr = tr + er
        if (nc >= 0 && nr >= 0 && nc < COLS && nr < ROWS && cell[nr * COLS + nc] === 'i') clear = false
      }
      if (!clear) continue
      for (let k = 1; k < len; k++) cell[(r + dr * k) * COLS + c + dc * k] = dc ? 'h' : 'v'
      add(tc, tr)
      const n = random() < 0.35 ? 2 : 1
      links.push({ a, b: islands.length - 1, n })
      islands[a].n += n
      islands[islands.length - 1].n += n
    }
    if (islands.length >= target - 2) return { islands, links }
  }
}

/** The first island seen from island i in each direction: who it may bridge to. */
export function neighbours(islands, i) {
  const { c, r } = islands[i], out = []
  for (const [dc, dr] of DIRS) {
    let best = null
    islands.forEach((o, j) => {
      if (j === i || (dc && o.r !== r) || (dr && o.c !== c)) return
      const d = dc ? (o.c - c) * dc : (o.r - r) * dr
      if (d > 0 && (!best || d < best.d)) best = { j, d }
    })
    if (best) out.push(best.j)
  }
  return out
}

/** Whether bridge a-b would cross any bridge in `bridges` (a Map of 'a-b' keys to counts). */
export function crosses(islands, bridges, a, b) {
  const p = islands[a], q = islands[b]
  for (const [key, n] of bridges) {
    if (!n) continue
    const [x, y] = key.split('-').map(Number), s = islands[x], t = islands[y]
    if ([x, y].includes(a) || [x, y].includes(b)) continue
    const h1 = p.r === q.r, h2 = s.r === t.r
    if (h1 === h2) continue
    const [hz, vt] = h1 ? [[p, q], [s, t]] : [[s, t], [p, q]]
    const row = hz[0].r, col = vt[0].c
    if (col > Math.min(hz[0].c, hz[1].c) && col < Math.max(hz[0].c, hz[1].c) && row > Math.min(vt[0].r, vt[1].r) && row < Math.max(vt[0].r, vt[1].r)) return true
  }
  return false
}

/** Every island has its number of bridges and they all hang together. */
export function solved(islands, bridges) {
  const count = islands.map(() => 0), adj = islands.map(() => [])
  for (const [key, n] of bridges) {
    if (!n) continue
    const [a, b] = key.split('-').map(Number)
    count[a] += n
    count[b] += n
    adj[a].push(b)
    adj[b].push(a)
  }
  if (islands.some((o, i) => o.n !== count[i])) return false
  const seen = new Set([0]), todo = [0]
  while (todo.length) for (const j of adj[todo.pop()]) if (!seen.has(j)) seen.add(j) && todo.push(j)
  return seen.size === islands.length
}

const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`)

export class Bridges extends Solo {
  get unit() { return 'time' }
  get hint() { return 'Tap an island, then a neighbour, to add a bridge · match every number' }

  build() {
    const a = this.area
    this.k = Math.floor(Math.min((a.w - 20) / COLS, (a.h - 30) / ROWS))
    this.ox = this.w / 2 - (COLS * this.k) / 2
    this.oy = a.y + (a.h - ROWS * this.k) / 2
    const p = makeBridges()
    this.islands = p.islands
    this.bridges = new Map()
    this.pick = null
    this.drag = null
    this.done = false
  }

  at(i) { const o = this.islands[i]; return { x: this.ox + (o.c + 0.5) * this.k, y: this.oy + (o.r + 0.5) * this.k } }

  count(i) {
    let n = 0
    for (const [kk, v] of this.bridges) if (kk.split('-').map(Number).includes(i)) n += v
    return n
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'sea')
    box(ctx, this.ox - 8, this.oy - 8, COLS * this.k + 16, ROWS * this.k + 16, 'rgba(255,255,255,0.12)', { stroke: 'rgba(255,255,255,0.35)', line: 2, r: 18 })
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      circle(ctx, this.ox + (c + 0.5) * this.k, this.oy + (r + 0.5) * this.k, 2)
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.fill()
    }
  }

  islandAt(x, y) {
    let best = null
    this.islands.forEach((_, i) => {
      const d = Math.hypot(this.at(i).x - x, this.at(i).y - y)
      if (d < this.k * 0.62 && (!best || d < best.d)) best = { i, d }
    })
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    if (this.done) return
    const i = this.islandAt(x, y)
    if (i === null) return (this.pick = null)
    if (this.pick !== null && i !== this.pick) return this.link(this.pick, i)
    this.pick = i === this.pick ? null : i
    this.drag = i
    sfx('tick')
  }

  touchUp(id, x, y) {
    const from = this.drag
    this.drag = null
    const i = this.islandAt(x, y)
    if (from !== null && i !== null && i !== from) this.link(from, i)
  }

  link(a, b) {
    this.pick = null
    this.drag = null
    if (!neighbours(this.islands, a).includes(b)) return buzz(5)
    const kk = key(a, b), n = ((this.bridges.get(kk) ?? 0) + 1) % 3
    if (n && crosses(this.islands, this.bridges, a, b)) {
      this.say('No crossing', (this.at(a).x + this.at(b).x) / 2, (this.at(a).y + this.at(b).y) / 2, { size: 22, hold: 0.2 })
      return buzz(10)
    }
    this.bridges.set(kk, n)
    ;(this.born ??= new Map()).set(kk, this.time)
    sfx(n ? 'tap' : 'tick')
    buzz(6)
    if (solved(this.islands, this.bridges)) {
      this.done = true
      this.stopped = this.time
      this.confetti(this.w / 2, this.h / 2, [C.yellow, C.white, '#3FB6E0'], 50)
      this.say('All joined!', this.w / 2, this.h / 2, { size: 36, color: C.yellow, hold: 0.8 })
      this.after(1.4, () => this.finish(Math.round(this.elapsed)))
    }
  }

  draw(ctx) {
    const t = this.time, k = this.k
    for (const [kk, n] of this.bridges) {
      if (!n) continue
      const [a, b] = kk.split('-').map(Number), p = this.at(a), q = this.at(b), h = p.y === q.y
      for (const off of n === 2 ? [-7, 7] : [0]) {
        const dx = h ? 0 : off, dy = h ? off : 0
        // Planks on two ropes, laid from one shore to the other.
        const u = Math.min(1, (t - (this.born?.get(kk) ?? -9)) / 0.25), ex = p.x + (q.x - p.x) * u, ey = p.y + (q.y - p.y) * u, long = Math.hypot(ex - p.x, ey - p.y), w = n === 2 ? 4 : 7
        seg(ctx, p.x + dx + 2, p.y + dy + 5, ex + dx + 2, ey + dy + 5, 'rgba(10,60,100,0.3)', w * 2 + 2)
        seg(ctx, p.x + dx, p.y + dy, ex + dx, ey + dy, C.ink, w * 2 + 4)
        for (let s = 3; s < long; s += 6.5) { const f = s / long, x = p.x + dx + (ex - p.x) * f, y = p.y + dy + (ey - p.y) * f; seg(ctx, x - (h ? 0 : w - 1), y - (h ? w - 1 : 0), x + (h ? 0 : w - 1), y + (h ? w - 1 : 0), Math.floor(s / 6.5) % 2 ? '#C98A55' : '#E0A870', 4.5) }
      }
    }
    if (this.pick !== null) for (const j of neighbours(this.islands, this.pick)) {
      const p = this.at(this.pick), q = this.at(j)
      ctx.save()
      ctx.setLineDash([4, 8])
      seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.8)', 3)
      ctx.restore()
    }
    this.islands.forEach((o, i) => {
      const p = this.at(i), have = this.count(i), r = k * 0.38 + (this.pick === i ? Math.sin(t * 8) * 2 : 0)
      // Foam, a sandy shore, grass that turns bright when the island has all its bridges, and a flag then.
      const shore = (g, col, line) => { ctx.beginPath(); for (let n = 0; n < 24; n++) { const a = (n / 24) * Math.PI * 2, d = r + g + Math.sin(a * 3 + i * 2) * r * 0.07; ctx.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d) } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (line) { ctx.lineWidth = line; ctx.strokeStyle = C.ink; ctx.stroke() } }
      shore(8 + Math.sin(t * 2 + i) * 1.5, 'rgba(255,255,255,0.4)')
      shore(1, '#F6DDA4', 3.5)
      shore(-r * 0.2, have === o.n ? '#6CCB5F' : have > o.n ? '#FF7A7A' : this.pick === i ? C.yellow : '#BFE08A')
      if (have === o.n) { const x = p.x + r * 0.62, y = p.y - r * 0.5, w = Math.sin(t * 5 + i) * 1.5; seg(ctx, x, y, x, y - 20, C.ink, 3.5); ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 12, y - 15 + w); ctx.lineTo(x, y - 10); ctx.closePath(); ctx.fillStyle = C.red; ctx.fill(); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeStyle = C.ink; ctx.stroke() }
      label(ctx, `${o.n}`, p.x, p.y + 1, r * 1.1, { fill: C.ink, outline: null })
    })
    this.drawHud(ctx, this.clock, { title: 'TIME', extra: ['ISLANDS', `${this.islands.length}`] })
  }
}
