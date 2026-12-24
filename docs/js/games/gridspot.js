// Grid Spot: a square on the map is called out, like C4: column letter, then row number. Tap it on your own map
// first to score; a wrong tap freezes you for a second. First to ten.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const N = 6, GOAL = 10, FREEZE = 1, COLS = 'ABCDEF'

export const call = (random = Math.random) => ({ c: Math.floor(random() * N), r: Math.floor(random() * N) })
export const name = q => `${COLS[q.c]}${q.r + 1}`

export class GridSpot extends Scene {
  get hint() { return 'Tap the square that is called: the letter is the column, the number the row · first to ten' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.q = call()
    this.k = 44
    this.dug = []
    this.miss = [null, null]
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.k
    // An old treasure map: parchment, a stream and a wood under the squares.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 105 + (k * (N - 1)) / 2, pl, () => {
      const s = (N * k) / 2 + 5
      box(ctx, -s, -s + 6, s * 2, s * 2, 'rgba(36,33,59,0.3)', { r: 10 })
      box(ctx, -s, -s, s * 2, s * 2, '#EBCF95', { stroke: C.ink, line: 4, r: 10 })
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(-s + 2, -s + 2, s * 2 - 4, s * 2 - 4, 8)
      ctx.clip()
      ctx.beginPath()
      ctx.moveTo(-s, -s * 0.45)
      ctx.bezierCurveTo(-s * 0.3, -s * 0.7, -s * 0.1, s * 0.2, s * 0.35, s * 0.1)
      ctx.quadraticCurveTo(s * 0.75, 0, s * 0.8, s)
      ctx.lineWidth = 20
      ctx.strokeStyle = '#9CCBD6'
      ctx.stroke()
      for (const [x, y] of [[-0.75, 0.5], [-0.6, 0.62], [-0.42, 0.48], [-0.66, 0.78], [0.5, -0.7], [0.68, -0.62], [0.58, -0.5]]) { seg(ctx, x * s, y * s, x * s, y * s + 13, '#8A5A34', 4); disc(ctx, x * s, y * s, 9, '#8FB86A', 0, false) }
      for (const [x, y] of [[-0.1, -0.68], [0.05, -0.62], [0.1, 0.65]]) { ctx.beginPath(); ctx.moveTo(x * s - 15, y * s + 11); ctx.lineTo(x * s, y * s - 13); ctx.lineTo(x * s + 15, y * s + 11); ctx.closePath(); ctx.fillStyle = '#C9A06A'; ctx.fill() }
      ctx.restore()
    })
    for (const pl of PLAYERS) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const p = this.cell(c, r, pl)
      box(ctx, p.x - k / 2 + 1, p.y - k / 2 + 1, k - 2, k - 2, (r + c) % 2 ? 'rgba(255,250,228,0.5)' : 'rgba(255,250,228,0.12)', { stroke: 'rgba(110,70,34,0.5)', line: 1.5, r: 4 })
    }
  }

  /** Column c, row r of a player's map, on screen: A1 at their bottom-left. */
  cell(c, r, pl) { return this.sp(this.W / 2 + (c - (N - 1) / 2) * this.k, 105 + r * this.k, pl) }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || this.time - this.frozen[pl] < FREEZE) return
    let hit = null
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const p = this.cell(c, r, pl)
      if (Math.abs(p.x - x) < this.k / 2 && Math.abs(p.y - y) < this.k / 2) hit = { c, r }
    }
    if (!hit) return
    if (hit.c !== this.q.c || hit.r !== this.q.r) {
      this.frozen[pl] = this.time
      this.miss[pl] = hit
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    sfx('pop')
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = { pl }
    this.dug.push({ ...this.q, pl, t: this.time })
    for (const side of PLAYERS) { const p = this.cell(this.q.c, this.q.r, side); this.puff(p.x, p.y, '#C98A4B', 9, 6) }
    this.after(0.7, () => {
      this.wait = null
      let q
      do q = call()
      while (q.c === this.q.c && q.r === this.q.r)
      this.q = q
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE
      for (let c = 0; c < N; c++) {
        const p = this.cell(c, -0.85, pl)
        label(ctx, COLS[c], p.x, p.y, 16, { angle: a })
      }
      for (let r = 0; r < N; r++) {
        const p = this.sp(this.W / 2 - ((N + 1) / 2) * this.k + 8, 105 + r * this.k, pl)
        label(ctx, String(r + 1), p.x, p.y, 16, { angle: a })
      }
      // Every find leaves a flag; the newest digs up a gem that jumps out of its hole.
      for (const d of this.dug) {
        const age = this.time - d.t, fresh = age < 0.7, up = Math.min(1, age / 0.7)
        this.facing(ctx, this.W / 2 + (d.c - (N - 1) / 2) * this.k, 105 + d.r * this.k, pl, () => {
          if (fresh) box(ctx, -this.k / 2, -this.k / 2, this.k, this.k, PLAYER_COLOR[d.pl], { stroke: C.ink, line: 3, r: 6 })
          ctx.beginPath()
          ctx.ellipse(0, 8, 14, 7, 0, 0, Math.PI * 2)
          ctx.fillStyle = '#8A5A34'
          ctx.fill()
          if (fresh) {
            ctx.translate(0, -Math.sin(up * Math.PI) * 26)
            ctx.scale(Math.cos(up * 9), 1)
            ctx.beginPath()
            for (const [x, y] of [[-13, -5], [-7, -13], [7, -13], [13, -5], [0, 12]]) ctx.lineTo(x, y)
            ctx.closePath()
            ctx.lineJoin = 'round'
            ctx.fillStyle = '#6FE3D6'
            ctx.fill()
            ctx.lineWidth = 3.5
            ctx.strokeStyle = C.ink
            ctx.stroke()
            seg(ctx, -11, -5, 11, -5, 'rgba(36,33,59,0.5)', 2)
          } else {
            const w = Math.sin(this.time * 4 + d.c) * 2
            seg(ctx, -5, 8, -5, -15, C.ink, 3.5)
            ctx.beginPath()
            ctx.moveTo(-5, -15)
            ctx.quadraticCurveTo(4, -17 + w, 13, -10 + w)
            ctx.quadraticCurveTo(4, -8 + w, -5, -4)
            ctx.closePath()
            ctx.fillStyle = PLAYER_COLOR[d.pl]
            ctx.fill()
            ctx.lineWidth = 2.5
            ctx.strokeStyle = C.ink
            ctx.stroke()
          }
        })
      }
      if (frozen) { const m = this.miss[pl], p = this.cell(m.c, m.r, pl), s = 11 + Math.sin(this.time * 30); for (const [w, col] of [[9, C.ink], [5, C.red]]) for (const d of [-1, 1]) seg(ctx, p.x - s, p.y - s * d, p.x + s, p.y + s * d, col, w) }
      const t = this.sp(this.W / 2, 400 - 30, pl)
      label(ctx, name(this.q), t.x, t.y, 40, { angle: a, fill: frozen ? '#FFB3BB' : C.yellow })
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, s.x, s.y, 15, { angle: a })
    }
  }
}
