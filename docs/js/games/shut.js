// Shut the Box (rules in rules/shut.js): each player has a box of nine tiles and they roll in turn. Shut tiles that add
// up to the roll; with none to shut you are out of the round. The smaller sum left wins it. First to 2 rounds.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, outline, toon, paintTexture } from '../three-kit.js'
import { dice3, tumble, lay } from '../dice3.js'
import * as rules from '../rules/shut.js'

const WIN = 2, DIE = 40, ROLL_TIME = 0.7, TILE_H = 62

export class ShutTheBox extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll, then shut tiles that add up to it · the least left wins' }

  build() {
    this.score = [0, 0]
    this.first = Math.random() < 0.5 ? 0 : 1
    this.tw = (this.W - 34) / 9
    this.boxY = Math.max(130, Math.min(this.H * 0.38, 165))
    this.deal()
  }

  deal() {
    this.open = PLAYERS.map(() => [...rules.TILES])
    this.out = [false, false]
    this.turn = this.first
    this.picked = []
    this.roll = [3, 4]
    this.yaw = [0.2, -0.25]
    // 'roll', 'rolling', 'pick', 'stuck', 'over'
    this.phase = 'roll'
    this.flips = PLAYERS.map(() => rules.TILES.map(() => 0))
  }

  tileX(i) { return this.W / 2 + (i - 4) * this.tw }
  diceY() { return Math.min(this.H - 62, this.boxY + 120) }
  buttonAt() { return { x: this.W / 2, y: 48 } }
  get sum() { return this.roll.reduce((a, b) => a + b, 0) }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.boxY, pl), w = this.W - 4, h = TILE_H + 46
      box(ctx, p.x - w / 2, p.y - h / 2 + 7, w, h, 'rgba(20,14,40,0.4)', { r: 18 })
      box(ctx, p.x - w / 2, p.y - h / 2, w, h, '#B4773F', { stroke: C.ink, line: 5, r: 18 })
      box(ctx, p.x - w / 2 + 9, p.y - h / 2 + 9, w - 18, h - 18, '#2F7D55', { stroke: C.ink, line: 3, r: 11 })
      const d = this.sp(this.W / 2, this.diceY(), pl)
      ctx.beginPath()
      ctx.ellipse(d.x, d.y, 106, 46, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.setLineDash([10, 9])
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
      ctx.setLineDash([])
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.tiles3 = PLAYERS.map(pl => rules.TILES.map(n => {
      const g = new THREE.Group(), lid = new THREE.Group(), w = this.tw - 5
      const side = toon('#F2C88E'), top = toon('#FFFFFF', { map: paintTexture(w, TILE_H, c => {
        c.fillStyle = '#FFE7BD'
        c.fillRect(0, 0, w, TILE_H)
        c.fillStyle = PLAYER_COLOR[pl]
        c.fillRect(0, TILE_H - 11, w, 11)
        c.fillRect(0, 0, w, 5)
        label(c, String(n), w / 2, TILE_H / 2 - 2, 27, { fill: C.ink, outline: null })
      }) })
      const under = toon('#8A5A33')
      const m = outline(new THREE.Mesh(new THREE.BoxGeometry(w, 11, TILE_H), [side, side, top, under, side, side]), [1 + 4 / w, 1.35, 1 + 4 / TILE_H])
      m.castShadow = true
      // It turns around its far edge, like a lid.
      m.position.set(0, 5.5, TILE_H / 2)
      lid.add(m)
      lid.position.z = -TILE_H / 2
      g.add(lid)
      g.lid = lid
      g.rotation.y = this.angle(pl)
      return v.add(g)
    }))
    this.dice = dice3(v, 2, DIE * 0.8)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, pl = this.turn
    const can = this.phase === 'pick' ? rules.useful(this.open[pl], this.picked, this.sum) : new Set()
    for (const who of PLAYERS) rules.TILES.forEach((n, i) => {
      const m = this.tiles3[who][i], shut = !this.open[who].includes(n), up = who === pl && (this.picked.includes(n) ? 16 : can.has(n) ? 3 + Math.sin(t * 6 + i) * 3 : 0)
      const f = this.flips[who]
      f[i] += ((shut ? 1 : 0) - f[i]) * 0.16
      v.at(m, this.sp(this.tileX(i), this.boxY, who), 2 + (up || 0) + Math.sin(f[i] * Math.PI) * 24)
      // Shut: turned over on the spot, showing the dark wooden back.
      m.lid.rotation.x = 0
      m.lid.children[0].rotation.z = f[i] * Math.PI
      m.scale.setScalar(1 - f[i] * 0.12)
    })
    this.dice.forEach((d, i) => {
      d.visible = i < this.roll.length
      const p = this.sp(this.W / 2 + (this.roll.length === 1 ? 0 : i ? 34 : -34), this.diceY(), pl)
      if (this.phase === 'rolling') v.at(d, p, tumble(d, t, i, DIE * 0.8))
      else {
        lay(d, this.roll[i] ?? 1, this.angle(pl) + this.yaw[i])
        v.at(d, p, DIE * 0.4)
      }
    })
    v.draw(ctx)
    if (this.phase === 'pick') for (const n of this.picked) {
      const p = this.sp(this.tileX(n - 1), this.boxY + TILE_H / 2 + 16, pl)
      circle(ctx, p.x, p.y, 7)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, pl)
    const b = this.buttonAt()
    for (const who of PLAYERS) {
      const p = this.sp(b.x, b.y, who), q = this.sp(34, this.diceY(), who)
      label(ctx, String(rules.total(this.open[who])), q.x, q.y, 30, { angle: this.angle(who), fill: this.out[who] ? C.yellow : C.white })
      const tag = this.sp(34, this.diceY() - 24, who)
      label(ctx, this.out[who] ? 'out' : 'left', tag.x, tag.y, 13, { angle: this.angle(who) })
      for (let k = 0; k < WIN; k++) {
        const s = this.sp(this.W - 44 + k * 26, this.diceY(), who)
        label(ctx, '★', s.x, s.y, 25, { angle: this.angle(who), fill: k < this.score[who] ? C.yellow : 'rgba(255,255,255,0.3)' })
      }
      if (this.over || this.phase === 'over') continue
      if (who === pl && this.phase === 'roll') this.button(ctx, rules.dice(this.open[pl]) === 1 ? 'Roll one' : 'Roll', b, pl, C.yellow, 150)
      else label(ctx, who !== pl ? 'Waiting…' : this.phase === 'pick' ? `Shut ${this.sum - rules.total(this.picked)}` : this.phase === 'stuck' ? `No ${this.sum}!` : '', p.x, p.y, 24, { angle: this.angle(who), alpha: who === pl ? 1 : 0.6, fill: who === pl && this.phase === 'pick' ? C.yellow : C.white })
    }
  }

  touchDown(id, x, y, who) {
    const pl = this.turn
    if (this.over || who !== pl) return
    const l = this.lp(x, y, pl), b = this.buttonAt()
    if (this.phase === 'roll') {
      if ((Math.abs(l.x - b.x) < 92 && Math.abs(l.y - b.y) < 34) || (Math.abs(l.x - this.W / 2) < 100 && Math.abs(l.y - this.diceY()) < 46)) this.throwDice()
      return
    }
    if (this.phase !== 'pick' || Math.abs(l.y - this.boxY) > TILE_H / 2 + 24) return
    const n = Math.round((l.x - this.W / 2) / this.tw) + 5
    if (n < 1 || n > 9) return
    if (this.picked.includes(n)) this.picked = this.picked.filter(k => k !== n)
    else if (rules.useful(this.open[pl], this.picked, this.sum).has(n)) this.picked.push(n)
    else return sfx('splat')
    buzz(8)
    if (rules.total(this.picked) === this.sum) this.shut()
  }

  throwDice() {
    const pl = this.turn, n = rules.dice(this.open[pl])
    this.phase = 'rolling'
    this.roll = Array(n).fill(1)
    sfx('tap')
    buzz(12)
    this.after(ROLL_TIME, () => {
      this.roll = this.roll.map(() => 1 + Math.floor(Math.random() * 6))
      this.yaw = [Math.random() - 0.5, Math.random() - 0.5]
      buzz(18)
      if (rules.ways(this.open[pl], this.sum).length) {
        this.phase = 'pick'
        return
      }
      this.phase = 'stuck'
      this.out[pl] = true
      this.pop(`No ${this.sum}: out!`, { players: [pl], at: { x: this.W / 2, y: this.boxY }, size: 34, color: C.red, hold: 0.7 })
      sfx('splat')
      this.after(1.3, () => this.next())
    })
  }

  shut() {
    const pl = this.turn, p = this.sp(this.W / 2, this.boxY, pl)
    this.phase = 'shutting'
    this.after(0.25, () => {
      this.open[pl] = this.open[pl].filter(n => !this.picked.includes(n))
      for (const n of this.picked) {
        const q = this.sp(this.tileX(n - 1), this.boxY, pl)
        this.spark(q.x, q.y, 0.6, C.yellow)
      }
      this.picked = []
      sfx('hit')
      if (!this.open[pl].length) {
        this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
        this.pop('Shut the box!', { players: [pl], size: 44, color: C.yellow, hold: 0.9 })
        return this.roundWon(pl)
      }
      this.after(0.4, () => this.next())
    })
  }

  next() {
    const o = other(this.turn)
    if (!this.out[o]) this.turn = o
    else if (this.out[this.turn]) return this.judge()
    this.phase = 'roll'
  }

  judge() {
    const [a, b] = this.open.map(rules.total)
    for (const pl of PLAYERS) this.pop(String([a, b][pl]), { players: [pl], size: 60, color: PLAYER_COLOR[pl], hold: 0.9 })
    if (a === b) return this.roundWon(null)
    this.roundWon(a < b ? 0 : 1)
  }

  roundWon(pl) {
    this.phase = 'over'
    if (pl === null) this.pop('Same sum!', { at: { x: this.W / 2, y: this.boxY }, size: 36 })
    else {
      this.score[pl]++
      const p = this.sp(this.W / 2, this.diceY(), pl)
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 24)
      buzz(25)
      if (this.score[pl] >= WIN) return this.after(1, () => this.finish(pl))
    }
    this.after(2, () => {
      this.first = other(this.first)
      this.deal()
    })
  }
}
