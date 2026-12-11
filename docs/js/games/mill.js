// Mill, the old game of nine men's morris (rules in rules/mill.js). Tap an empty point to place a man;
// later tap a man and where it goes. Close a mill of three to take one of theirs.

import { Scene, PLAYERS, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle, label, disc } from '../draw.js'
import { View3D, Pieces, puck, topSticker } from '../three-kit.js'
import * as rules from '../rules/mill.js'

/** Grid steps from the center for the eight positions of a ring, clockwise from the top-left corner. */
const DIRS = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]

export class Mill extends Scene {
  get rules() { return rules }
  get countdown() { return false }
  get hint() { return 'Place your men · three in a line takes one of theirs' }

  build() {
    this.size = Math.min(this.W - 24, this.field.h * 0.54)
    this.cx = this.field.x + this.W / 2
    this.step = (this.size - 46) / 6
    this.state = this.rules.initial()
    this.state.turn = Math.random() < 0.5 ? 0 : 1
    this.selected = -1
    this.anim = null
    this.gone = []
    this.lit = null
  }

  /** Scene point of board index `i`: ring 0 is the outer square. */
  point(i) {
    const k = (3 - (i >> 3)) * this.step, [dx, dy] = DIRS[i % 8]
    return { x: this.cx + dx * k, y: this.midY + dy * k }
  }

  drawStatic(ctx) {
    const s = this.size
    this.tabletop(ctx, 'picnic')
    box(ctx, this.cx - s / 2, this.midY - s / 2 + 8, s, s, 'rgba(36,33,59,0.35)', { r: 26 })
    box(ctx, this.cx - s / 2, this.midY - s / 2, s, s, '#E8B577', { stroke: C.ink, line: 5, r: 26 })
    for (let i = -2; i <= 2; i++) seg(ctx, this.cx - s / 2 + 14, this.midY + i * s * 0.18, this.cx + s / 2 - 14, this.midY + i * s * 0.18, 'rgba(160,100,40,0.16)', 5)
    this.rules.NEXT.forEach((ns, i) => ns.forEach(n => {
      if (n < i) return
      const a = this.point(i), b = this.point(n)
      seg(ctx, a.x, a.y, b.x, b.y, '#7A4B2A', 6)
    }))
    for (let i = 0; i < 24; i++) disc(ctx, this.point(i).x, this.point(i).y, 7, '#7A4B2A', 0, false)
  }

  draw(ctx) {
    const s = this.state, r = Math.min(this.step * 0.42, 21), t = this.time
    this.v3 ??= new View3D(this, { floor: false })
    this.pool3 ??= new Pieces(this.v3, pl => {
      const m = puck(PLAYER_COLOR[pl], r, 13, topSticker(PLAYER_COLOR[pl], ''))
      return m
    })
    const acts = this.over ? [] : this.rules.actions(s)
    // Where the player may tap: points to fill, men to move, or men to take.
    const marks = s.taking ? acts.map(a => a.take) : this.selected >= 0 ? this.rules.targets(s, this.selected) : s.hand[s.turn] ? acts.map(a => a.to) : [...new Set(acts.map(a => a.from))]
    for (const i of marks) {
      const p = this.point(i), mine = s.board[i] !== -1
      circle(ctx, p.x, p.y, mine ? r + 7 : 10)
      ctx.fillStyle = s.taking ? `rgba(255,90,107,${0.5 + 0.3 * Math.sin(t * 7)})` : `rgba(255,255,255,${mine ? 0.45 : 0.55})`
      ctx.fill()
    }
    this.pool3.begin()
    s.board.forEach((pl, i) => {
      if (pl === -1) return
      let p = this.point(i), y = i === this.selected ? 12 + Math.sin(t * 6) * 3 : 0
      if (this.anim?.to === i) {
        const k = Math.min(1, (t - this.anim.t0) / 0.28), a = this.anim.from
        p = { x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k }
        y = Math.sin(k * Math.PI) * 34
      } else if (this.lit?.cells.includes(i) && t - this.lit.t0 < 0.9) y = Math.abs(Math.sin((t - this.lit.t0) * 9)) * 16
      this.pool3.put(pl, p, y)
    })
    this.gone = this.gone.filter(g => t - g.t0 < 0.4)
    for (const g of this.gone) this.pool3.put(g.pl, this.point(g.i), (t - g.t0) * 160, Math.max(0.01, 1 - (t - g.t0) / 0.4))
    const infoY = (this.H - this.size / 2) / 2
    // Men still to place wait in a row in front of their owner.
    for (const pl of PLAYERS) for (let k = 0; k < s.hand[pl]; k++) this.pool3.put(pl, this.sp(this.W / 2 + (k - (s.hand[pl] - 1) / 2) * 27, infoY - 30, pl), 0, 0.6)
    this.v3.draw(ctx)
    this.drawTurnBar(ctx, s.turn)
    this.drawTurnText(ctx, s.turn, infoY + 14, s.taking ? 'Take one of theirs!' : s.hand[s.turn] ? 'Place a man' : this.rules.flying(s) ? 'Fly anywhere!' : 'Move a man')
    if (!this.over) for (const pl of PLAYERS) if (!s.hand[pl]) {
      const p = this.sp(this.W / 2, infoY - 30, pl)
      label(ctx, `${this.rules.men(s, pl)} men left`, p.x, p.y, 17, { angle: this.angle(pl), outline: null, fill: 'rgba(255,255,255,0.8)' })
    }
  }

  touchDown(id, x, y) {
    if (this.over || (this.anim && this.time - this.anim.t0 < 0.28)) return
    const near = [...Array(24).keys()].map(i => [Math.hypot(this.point(i).x - x, this.point(i).y - y), i]).sort((a, b) => a[0] - b[0])[0]
    if (near[0] > this.step * 0.55) return
    const i = near[1], s = this.state, acts = this.rules.actions(s)
    if (s.taking) return this.act(acts.find(a => a.take === i))
    if (s.hand[s.turn]) return this.act(acts.find(a => a.to === i))
    if (s.board[i] === s.turn) {
      this.selected = this.selected === i ? -1 : i
      buzz(6)
    } else if (this.selected >= 0) this.act(acts.find(a => a.from === this.selected && a.to === i))
  }

  act(a) {
    if (!a) return
    const s = this.state, pl = s.turn, next = this.rules.play(s, a)
    if (a.take !== undefined) {
      this.gone.push({ i: a.take, pl: 1 - pl, t0: this.time })
      const p = this.point(a.take)
      this.confetti(p.x, p.y, [PLAYER_COLOR[1 - pl], C.white], 16)
      buzz(30)
    } else {
      const from = a.from === undefined ? this.sp(this.W / 2, (this.H - this.size / 2) / 2 - 30, pl) : this.point(a.from)
      this.anim = { to: a.to, from, t0: this.time }
      buzz(12)
    }
    this.selected = -1
    this.state = next
    if (next.taking) {
      this.lit = { cells: this.rules.MILLS.filter(m => m.includes(a.to) && m.every(k => next.board[k] === pl)).flat(), t0: this.time + 0.28 }
      this.pop('Mill!', { players: [pl], size: 46, color: C.yellow, hold: 0.4 })
    }
    const end = this.rules.outcome(next)
    if (!end) return
    if (end.draw) this.pop('Draw', { size: 40, hold: 1 })
    this.finish(end.draw ? null : end.winner)
  }
}
