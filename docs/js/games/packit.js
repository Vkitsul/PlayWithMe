// Pack It: five things and one suitcase they just fit into. Drag them in from the tray; nothing needs turning. Drag one
// out again if it is in the way. The same suitcase for both. First to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 3, N = 5, PIECES = 5
const CELL = 34, MINI = 14, LOW = 206, TRAY = 112, SLOT = 73, LIFT = 64
const COLORS = ['#FF8FB1', '#FFC93D', '#7BD88F', '#8FC7FF', '#C99BFF']

/** Five pieces of four to six squares that fill the case; each a list of [x, y] from its own corner. */
export function pieces(random = Math.random) {
  for (;;) {
    const owner = Array(N * N).fill(-1), parts = Array.from({ length: PIECES }, () => [])
    const add = (k, i) => { owner[i] = k; parts[k].push(i) }
    const free = i => [i % N && i - 1, i % N < N - 1 && i + 1, i >= N && i - N, i < N * (N - 1) && i + N].filter((j, n) => j !== false && (n || i % N) && owner[j] === -1)
    for (let k = 0; k < PIECES; k++) { let i; do i = Math.floor(random() * N * N); while (owner[i] !== -1); add(k, i) }
    for (;;) {
      const k = [...parts.keys()].filter(k => parts[k].some(i => free(i).length)).sort((a, b) => parts[a].length - parts[b].length)[0]
      if (k === undefined) break
      const next = parts[k].flatMap(free)
      add(k, next[Math.floor(random() * next.length)])
    }
    if (parts.every(p => p.length >= 4 && p.length <= 6)) return parts.map(p => {
      const x0 = Math.min(...p.map(i => i % N)), y0 = Math.min(...p.map(i => Math.floor(i / N)))
      return p.map(i => [(i % N) - x0, Math.floor(i / N) - y0])
    })
  }
}

/** Whether a piece fits with its corner at x, y beside the others: spots[k] is [x, y] or null. */
export function fits(pieces, spots, k, x, y) {
  const full = new Set(spots.flatMap((s, j) => (s && j !== k ? pieces[j].map(([a, b]) => (b + s[1]) * N + a + s[0]) : [])))
  return pieces[k].every(([a, b]) => a + x >= 0 && b + y >= 0 && a + x < N && b + y < N && !full.has((b + y) * N + a + x))
}

export class PackIt extends Scene {
  get hint() { return 'Drag the five pieces into the case, no turning · first to three' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.parts = pieces()
    this.p = PLAYERS.map(() => ({ spots: Array(PIECES).fill(null), id: null, k: -1, x: 0, y: 0 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  get left() { return this.W / 2 - (N * CELL) / 2 }

  size(k) { return [0, 1].map(c => Math.max(...this.parts[k].map(q => q[c])) + 1) }

  slot(k) { return { x: this.W / 2 + (k - (PIECES - 1) / 2) * SLOT, y: TRAY } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.floor((l.x - this.left) / CELL), r = Math.floor((l.y - LOW) / CELL)
    if (!this.live || this.over || this.hold || me.id !== null) return
    let k = me.spots.findIndex((s, j) => s && this.parts[j].some(([a, b]) => a + s[0] === c && b + s[1] === r))
    if (k < 0 && Math.abs(l.y - TRAY) < 46) k = [...this.parts.keys()].find(j => !me.spots[j] && Math.abs(this.slot(j).x - l.x) < SLOT / 2) ?? -1
    if (k < 0) return
    me.spots[k] = null
    Object.assign(me, { id, k, x: l.x, y: l.y })
    sfx('tick')
    buzz(5)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) Object.assign(me, this.lp(x, y, pl))
  }

  /** The case square the corner of the carried piece is over. */
  above(me) {
    const [w, h] = this.size(me.k)
    return [Math.round((me.x - (w * CELL) / 2 - this.left) / CELL), Math.round((me.y + LIFT - (h * CELL) / 2 - LOW) / CELL)]
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const [c, r] = this.above(me), k = me.k
    Object.assign(me, { id: null, k: -1 })
    if (this.hold || this.over || !fits(this.parts, me.spots, k, c, r)) return
    me.spots[k] = [c, r]
    sfx('tap')
    buzz(8)
    if (me.spots.some(s => !s)) return
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    this.pop('Packed!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.6, () => {
      this.hold = false
      this.next()
    })
  }

  piece(ctx, k, x, y, cell) {
    // Folded clothes: one cloth with a hem, a fold of light on each square and its own pattern.
    for (const grow of [3, 0]) for (const [a, b] of this.parts[k]) box(ctx, x + a * cell - grow, y + b * cell - grow, cell + grow * 2, cell + grow * 2, grow ? C.ink : COLORS[k], { r: grow ? cell * 0.2 : 0 })
    const s = cell / 34
    for (const [a, b] of this.parts[k]) {
      const cx = x + (a + 0.5) * cell, cy = y + (b + 0.5) * cell
      if (k === 0) for (const u of [-9, 2, 13]) seg(ctx, cx - 14 * s, cy + u * s, cx + 14 * s, cy + u * s, 'rgba(255,255,255,0.5)', 3.5 * s)
      else if (k === 1) for (const [u, v] of [[-8, -8], [8, 8], [8, -8], [-8, 8]]) disc(ctx, cx + u * s, cy + v * s, 3 * s, 'rgba(255,255,255,0.75)', 0, false)
      else if (k === 2) for (const u of [-1, 1]) seg(ctx, cx - 9 * s * u, cy - 9 * s, cx + 9 * s * u, cy + 9 * s, 'rgba(255,255,255,0.4)', 3 * s)
      else if (k === 3) label(ctx, '★', cx, cy, 20 * s, { fill: 'rgba(255,255,255,0.75)', outline: null })
      else for (const [u, v] of [[-5, -3], [5, -3], [0, 3]]) disc(ctx, cx + u * s, cy + v * s, (v > 0 ? 5 : 6) * s, 'rgba(255,255,255,0.55)', 0, false)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      this.local(ctx, pl, () => {
        // An open suitcase: straps at the sides, metal corners, a lining.
        const S = N * CELL
        for (const e of [-1, 1]) box(ctx, this.left + S / 2 + e * (S / 2 + 22) - 9, LOW + S / 2 - 26, 18, 52, '#8A5230', { stroke: C.ink, line: 4, r: 8 })
        box(ctx, this.left - 16, LOW - 10, S + 32, S + 28, 'rgba(10,8,40,0.4)', { r: 18 })
        box(ctx, this.left - 16, LOW - 14, S + 32, S + 28, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 18 })
        for (const u of [0, 1]) for (const v of [0, 1]) box(ctx, this.left - 14 + u * (S + 12), LOW - 12 + v * (S + 8), 16, 16, '#FFD24A', { stroke: C.ink, line: 2.5, r: 5 })
        box(ctx, this.left - 4, LOW - 4, S + 8, S + 8, '#B98A5E', { stroke: C.ink, line: 3, r: 6 })
        for (let i = 0; i < N * N; i++) box(ctx, this.left + (i % N) * CELL + 1, LOW + Math.floor(i / N) * CELL + 1, CELL - 2, CELL - 2, '#F3E3C8', { r: 4 })
        box(ctx, 5, TRAY - 44, this.W - 10, 88, 'rgba(36,33,59,0.3)', { r: 16 })
        if (!this.live && !this.over) return
        this.parts.forEach((_, k) => {
          const s = me.spots[k], [w, h] = this.size(k), q = this.slot(k)
          if (s) this.piece(ctx, k, this.left + s[0] * CELL, LOW + s[1] * CELL, CELL)
          else if (k !== me.k) this.piece(ctx, k, q.x - (w * MINI) / 2, q.y - (h * MINI) / 2, MINI)
        })
        if (me.k < 0) return
        const [w, h] = this.size(me.k), [c, r] = this.above(me)
        if (fits(this.parts, me.spots, me.k, c, r)) {
          ctx.globalAlpha = 0.35
          this.piece(ctx, me.k, this.left + c * CELL, LOW + r * CELL, CELL)
          ctx.globalAlpha = 1
        }
        this.piece(ctx, me.k, me.x - (w * CELL) / 2, me.y + LIFT - (h * CELL) / 2, CELL)
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
  }
}
