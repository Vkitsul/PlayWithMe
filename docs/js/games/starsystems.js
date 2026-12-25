// Star Systems: share the sky among the stars. Every star has a patch in one piece, and the star is its exact middle: turned half round, the
// patch looks the same. So what you paint on one side shows up on the other. The same skies for both; first through two.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { N, next } from './fishtanks.js'

export const BOARDS = 2
const CELL = 47, MID = 194, ALL = [...Array(N * N).keys()]
const HUE = ['#FF9AA8', '#8FD3FF', '#FFD76E', '#A8E6A1', '#C9A7F5', '#FFB778', '#86E3D4', '#F7A8DC', '#C8CF7A']

/** Skies with a single answer. A star is two digits, across and up in half squares (a is ten, b eleven): odd is the middle of a square, even its edge. */
export const READY = [
  '16 91 a5 45 99 6b 74', '15 44 69 94 6b ab 91', '68 84 18 32 aa 12 37 5b a1', 'a9 2a 77 42 a2 58 16 95',
  '16 8b 49 97 44 92 21 b6 13', '93 5a 87 24 52 bb', '29 b8 94 7a 23 72 54', '26 b8 89 61 93 57',
  '41 35 84 2b b5 79 29 bb 8b', '71 16 8b 73 76 89 39 b7', '43 99 2a 82 85 b3 37 11', 'a7 13 19 59 81 54 31',
  'a6 4a 73 ab 42 47 13', 'b3 45 9a 39 94 31 2b 73', '85 52 16 77 b2 5a 99 1a ab', '98 94 28 91 32 55 9b 59',
  '6a 27 66 42 94 b3 81 13', '71 83 6b 25 88 65 a5 19', '22 a4 65 27 9a 3b bb', '28 a9 32 74 b3 58 94 7a 91',
  '84 b4 aa 25 69 81 53 1b', '27 a9 67 41 73 7a b2 a5 5b', 'aa 27 b6 84 5a 43 31 7a 1b', '21 9a 83 18 36 87 4b 61 a5',
  '61 83 24 47 6a ab b6 96', '31 89 17 85 92 37 5b', '49 13 1b 99 84 81 33 18', 'a4 99 22 19 47 61 74 7b 15',
  'b5 72 55 39 9a 21 77', '28 56 99 a3 23 73 21', '39 33 84 12 8a b9 b1', '71 16 45 b9 9a 5a b5 95 74',
  '16 a4 61 49 44 9b 76 a9 31', '66 4a a7 23 71 27 63 b1', '61 ba 5b a6 25 55 76 39 93', '66 4b 71 b9 63 59 36 96 15',
  '18 23 a8 61 76 5b 54 47 b1', '84 6a 57 21 81 25 23 b1', 'b4 b9 16 71 6a 84 44 57 97', '68 2b 17 bb 73 36 a9 12 91',
  '14 52 2b 6a 46 a3 a8 76', '62 a5 46 ab 5b a1 a8 29 1b', '14 8a 2a a2 31 35 86 62', '44 b4 93 6a 14 87 73',
  'a1 6a 86 63 31 16 36 71', '13 72 6a 96 47 45 17', '26 b5 ba 58 81 95 77 99', '19 43 7b 25 99 83 61 97 85',
]

export const read = row => row.split(' ').map(s => [...s].map(c => parseInt(c, 12)))

/** One of the ready skies, mirrored and turned. */
export function makeSky(random = Math.random) {
  const [a, b, c] = [random() < 0.5, random() < 0.5, random() < 0.5]
  return read(READY[Math.floor(random() * READY.length)]).map(([x, y]) => { const p = [a ? 12 - x : x, b ? 12 - y : y]; return c ? p.reverse() : p })
}

/** The square opposite i as star [x, y] sees it, or -1 outside. */
export function opposite(i, [x, y]) {
  const c = x - 1 - (i % N), r = y - 1 - Math.floor(i / N)
  return c >= 0 && c < N && r >= 0 && r < N ? r * N + c : -1
}

/** The one, two or four squares a star stands on. */
export const core = ([x, y]) => ALL.filter(i => Math.abs(2 * (i % N) + 1 - x) < 2 && Math.abs(2 * Math.floor(i / N) + 1 - y) < 2)

export const start = stars => ALL.map(i => stars.findIndex(s => core(s).includes(i)))

/** Give square i to star k, and the one opposite; both must be free of other stars. Gives the new sky, or null. */
export function paint(own, stars, i, k) {
  const m = opposite(i, stars[k]), fixed = start(stars)
  if (m < 0 || [i, m].some(j => fixed[j] >= 0 && fixed[j] !== k)) return null
  const n = [...own]
  // What another star loses here it loses on its other side too.
  for (const j of [i, m]) { if (own[j] >= 0 && own[j] !== k) n[opposite(j, stars[own[j]])] = -1 }
  n[i] = n[m] = k
  return n
}

/** The squares of star k that hang together with it. */
export function piece(own, stars, k) {
  const l = core(stars[k]), s = new Set(l)
  for (const a of l) for (const j of next(a)) if (own[j] === k && !s.has(j)) { s.add(j); l.push(j) }
  return s
}

export const solved = (own, stars) => !own.includes(-1) && stars.every((_, k) => piece(own, stars, k).size === own.filter(v => v === k).length)

export class StarSystems extends Scene {
  get hint() { return 'Drag from a star to give it squares, the far side follows · each patch in one piece, its star in the middle · first through two' }

  build() {
    this.all = Array.from({ length: BOARDS }, () => makeSky())
    this.p = PLAYERS.map(() => this.fresh(0))
  }

  fresh(k) { return { k, own: start(this.all[k]), id: null, star: -1, from: -1, drawn: false } }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  /** A place on the board in half squares. */
  spot(x, y) { return { x: this.W / 2 + (x / 2 - N / 2) * CELL, y: MID + (y / 2 - N / 2) * CELL } }
  cellAt(l) {
    const c = Math.floor((l.x - this.W / 2) / CELL + N / 2), r = Math.floor((l.y - MID) / CELL + N / 2)
    return c >= 0 && c < N && r >= 0 && r < N ? r * N + c : -1
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.cellAt(l), stars = this.all[me.k]
    if (!this.live || this.over || me.id !== null || i < 0) return
    const d = stars.map(s => { const p = this.spot(...s); return Math.hypot(p.x - l.x, p.y - l.y) }), k = d.indexOf(Math.min(...d)), star = d[k] < 22 ? k : me.own[i]
    if (star < 0) return
    Object.assign(me, { id, star, from: i, last: i, drawn: false })
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], i = this.cellAt(this.lp(x, y, pl))
    if (me.id !== id || this.over || i < 0 || i === me.last) return
    me.last = i
    me.drawn = true
    const n = me.own[i] === me.star ? null : paint(me.own, this.all[me.k], i, me.star)
    if (!n) return
    me.own = n
    sfx('tap')
    buzz(5)
    if (!solved(n, this.all[me.k])) return
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    this.p[pl] = this.fresh(me.k + 1)
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  /** A tap on a painted square, without dragging, takes it away again. */
  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const stars = this.all[me.k]
    if (!me.drawn && me.own[me.from] === me.star && !core(stars[me.star]).includes(me.from)) {
      me.own = [...me.own]
      me.own[opposite(me.from, stars[me.star])] = me.own[me.from] = -1
    }
    me.id = null
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], stars = this.all[me.k], on = this.live || this.over, t = this.sp(this.W / 2, 30, pl), loose = on ? stars.map((_, k) => piece(me.own, stars, k)) : []
      this.local(ctx, pl, () => {
        const a = this.spot(0, 0), side = N * CELL
        box(ctx, a.x - 5, a.y - 5, side + 10, side + 10, '#2C2F5B', { stroke: C.ink, line: 5, r: 8 })
        for (const i of ALL) {
          const q = this.spot(2 * (i % N), 2 * Math.floor(i / N)), k = on ? me.own[i] : -1
          box(ctx, q.x + 0.5, q.y + 0.5, CELL - 1, CELL - 1, (i + Math.floor(i / N)) % 2 ? '#343868' : '#3B3F73', { r: 2 })
          if (k < 0) for (const [u, v, r] of [[0.3, 0.25, 1.2], [0.7, 0.6, 1.6]]) disc(ctx, q.x + CELL * ((u + i * 0.37) % 0.9 + 0.05), q.y + CELL * ((v + i * 0.23) % 0.9 + 0.05), r, `rgba(255,255,255,${0.3 + 0.25 * Math.sin(this.time * 2 + i)})`, 0, false)
          if (k < 0) continue
          // Squares cut off from their star are paler.
          ctx.globalAlpha = loose[k].has(i) ? 1 : 0.4
          box(ctx, q.x + 0.5, q.y + 0.5, CELL - 1, CELL - 1, HUE[k], { r: 2 })
          ctx.globalAlpha = 1
        }
        if (!on) return
        for (const i of ALL) {
          const c = i % N, r = Math.floor(i / N)
          for (const [j, p, q] of [[c < N - 1 ? i + 1 : -1, [2 * c + 2, 2 * r], [2 * c + 2, 2 * r + 2]], [r < N - 1 ? i + N : -1, [2 * c, 2 * r + 2], [2 * c + 2, 2 * r + 2]]]) {
            if (j < 0) continue
            const wall = me.own[i] !== me.own[j], u = this.spot(...p), v = this.spot(...q)
            seg(ctx, u.x, u.y, v.x, v.y, wall ? C.ink : 'rgba(30,30,60,0.22)', wall ? 5 : 2)
          }
        }
        stars.forEach((s, k) => { const q = this.spot(...s); const held = me.id !== null && me.star === k, r = held ? 14 : 11
          // Every star is a small sun with rays, and a planet that goes round it.
          for (let n = 0; n < 8; n++) { const w = (n / 8) * Math.PI * 2 + this.time * 0.5; seg(ctx, q.x + Math.cos(w) * (r + 1), q.y + Math.sin(w) * (r + 1), q.x + Math.cos(w) * (r + 6), q.y + Math.sin(w) * (r + 6), C.ink, 4.5); seg(ctx, q.x + Math.cos(w) * r, q.y + Math.sin(w) * r, q.x + Math.cos(w) * (r + 5), q.y + Math.sin(w) * (r + 5), '#FFD24A', 2) }
          disc(ctx, q.x, q.y, r, '#FFE27A', 3.5, false)
          for (const e of [-1, 1]) disc(ctx, q.x + e * r * 0.36, q.y, 1.8, C.ink, 0, false)
          const w = this.time * 1.6 + k; disc(ctx, q.x + Math.cos(w) * 19, q.y + Math.sin(w) * 19, 3.4, HUE[k], 2, false) })
      })
      label(ctx, `Sky ${me.k + 1} of ${BOARDS} · ${me.own.filter(v => v < 0).length} squares free · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: this.angle(pl) })
    }
  }
}
