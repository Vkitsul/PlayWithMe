// Clear View: a number says how many squares can be seen from there, left, right, up and down and its own one too, as far as the next hedge.
// Plant the hedges: never two side by side, and all the open squares hang together. The same gardens for both; first through two.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { joined } from './daynight.js'
import { N, next } from './fishtanks.js'

export const BOARDS = 2
const CELL = 46, MID = 192, ALL = [...Array(N * N).keys()]

/** Gardens with a single answer: the numbers (a is ten, b eleven), a dot for an empty square. Finding one takes a while, so they come ready made. */
export const READY = [
  '...4...a....2.......4........3....5.', '....8.......384.46.............7....', '..2..5.........7.5.....8......3.....',
  '...........6...66.3......7...4......', '..........5....4.3........a.....5.4.', '......2.3........3....4...7...2...5.',
  '.....5....2.........8........53.4...', '.......7...75....4....6.........6a..', '....7...2..2...7.............76.....',
  '...8......7.2.........3.7......4....', '..6.....6........6.......4.....6..4.', '4..........5.6.....5........7.....5.',
  '..2.3.....5....8...............2.7.3', '....34....6.........5......6..4...3.', '....626.....5........7...4....5.....',
  '....2.6.......5....6...6....5.......', '.......3.4...6....4....6....4...4...', '.5.........6...6......5......343....',
  '.....569............7.....2.......5.', '........58.4...........33.....6.....', '....43......3.3........6.4.....4....',
  '...4..7...a....4..3.....8.....4....3', '5...............7.8...b....5.4......', '......2......5..2..5........4..6....',
  '3........4...........5...4....46....', '.2..8.....b............35...a....8..', '.......4....3..5...........2....7..7',
  '........4..4.........5....3...7....6', '....2..67..2.......5..........5.....', '.....7.2...............3..9.9..4....',
  '3....2.................6....5...6.4.', '..5.....a..a.4..............6..2....', '........5.5.63...34.................',
  '...2......96..........7..6......7...', '...5......36.5....89............3...', '.3.3.3...........6....9.......3...7.',
  '...7..3..6...5.........9....6..5....', '..2....6.........3...........73.65..', '...3.4.....5......5....5..4.........',
  '..6.......7..6..........2......2...3', '5.4..4.............6.......5.......4', '...6..3..............3.2.....3.9....',
  '..5.....5............6.5........37..', '.............97.5......23.......5...', '.65.6.....3.5........6............4.',
  '....6.....b...7........7.6..7....5..', '..8..........9.......7.7....5...2...', '.........4..3.........56.......86...',
]

/** One of the ready gardens, turned and mirrored: the number in every square, or 0. */
export function makeGarden(random = Math.random) {
  let b = [...READY[Math.floor(random() * READY.length)]].map(c => parseInt(c.replace('.', '0'), 16))
  for (let k = Math.floor(random() * 4); k > 0; k--) b = ALL.map(i => b[(i % N) * N + N - 1 - Math.floor(i / N)])
  return random() < 0.5 ? b : ALL.map(i => b[i - (i % N) + N - 1 - (i % N)])
}

/** How many squares can be seen from i. */
export function view(hedge, i) {
  let n = 1
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let c = (i % N) + dc, r = Math.floor(i / N) + dr; c >= 0 && c < N && r >= 0 && r < N && !hedge[r * N + c]; c += dc, r += dr) n++
  return n
}

/** The hedges that stand side by side. */
export const pairs = hedge => new Set(ALL.filter(i => hedge[i] && next(i).some(j => hedge[j])))

export const solved = (nums, hedge) => !pairs(hedge).size && joined(hedge.map(h => (h ? -1 : 0)), 0) && ALL.every(i => !nums[i] || (!hedge[i] && view(hedge, i) === nums[i]))

export class ClearView extends Scene {
  get hint() { return 'A number: squares you see from there in four directions, its own included · plant hedges, never side by side · first through two' }

  build() {
    this.all = Array.from({ length: BOARDS }, () => makeGarden())
    this.p = PLAYERS.map(() => this.fresh(0))
  }

  fresh(k) { return { k, hedge: Array(N * N).fill(false), dots: new Set() } }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  cell(i) { return { x: this.W / 2 + ((i % N) - 2.5) * CELL, y: MID + (Math.floor(i / N) - 2.5) * CELL } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.find(k => Math.abs(this.cell(k).x - l.x) < CELL / 2 && Math.abs(this.cell(k).y - l.y) < CELL / 2)
    if (!this.live || this.over || i === undefined) return
    if (this.all[me.k][i]) return buzz(12)
    // A hedge, then a dot for open ground, then empty again.
    if (me.hedge[i]) { me.hedge[i] = false; me.dots.add(i) } else if (!me.dots.delete(i)) me.hedge[i] = true
    sfx(me.hedge[i] ? 'tap' : 'tick')
    buzz(5)
    if (!solved(this.all[me.k], me.hedge)) return
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    this.p[pl] = this.fresh(me.k + 1)
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    const side = N * CELL
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), bad = pairs(me.hedge), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 28, pl), nums = this.all[me.k]
      box(ctx, m.x - side / 2 - 5, m.y - side / 2 - 5, side + 10, side + 10, '#7A5236', { stroke: C.ink, line: 5, r: 10 })
      for (const i of ALL) {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl), n = this.live || this.over ? nums[i] : 0, see = n ? view(me.hedge, i) : 0
        box(ctx, p.x - CELL / 2 + 1.5, p.y - CELL / 2 + 1.5, CELL - 3, CELL - 3, me.hedge[i] ? (bad.has(i) ? '#FF8A96' : '#3F8F4E') : '#FFF3D6', { stroke: C.ink, line: 2.5, r: 7 })
        if (me.hedge[i]) for (const [dx, dy] of [[-9, -8], [9, -6], [0, 8]]) disc(ctx, p.x + dx, p.y + dy, 8, bad.has(i) ? '#FFB3BB' : '#62B268', 2, false)
        // White while too much is in sight, green when it is right, red when too little is left.
        if (n) label(ctx, `${n}`, p.x, p.y, 25, { angle: a, fill: see === n ? '#8FE0A8' : see < n ? '#FF7A85' : C.white })
        else if (me.dots.has(i)) disc(ctx, p.x, p.y, 4, '#B09A78', 0, false)
      }
      label(ctx, `Garden ${me.k + 1} of ${BOARDS} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: a })
    }
  }
}
