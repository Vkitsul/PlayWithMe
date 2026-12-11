// Letter Hunt (rules in rules/letterhunt.js): pick letters of a shared hidden word; a hit scores and goes again.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import * as rules from '../rules/letterhunt.js'

const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], COLS = 7

export class LetterHunt extends Scene {
  get countdown() { return false }
  get hint() { return 'Pick a letter of the hidden word · each copy scores a point and you go again · a miss passes the turn · three words' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
  }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  get key() { return Math.min((this.W - 20) / COLS, 50) }
  /** Letter k's key, in its player's coordinates. */
  keyAt(k) { const s = this.key; return { x: this.W / 2 + ((k % COLS) - (COLS - 1) / 2) * s, y: 60 + (3 - Math.floor(k / COLS)) * s } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || pl !== s.turn) return
    const l = this.lp(x, y, pl), size = this.key
    const k = ABC.findIndex((_, j) => Math.abs(this.keyAt(j).x - l.x) < size / 2 && Math.abs(this.keyAt(j).y - l.y) < size / 2)
    if (k < 0 || s.tried.includes(ABC[k])) return
    this.s = rules.play(s, { ch: ABC[k] })
    this.turn = this.s.turn
    if (this.s.hits) {
      sfx('pop')
      buzz(8)
      this.pop(`+${this.s.hits}`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.2 })
    } else sfx('tick')
    if (this.s.round !== s.round) this.pop(s.word, { size: 40, hold: 0.8 })
    const w = rules.winner(this.s)
    if (w !== null) this.after(1.2, () => this.finish(w < 0 ? null : w))
  }

  draw(ctx) {
    const s = this.s, size = this.key, done = s.round >= rules.ROUNDS
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      // The word, nearest the middle, facing this player.
      const word = done ? s.solved : s.word, n = word.length, cw = Math.min(44, (this.W - 40) / n)
      ;[...word].forEach((ch, k) => {
        const p = this.sp(this.W / 2 + (k - (n - 1) / 2) * cw, this.H - 60, pl)
        box(ctx, p.x - cw / 2 + 3, p.y - 22, cw - 6, 44, '#FFFDF7', { stroke: C.ink, line: 3, r: 7 })
        if (done || s.tried.includes(ch)) label(ctx, ch, p.x, p.y, 24, { fill: C.ink, outline: null, angle: a })
      })
      ABC.forEach((ch, k) => {
        const q = this.keyAt(k), p = this.sp(q.x, q.y, pl), used = s.tried.includes(ch), hit = used && word.includes(ch)
        const fill = hit ? '#9BD37E' : used ? '#9A97AE' : s.turn === pl ? '#FFFDF7' : '#E7E3F2'
        box(ctx, p.x - size / 2 + 3, p.y - size / 2 + 3, size - 6, size - 6, fill, { stroke: C.ink, line: 2.5, r: 8 })
        label(ctx, ch, p.x, p.y, size * 0.42, { fill: used ? 'rgba(36,33,59,0.45)' : C.ink, outline: null, angle: a })
      })
      const t = this.sp(this.W / 2, this.H - 112, pl)
      label(ctx, `Word ${Math.min(rules.ROUNDS, s.round + 1)} of ${rules.ROUNDS} · you ${s.points[pl]} · them ${s.points[1 - pl]}`, t.x, t.y, 15, { angle: a })
    }
    const turn = this.over || done ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
  }
}
