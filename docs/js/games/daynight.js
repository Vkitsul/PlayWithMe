// Day and Night: fill the board with suns and moons. All suns hang together side by side, all moons too, and no four squares in a block are
// the same. The same boards for both; first through two.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'
import { N, next } from './fishtanks.js'

export const BOARDS = 2
const CELL = 46, MID = 192, ALL = [...Array(N * N).keys()]

/** Boards with a single answer: 0 night, 1 day, a dot for an empty square. Finding one takes a while, so they come ready made. */
export const READY = [
  '0.1....0...1...0......11..1.011.....', '1.0.0.1..1...0.......0....0.1.10....', '0........1...1.0...01.1.1..1..1..0..',
  '0....0.0.0.....0.00..0..0.0.......0.', '0...100...1..0....0..0..0...10......', '0.0...0..0........0..001.00...1.....',
  '0.1...0..1.1.11......0...00...0.....', '01...1....0...1.011....1...0....1...', '0......0.1.1.10.....0......1.00.0...',
  '.1..00..1.1.....01..00.1........1...', '1.0..0..1.....11...1....0..0......00', '.....1...11..1....010.1..1.0..1.....',
  '0....0.0.01..0........01..00.....1..', '1.....00...1...0....1....11.0....0.1', '00.......0.1...101.0..111...........',
  '0....1..0..0.1.0...1.0.....0.0..0...', '1..0.0.1.0.....0....0...01......0..0', '1.......0...1.00.0.......0.0.01.0...',
  '0...01.0...1.0......0...1.1.0.....1.', '.....0..10....0..0....0..0..1.0.0..0', '1....1.1.01.1......0.11.10..........',
  '..0......0....1.1....1..0..1.01...11', '..0.01......0.1.0..1.0.......00..0..', '0..0.1..111.1......01.1...1.........',
  '..1..0...1...0...1.111...0.....1.1..', '0....0.11.111......0.....0.1......1.', '.....1.01.....10.0....00..0....1...0',
  '.....0..11...1.0.1.11.1.1..0........', '...0.1010.1.0.........1...1...0...1.', '1...00.11..0......0..1...1.1..0.....',
  '....000...11.00.....1.......1...0..1', '1.1..0.1.0......000...1....0.....0..', '1.0.0.10.1...0...0..00.1............',
  '000.1....1..1.1.....00......0.1.....', '0......1.1..10..1..1..1...11..1.....', '0.1..1...1.100.......1.0.11.........',
  '.1.0....1...1..0...0.0....0.00.....1', '1.....1..1....1.1..1..10...11.....0.', '0.0....1....0110...0..0.....1......1',
  '11.......1.....10....0...0..0.0...01', '0..1..1.110.1.0.....0.1......1......', '...0.0..1.0.0..0...0.10.1..0........',
  '.....1..0....1..11..1..1..1.0.1....0', '1....1...11..01.0..0..01.0..........', '.....0....1.011.....10..01....0..1..',
  '0....1.111..1...0..11.0............1', '0....1.0.01...1...11..0........11...', '0....011...0...1...0...0..1.1......1',
]

/** One of the ready boards, turned, mirrored, and with day and night changed over; -1 is empty. */
export function makeSky(random = Math.random) {
  let b = [...READY[Math.floor(random() * READY.length)]].map(c => (c === '.' ? -1 : Number(c)))
  for (let k = Math.floor(random() * 4); k > 0; k--) b = ALL.map(i => b[(i % N) * N + N - 1 - Math.floor(i / N)])
  if (random() < 0.5) b = ALL.map(i => b[i - (i % N) + N - 1 - (i % N)])
  return random() < 0.5 ? b : b.map(v => (v < 0 ? v : 1 - v))
}

/** The squares of every block of four that is all the same. */
export const blocks = b => new Set(ALL.filter(i => i % N < N - 1 && i < N * (N - 1)).map(i => [i, i + 1, i + N, i + N + 1]).filter(q => b[q[0]] >= 0 && q.every(i => b[i] === b[q[0]])).flat())

export function joined(b, v) {
  const all = ALL.filter(i => b[i] === v), list = all.slice(0, 1)
  for (const a of list) for (const i of next(a)) if (b[i] === v && !list.includes(i)) list.push(i)
  return all.length > 0 && list.length === all.length
}

export const solved = b => !b.includes(-1) && !blocks(b).size && joined(b, 0) && joined(b, 1)

export class DayNight extends Scene {
  get hint() { return 'Tap: sun, moon, empty · all suns joined, all moons joined · never a block of four the same · first through two' }

  build() {
    this.all = Array.from({ length: BOARDS }, () => makeSky())
    this.p = PLAYERS.map(() => ({ k: 0, b: [...this.all[0]] }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  cell(i) { return { x: this.W / 2 + ((i % N) - 2.5) * CELL, y: MID + (Math.floor(i / N) - 2.5) * CELL } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.find(k => Math.abs(this.cell(k).x - l.x) < CELL / 2 && Math.abs(this.cell(k).y - l.y) < CELL / 2)
    if (!this.live || this.over || i === undefined) return
    if (this.all[me.k][i] >= 0) return buzz(12)
    me.b[i] = { '-1': 1, 1: 0, 0: -1 }[me.b[i]]
    sfx(me.b[i] < 0 ? 'tick' : 'tap')
    buzz(5)
    if (me.b.includes(-1)) return
    if (!solved(me.b)) return this.pop(blocks(me.b).size ? 'A block of four!' : 'Not all joined yet', { players: [pl], size: 24, color: C.white, hold: 0.5 })
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    me.k++
    me.b = [...this.all[me.k]]
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    const side = N * CELL
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), wrong = blocks(me.b), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 28, pl)
      box(ctx, m.x - side / 2 - 5, m.y - side / 2 - 5, side + 10, side + 10, '#7A5236', { stroke: C.ink, line: 5, r: 10 })
      for (const i of ALL) {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl), v = this.live || this.over ? me.b[i] : -1
        box(ctx, p.x - CELL / 2 + 1.5, p.y - CELL / 2 + 1.5, CELL - 3, CELL - 3, wrong.has(i) ? '#FF9DA6' : ['#F1E4C8', '#4A558F', '#A9DBF7'][v + 1], { stroke: C.ink, line: 2.5, r: 7 })
        if (v === 1) disc(ctx, p.x, p.y, 13, C.yellow, 3.5)
        if (v === 0) { disc(ctx, p.x, p.y, 13, '#E9ECFA', 3.5, false); circle(ctx, p.x + 4, p.y - 3, 3); ctx.fillStyle = '#B9C0DE'; ctx.fill(); circle(ctx, p.x - 5, p.y + 4, 2.2); ctx.fill() }
        // The ones that were there from the start stay.
        if (v >= 0 && this.all[me.k][i] >= 0) { const s = this.sp(q.x + 16, q.y - 16, pl); disc(ctx, s.x, s.y, 3, C.ink, 0, false) }
      }
      label(ctx, `Board ${me.k + 1} of ${BOARDS} · ${me.b.filter(v => v < 0).length} to go · them board ${this.p[1 - pl].k + 1}`, t.x, t.y, 15, { angle: a })
    }
  }
}
