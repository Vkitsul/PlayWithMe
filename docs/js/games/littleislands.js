// Little Islands: every number is an island of that many squares. Paint the sea between them: all the sea hangs together, islands never touch
// side by side, and no four squares of sea make a block. The same boards for both; first through two.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { blocks, joined } from './daynight.js'
import { N, next } from './fishtanks.js'

export const BOARDS = 2
const CELL = 46, MID = 192, ALL = [...Array(N * N).keys()]

/** Boards with a single answer: the numbers, a dot for an empty square. Finding one takes a while, so they come ready made. */
export const READY = [
  '..4...2.......3........1..3.......1.', '.......5...2....1.3..4.......1......', '2..1.2..............4...3...1...2...',
  '....1.4.2........5........1...1...2.', '2........2........2.........5.4.....', '..5..2.........1......1......1...4..',
  '1..4.2............2....1...4...1....', '3.............3.5....2........2....1', '2..2.2.........4...............5...1',
  '..3........1.1........4.1....2...2..', '.....1.1......5.......1.2.......3...', '.1..2...1.......5.4.1...............',
  '....3.2........5......1......1..4...', '....1........2.5..3.............2...', '...2.1.1......5...2..........2...2..',
  '...2..2....3........5.1.......1...1.', '....1...4.......2.......4.5........1', '..1......4..2.......2.........4....2',
  '.2..2...1...1.......4............3.1', '......3.1..........2..5......1...1..', '.5.1.......3........5........21..1..',
  '3.........1........4........4....3..', '.........2....5........5......4....1', '.......1..4...2...1.......4..4......',
  '5....1.......3.......3..........1.1.', '3..1.......1..2........1....5.......', '3...2...1......3.2.......1........4.',
  '.4..4.......1.......4..13...........', '....1..1........5.3..............1.2', '..1..24........3.1.........4.1......',
  '.5.........2......3..1....4.......4.', '......4.......5....1......4.......2.', '....3.4............2.............2.2',
  '.4...4...........3.......5.........1', '....1.1........3....2...3....5......', '..4..3......1.......5....1.......3..',
  '.2......1..22...............5..2...1', '..3..3......1.......4......1...2...2', '.2...........2...5..3...2....1..2...',
  '........4..5.1......2.........2..5..', '3.1.2...........3..1.............5..', '.........4.2.........1.14.5.........',
  '....4..2........3........1.3.......1', '2............1.4.11.......4..4......', '.....1.............5.5..1.......2...',
  '.3...2.........2...2..1...5...1.....', '5..........2.4.......3.1......2....1', '.........5....2.1........1....1..3..',
]

/** One of the ready boards, turned and mirrored: the number in every square, or 0. */
export function makeSea(random = Math.random) {
  let b = [...READY[Math.floor(random() * READY.length)]].map(c => Number(c.replace('.', '0')))
  for (let k = Math.floor(random() * 4); k > 0; k--) b = ALL.map(i => b[(i % N) * N + N - 1 - Math.floor(i / N)])
  return random() < 0.5 ? b : ALL.map(i => b[i - (i % N) + N - 1 - (i % N)])
}

/** The blocks of four that are all sea; `sea` is true for every painted square. */
export const pools = sea => blocks(sea.map(v => (v ? 0 : -1)))

/** Is every island as big as its one number, and the sea in one piece and without blocks? */
export function solved(nums, sea) {
  const left = new Set(ALL.filter(i => !sea[i]))
  for (const i of left) {
    const list = [i]
    for (const a of list) for (const j of next(a)) if (!sea[j] && !list.includes(j)) list.push(j)
    list.forEach(j => left.delete(j))
    const given = list.filter(j => nums[j])
    if (given.length !== 1 || nums[given[0]] !== list.length) return false
  }
  return !pools(sea).size && joined(sea.map(v => (v ? 0 : -1)), 0)
}

export class LittleIslands extends Scene {
  get hint() { return 'A number is an island of that size · paint the sea round them: all in one piece, never a block of four · first through two' }

  build() {
    this.all = Array.from({ length: BOARDS }, () => makeSea())
    this.p = PLAYERS.map(() => this.fresh(0))
  }

  fresh(k) { return { k, sea: Array(N * N).fill(false), dots: new Set() } }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  cell(i) { return { x: this.W / 2 + ((i % N) - 2.5) * CELL, y: MID + (Math.floor(i / N) - 2.5) * CELL } }
  /** The squares of sea a board needs. */
  need(k) { return N * N - this.all[k].reduce((s, v) => s + v, 0) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.find(k => Math.abs(this.cell(k).x - l.x) < CELL / 2 && Math.abs(this.cell(k).y - l.y) < CELL / 2)
    if (!this.live || this.over || i === undefined) return
    if (this.all[me.k][i]) return buzz(12)
    // Sea, then a dot for land, then empty again.
    if (me.sea[i]) { me.sea[i] = false; me.dots.add(i) } else if (!me.dots.delete(i)) me.sea[i] = true
    sfx(me.sea[i] ? 'splash' : 'tick')
    buzz(5)
    if (!solved(this.all[me.k], me.sea)) return
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    this.p[pl] = this.fresh(me.k + 1)
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    const side = N * CELL
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), wrong = pools(me.sea), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 28, pl)
      box(ctx, m.x - side / 2 - 5, m.y - side / 2 - 5, side + 10, side + 10, '#7A5236', { stroke: C.ink, line: 5, r: 10 })
      const waves = []
      for (const i of ALL) {
        const q = this.cell(i), p = this.sp(q.x, q.y, pl), n = this.live || this.over ? this.all[me.k][i] : 0
        box(ctx, p.x - CELL / 2 + 1.5, p.y - CELL / 2 + 1.5, CELL - 3, CELL - 3, wrong.has(i) ? '#FF8A96' : me.sea[i] ? '#3D8FD9' : '#FFF3D6', { stroke: me.sea[i] ? null : 'rgba(122,82,54,0.55)', line: 2, r: 7 })
        if (me.sea[i]) {
          // Neighbouring water runs together, and small waves cross it.
          const col = wrong.has(i) ? '#FF8A96' : '#3D8FD9'
          for (const j of [i + 1, i + N]) if (me.sea[j] && (j === i + N || j % N)) { const o = this.cell(j), z = this.sp(o.x, o.y, pl); box(ctx, Math.min(p.x, z.x) - (j === i + N ? CELL / 2 - 5 : 0), Math.min(p.y, z.y) - (j === i + N ? 0 : CELL / 2 - 5), j === i + N ? CELL - 10 : CELL, j === i + N ? CELL : CELL - 10, col) }
          waves.push([p.x, p.y, i])
        } else if (n || me.dots.has(i)) {
          // Land: a sandy shore round a green top; a small palm where only a dot was put.
          disc(ctx, p.x, p.y, 20, '#F2CF86', 2.5, false)
          disc(ctx, p.x, p.y, 15.5, '#8FD06A', 0, false)
          if (!n) this.facing(ctx, q.x, q.y, pl, () => { seg(ctx, 0, 8, 3, -5, C.ink, 6); seg(ctx, 0, 8, 3, -5, '#A5693B', 3); for (const t of [-2.7, -2.1, -1.1, -0.4]) { const w = t + Math.sin(this.time * 2 + i) * 0.07; seg(ctx, 3, -6, 3 + Math.cos(w) * 11, -6 + Math.sin(w) * 8, '#2F8A3E', 4.5) } })
        }
        if (n) label(ctx, `${n}`, p.x, p.y, 26, { angle: a })
      }
      ctx.lineCap = 'round'
      for (const [x, y, i] of waves) for (const s of [-8, 7]) { const w = Math.sin(this.time * 1.8 + i + s) * 4; ctx.beginPath(); ctx.moveTo(x - 9 + w, y + s); ctx.quadraticCurveTo(x - 4 + w, y + s - 5, x + w, y + s); ctx.quadraticCurveTo(x + 4 + w, y + s + 5, x + 9 + w, y + s); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke() }
      label(ctx, `Board ${me.k + 1} of ${BOARDS} · sea ${me.sea.filter(Boolean).length} of ${this.need(me.k)} · them board ${this.p[1 - pl].k + 1}`, t.x, t.y, 15, { angle: a })
    }
  }
}
