// Amazons (rules in rules/amazons.js): move one of your pieces like a chess queen, then shoot an arrow from where it
// lands, also like a queen. Arrows wall off squares for good. Whoever has no move left loses.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { View3D } from '../three-kit.js'
import { Konane } from './konane.js'
import * as rules from '../rules/amazons.js'

const { N, SIZE, ARROW } = rules, STEP = 0.28

export class Amazons extends Scene {
  get countdown() { return false }
  get hint() { return 'Move like a chess queen · then shoot an arrow to block a square' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 240) / N)
    this.pick = null
    /** After the move, before the shot: { from, to }. */
    this.moved = null
    this.walk = null
    this.shots = []
    /** Pieces 0 to 3 are Blue's, 4 to 7 Red's; `ids` maps squares to pieces. */
    this.ids = new Map()
    let k = [0, 4]
    this.s.board.forEach((p, i) => { if (p === 0 || p === 1) this.ids.set(i, k[p]++) })
  }

  at(i) { return { x: this.w / 2 + (i % N - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell, s = N * k, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x - 12, y - 2, s + 24, s + 24, 'rgba(20,20,50,0.4)', { r: 20 })
    box(ctx, x - 12, y - 12, s + 24, s + 24, '#3E8F6B', { stroke: C.ink, line: 5, r: 20 })
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, (i + Math.floor(i / N)) % 2 ? '#A8DDA0' : '#C9EDBE', { r: 6 })
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pieces3 = Array.from({ length: 8 }, (_, id) => v.add(Konane.prototype.stone3.call(this, id < 4 ? 0 : 1)))
    return v
  }

  /** The board as it stands mid-turn, with the moved piece already on its new square. */
  get board() {
    const b = [...this.s.board]
    if (this.moved) {
      b[this.moved.from] = -1
      b[this.moved.to] = this.s.turn
    }
    return b
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, k = this.cell, s = this.s, busy = this.walk || this.over
    // Arrows: a dark tile with a little dart stuck in it.
    s.board.forEach((p, i) => {
      if (p !== ARROW || this.shots.some(f => f.to === i && t - f.t0 < STEP)) return
      const q = this.at(i)
      box(ctx, q.x - k / 2 + 3, q.y - k / 2 + 3, k - 6, k - 6, '#5B4F7A', { stroke: C.ink, line: 2.5, r: 6 })
      seg(ctx, q.x - k * 0.16, q.y + k * 0.16, q.x + k * 0.12, q.y - k * 0.12, '#F6E6C8', 4)
      circle(ctx, q.x + k * 0.14, q.y - k * 0.14, k * 0.07)
      ctx.fillStyle = C.yellow
      ctx.fill()
    })
    if (!busy) {
      let spots = []
      if (this.moved) spots = rules.reach(this.board, this.moved.to)
      else if (this.pick !== null) spots = rules.reach(s.board, this.pick)
      for (const i of spots) {
        const q = this.at(i)
        circle(ctx, q.x, q.y, k * 0.15 + Math.sin(t * 6 + i) * 1.5)
        ctx.fillStyle = this.moved ? 'rgba(232,48,63,0.75)' : 'rgba(255,255,255,0.85)'
        ctx.fill()
      }
      if (this.pick === null && !this.moved) for (const i of rules.movers(s)) {
        const q = this.at(i)
        circle(ctx, q.x, q.y, k * 0.44 + Math.sin(t * 5) * 1.5)
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.yellow
        ctx.stroke()
      }
    }
    const placed = new Map(this.ids)
    if (this.moved && !this.walk) {
      placed.delete(this.moved.from)
      placed.set(this.moved.to, this.ids.get(this.moved.from))
    }
    for (const [i, id] of placed) {
      let p = this.at(i), y = 0
      const w = this.walk
      if (w?.id === id) {
        const f = Math.min(1, (t - w.t0) / STEP), a = this.at(w.from), b = this.at(w.to)
        p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
        y = Math.sin(f * Math.PI) * 22
      } else if (this.pick === i || this.moved?.to === i) y = 9 + Math.sin(t * 8) * 4
      else if (this.over && this.won === (id < 4 ? 0 : 1)) y = Math.abs(Math.sin(t * 7 + id)) * 14
      v.at(this.pieces3[id], p, y)
    }
    v.draw(ctx)
    for (const f of this.shots) {
      const g = Math.min(1, (t - f.t0) / STEP), a = this.at(f.from), b = this.at(f.to), x = a.x + (b.x - a.x) * g, y = a.y + (b.y - a.y) * g - Math.sin(g * Math.PI) * 40
      if (g < 1) {
        circle(ctx, x, y, 6)
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    }
    this.shots = this.shots.filter(f => t - f.t0 < STEP)
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, this.moved ? 'Now shoot an arrow' : 'Move a piece')
    const room = rules.territory(s)
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 80, pl)
      label(ctx, `Your space ${room[pl]} · theirs ${room[1 - pl]}`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.85 })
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
    if (this.moved) {
      // Tapping the moved piece again takes the move back.
      if (this.near(x, y, j => j === this.moved.to) !== null) {
        this.pick = this.moved.from
        this.moved = null
        return sfx('tick')
      }
      const i = this.near(x, y, j => rules.reach(this.board, this.moved.to).includes(j))
      if (i === null) return buzz(4)
      return this.shoot(i)
    }
    if (this.pick !== null) {
      const to = this.near(x, y, j => rules.reach(s.board, this.pick).includes(j))
      if (to !== null) return this.move(this.pick, to)
    }
    const mine = this.near(x, y, j => rules.movers(s).includes(j))
    this.pick = mine === this.pick ? null : mine
    if (mine !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  move(from, to) {
    this.pick = null
    this.walk = { id: this.ids.get(from), from, to, t0: this.time }
    sfx('tap')
    this.after(STEP, () => {
      this.walk = null
      this.moved = { from, to }
    })
  }

  shoot(i) {
    const { from, to } = this.moved
    this.s = rules.play(this.s, { from, to, shot: i })
    const id = this.ids.get(from)
    this.ids.delete(from)
    this.ids.set(to, id)
    this.moved = null
    this.shots.push({ from: to, to: i, t0: this.time })
    sfx('shoot')
    buzz(10)
    this.after(STEP, () => {
      const p = this.at(i)
      this.puff(p.x, p.y, '#C9B8E8', 7, 4)
      sfx('hit')
      const won = rules.winner(this.s)
      if (won === null) return
      for (const [j, pid] of this.ids) if ((pid < 4 ? 0 : 1) === won) this.confetti(this.at(j).x, this.at(j).y, [PLAYER_COLOR[won], C.white, C.yellow], 6)
      this.pop('Walled in!', { players: [1 - won], size: 36, color: C.red, hold: 1 })
      this.pop('They are stuck!', { players: [won], size: 36, color: C.yellow, hold: 1 })
      this.finish(won)
    })
  }
}
