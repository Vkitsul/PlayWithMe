// Grid Spot: a square on the map is called out, like C4: column letter, then row number. Tap it on your own map
// first to score; a wrong tap freezes you for a second. First to ten.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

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
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.k
    for (const pl of PLAYERS) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const p = this.cell(c, r, pl)
      box(ctx, p.x - k / 2 + 1, p.y - k / 2 + 1, k - 2, k - 2, (r + c) % 2 ? '#E9F5D0' : '#D2EBB0', { stroke: 'rgba(36,33,59,0.35)', line: 1.5, r: 4 })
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
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    sfx('pop')
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = { pl }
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
      if (this.wait) {
        const p = this.cell(this.q.c, this.q.r, pl)
        box(ctx, p.x - this.k / 2, p.y - this.k / 2, this.k, this.k, PLAYER_COLOR[this.wait.pl], { stroke: C.ink, line: 3, r: 6 })
      }
      const t = this.sp(this.W / 2, 400 - 30, pl)
      label(ctx, name(this.q), t.x, t.y, 40, { angle: a, fill: frozen ? '#FFB3BB' : C.yellow })
      const s = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, s.x, s.y, 15, { angle: a })
    }
  }
}
