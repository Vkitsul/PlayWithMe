// Lines of Action (rules in rules/loa.js): move a piece in a straight line exactly as many squares as there are pieces
// on that line, jumping your own but never the enemy's. First to gather all their pieces into one group wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D } from '../three-kit.js'
import { Konane } from './konane.js'
import * as rules from '../rules/loa.js'

const { N, SIZE } = rules, STEP = 0.24

export class LinesOfAction extends Scene {
  get countdown() { return false }
  get hint() { return 'Move as far as the pieces on that line · join all yours into one group' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 240) / N)
    this.pick = null
    this.walk = null
    /** Pieces 0 to 11 are Blue's, 12 to 23 Red's; `ids` maps squares to pieces. */
    this.ids = new Map()
    const k = [0, 12]
    this.s.board.forEach((p, i) => { if (p >= 0) this.ids.set(i, k[p]++) })
  }

  at(i) { return { x: this.w / 2 + (i % N - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, s = N * k, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x - 12, y - 2, s + 24, s + 24, 'rgba(20,20,50,0.4)', { r: 20 })
    box(ctx, x - 12, y - 12, s + 24, s + 24, '#4F7F5A', { stroke: C.ink, line: 5, r: 20 })
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), row = Math.floor(i / N)
      box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, (i % N + row) % 2 ? '#B9D9A3' : '#D6EBC4', { r: 6 })
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pieces3 = Array.from({ length: 24 }, (_, id) => v.add(Konane.prototype.stone3.call(this, id < 12 ? 0 : 1)))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, k = this.cell, s = this.s, busy = this.walk || this.over
    if (!busy && this.pick !== null) for (const i of rules.moves(s, this.pick)) {
      const q = this.at(i), hit = s.board[i] >= 0
      circle(ctx, q.x, q.y, hit ? k * 0.46 : k * 0.15 + Math.sin(t * 6 + i) * 1.5)
      if (hit) {
        ctx.lineWidth = 4
        ctx.strokeStyle = C.red
        ctx.stroke()
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.fill()
      }
    }
    const shown = new Set()
    for (const [i, id] of this.ids) {
      shown.add(id)
      let p = this.at(i), y = 0
      const w = this.walk
      if (w?.id === id) {
        const f = Math.min(1, (t - w.t0) / STEP), a = this.at(w.from), b = this.at(w.to)
        p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
        y = Math.sin(f * Math.PI) * 20
      } else if (this.pick === i) y = 9 + Math.sin(t * 8) * 4
      else if (this.over && this.won === (id < 12 ? 0 : 1)) y = Math.abs(Math.sin(t * 7 + id)) * 12
      v.at(this.pieces3[id], p, y)
    }
    this.pieces3.forEach((m, id) => (m.visible = shown.has(id)))
    v.draw(ctx)
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, this.pick === null ? 'Pick a piece' : 'Move it')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 80, pl)
      label(ctx, `Your biggest group ${rules.biggest(s.board, pl)} of ${s.board.filter(p => p === pl).length}`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.85 })
    }
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.62 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    if (this.over || this.walk) return
    const s = this.s
    if (this.pick !== null) {
      const to = this.near(x, y, j => rules.moves(s, this.pick).includes(j))
      if (to !== null) return this.move(this.pick, to)
    }
    const mine = this.near(x, y, j => s.board[j] === s.turn && rules.moves(s, j).length > 0)
    this.pick = mine === this.pick ? null : mine
    if (mine !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  move(from, to) {
    const pl = this.s.turn, hit = this.s.board[to] >= 0
    this.pick = null
    this.walk = { id: this.ids.get(from), from, to, t0: this.time }
    sfx('tap')
    this.after(STEP, () => {
      this.walk = null
      this.s = rules.play(this.s, from, to)
      const id = this.ids.get(from)
      this.ids.delete(from)
      this.ids.set(to, id)
      const p = this.at(to)
      if (hit) {
        this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 10, 5)
        sfx('hit')
        buzz(14)
      }
      const won = rules.winner(this.s)
      if (won === null) return
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 30)
      this.pop('All joined up!', { players: [won], size: 36, color: C.yellow, hold: 1 })
      this.pop('They joined up!', { players: [1 - won], size: 36, color: C.red, hold: 1 })
      this.finish(won)
    })
  }
}
