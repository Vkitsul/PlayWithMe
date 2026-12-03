// Dice Push (rules in rules/push.js): roll, pick a face, push that lane's token. Keep going for more or
// stop before a roll leaves you nothing to pick. Three lanes win.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, puck, toon, outline, paintTexture, canvasTexture } from '../three-kit.js'
import * as rules from '../rules/push.js'

const DIE = 42, ROLL_TIME = 0.55, BUST_PAUSE = 1.3
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}
const LANE_COLORS = ['#FF8A5C', '#FFC93D', '#6CCB5F', '#3FC7C9', '#7C9BFF', '#C98CFF']

function pips(c, n, x, y, size) {
  c.fillStyle = C.ink
  for (const [px, py] of PIPS[n]) {
    circle(c, x + px * size * 0.26, y + py * size * 0.26, size * 0.09)
    c.fill()
  }
}

export class DicePush extends Scene {
  get countdown() { return false }
  get hint() { return 'Pick a face to push its lane · roll again or stop · 3 lanes win' }

  build() {
    this.state = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.values = []
    // 'roll' (before a roll), 'rolling', 'pick', 'choose' (roll again or stop), 'bust'.
    this.phase = 'roll'
    this.rolling = 0
    this.shown = Array(6).fill(0)
    this.half = Math.max(84, this.H - 188)
    this.step = (this.half - 24) / rules.END
    this.lw = (this.W - 12) / 6
    this.r = Math.min(this.lw * 0.36, this.step * 0.5, 22)
  }

  laneX(k) { return this.field.x + 6 + this.lw * (k + 0.5) }
  /** Scene y of a token `m` steps from the middle: positive is towards Red. */
  markY(m) { return this.midY - m * this.step }
  dieAt(k, n, pl) { return this.sp(this.W / 2 + (k - (n - 1) / 2) * (Math.min(DIE + 12, (this.W - 20) / 6)), 150, pl) }
  buttonAt(k) { return { x: this.W / 2 + (k === null ? 0 : k ? 84 : -84), y: 58 } }

  drawStatic(ctx) {
    ctx.fillStyle = '#3E5C8A'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let y = 0; y < this.h; y += 40) box(ctx, 0, y, this.w, 20, 'rgba(255,255,255,0.04)')
    const top = this.midY - this.half
    box(ctx, this.field.x, top - 4, this.W, this.half * 2 + 8, C.cream, { stroke: C.ink, line: 5, r: 20 })
    for (let k = 0; k < 6; k++) {
      const x = this.laneX(k) - this.lw / 2 + 3, w = this.lw - 6
      box(ctx, x, top + 4, w, this.half * 2 - 8, LANE_COLORS[k], { r: 14 })
      for (const pl of PLAYERS) box(ctx, x, pl ? this.midY + this.half - 4 - this.step * 0.8 : top + 4, w, this.step * 0.8, PLAYER_COLOR[pl], { r: 14 })
      for (let m = -rules.END; m <= rules.END; m++) {
        circle(ctx, this.laneX(k), this.markY(m), m === 0 ? 6 : 4.5)
        ctx.fillStyle = m === 0 ? C.ink : 'rgba(36,33,59,0.35)'
        ctx.fill()
      }
    }
  }

  /** Cube faces: +x 2, -x 5, +y 1, -y 6, +z 3, -z 4 (opposite faces add up to 7). */
  build3D() {
    const v = new View3D(this, { floor: false }), S = DIE * 0.84
    const mats = [2, 5, 1, 6, 3, 4].map(n => toon('#FFFFFF', { map: paintTexture(DIE, DIE, c => {
      c.fillStyle = '#FFFDF7'
      c.fillRect(0, 0, DIE, DIE)
      pips(c, n, DIE / 2, DIE / 2, DIE)
    }) }))
    this.dice3 = Array.from({ length: rules.DICE }, () => {
      const cube = outline(new THREE.Mesh(new THREE.BoxGeometry(S, S, S), mats), [1.08, 1.08, 1.08])
      cube.castShadow = true
      const g = new THREE.Group()
      g.add(cube)
      g.cube = cube
      return v.add(g)
    })
    // Rotations that bring each value to the top.
    const e = (x, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z))
    this.up3 = { 1: e(0, 0), 6: e(Math.PI, 0), 2: e(0, Math.PI / 2), 5: e(0, -Math.PI / 2), 3: e(-Math.PI / 2, 0), 4: e(Math.PI / 2, 0) }
    this.tokens3 = Array.from({ length: 6 }, (_, k) => v.add(puck('#FFFDF7', this.r, 14, canvasTexture(192, 192, c => {
      c.fillStyle = '#FFFDF7'
      c.fillRect(0, 0, 192, 192)
      pips(c, k + 1, 96, 96, 150)
    }))))
    this.flags3 = new Pieces(v, pl => puck(PLAYER_COLOR[pl], this.r * 1.25, 8))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), s = this.state, S = DIE * 0.84, t = this.time
    const faces = this.phase === 'pick' ? rules.usable(s, this.values) : []
    for (let k = 0; k < 6; k++) {
      // Where the token was before this turn's moves, while they are still at risk.
      if (s.pending[k]) {
        circle(ctx, this.laneX(k), this.markY(s.marks[k]), this.r)
        ctx.setLineDash([5, 5])
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.setLineDash([])
      }
      if (faces.includes(k + 1)) {
        circle(ctx, this.laneX(k), this.markY(this.shown[k]), this.r + 7 + Math.sin(t * 7) * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.75)'
        ctx.fill()
      }
    }
    this.flags3.begin()
    for (let k = 0; k < 6; k++) {
      const p = { x: this.laneX(k), y: this.markY(this.shown[k]) }, o = s.owner[k]
      if (o !== null) this.flags3.put(o, p)
      v.at(this.tokens3[k], p, o !== null ? 8 : s.pending[k] ? 6 + Math.sin(t * 6 + k) * 3 : 0)
    }
    // Dice waiting to be rolled lie in a row too, so it is clear how many are left.
    const n = this.phase === 'roll' || this.phase === 'choose' ? s.dice : this.values.length
    this.dice3.forEach((die, k) => {
      die.visible = k < n && !this.over
      if (!die.visible) return
      const p = this.dieAt(k, n, s.turn), value = this.values[k]
      const idle = this.phase === 'roll' || this.phase === 'choose'
      if (this.rolling > 0) {
        const a = t * 14 + k * 1.7
        die.cube.quaternion.setFromEuler(new THREE.Euler(a, a * 1.3, a * 0.7))
        v.at(die, p, S / 2 + Math.abs(Math.sin(a * 0.8)) * 30)
      } else {
        const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), idle ? Math.sin(t * 3 + k) * 0.12 : (k % 2 ? 1 : -1) * 0.08)
        die.cube.quaternion.copy(yaw).multiply(this.up3[value ?? 1])
        const ok = faces.includes(value)
        v.at(die, p, S / 2 + (ok ? 8 + Math.sin(t * 7 + value) * 3 : 0))
      }
      die.scale.setScalar(idle || this.rolling > 0 || faces.includes(value) ? 1 : 0.78)
    })
    v.draw(ctx)
    this.drawTurnBar(ctx, s.turn)
    const text = { roll: 'Roll the dice!', rolling: 'Rolling…', pick: 'Pick a face', choose: 'Roll again or stop?', bust: 'Nothing to pick!' }[this.phase]
    this.drawTurnText(ctx, s.turn, 100, text)
    if (this.over) return
    for (const pl of PLAYERS) {
      const p = this.sp(this.W - 30, 14, pl)
      label(ctx, `${rules.lanes(s, pl)}/${rules.LANES_TO_WIN}`, p.x, p.y, 22, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
    if (this.phase === 'roll') this.button(ctx, 'Roll', this.buttonAt(null), s.turn, C.yellow)
    if (this.phase === 'choose') {
      this.button(ctx, `Roll ${s.dice}`, this.buttonAt(0), s.turn, C.yellow)
      this.button(ctx, 'Stop', this.buttonAt(1), s.turn, '#8FE0A8')
    }
  }

  touchDown(id, x, y, pl) {
    const s = this.state
    if (this.over || pl !== s.turn) return
    const l = this.lp(x, y, pl)
    const on = b => Math.abs(l.x - b.x) < 78 && Math.abs(l.y - b.y) < 27
    if (this.phase === 'roll' && on(this.buttonAt(null))) return this.roll()
    if (this.phase === 'choose') {
      if (on(this.buttonAt(0))) return this.roll()
      if (on(this.buttonAt(1))) return this.stop()
    }
    if (this.phase !== 'pick') return
    const k = this.values.findIndex((_, k) => {
      const d = this.dieAt(k, this.values.length, pl)
      return Math.abs(d.x - x) < DIE / 2 + 5 && Math.abs(d.y - y) < DIE / 2 + 14
    })
    if (k >= 0) this.pick(this.values[k])
  }

  roll() {
    this.values = rules.roll(this.state.dice)
    this.phase = 'rolling'
    this.rolling = ROLL_TIME
    buzz(20)
  }

  pick(face) {
    const s = this.state
    if (!rules.usable(s, this.values).includes(face)) return
    this.state = rules.pick(s, face, this.values)
    const lane = face - 1
    this.tween(this.shown, lane, rules.standing(this.state, lane), 0.4)
    this.values = []
    buzz(16)
    if (this.state.dice > 0) {
      this.phase = 'choose'
      return
    }
    this.pop('All dice used!', { players: [s.turn], size: 34, color: C.yellow, hold: 0.4 })
    this.stop()
  }

  stop() {
    const pl = this.state.turn, before = rules.lanes(this.state, pl), owned = this.state.owner
    this.state = rules.bank(this.state)
    this.state.owner.forEach((o, k) => {
      if (o === pl && owned[k] === null) this.confetti(this.laneX(k), this.markY(this.state.marks[k]), [PLAYER_COLOR[pl], C.yellow, C.white], 18)
    })
    this.phase = 'roll'
    this.values = []
    sfx('pop')
    const won = rules.lanes(this.state, pl) - before
    if (won) {
      this.pop(won > 1 ? `${won} lanes!` : 'Lane won!', { players: [pl], size: 42, color: C.yellow })
      buzz(35)
    }
    const w = rules.winner(this.state)
    if (w !== null) this.finish(w)
  }

  tick(dt) {
    if (this.rolling <= 0) return
    this.rolling -= dt
    if (this.rolling > 0) return
    if (rules.usable(this.state, this.values).length) {
      this.phase = 'pick'
      return
    }
    const pl = this.state.turn
    this.phase = 'bust'
    this.pop('Bust!', { players: [pl], size: 52, color: C.red })
    this.pop('Phew!', { players: [other(pl)], size: 36, color: C.yellow })
    this.shake(8)
    buzz(45)
    this.after(BUST_PAUSE, () => {
      this.state = rules.bust(this.state)
      this.state.marks.forEach((m, k) => this.tween(this.shown, k, m, 0.4))
      this.values = []
      this.phase = 'roll'
    })
  }
}
