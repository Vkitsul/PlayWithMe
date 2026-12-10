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
      box(ctx, c.x - k * 2 - 6, c.y - k * 2 - 6, k * 4 + 12, k * 4 + 12, C.ink, { r: 12 })
      for (let i = 0; i < 16; i++) {
        const p = this.sp(this.at(i).x, this.at(i).y, pl), v = g[i], given = this.puzzle[i] > 0
        const clash = v && !fits(g.map((x, j) => (j === i ? 0 : x)), i, v)
        box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, given ? '#E8DFC8' : clash ? '#FFC2C8' : '#FFFDF7', { r: 6 })
        if (v) label(ctx, String(v), p.x, p.y, k * 0.5, { angle: a, fill: given ? C.ink : PLAYER_COLOR[pl], outline: null })
      }
      // Thicker lines between the 2 by 2 boxes.
      box(ctx, c.x - 2, c.y - k * 2, 4, k * 4, C.ink)
      box(ctx, c.x - k * 2, c.y - 2, k * 4, 4, C.ink)
    }
    this.drawScore(ctx, this.score, 34, 22, this.W - 46)
  }
}
