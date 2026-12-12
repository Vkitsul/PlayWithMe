// Camp Race: the puzzle of Camp Out (games/campout.js) for two. A tent beside every tree, no tents that touch, and the numbers
// count the tents in each row and column. The same camp for both; first to pitch them all wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { N, check, makeCamp, solved } from './campout.js'

const CELL = 41, MID = 196

export class CampRace extends Scene {
  get hint() { return 'A tent beside every tree, none may touch · the numbers count tents · tap again for grass · first to finish' }

  build() {
    this.camp = makeCamp()
    this.p = PLAYERS.map(() => ({ tents: new Set(), grass: new Set() }))
  }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  cell(i) { return { x: this.W / 2 + 14 + ((i % N) - 3) * CELL, y: MID + (3 - Math.floor(i / N)) * CELL } }

  touchDown(id, x, y, pl) {
    const { tents, grass } = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const i = [...Array(N * N).keys()].find(k => Math.abs(this.cell(k).x - l.x) < CELL / 2 && Math.abs(this.cell(k).y - l.y) < CELL / 2)
    if (i === undefined || this.camp.trees.has(i)) return
    if (tents.delete(i)) grass.add(i)
    else if (!grass.delete(i)) tents.add(i)
    sfx(tents.has(i) ? 'tap' : 'tick')
    buzz(5)
    if (!solved(this.camp, tents)) return
    sfx('cheer')
    this.finish(pl)
  }

  draw(ctx) {
    const on = this.live || this.over, tint = (have, want) => (have === want ? '#8FE0A8' : have > want ? '#FF7A85' : C.white)
    for (const pl of PLAYERS) {
      const { tents, grass } = this.p[pl], a = this.angle(pl), { rows, cols, touching } = check(this.camp, tents), put = (text, x, y, size, o) => { const p = this.sp(x, y, pl); label(ctx, text, p.x, p.y, size, { angle: a, ...o }) }
      for (let i = 0; i < N * N; i++) {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - CELL / 2 + 1.5, p.y - CELL / 2 + 1.5, CELL - 3, CELL - 3, touching.has(i) ? '#FFB3A7' : grass.has(i) ? '#7CC45C' : '#EDF5D6', { stroke: C.ink, line: 2.5, r: 7 })
        if (on && this.camp.trees.has(i)) put('🌳', q.x, q.y, 25, { outline: null })
        else if (tents.has(i)) put('⛺', q.x, q.y, 24, { outline: null })
      }
      if (on) for (let k = 0; k < N; k++) {
        put(`${this.camp.rows[k]}`, this.cell(k * N).x - 34, this.cell(k * N).y, 20, { fill: tint(rows[k], this.camp.rows[k]) })
        put(`${this.camp.cols[k]}`, this.cell(k).x, this.cell(k).y + 35, 20, { fill: tint(cols[k], this.camp.cols[k]) })
      }
      put(`${tents.size} of ${this.camp.trees.size} tents · them ${this.p[1 - pl].tents.size}`, this.W / 2, 28, 17)
    }
  }
}
