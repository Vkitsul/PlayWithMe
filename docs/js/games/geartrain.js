// Gear Train: the first wheel turns the way the arrow shows. Which way does the last one turn? Wheels that touch turn
// against each other, a belt turns both the same way, and a crossed belt against each other. Right is a point, wrong
// takes one away. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 7, FREEZE = 1.5
const MID = 262, BUTTON = 100

/** Which way the last wheel turns, 1 or -1, if the first one turns `dir`. */
export const last = ({ dir, links }) => links.reduce((d, l) => (l === 'belt' ? d : -d), dir)

/** Four to six wheels of different sizes and what joins them. */
export function train(random = Math.random) {
  const n = 4 + Math.floor(random() * 3), links = Array.from({ length: n - 1 }, () => ['touch', 'touch', 'belt', 'cross'][Math.floor(random() * 4)])
  return { dir: random() < 0.5 ? 1 : -1, links, sizes: Array.from({ length: n }, () => 20 + Math.floor(random() * 14)) }
}

export class GearTrain extends Scene {
  get hint() { return 'Which way does the last wheel turn? · first to seven, a wrong answer costs a point' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.next()
  }

  next() {
    const q = (this.q = train()), gaps = q.links.map(l => (l === 'touch' ? 0 : 30))
    const wide = q.sizes.reduce((s, r) => s + 2 * r, 0) + gaps.reduce((s, g) => s + g, 0), k = Math.min(1, (this.W - 48) / wide)
    let x = this.W / 2 - (wide * k) / 2
    this.wheels = q.sizes.map((r, i) => { const at = x + r * k; x += (2 * r + (gaps[i] ?? 0)) * k; return { x: at, r: r * k } })
    this.solved = null
  }

  drawStatic(ctx) { this.ground(ctx, 'railway') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), side = Math.abs(l.y - BUTTON) < 42 && Math.abs(Math.abs(l.x - this.W / 2) - 72) < 60 ? Math.sign(l.x - this.W / 2) : 0
    if (!this.live || this.over || this.solved !== null || !side || this.time - this.frozen[pl] < FREEZE) return
    if (side !== last(this.q)) {
      this.frozen[pl] = this.time
      this.score[pl] = Math.max(0, this.score[pl] - 1)
      this.pop('−1', { players: [pl], size: 34, color: '#FFB3BB', hold: 0.2 })
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    this.solved = this.time
    sfx('cheer')
    buzz(8)
    this.pop('Right!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(2, () => this.next())
  }

  /** A round arrow: dir 1 turns like a clock. */
  turnArrow(ctx, p, r, dir, color) {
    const from = -Math.PI / 2 - dir * 2.1, to = -Math.PI / 2 + dir * 0.9, tip = { x: p.x + Math.cos(to) * r, y: p.y + Math.sin(to) * r }
    for (const [col, w] of [[C.ink, 10], [color, 5]]) {
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, from, to, dir < 0)
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.lineCap = 'round'
      ctx.stroke()
      for (const turn of [2.5, -2.5]) { const h = to + (dir * Math.PI) / 2 + turn; seg(ctx, tip.x, tip.y, tip.x + Math.cos(h) * r * 0.5, tip.y + Math.sin(h) * r * 0.5, col, w) }
    }
  }

  draw(ctx) {
    const q = this.q, moved = this.solved === null ? 0 : (this.time - this.solved) * 60
    for (const pl of PLAYERS) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE
      if (this.live || this.over) {
        this.wheels.forEach((w, i) => {
          const n = this.wheels[i + 1], link = q.links[i]
          if (!n || link === 'touch') return
          for (const s of [1, -1]) { const p = this.sp(w.x, MID + s * (w.r - 3), pl), o = this.sp(n.x, MID + (link === 'cross' ? -s : s) * (n.r - 3), pl); seg(ctx, p.x, p.y, o.x, o.y, C.ink, 6) }
        })
        let dir = q.dir
        this.wheels.forEach((w, i) => {
          if (i && q.links[i - 1] !== 'belt') dir = -dir
          const p = this.sp(w.x, MID, pl), end = i === this.wheels.length - 1, turn = a + (dir * moved) / w.r
          for (let k = 0; k < 8; k++) { const t = turn + (k * Math.PI) / 4; disc(ctx, p.x + Math.cos(t) * w.r * 0.9, p.y + Math.sin(t) * w.r * 0.9, w.r * 0.16, C.ink, 0, false) }
          disc(ctx, p.x, p.y, w.r * 0.86, i === 0 ? '#8FC7FF' : end ? C.yellow : '#C9D2DE', 4, false)
          seg(ctx, p.x, p.y, p.x + Math.cos(turn) * w.r * 0.6, p.y + Math.sin(turn) * w.r * 0.6, C.ink, 4)
          if (end && this.solved === null) label(ctx, '?', p.x, p.y, w.r * 1.2, { angle: a })
        })
        const first = this.sp(this.wheels[0].x + 8, MID + 66, pl)
        // Turned by half a circle an arrow keeps its sense, so both players see the same one.
        ctx.save()
        ctx.translate(first.x, first.y)
        ctx.rotate(a)
        this.turnArrow(ctx, { x: 0, y: 0 }, 20, q.dir, '#8FC7FF')
        ctx.restore()
      }
      for (const s of [-1, 1]) {
        const b = this.sp(this.W / 2 + s * 72, BUTTON, pl)
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.rotate(a)
        box(ctx, -54, -36, 108, 72, frozen ? '#B8BFCE' : C.cream, { stroke: C.ink, line: 5, r: 22 })
        this.turnArrow(ctx, { x: 0, y: 2 }, 19, s, C.yellow)
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 17, { angle: a })
    }
  }
}
