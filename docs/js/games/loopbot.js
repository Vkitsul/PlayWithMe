// Loop Bot: give your robot three arrows and it walks them over and over until it stands on the star. Rocks and the edge
// only hold it up: it stays put and goes on with the next arrow. A program that never gets there costs you the time it
// ran. First right program takes the round; first to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const GOAL = 5, N = 5, SLOTS = 3, MOST = 14, STEP = 0.15, DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]
const CELL = 42, ARROWS = ['↑', '→', '↓', '←']

/** The squares the robot stands on, start first, until it is on the star, goes round in circles or has done MOST steps. */
export function run({ rocks, start, star }, program) {
  const path = [start], seen = new Set()
  let at = start
  for (let k = 0; k < MOST && at !== star; k++) {
    // Back at the first arrow on a square it already started from: it will never do anything new.
    if (k % SLOTS === 0) {
      if (seen.has(at)) break
      seen.add(at)
    }
    const [dx, dy] = DIRS[program[k % SLOTS]], x = (at % N) + dx, y = Math.floor(at / N) + dy
    if (x >= 0 && x < N && y >= 0 && y < N && !rocks.includes(y * N + x)) at = y * N + x
    path.push(at)
  }
  return path
}

/** A board whose star a program of three arrows reaches in five to twelve steps, but hardly any other does. */
export function puzzle(random = Math.random) {
  const pick = n => Math.floor(random() * n)
  for (;;) {
    const cells = [...Array(N * N).keys()].sort(() => random() - 0.5), rocks = cells.slice(0, 5), start = cells[5], program = [pick(4), pick(4), pick(4)]
    const path = run({ rocks, start, star: -1 }, program), k = 5 + pick(8), star = path[k]
    if (star === undefined || path.indexOf(star) !== k) continue
    const p = { rocks, start, star }
    let ways = 0
    for (let c = 0; c < 64; c++) ways += run(p, [c & 3, (c >> 2) & 3, c >> 4]).at(-1) === star
    if (ways <= 4) return p
  }
}

export class LoopBot extends Scene {
  get hint() { return 'Pick three arrows: the robot repeats them until it reaches the star · first to five' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.q = puzzle()
    this.bots = PLAYERS.map(() => ({ program: [], path: null, at: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  pad(k) { return { x: this.W / 2 + (k - 1.5) * 72, y: 66 } }

  cell(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * CELL, y: 270 + (Math.floor(i / N) - (N - 1) / 2) * CELL } }

  touchDown(id, x, y, pl) {
    const me = this.bots[pl], l = this.lp(x, y, pl), k = [0, 1, 2, 3].find(k => Math.abs(this.pad(k).x - l.x) < 36 && Math.abs(this.pad(k).y - l.y) < 30)
    if (!this.live || this.over || this.hold || me.path || k === undefined) return
    me.program.push(k)
    sfx('tap')
    buzz(5)
    if (me.program.length === SLOTS) Object.assign(me, { path: run(this.q, me.program), at: this.time })
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.bots[pl]
      if (!me.path || this.hold || this.time - me.at < me.path.length * STEP) continue
      if (me.path.at(-1) !== this.q.star) {
        Object.assign(me, { program: [], path: null })
        sfx('splat')
        continue
      }
      this.score[pl]++
      this.hold = true
      sfx('cheer')
      buzz(15)
      this.pop('Star!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
      if (this.score[pl] >= GOAL) return this.finish(pl)
      this.after(1.3, () => {
        this.hold = false
        this.next()
      })
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.bots[pl], a = this.angle(pl), step = me.path ? Math.min(me.path.length - 1, (this.time - me.at) / STEP) : 0
      for (let i = 0; i < N * N; i++) {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl), rock = this.q.rocks.includes(i)
        box(ctx, p.x - CELL / 2 + 1, p.y - CELL / 2 + 1, CELL - 2, CELL - 2, rock ? '#6B7385' : (i + Math.floor(i / N)) % 2 ? '#F4E9D8' : '#FFF8EA', { stroke: rock ? C.ink : undefined, line: 3, r: 6 })
        if (i === this.q.star) label(ctx, '★', p.x, p.y, 32, { angle: a, fill: C.yellow })
      }
      const path = me.path ?? [this.q.start], i = Math.floor(step), f = step - i, from = this.cell(path[i]), to = this.cell(path[Math.min(path.length - 1, i + 1)])
      const b = this.sp(from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, pl)
      blob(ctx, b.x, b.y, 15, PLAYER_COLOR[pl], { angle: a })
      for (let k = 0; k < SLOTS; k++) {
        const p = this.sp(this.W / 2 + (k - 1) * 54, 126, pl), on = me.path && i % SLOTS === k && step < path.length - 1
        box(ctx, p.x - 23, p.y - 19, 46, 38, on ? C.yellow : 'rgba(255,255,255,0.75)', { stroke: C.ink, line: 3, r: 8 })
        if (me.program[k] !== undefined) label(ctx, ARROWS[me.program[k]], p.x, p.y, 24, { angle: a })
      }
      for (let k = 0; k < 4; k++) this.button(ctx, ARROWS[k], this.pad(k), pl, me.path ? '#D8D8E0' : C.yellow, 62)
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 16, { angle: a })
    }
  }
}
