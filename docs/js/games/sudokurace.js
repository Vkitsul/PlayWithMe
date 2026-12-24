// Sudoku Race: the same 4 by 4 sudoku on both sides. Tap a square to cycle 1, 2, 3, 4 and blank; each row, column
// and box needs 1 to 4 once. Solve it first for the point; first to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { makePuzzle, fits } from '../rules/sudoku4.js'

export const GOAL = 3

export class SudokuRace extends Scene {
  get hint() { return 'Tap a square to cycle 1 to 4 · each row, column and box holds 1 to 4 once' }

  build() {
    this.score = [0, 0]
    this.cell = Math.min((this.W - 60) / 4, (this.H - 150) / 4, 80)
    this.deal()
  }

  deal() {
    const { solved, puzzle } = makePuzzle()
    this.solved = solved
    this.tapped = [null, null]
    this.puzzle = puzzle
    this.grids = PLAYERS.map(() => [...puzzle])
  }

  /** Local center of square i on a player's side, row 0 nearest the middle. */
  at(i) { return { x: this.W / 2 + ((i % 4) - 1.5) * this.cell, y: this.H * 0.56 + (1.5 - Math.floor(i / 4)) * this.cell } }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), k = this.cell
    for (let i = 0; i < 16; i++) {
      const p = this.at(i)
      if (Math.abs(l.x - p.x) > k / 2 || Math.abs(l.y - p.y) > k / 2 || this.puzzle[i]) continue
      const g = this.grids[pl]
      g[i] = (g[i] + 1) % 5
      this.tapped[pl] = { i, t: this.time }
      sfx('tick')
      buzz(4)
      if (g.every((v, j) => v === this.solved[j])) this.point(pl)
      return
    }
  }

  point(pl) {
    this.score[pl]++
    sfx('cheer')
    this.pop('Solved!', { players: PLAYERS, size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) {
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      return this.finish(pl)
    }
    this.deal()
  }

  draw(ctx) {
    const k = this.cell
    for (const pl of PLAYERS) {
      const g = this.grids[pl], a = this.angle(pl)
      const c = this.sp(this.W / 2, this.H * 0.56, pl)
      box(ctx, c.x - k * 2 - 15, c.y - k * 2 - 9, k * 4 + 30, k * 4 + 30, 'rgba(10,8,40,0.45)', { r: 20 })
      box(ctx, c.x - k * 2 - 15, c.y - k * 2 - 15, k * 4 + 30, k * 4 + 30, '#C98A4B', { stroke: C.ink, line: 4.5, r: 20 })
      box(ctx, c.x - k * 2 - 5, c.y - k * 2 - 5, k * 4 + 10, k * 4 + 10, '#5C3820', { stroke: C.ink, line: 3, r: 11 })
      for (let i = 0; i < 16; i++) {
        const p = this.sp(this.at(i).x, this.at(i).y, pl), v = g[i], given = this.puzzle[i] > 0
        const clash = v && !fits(g.map((x, j) => (j === i ? 0 : x)), i, v)
        // Every box of four has its own tint; a set number stands up as a wooden block.
        const tint = (Math.floor(i / 8) + Math.floor((i % 4) / 2)) % 2, hit = this.tapped[pl], age = hit?.i === i ? this.time - hit.t : 9, big = 1 + Math.sin(age * 20) * Math.exp(-age * 9) * 0.4
        box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, given ? '#A5693B' : clash ? '#FFC2C8' : tint ? '#FFF6DF' : '#E6F1FF', { r: 8 })
        if (given) { box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 9, '#F2CF94', { stroke: 'rgba(60,30,14,0.6)', line: 2, r: 8 }); box(ctx, p.x - k / 2 + 8, p.y - k / 2 + 5, k - 16, 4, 'rgba(255,255,255,0.5)', { r: 2 }) }
        if (v) label(ctx, String(v), p.x, p.y - (given ? 2 : 0), k * 0.52 * big, { angle: a, fill: given ? '#4A2A14' : PLAYER_COLOR[pl], outline: null })
      }
      // Thicker lines between the 2 by 2 boxes.
      box(ctx, c.x - 2.5, c.y - k * 2, 5, k * 4, '#3A2212', { r: 2 })
      box(ctx, c.x - k * 2, c.y - 2.5, k * 4, 5, '#3A2212', { r: 2 })
    }
    this.drawScore(ctx, this.score, 34, 22, this.W - 46)
  }
}
