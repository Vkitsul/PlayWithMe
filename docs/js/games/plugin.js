// Plug It In: five cables on the left, five sockets on the right. Drag each plug to the socket with the same colour and
// sign. The same muddle for both. First through four boards.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const BOARDS = 4, CABLES = 5
const LOW = 84, GAP = 64, SIDE = 46
const COLORS = ['#F0465A', '#4E8DFF', '#FFC93D', '#4DBB5F', '#A86BF0'], SIGNS = ['+', '×', '=', '<', '%']

const mixed = random => [...Array(CABLES).keys()].sort(() => random() - 0.5)

/** Which cable starts and which socket waits at each height, never already level with more than one. */
export function board(random = Math.random) {
  for (;;) {
    const from = mixed(random), to = mixed(random)
    if (from.filter((c, i) => c === to[i]).length <= 1) return { from, to }
  }
}

export class PlugIt extends Scene {
  get hint() { return 'Drag every plug to its own socket · first through four boards' }

  build() {
    this.boards = Array.from({ length: BOARDS }, () => board())
    this.p = PLAYERS.map(() => ({ n: 0, in: new Set(), id: null, c: -1, x: 0, y: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  y(i) { return LOW + i * GAP }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = Math.round((l.y - LOW) / GAP)
    if (!this.live || this.over || me.id !== null || l.x > this.W / 2 - 40 || i < 0 || i >= CABLES) return
    const c = this.boards[me.n].from[i]
    if (me.in.has(c)) return
    Object.assign(me, { id, c, x: l.x, y: l.y })
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) Object.assign(me, this.lp(x, y, pl))
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const { c } = me, i = Math.round((me.y - LOW) / GAP), near = me.x > this.W - SIDE - 60
    Object.assign(me, { id: null, c: -1 })
    if (this.over || !near || i < 0 || i >= CABLES) return
    if (this.boards[me.n].to[i] !== c) {
      const p = this.sp(this.W - SIDE, this.y(i), pl)
      this.spark(p.x, p.y, 0.5, '#FF7A6B')
      sfx('splat')
      return buzz(25)
    }
    me.in.add(c)
    sfx('pop')
    buzz(8)
    if (me.in.size < CABLES) return
    if (me.n === BOARDS - 1) return this.finish(pl)
    me.n++
    me.in = new Set()
    sfx('cheer')
    this.pop('Power!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), { from, to } = this.boards[me.n]
      for (const x of [SIDE, this.W - SIDE]) { const p = this.sp(x, LOW + 2 * GAP, pl); box(ctx, p.x - 27, p.y - 2.5 * GAP, 54, 5 * GAP, '#3B3654', { stroke: C.ink, line: 5, r: 16 }) }
      if (this.live || this.over) {
        for (const [order, x] of [[from, SIDE], [to, this.W - SIDE]]) order.forEach((c, i) => {
          const p = this.sp(x, this.y(i), pl)
          disc(ctx, p.x, p.y, 20, COLORS[c], 4, false)
          label(ctx, SIGNS[c], p.x, p.y, 22, { angle: a })
        })
        from.forEach((c, i) => {
          if (!me.in.has(c) && me.c !== c) return
          const p = this.sp(SIDE + 20, this.y(i), pl), q = me.in.has(c) ? this.sp(this.W - SIDE - 20, this.y(to.indexOf(c)), pl) : this.sp(me.x, me.y, pl)
          for (const [col, w] of [[C.ink, 13], [COLORS[c], 7]]) seg(ctx, p.x, p.y, q.x, q.y, col, w)
        })
      }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Board ${me.n + 1} of ${BOARDS} · them ${this.p[1 - pl].n + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
