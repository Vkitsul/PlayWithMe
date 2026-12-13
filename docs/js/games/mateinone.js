// Mate in One: a chess puzzle race. You are white and it is your move, and one move wins at once: tap the piece, then where it
// goes. The wrong move costs three seconds. The same puzzles for both. First to four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { apply, attacked, colorOf, inCheck, kingOf, legal, typeOf } from '../rules/chess.js'

export const GOAL = 4
const SIDE = 41, FREEZE = 3, GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const WHITE = ['QR', 'QB', 'QN', 'RR', 'RB', 'RNB', 'QP', 'RRN', 'QRB']

const mates = s => legal(s).filter(m => { const n = apply(s, m); return inCheck(n) && !legal(n).length })

/** A position with white to move and exactly one move that mates. */
export function problem(random = Math.random) {
  for (;;) {
    const board = Array(64).fill(''), put = (p, at) => { if (!board[at]) board[at] = p }, pick = n => Math.floor(random() * n)
    // The black king at home, with a few pawns and friends round it.
    const k = 56 + pick(8)
    put('k', k)
    for (const d of [-9, -8, -7]) if (random() < 0.7 && Math.abs(((k + d) % 8) - (k % 8)) < 2) put('p', k + d - (random() < 0.2 ? 8 : 0))
    for (const p of 'rbn') if (random() < 0.45) put(p, 40 + pick(24))
    put('K', pick(16))
    for (const p of WHITE[pick(WHITE.length)]) put(p, p === 'P' ? 32 + pick(16) : pick(64))
    for (let i = 0; i < 3; i++) put('P', 8 + pick(8))
    const s = { board, turn: 0, castle: '', ep: -1, half: 0, full: 1, seen: {} }
    if (!board.includes('K') || attacked(board, kingOf(board, 1), 0) || inCheck(s)) continue
    const won = mates(s)
    if (won.length === 1) return { s, from: won[0].from, to: won[0].to, moves: legal(s) }
  }
}

export class MateInOne extends Scene {
  get hint() { return 'You are white: find the one move that is checkmate · tap the piece, then the square · first to four' }

  build() {
    this.all = Array.from({ length: GOAL }, () => problem())
    this.p = PLAYERS.map(() => ({ k: 0, pick: null, stop: -9, wrong: null }))
  }

  sq(i) { return { x: this.W / 2 + ((i % 8) - 3.5) * SIDE, y: 218 + ((i >> 3) - 3.5) * SIDE } }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time < me.stop) return
    const { s, from, to, moves } = this.all[me.k], i = s.board.findIndex((_, j) => Math.max(Math.abs(this.sq(j).x - l.x), Math.abs(this.sq(j).y - l.y)) <= SIDE / 2)
    if (i < 0) return
    if (colorOf(s.board[i]) === 0) {
      me.pick = me.pick === i ? null : i
      return sfx('tick')
    }
    if (me.pick === null || !moves.some(m => m.from === me.pick && m.to === i)) return (me.pick = null)
    if (me.pick !== from || i !== to) {
      Object.assign(me, { pick: null, stop: this.time + FREEZE, wrong: i })
      sfx('splat')
      buzz(30)
      return
    }
    me.pick = null
    sfx('cheer')
    buzz(15)
    if (me.k === GOAL - 1) return this.finish(pl)
    me.k++
    this.pop('Checkmate!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { s, moves } = this.all[me.k], t = this.sp(this.W / 2, 26, pl), m = this.sp(this.W / 2, 218, pl), stop = this.time < me.stop && !this.over
      box(ctx, m.x - 4 * SIDE - 7, m.y - 4 * SIDE - 7, 8 * SIDE + 14, 8 * SIDE + 14, '#7A5236', { stroke: C.ink, line: 4, r: 12 })
      for (let i = 0; i < 64; i++) {
        const q = this.sq(i), p = this.sp(q.x, q.y, pl)
        ctx.fillStyle = me.pick === i ? C.yellow : stop && me.wrong === i ? '#FF8A7A' : ((i >> 3) + i) % 2 ? '#F4DDB4' : '#B98A5E'
        ctx.fillRect(p.x - SIDE / 2, p.y - SIDE / 2, SIDE, SIDE)
        const ch = (this.live || this.over) && s.board[i]
        if (ch) {
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(a)
          ctx.font = '900 34px "Apple Symbols", "Segoe UI Symbol", serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.lineJoin = 'round'
          ctx.lineWidth = 5
          ctx.strokeStyle = colorOf(ch) ? '#E9E2F5' : C.ink
          ctx.fillStyle = colorOf(ch) ? C.ink : C.white
          ctx.strokeText(GLYPH[typeOf(ch)] + '︎', 0, 2)
          ctx.fillText(GLYPH[typeOf(ch)] + '︎', 0, 2)
          ctx.restore()
        }
        if (me.pick !== null && moves.some(v => v.from === me.pick && v.to === i)) {
          circle(ctx, p.x, p.y, ch ? 17 : 6)
          ctx.fillStyle = 'rgba(80,190,90,0.55)'
          ctx.fill()
        }
      }
      label(ctx, stop ? `Not mate · ${Math.ceil(me.stop - this.time)}` : `White wins now · you ${me.k} · them ${this.p[1 - pl].k} · first to ${GOAL}`, t.x, t.y, 17, { angle: a, fill: stop ? C.yellow : C.white })
    }
  }
}
