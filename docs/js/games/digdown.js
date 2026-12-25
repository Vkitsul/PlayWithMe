// Dig Down: marbles wait on top of the sand, the bucket stands below. Dig with your finger: marbles fall, roll down slopes and pile up where it
// is flat. Rock does not give way, so find the gaps. The same ground for both; first to fill four buckets.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'

export const COLS = 25, ROWS = 21, FILL = 12, LEVELS = 4, BUCKET = 4
const CELL = 14, BASE = 62, LEFT = 14, SAND = 1, ROCK = 2, BALL = 3, BEAT = 0.045
const HUES = ['#FF6B7A', '#4FA8FF', '#FFD24A', '#57C785', '#B57BEE']
const at = (c, r) => r * COLS + c

/** Sand with three shelves of rock, each with one gap, a bucket below and the marbles' door on top. Every way down is one a marble can roll. */
export function ground(random = Math.random) {
  const d = k => Math.floor(random() * k), cell = Array(COLS * ROWS).fill(SAND), door = 3 + d(COLS - 6), gaps = []
  let x = door
  for (const r of [16, 11, 6]) {
    x = Math.max(2, Math.min(COLS - 3, x + (random() < 0.5 ? -1 : 1) * (2 + d(3))))
    gaps.push(x)
    for (let c = 0; c < COLS; c++) if (Math.abs(c - x) > 1) cell[at(c, r)] = ROCK
  }
  const bucket = Math.max(0, Math.min(COLS - BUCKET, x - 2 + (random() < 0.5 ? -1 : 1) * (2 + d(3))))
  cell[at(door, ROWS - 1)] = 0
  return { cell, door, gaps, bucket }
}

export const fresh = (g, k) => ({ k, cell: [...g.cell], n: 0, beat: 0 })
const inBucket = (g, c) => c >= g.bucket && c < g.bucket + BUCKET

/** Take the sand away round a place (in squares). Gives whether there was any. */
export function dig(me, c, r, size = 1) {
  let any = false
  for (let y = Math.max(0, Math.floor(r - size)); y <= Math.min(ROWS - 1, r + size); y++) for (let x = Math.max(0, Math.floor(c - size)); x <= Math.min(COLS - 1, c + size); x++) {
    if (me.cell[at(x, y)] !== SAND || Math.hypot(x - c, y - r) > size) continue
    me.cell[at(x, y)] = 0
    any = true
  }
  return any
}

/** One beat: every marble falls a square, straight or to a side; a new one comes in at the door. */
export function fall(me, g) {
  me.beat++
  const b = me.cell
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
    // Sweep to and fro, so that neither side is the better one.
    const c = me.beat % 2 ? k : COLS - 1 - k, i = at(c, r)
    if (b[i] < BALL) continue
    if (!r) { if (inBucket(g, c)) { b[i] = 0; me.n++ } continue }
    const side = [1, -1].map(d => (me.beat % 4 < 2 ? d : -d)), to = [0, ...side].find(d => c + d >= 0 && c + d < COLS && !b[at(c + d, r - 1)] && (!d || !b[at(c + d, r)]))
    if (to !== undefined) { b[at(c + to, r - 1)] = b[i]; b[i] = 0; continue }
    // On the flat a marble rolls on while there is room.
    const roll = side.find(d => c + d >= 0 && c + d < COLS && !b[at(c + d, r)] && !b[at(c + d, r - 1)])
    if (roll !== undefined) { b[at(c + roll, r)] = b[i]; b[i] = 0 }
  }
  const door = at(g.door, ROWS - 1)
  if (!b[door] && me.beat % 5 === 0) b[door] = BALL + (me.beat / 5) % HUES.length
}

export class DigDown extends Scene {
  get hint() { return 'Dig with your finger · lead the marbles through the gaps in the rock and into the bucket · first to fill four' }

  build() {
    this.all = Array.from({ length: LEVELS }, () => ground())
    this.p = PLAYERS.map(() => fresh(this.all[0], 0))
    this.clock = 0
  }

  drawStatic(ctx) { this.ground(ctx, 'western') }

  touchDown(id, x, y, pl) { this.last = { ...this.last, [id]: null }; this.touchMove(id, x, y, pl) }

  touchMove(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), to = { c: (l.x - LEFT) / CELL - 0.5, r: (l.y - BASE) / CELL - 0.5, pl }, from = this.last?.[id]?.pl === pl ? this.last[id] : to, n = Math.ceil(Math.hypot(to.c - from.c, to.r - from.r)) || 1
    let any = false
    for (let k = 1; k <= n; k++) any = dig(this.p[pl], from.c + ((to.c - from.c) * k) / n, from.r + ((to.r - from.r) * k) / n) || any
    this.last = { ...this.last, [id]: to }
    if (any) { sfx('tick'); buzz(3); if (Math.random() < 0.5) this.puff(x, y, '#F0C66B', 5, 2) }
  }

  tick(dt) {
    this.clock += dt
    while (this.clock > BEAT && !this.over) {
      this.clock -= BEAT
      for (const pl of PLAYERS) {
        const me = this.p[pl], had = me.n
        fall(me, this.all[me.k])
        if (me.n > had) sfx('pop')
        if (me.n < FILL) continue
        if (me.k + 1 === LEVELS) { sfx('cheer'); return this.finish(pl) }
        this.p[pl] = fresh(this.all[me.k + 1], me.k + 1)
        this.pop('Bucket full!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], g = this.all[me.k], t = this.sp(this.W / 2, 22, pl), on = this.live || this.over
      this.local(ctx, pl, () => {
        box(ctx, LEFT - 5, BASE - 5, COLS * CELL + 10, ROWS * CELL + 10, '#6E4526', { stroke: C.ink, line: 5, r: 10 })
        const solid = (c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || (on ? me.cell[at(c, r)] : SAND) === SAND
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const v = on ? me.cell[at(c, r)] : SAND, x = LEFT + c * CELL, y = BASE + r * CELL
          if (v === SAND) { ctx.fillStyle = r > ROWS - 3 ? '#F7D68A' : r > 9 ? '#F0C66B' : '#E8B758'; ctx.fillRect(x, y, CELL + 0.5, CELL + 0.5)
            // Grains, a light lip where sand ends above and a dark one where it ends below or beside a tunnel.
            if ((c * 7 + r * 13) % 6 === 0) { ctx.fillStyle = 'rgba(150,95,30,0.35)'; ctx.fillRect(x + ((c * 5) % 9), y + ((r * 3) % 9), 3, 3) }
            if (!solid(c, r + 1)) { ctx.fillStyle = '#FFEBB0'; ctx.fillRect(x, y + CELL - 3.5, CELL + 0.5, 4) }
            if (!solid(c, r - 1)) { ctx.fillStyle = '#B9803A'; ctx.fillRect(x, y, CELL + 0.5, 3.5) }
            for (const e of [-1, 1]) if (!solid(c + e, r)) { ctx.fillStyle = '#CF9A48'; ctx.fillRect(e < 0 ? x : x + CELL - 2.5, y, 3, CELL) }
          }
          if (v === ROCK) { box(ctx, x, y, CELL + 0.5, CELL, C.ink); box(ctx, x + (c % 3 ? 0 : 1.5), y + 2, CELL + 0.5 - (c % 3 ? 0 : 1.5), CELL - 4, c % 2 ? '#8E93A3' : '#9CA2B4'); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x + 1, y + CELL - 5, CELL - 1, 2) }
        }
        if (!on) return
        me.cell.forEach((v, i) => {
          if (v < BALL) return
          circle(ctx, LEFT + (i % COLS) * CELL + CELL / 2, BASE + Math.floor(i / COLS) * CELL + CELL / 2, CELL / 2)
          ctx.fillStyle = HUES[v - BALL]
          ctx.fill()
          ctx.lineWidth = 2
          ctx.strokeStyle = C.ink
          ctx.stroke()
          circle(ctx, LEFT + (i % COLS) * CELL + CELL / 2 - 2, BASE + Math.floor(i / COLS) * CELL + CELL / 2 + 2, 1.8)
          ctx.fillStyle = 'rgba(255,255,255,0.85)'
          ctx.fill()
        })
        const bx = LEFT + g.bucket * CELL, w = BUCKET * CELL
        // A tin bucket that fills up and gives a little with each marble.
        const give = me.n !== me.was ? ((me.was = me.n), (me.gave = this.time), 0) : this.time - (me.gave ?? -9), sink = Math.exp(-give * 9) * 4
        ctx.beginPath()
        for (const [x, y] of [[bx - 7, BASE + 3], [bx + w + 7, BASE + 3], [bx + w - 1, BASE - 27 + sink], [bx + 1, BASE - 27 + sink]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        box(ctx, bx - 10, BASE - 2, w + 20, 8, '#DDE3EE', { stroke: C.ink, line: 3, r: 4 })
        box(ctx, LEFT + g.door * CELL - 8, BASE + ROWS * CELL + 2, 30, 14, '#C7CEDB', { stroke: C.ink, line: 4, r: 4 })
      })
      const b = this.sp(LEFT + (g.bucket + BUCKET / 2) * CELL, BASE - 10, pl)
      if (on) label(ctx, `${me.n}/${FILL}`, b.x, b.y, 15, { angle: this.angle(pl) })
      label(ctx, `Bucket ${me.k + 1} of ${LEVELS} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: this.angle(pl) })
    }
  }
}
