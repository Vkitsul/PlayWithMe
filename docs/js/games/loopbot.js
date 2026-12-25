// Loop Bot: give your robot three arrows and it walks them over and over until it stands on the star. Rocks and the edge
// only hold it up: it stays put and goes on with the next arrow. A program that never gets there costs you the time it
// ran. First right program takes the round; first to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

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
        box(ctx, p.x - CELL / 2 + 1, p.y - CELL / 2 + 1, CELL - 2, CELL - 2, (i + Math.floor(i / N)) % 2 ? '#C9D3EA' : '#DCE4F6', { r: 6 })
        for (const [u, v] of [[-1, -1], [1, 1]]) disc(ctx, p.x + u * 15, p.y + v * 15, 1.8, 'rgba(60,70,110,0.35)', 0, false)
        if (rock) {
          // A wooden crate, planked and braced.
          box(ctx, p.x - 18, p.y - 13, 36, 34, 'rgba(36,33,59,0.35)', { r: 6 })
          box(ctx, p.x - 18, p.y - 18, 36, 36, '#C98A4B', { stroke: C.ink, line: 3.5, r: 5 })
          seg(ctx, p.x - 12, p.y - 12, p.x + 12, p.y + 12, '#8A5230', 5)
          box(ctx, p.x - 13, p.y - 13, 26, 26, 'rgba(0,0,0,0)', { stroke: '#8A5230', line: 3, r: 2 })
        }
        if (i === this.q.star) { disc(ctx, p.x, p.y, 18 + Math.sin(this.time * 5) * 2, 'rgba(255,214,74,0.5)', 0, false); label(ctx, '★', p.x, p.y, 32, { angle: a + Math.sin(this.time * 2) * 0.15, fill: C.yellow }) }
      }
      const path = me.path ?? [this.q.start], i = Math.floor(step), f = step - i, from = this.cell(path[i]), to = this.cell(path[Math.min(path.length - 1, i + 1)])
      const moving = me.path && step < path.length - 1, bump = moving && path[i] === path[i + 1], [dx, dy] = moving ? DIRS[me.program[i % SLOTS]] : [0, 0], jolt = bump ? Math.sin(f * Math.PI) * 6 : 0
      // The tracks it has left so far.
      if (me.path) for (let k = 0; k < i; k++) { const u = this.cell(path[k]), v = this.cell(path[k + 1]), p = this.sp(u.x, u.y, pl), q = this.sp(v.x, v.y, pl); seg(ctx, p.x, p.y, q.x, q.y, `${PLAYER_COLOR[pl]}77`, 6) }
      this.facing(ctx, from.x + (to.x - from.x) * f + dx * jolt, from.y + (to.y - from.y) * f + dy * jolt, pl, () => {
        const lamp = bump ? '#FF5A6B' : moving ? '#6CCB5F' : C.yellow
        disc(ctx, 2, 8, 17, 'rgba(36,33,59,0.3)', 0, false)
        for (const e of [-1, 1]) { box(ctx, e * 15 - 4.5, -9, 9, 24, C.ink, { r: 4 }); for (let k = 0; k < 3; k++) seg(ctx, e * 15 - 2.5, -4 + ((k * 7 + this.time * (moving ? 40 : 0)) % 20), e * 15 + 2.5, -4 + ((k * 7 + this.time * (moving ? 40 : 0)) % 20), '#8A93A8', 2) }
        seg(ctx, 0, -13, 0, -23, C.ink, 3.5)
        disc(ctx, 0, -24, 4, lamp, 2.5, false)
        box(ctx, -14, -15, 28, 31, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 8 })
        box(ctx, -10.5, -10, 21, 14, '#1D1A33', { stroke: C.ink, line: 2, r: 5 })
        for (const e of [-1, 1]) disc(ctx, e * 4.5 + dx * 2, -3 - dy * 2, bump ? 1.6 : 2.8, '#9BF3FF', 0, false)
        for (const x of [-5, 0, 5]) seg(ctx, x, 9, x, 11, 'rgba(255,255,255,0.7)', 2.5)
      })
      // The three steps on one tape that runs round again.
      const tape = this.sp(this.W / 2, 126, pl)
      box(ctx, tape.x - 88, tape.y - 25, 176, 50, '#3B3654', { stroke: C.ink, line: 3.5, r: 14 })
      for (let k = 0; k < SLOTS; k++) {
        const p = this.sp(this.W / 2 + (k - 1) * 54, 126, pl), on = me.path && i % SLOTS === k && step < path.length - 1
        box(ctx, p.x - 23, p.y - 19, 46, 38, on ? C.yellow : me.program[k] !== undefined ? PLAYER_COLOR[pl] : 'rgba(255,255,255,0.28)', { stroke: C.ink, line: 3, r: 8 })
        if (me.program[k] !== undefined) label(ctx, ARROWS[me.program[k]], p.x, p.y, 24, { angle: a })
      }
      for (let k = 0; k < 4; k++) this.button(ctx, ARROWS[k], this.pad(k), pl, me.path ? '#D8D8E0' : C.yellow, 62)
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 16, { angle: a })
    }
  }
}
