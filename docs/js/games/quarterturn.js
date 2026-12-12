// Quarter Turn: a small picture, and an arrow that says which way to turn it. Fill in the big board as the picture looks
// after that quarter turn. A wrong square stops you for a moment. The same pictures for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const GOAL = 5, N = 4, FREEZE = 1.5
const CELL = 46, TOP = 236, MINI = 22, MTOP = 366

/** Where square i (row by row from the top left) lands after a quarter turn to the right or to the left. */
export function turned(i, right) {
  const r = Math.floor(i / N), c = i % N
  return right ? c * N + N - 1 - r : (N - 1 - c) * N + r
}

/** A picture of four to six squares that looks different after the turn. */
export function picture(random = Math.random) {
  for (;;) {
    const right = random() < 0.5, on = [...Array(N * N).keys()].sort(() => random() - 0.5).slice(0, 4 + Math.floor(random() * 3))
    const want = on.map(i => turned(i, right))
    if (want.filter(i => !on.includes(i)).length >= 3) return { on, want, right }
  }
}

export class QuarterTurn extends Scene {
  get hint() { return 'Fill in the picture as it looks after the quarter turn · first to five' }

  /** Paper Punch changes the question, the picture and the cheer. */
  make() { return picture() }
  get cheer() { return 'Turned!' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.q = this.make()
    this.p = PLAYERS.map(() => ({ got: [], frozen: -9, bad: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.floor((l.x - this.W / 2) / CELL + N / 2), r = Math.floor((TOP - l.y) / CELL), i = r * N + c
    if (!this.live || this.over || this.hold || c < 0 || r < 0 || c >= N || r >= N || me.got.includes(i) || this.time - me.frozen < FREEZE) return
    if (!this.q.want.includes(i)) {
      Object.assign(me, { frozen: this.time, bad: i })
      sfx('splat')
      return buzz(30)
    }
    me.got.push(i)
    sfx(`note${me.got.length % 4}`)
    buzz(6)
    if (me.got.length < this.q.want.length) return
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    this.pop(this.cheer, { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.5, () => {
      this.hold = false
      this.next()
    })
  }

  /** A board with its top edge at height `top`; fill(i) gives the colour of square i. */
  board(ctx, pl, top, cell, fill) {
    for (let i = 0; i < N * N; i++) {
      const p = this.sp(this.W / 2 + ((i % N) - (N - 1) / 2) * cell, top - (Math.floor(i / N) + 0.5) * cell, pl), s = cell - 4
      box(ctx, p.x - s / 2, p.y - s / 2, s, s, fill(i), { stroke: C.ink, line: 3, r: cell / 6 })
    }
  }

  /** The small picture, and the arrow that bends over it towards the side it turns to. */
  show(ctx, pl) {
    this.board(ctx, pl, MTOP, MINI, i => (this.q.on.includes(i) ? C.yellow : '#F3EEFF'))
    const d = this.q.right ? 1 : -1, at = (x, y) => this.sp(this.W / 2 + d * x, y, pl), pts = [[62, 346], [84, 336], [94, 314], [94, 296]].map(q => at(...q))
    for (const w of [12, 6]) {
      const col = w === 12 ? C.ink : C.yellow
      pts.slice(1).forEach((q, k) => seg(ctx, pts[k].x, pts[k].y, q.x, q.y, col, w))
      for (const x of [82, 106]) { const h = at(x, 308), e = at(94, 292); seg(ctx, h.x, h.y, e.x, e.y, col, w) }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), frozen = this.time - me.frozen < FREEZE
      if (this.live || this.over) this.show(ctx, pl)
      this.board(ctx, pl, TOP, CELL, i => (me.got.includes(i) || (this.hold && this.q.want.includes(i)) ? PLAYER_COLOR[pl] : frozen && i === me.bad ? '#8A4B5A' : frozen ? '#C9C3D6' : '#FFFDF7'))
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
