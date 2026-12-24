// Thin Ice: a safe way over the ice lights up for a moment, then goes dark. Slide your finger along it from memory, from
// the near side to the far one. One wrong tile and you splash back to the start, though you may look again. First
// across takes the round, and the next way is longer. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = 5, COLS = 5, ROWS = 6, CELL = 48, LOOK = 0.16, AGAIN = 1.1
const BOTTOM = 66

/** A way from the first row to the last with about `turns` sideways steps; it never comes back down. */
export function way(turns, random = Math.random) {
  const steps = Array(ROWS).fill(0)
  for (let k = 0; k < turns; k++) steps[Math.floor(random() * ROWS)]++
  let c = Math.floor(random() * COLS)
  return steps.flatMap((n, r) => {
    const row = [r * COLS + c], dir = random() < 0.5 ? -1 : 1
    // Turned away at the edge, it goes the other way instead, so every row keeps its side steps.
    const d = c + dir * n < 0 || c + dir * n >= COLS ? -dir : dir
    for (let k = 0; k < n && c + d >= 0 && c + d < COLS; k++) row.push(r * COLS + (c += d))
    return row
  })
}

export class ThinIce extends Scene {
  get hint() { return 'Remember the safe way, then slide your finger along it · first across takes the round' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.next()
  }

  /** A little longer at the start: the GO! covers the ice. */
  begin() { for (const me of this.p) me.look = this.time + 1.3 + this.way.length * LOOK }

  next() {
    this.way = way(3 + this.round)
    this.p = PLAYERS.map(() => ({ k: -1, id: null, look: this.time + 0.4 + this.way.length * LOOK }))
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * CELL, y: BOTTOM + (Math.floor(i / COLS) + 0.5) * CELL } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.p[pl].id !== null) return
    this.p[pl].id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id !== id || this.hold || this.over || this.time < me.look) return
    // Only the middle of a tile counts, so cutting a corner is no mistake.
    const i = Array.from({ length: COLS * ROWS }, (_, i) => i).find(i => Math.hypot(this.at(i).x - l.x, this.at(i).y - l.y) < CELL * 0.4)
    if (i === undefined || this.way.slice(0, me.k + 1).includes(i)) return
    if (i !== this.way[me.k + 1]) {
      const p = this.sp(this.at(i).x, this.at(i).y, pl)
      this.puff(p.x, p.y, '#7ED0F5', 14, 10)
      this.puff(p.x, p.y, C.white, 8, 5)
      // It breaks through: a hole, and the mascot bobs in it for a moment.
      Object.assign(me, { hole: { i, t: this.time }, k: -1, look: this.time + AGAIN })
      sfx('splash')
      return buzz(25)
    }
    me.k++
    me.went = this.time
    sfx(`note${me.k % 4}`)
    if (me.k < this.way.length - 1) return
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    this.pop('Across!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.3, () => {
      this.hold = false
      this.round++
      this.next()
    })
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], hole = me.hole && this.time - me.hole.t < AGAIN ? me.hole : null, a = this.angle(pl), showing = this.live && (this.time < me.look || this.hold)
      for (let i = 0; i < COLS * ROWS; i++) {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), k = this.way.indexOf(i), done = k >= 0 && k <= me.k
        this.facing(ctx, q.x, q.y, pl, () => {
          const w = CELL - 4, lit = showing && k >= 0 && !done
          if (hole?.i === i) {
            box(ctx, -w / 2, -w / 2, w, w, '#2F7FC4', { stroke: C.ink, line: 3, r: 9 })
            for (const d of [0, 0.5]) { const u = ((this.time - hole.t) * 1.4 + d) % 1; ctx.beginPath(); ctx.ellipse(0, 5, 6 + u * 13, 3 + u * 8, 0, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,255,255,${1 - u})`; ctx.stroke() }
            for (const [x, y, t] of [[-16, -15, 0.3], [15, -13, 1.2], [-14, 15, 2], [16, 14, 0.8]]) { ctx.save(); ctx.translate(x, y + Math.sin(this.time * 4 + t) * 1.5); ctx.rotate(t); box(ctx, -6, -5, 12, 10, '#DFF4FF', { stroke: C.ink, line: 2, r: 2 }); ctx.restore() }
            return
          }
          // Lit tiles come up one after the other, like the way itself.
          const glow = lit ? 0.75 + 0.25 * Math.sin(this.time * 7 - k * 0.6) : 1
          box(ctx, -w / 2, -w / 2, w, w, '#DFF4FF', { stroke: C.ink, line: 3, r: 9 })
          if (lit || done) { ctx.globalAlpha = glow; box(ctx, -w / 2 + 1.5, -w / 2 + 1.5, w - 3, w - 3, done ? PLAYER_COLOR[pl] : C.yellow, { r: 8 }); ctx.globalAlpha = 1 }
          seg(ctx, -14, -5, -5, -14, 'rgba(255,255,255,0.9)', 3.5)
          seg(ctx, -14, 3, -11, 0, 'rgba(255,255,255,0.9)', 3)
          // Hairline cracks, different on every tile.
          if (i % 3 !== 1) { const s = i % 2 ? 1 : -1; seg(ctx, s * 18, 6, s * 9, 9, 'rgba(70,130,180,0.4)', 2); seg(ctx, s * 9, 9, s * 5, 17, 'rgba(70,130,180,0.4)', 2) }
        })
      }
      const q = this.at(this.way[Math.max(0, me.k)]), o = this.at(this.way[Math.max(0, me.k - 1)]), u = Math.min(1, (this.time - (me.went ?? -9)) / 0.14), b = this.sp(o.x + (q.x - o.x) * u, o.y + (q.y - o.y) * u, pl)
      if (me.k >= 0) blob(ctx, b.x, b.y, 15, PLAYER_COLOR[pl], { angle: a + Math.sin(u * Math.PI) * 0.25 })
      if (hole) { const h = this.at(hole.i), p = this.sp(h.x, h.y - 3 + Math.sin(this.time * 9) * 3, pl); blob(ctx, p.x, p.y, 12, PLAYER_COLOR[pl], { angle: a, mood: 'sad' }) }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · ${showing ? 'look!' : 'go!'}`, t.x, t.y, 17, { angle: a })
    }
  }
}
