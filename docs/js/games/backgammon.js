// Backgammon (rules in rules/backgammon.js). Blue's home is at Blue's right, Red's is across from it. Tap a checker,
// then where it goes.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D, Pieces, puck, topSticker } from '../three-kit.js'
import { dice3, tumble, lay } from '../dice3.js'
import * as rules from '../rules/backgammon.js'

const { BAR, OFF } = rules
const DIE = 32, ROLL_TIME = 0.6, MOVE_TIME = 0.28, BAR_W = 26

export class Backgammon extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap a checker, then where it goes · bring all 15 home and off' }

  build() {
    this.state = rules.initial(Math.random() < 0.5 ? 0 : 1)
    // 'roll', 'rolling', 'move', 'stuck'
    this.phase = 'roll'
    this.cw = (this.W - BAR_W - 12) / 12
    this.r = Math.min(this.cw / 2 - 0.5, 16)
    this.tri = Math.min(this.r * 2 * 5 + 8, this.H * 0.48)
    this.half = this.tri + 34
    this.rolled = []
    this.from = null
    this.flying = []
  }

  /** x of a point's column, and whether it lies on Blue's side. */
  column(i) {
    const k = i < 12 ? 11 - i : i - 12
    return this.field.x + 6 + this.cw * (k + 0.5) + (k > 5 ? BAR_W : 0)
  }

  /** Scene point of checker `k` of `n` on point `i`. */
  spot(i, k, n = 5) {
    const step = Math.min(this.r * 2, (this.tri - this.r * 2) / Math.max(1, n - 1)), y = 10 + this.r + k * step
    return { x: this.column(i), y: i < 12 ? this.midY + this.half - y : this.midY - this.half + y }
  }

  barSpot(pl, k) {
    const p = this.midY + (pl ? -1 : 1) * (this.r + 14 + k * this.r * 1.5)
    return { x: this.field.x + 6 + this.cw * 6 + BAR_W / 2, y: p }
  }

  /** Borne-off checkers stand in a tray beside the board, on their owner's side. */
  offBox(pl) { return { x: this.W - 168, y: this.H - this.half - 58, w: 168, h: 42, pl } }
  offSpot(pl, k) {
    const b = this.offBox(pl)
    return this.sp(b.x + 18 + k * 9.4, b.y + b.h / 2, pl)
  }

  buttonAt() { return { x: 84, y: this.H - this.half - 37 } }

  drawStatic(ctx) {
    this.tabletop(ctx, '#4E6B5A')
    const f = this.field, top = this.midY - this.half
    box(ctx, f.x - 4, top - 4 + 9, f.w + 8, this.half * 2 + 8, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, f.x - 4, top - 4, f.w + 8, this.half * 2 + 8, '#8A5A2B', { stroke: C.ink, line: 4, r: 18 })
    for (const k of [0, 6]) box(ctx, f.x + 6 + this.cw * k + (k ? BAR_W : 0), top + 6, this.cw * 6, this.half * 2 - 12, '#F3DDB0', { stroke: C.ink, line: 3, r: 6 })
    for (let i = 0; i < 24; i++) {
      const x = this.column(i), low = i < 12, base = low ? this.midY + this.half - 7 : top + 7, dir = low ? -1 : 1
      ctx.beginPath()
      ctx.moveTo(x - this.cw / 2 + 1, base)
      ctx.lineTo(x + this.cw / 2 - 1, base)
      ctx.lineTo(x, base + dir * this.tri)
      ctx.closePath()
      ctx.fillStyle = i % 2 ? '#D9793F' : '#7FA08A'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(36,33,59,0.75)'
      ctx.stroke()
    }
    // Each home is underlined in its owner's color.
    for (const pl of PLAYERS) {
      const x = f.x + 6 + this.cw * 6 + BAR_W
      box(ctx, x + 4, pl ? top + 1 : this.midY + this.half - 5, this.cw * 6 - 8, 5, PLAYER_COLOR[pl], { r: 2.5 })
      const b = this.offBox(pl), p = this.sp(b.x, b.y, pl), q = this.sp(b.x + b.w, b.y + b.h, pl)
      box(ctx, Math.min(p.x, q.x), Math.min(p.y, q.y), b.w, b.h, 'rgba(36,33,59,0.4)', { stroke: PLAYER_COLOR[pl], line: 3, r: 12 })
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pool3 = new Pieces(v, pl => puck(PLAYER_COLOR[pl], this.r, 9, topSticker(pl ? '#FF7C88' : '#66A3FF', '')))
    this.dice3 = dice3(v, 4, DIE * 0.84)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), s = this.state, t = this.time
    this.flying = this.flying.filter(f => t - f.t0 < MOVE_TIME)
    const legal = this.phase === 'move' ? rules.moves(s) : []
    const targets = this.from === null ? [] : legal.filter(m => m.from === this.from)
    this.pool3.begin()
    const put = (pl, p, y = 0) => this.pool3.put(pl, p, y)
    const arriving = key => this.flying.find(f => f.key === key)
    for (let i = 0; i < 24; i++) for (const pl of PLAYERS) {
      const n = rules.count(s, i, pl), late = arriving(`${pl}${i}`) ? 1 : 0
      for (let k = 0; k < n - late; k++) {
        const top = k === n - 1
        const can = top && this.from === null && legal.some(m => m.from === i), up = top && this.from === i
        put(pl, this.spot(i, k, n), k * (n > 5 ? 1.6 : 0) + (up ? 16 + Math.sin(t * 8) * 3 : can ? 3 + Math.abs(Math.sin(t * 5)) * 6 : 0))
      }
    }
    for (const pl of PLAYERS) {
      for (let k = 0; k < s.bar[pl] - (arriving(`${pl}${BAR}`) ? 1 : 0); k++) put(pl, this.barSpot(pl, k), pl === s.turn && this.phase === 'move' ? 4 + Math.abs(Math.sin(t * 5)) * 7 : 3)
      for (let k = 0; k < s.off[pl] - (arriving(`${pl}${OFF}`) ? 1 : 0); k++) put(pl, this.offSpot(pl, k), k * 0.6)
    }
    for (const f of this.flying) {
      const k = (t - f.t0) / MOVE_TIME, e = k * k * (3 - 2 * k)
      put(f.pl, { x: f.a.x + (f.b.x - f.a.x) * e, y: f.a.y + (f.b.y - f.a.y) * e }, Math.sin(k * Math.PI) * 46)
    }
    // Dice lie in the middle of the board, on the right for Blue and on the left for Red.
    const S = DIE * 0.84, used = [...this.rolled]
    for (const d of s.dice) used.splice(used.indexOf(d), 1)
    this.dice3.forEach((die, k) => {
      die.visible = k < this.rolled.length && !this.over
      if (!die.visible) return
      const n = this.rolled.length, x = this.sp(this.W * 0.75 + (k - (n - 1) / 2) * (n > 2 ? DIE + 2 : DIE + 14), 0, s.turn).x, p = { x, y: this.midY }
      if (this.phase === 'rolling') v.at(die, p, tumble(die, t, k, S))
      else {
        lay(die, this.rolled[k], (s.turn ? Math.PI : 0) + (k % 2 ? 0.12 : -0.1))
        v.at(die, p, S / 2)
      }
      // Dice already played shrink.
      const d = this.rolled[k], before = this.rolled.slice(0, k + 1).filter(o => o === d).length
      die.scale.setScalar(this.phase !== 'rolling' && before <= used.filter(o => o === d).length ? 0.62 : 1)
    })
    v.draw(ctx)
    for (const m of targets) {
      const p = this.targetSpot(m)
      circle(ctx, p.x, p.y, 11 + Math.sin(t * 7) * 1.5)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    for (let i = 0; i < 24; i++) {
      const n = Math.abs(s.pts[i])
      if (n <= 5) continue
      const p = this.spot(i, n - 1, n)
      label(ctx, String(n), p.x, p.y, 14, { angle: i < 12 ? 0 : Math.PI })
    }
    this.drawTurnBar(ctx, s.turn)
    if (this.over) return
    for (const pl of PLAYERS) {
      const mine = pl === s.turn, b = this.buttonAt(), p = this.sp(b.x, b.y, pl)
      const text = !mine ? 'Waiting…' : this.phase === 'move' ? (s.bar[pl] ? 'Back from the bar!' : 'Your move') : this.phase === 'stuck' ? 'No moves!' : ''
      label(ctx, text, p.x, p.y, text.length > 12 ? 16 : 21, { angle: this.angle(pl), fill: mine ? C.white : 'rgba(255,255,255,0.45)', outline: mine ? C.ink : null })
    }
    if (this.phase === 'roll') this.button(ctx, 'Roll', this.buttonAt(), s.turn, C.yellow)
  }

  /** Where the marker of a possible move is drawn. */
  targetSpot(m) {
    const pl = this.state.turn
    if (m.to === OFF) {
      const b = this.offBox(pl)
      return this.sp(b.x + b.w / 2, b.y + b.h / 2, pl)
    }
    const n = rules.count(this.state, m.to, pl)
    return this.spot(m.to, n, n + 1)
  }

  /** The point, bar or tray under a finger. */
  placeAt(x, y, pl) {
    const l = this.lp(x, y, pl), b = this.offBox(pl)
    if (l.x > b.x - 12 && l.y > b.y - 12 && l.y < b.y + b.h + 6) return OFF
    if (Math.abs(y - this.midY) > this.half + 8) return null
    if (Math.abs(x - this.barSpot(0, 0).x) < BAR_W / 2 + 2) return BAR
    const low = y > this.midY
    for (let i = low ? 0 : 12; i < (low ? 12 : 24); i++) if (Math.abs(x - this.column(i)) <= this.cw / 2 + 0.5) return i
    return null
  }

  /** The board is shared, so whoever's turn it is may touch either side of it. */
  touchDown(id, x, y) {
    const s = this.state, pl = s.turn
    if (this.over) return
    if (this.phase === 'roll') {
      const l = this.lp(x, y, pl), b = this.buttonAt()
      if (Math.abs(l.x - b.x) < 82 && Math.abs(l.y - b.y) < 30) this.roll()
      return
    }
    if (this.phase !== 'move' || this.flying.some(f => this.time - f.t0 < MOVE_TIME)) return
    const at = this.placeAt(x, y, pl)
    if (at === null) return
    const legal = rules.moves(s)
    // Two dice can lead to the same place when bearing off: the smaller one is used first.
    const move = this.from !== null && legal.filter(m => m.from === this.from && m.to === at).sort((a, b) => a.die - b.die)[0]
    if (move) return this.play(move)
    this.from = legal.some(m => m.from === at) ? at : null
    if (this.from !== null) buzz(8)
  }

  roll() {
    this.phase = 'rolling'
    this.rolled = rules.roll()
    sfx('tap')
    this.after(ROLL_TIME, () => {
      buzz(20)
      this.state = { ...this.state, dice: [...this.rolled] }
      this.phase = 'move'
      this.next()
    })
  }

  /** Carries on with the turn, or ends it when nothing more can be played. */
  next() {
    const s = this.state
    if (s.dice.length && rules.moves(s).length) {
      if (s.bar[s.turn]) this.from = BAR
      return
    }
    const stuck = s.dice.length > 0
    this.phase = 'stuck'
    if (stuck) this.pop('No moves!', { players: [s.turn], size: 34 })
    this.after(stuck ? 1.3 : 0.45, () => {
      this.state = { ...this.state, turn: other(s.turn), dice: [] }
      this.rolled = []
      this.phase = 'roll'
    })
  }

  play(m) {
    const s = this.state, pl = s.turn
    const a = m.from === BAR ? this.barSpot(pl, s.bar[pl] - 1) : this.spot(m.from, rules.count(s, m.from, pl) - 1, rules.count(s, m.from, pl))
    const n = rules.play(s, m), count = m.to === OFF ? 0 : rules.count(n, m.to, pl)
    const b = m.to === OFF ? this.offSpot(pl, n.off[pl] - 1) : this.spot(m.to, count - 1, count)
    this.flying.push({ pl, a, b, t0: this.time, key: `${pl}${m.to}` })
    if (n.hit) {
      this.flying.push({ pl: other(pl), a: b, b: this.barSpot(other(pl), n.bar[other(pl)] - 1), t0: this.time, key: `${other(pl)}${BAR}` })
      this.after(MOVE_TIME, () => {
        this.spark(b.x, b.y, 1)
        this.shake(6)
        buzz(40)
        this.pop('Hit!', { players: [pl], size: 40, color: C.yellow, hold: 0.3 })
      })
    }
    this.after(MOVE_TIME, () => buzz(12))
    if (m.to === OFF) this.after(MOVE_TIME, () => this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.yellow, C.white], 10))
    this.state = n
    this.from = null
    const won = rules.winner(n)
    if (won !== null) return this.after(MOVE_TIME + 0.1, () => this.finish(won))
    this.next()
  }
}
