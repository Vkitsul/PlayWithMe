// Five Dice: the classic 13-box dice game (rules in rules/dice.js). The dice sit on the center line,
// where both players can read them; each player has their own scorecard and Roll button.

import { Scene, PLAYERS, other, leader, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, label, circle } from '../draw.js'
import { THREE, View3D, Pieces, puck, toon, outline, paintTexture } from '../three-kit.js'
import * as dice from '../rules/dice.js'

const DIE = 48, GAP = 12, ROLL_TIME = 0.5
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}

export class FiveDice extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll up to 3 times · tap dice to keep them · then pick a box' }

  build() {
    this.cards = [{}, {}]
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.values = [1, 2, 3, 4, 5]
    this.held = [false, false, false, false, false]
    this.spin = [0, 0, 0, 0, 0]
    this.rolls = 0
    this.rolling = 0
    this.opts = null
    this.top = this.H * 0.6
    this.rowH = Math.min(30, (this.top - 34) / 7)
    this.colW = (this.W - 34) / 2
  }

  dieAt(k) { return { x: this.field.x + this.W / 2 + (k - 2) * (DIE + GAP), y: this.midY } }
  rollAt() { return { x: this.W / 2, y: this.H * 0.73 } }
  /** Local left edge and center y of a scorecard row; column 0 is the upper section plus its bonus row. */
  rowAt(col, row) { return { x: col === 0 ? 12 : 22 + this.colW, y: this.top - row * this.rowH } }
  cellOf(cat) {
    const u = dice.UPPER.indexOf(cat)
    return u >= 0 ? [0, u] : [1, dice.CATS.indexOf(cat) - 6]
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#3B3F7A'
    ctx.fillRect(0, 0, this.w, this.h)
    // A felt strip for the dice along the center line.
    box(ctx, this.field.x, this.midY - DIE / 2 - 12, this.W, DIE + 24, '#2B9B76', { stroke: C.ink, line: 3, r: 18 })
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const y0 = this.top - 6 * this.rowH - this.rowH / 2 - 30, y1 = this.top + this.rowH / 2 + 6
      box(ctx, 4, y0, this.W - 8, y1 - y0, C.cream, { stroke: C.ink, line: 3, r: 14 })
    })
  }

  drawDie(ctx, x, y, v, angle, held, pl) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    box(ctx, -DIE / 2 + 1.5, -DIE / 2 + 3, DIE, DIE, 'rgba(36,33,59,0.35)', { r: 10 })
    box(ctx, -DIE / 2, -DIE / 2, DIE, DIE, C.white, { stroke: held ? PLAYER_COLOR[pl] : C.ink, line: held ? 5 : 3, r: 10 })
    ctx.fillStyle = C.ink
    for (const [px, py] of PIPS[v]) {
      circle(ctx, px * DIE * 0.27, py * DIE * 0.27, DIE * 0.085)
      ctx.fill()
    }
    ctx.restore()
  }

  /** One cube per die. Faces: +x 2, -x 5, +y 1, -y 6, +z 3, -z 4 (opposite faces add up to 7). */
  build3D() {
    const v = new View3D(this, { floor: false }), S = DIE * 0.82
    const face = n => toon('#FFFFFF', { map: paintTexture(DIE, DIE, c => this.drawDie(c, DIE / 2, DIE / 2 - 1.5, n, 0, false, 0)) })
    const mats = [2, 5, 1, 6, 3, 4].map(face)
    this.dice3 = this.values.map(() => {
      const cube = outline(new THREE.Mesh(new THREE.BoxGeometry(S, S, S), mats), [1.07, 1.07, 1.07])
      cube.castShadow = true
      const g = new THREE.Group()
      g.add(cube)
      g.cube = cube
      return v.add(g)
    })
    this.pads3 = new Pieces(v, pl => puck(PLAYER_COLOR[pl], DIE * 0.6, 6))
    // Rotations that bring each value to the top.
    const e = (x, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z))
    this.up3 = { 1: e(0, 0), 6: e(Math.PI, 0), 2: e(0, Math.PI / 2), 5: e(0, -Math.PI / 2), 3: e(-Math.PI / 2, 0), 4: e(Math.PI / 2, 0) }
    return v
  }

  draw(ctx) {
    const rolling = this.rolling > 0
    const v = (this.v3 ??= this.build3D()), S = DIE * 0.82
    this.pads3.begin()
    this.values.forEach((value, k) => {
      const p = this.dieAt(k), die = this.dice3[k]
      const tumbling = rolling && !this.held[k]
      if (this.held[k]) this.pads3.put(this.turn, p)
      const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -this.spin[k])
      if (tumbling) {
        // Spinning in the air: a quick wobble on every axis and a little hop.
        const t = this.time * 14 + k * 1.7
        die.cube.quaternion.setFromEuler(new THREE.Euler(t, t * 1.3, t * 0.7))
        v.at(die, p, S / 2 + Math.abs(Math.sin(t * 0.8)) * 30)
      } else {
        die.cube.quaternion.copy(yaw).multiply(this.up3[value])
        v.at(die, p, S / 2 + (this.held[k] ? 8 : 0))
      }
      die.cube.position.y = 0
    })
    v.draw(ctx)
    for (const pl of PLAYERS) this.drawCard(ctx, pl)
  }

  drawCard(ctx, pl) {
    const card = this.cards[pl], angle = this.angle(pl)
    const mine = pl === this.turn && !this.over
    const showOpts = mine && this.opts && this.rolling <= 0
    const row = (col, r, name, value, state) => {
      const at = this.rowAt(col, r)
      const left = this.sp(at.x + 8, at.y, pl), right = this.sp(at.x + this.colW - 8, at.y, pl), mid = this.sp(at.x + this.colW / 2, at.y, pl)
      if (state === 'option') box(ctx, mid.x - this.colW / 2, mid.y - this.rowH / 2 + 2, this.colW, this.rowH - 4, 'rgba(255,201,61,0.45)', { r: 8 })
      label(ctx, name, left.x, left.y, 13, { fill: C.ink, outline: null, angle, align: 'left' })
      if (value !== '') {
        label(ctx, String(value), right.x, right.y, 15,
          { fill: state === 'option' ? PLAYER_COLOR[pl] : C.ink, outline: null, angle, align: 'right' })
      }
    }
    dice.CATS.forEach(cat => {
      const [col, r] = this.cellOf(cat)
      const done = card[cat] !== undefined
      const opt = showOpts && this.opts[cat] !== undefined
      row(col, r, dice.LABELS[cat], done ? card[cat] : opt ? this.opts[cat] : '', done ? 'done' : opt ? 'option' : '')
    })
    const up = dice.upperSum(card)
    row(0, 6, 'Bonus', dice.upperBonus(card) ? '+35' : `${up}/63`, '')
    const totalAt = this.sp(this.W / 2, this.top - 6 * this.rowH - this.rowH / 2 - 15, pl)
    const extra = card.extra ? `  (+${card.extra})` : ''
    label(ctx, `Total ${dice.total(card)}${extra}`, totalAt.x, totalAt.y, 18, { fill: PLAYER_COLOR[pl], angle })
    if (this.over) return
    // Roll button.
    const r = this.rollAt(), p = this.sp(r.x, r.y, pl)
    const canRoll = mine && this.rolls < 3 && this.rolling <= 0
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(angle)
    box(ctx, -80, -20, 160, 42, C.ink, { r: 21 })
    box(ctx, -80, -23, 160, 42, canRoll ? C.yellow : 'rgba(255,255,255,0.25)', { stroke: C.ink, line: 3, r: 21 })
    const text = !mine ? 'Waiting…' : this.rolls === 0 ? 'ROLL' : this.rolls < 3 ? `ROLL (${3 - this.rolls} left)` : 'Pick a box'
    label(ctx, text, 0, -2, 18, { fill: C.ink, outline: null })
    ctx.restore()
    const filled = dice.CATS.filter(k => card[k] !== undefined).length
    const rd = this.sp(this.W / 2, r.y + 34, pl)
    label(ctx, `Round ${Math.min(13, filled + 1)}/13`, rd.x, rd.y, 13, { fill: 'rgba(255,255,255,0.7)', outline: null, angle })
  }

  touchDown(id, x, y, pl) {
    if (this.over || this.rolling > 0) return
    // The dice straddle the center line, so either player's half may receive the tap.
    const k = this.values.findIndex((_, k) => {
      const d = this.dieAt(k)
      return Math.abs(d.x - x) < DIE / 2 + 4 && Math.abs(d.y - y) < DIE / 2 + 8
    })
    if (k >= 0) {
      if (this.rolls > 0 && this.rolls < 3) {
        this.held[k] = !this.held[k]
        buzz(8)
      }
      return
    }
    if (pl !== this.turn) return
    const l = this.lp(x, y, pl), r = this.rollAt()
    if (Math.abs(l.x - r.x) < 80 && Math.abs(l.y - r.y) < 24) return this.roll()
    if (!this.opts) return
    for (const cat of Object.keys(this.opts)) {
      const [col, row] = this.cellOf(cat), at = this.rowAt(col, row)
      if (l.x > at.x && l.x < at.x + this.colW && Math.abs(l.y - at.y) < this.rowH / 2) return this.choose(cat)
    }
  }

  roll() {
    if (this.rolls >= 3) return
    this.rolls++
    this.values = this.values.map((v, k) => (this.held[k] ? v : 1 + Math.floor(Math.random() * 6)))
    this.spin = this.spin.map((a, k) => (this.held[k] ? a : (Math.random() - 0.5) * 0.3))
    this.rolling = ROLL_TIME
    this.opts = dice.options(this.cards[this.turn], this.values)
    buzz(20)
  }

  tick(dt) {
    if (this.rolling <= 0) return
    this.rolling -= dt
    if (this.rolling <= 0 && Math.max(...this.values) === Math.min(...this.values)) {
      this.pop('FIVE!', { players: [this.turn], size: 56, color: C.yellow, hold: 0.8 })
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[this.turn], C.white, C.yellow], 50)
    }
  }

  choose(cat) {
    const pl = this.turn, card = this.cards[pl]
    const extraBefore = card.extra || 0
    dice.score(card, cat, this.values)
    if ((card.extra || 0) > extraBefore) this.pop('+100 bonus!', { players: [pl], size: 36, color: C.yellow })
    else this.pop(`+${card[cat]}`, { players: [pl], at: { x: this.W / 2, y: this.H * 0.86 }, size: 34, hold: 0.3 })
    buzz(15)
    this.rolls = 0
    this.opts = null
    this.held = [false, false, false, false, false]
    if (this.cards.every(dice.full)) {
      this.finish(leader(this.cards.map(dice.total)))
      return
    }
    this.turn = other(pl)
  }
}
