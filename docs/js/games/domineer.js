// Domineering (rules in rules/domineer.js): Blue lays dominoes upright, Red sideways. No room left and you lose.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { THREE, View3D, block } from '../three-kit.js'
import * as rules from '../rules/domineer.js'

const { N } = rules, TALL = 20

export class Domineering extends Scene {
  get countdown() { return false }
  get hint() { return 'Blue lays upright, Red sideways · no room left and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 200) / N)
    this.aim = null
    this.laid = []
  }

  at(i) { return { x: this.w / 2 + (i % N - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  /** The middle of a domino. */
  mid(i, pl) {
    const a = this.at(i), b = this.at(rules.second(i, pl))
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const k = this.cell, s = N * k, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x - 11, y - 2, s + 22, s + 24, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, x - 11, y - 11, s + 22, s + 22, '#4B6B57', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 1, p.y - k / 2 + 1, k - 2, k - 2, (i + Math.floor(i / N)) % 2 ? '#DDE9D2' : '#F7F4E3', { r: 6 })
    }
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.beginPath()
    ctx.roundRect(x - 1, y - 1, s + 2, s + 2, 8)
    ctx.stroke()
  }

  domino3(pl) {
    const k = this.cell, long = k * 2 - 7, w = k - 7, g = block(PLAYER_COLOR[pl], pl ? long : w, TALL, pl ? w : long), r = k * 0.5
    const ink = new THREE.MeshBasicMaterial({ color: C.ink }), white = new THREE.MeshBasicMaterial({ color: '#FFFDF7' }), face = new THREE.Group()
    for (const q of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 14, 10), white), dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 10, 8), ink)
      eye.scale.y = dot.scale.y = 0.4
      eye.position.set(q * r * 0.36, TALL, -r * 0.1)
      dot.position.set(q * r * 0.36, TALL + r * 0.08, -r * 0.14)
      face.add(eye, dot)
    }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(r * 0.2, r * 0.055, 8, 14, Math.PI), ink)
    mouth.rotation.x = Math.PI / 2
    mouth.position.set(0, TALL + 0.4, r * 0.28)
    face.add(mouth)
    face.rotation.y = this.angle(pl)
    g.add(face)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.ghost3 = PLAYERS.map(pl => v.add(this.domino3(pl)))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, k = this.cell
    // Squares the side to move can still use.
    if (!this.over) {
      const free = new Set(rules.moves(s).flatMap(i => [i, rules.second(i, s.turn)]))
      for (const i of free) {
        const p = this.at(i)
        box(ctx, p.x - k / 2 + 4, p.y - k / 2 + 4, k - 8, k - 8, PLAYER_COLOR[s.turn] + '2E', { r: 6 })
      }
    }
    for (const d of this.laid) {
      d.mesh ??= v.add(this.domino3(d.pl))
      const u = Math.min(1, (t - d.t0) / 0.22), hop = this.over && this.won === d.pl ? Math.abs(Math.sin(t * 7 + d.i)) * 14 : 0
      v.at(d.mesh, this.mid(d.i, d.pl), (1 - u * u) * 60 + hop)
      // A small squash as it lands.
      const land = Math.max(0, 1 - (t - d.t0 - 0.22) / 0.2), q = u >= 1 ? Math.sin(land * Math.PI) * 0.16 : 0
      d.mesh.scale.set(1 + q, 1 - q, 1 + q)
    }
    this.ghost3.forEach((m, pl) => {
      m.visible = this.aim !== null && pl === s.turn
      if (m.visible) v.at(m, this.mid(this.aim, pl), 20 + Math.sin(t * 8) * 3)
    })
    if (this.aim !== null) for (const i of [this.aim, rules.second(this.aim, s.turn)]) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 1, p.y - k / 2 + 1, k - 2, k - 2, PLAYER_COLOR[s.turn] + '88', { r: 6 })
    }
    v.draw(ctx)
    this.drawTurnBar(ctx, s.turn)
    this.drawTurnText(ctx, s.turn, 46, 'Your turn')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 78, pl)
      label(ctx, `${pl ? 'Sideways' : 'Upright'} · room for ${rules.room(s, pl)}`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.9 })
    }
  }

  near(x, y) {
    let best = null
    for (const i of rules.moves(this.s)) {
      const p = this.mid(i, this.s.turn), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 1.1 && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    if (this.over || this.finger !== undefined) return
    const i = this.near(x, y)
    if (i === null) return
    this.finger = id
    this.aim = i
    buzz(6)
  }

  touchMove(id, x, y) {
    if (this.finger !== id) return
    const i = this.near(x, y)
    if (i !== this.aim && i !== null) sfx('tick')
    this.aim = i
  }

  touchUp(id) {
    if (this.finger !== id) return
    this.finger = undefined
    const i = this.aim, pl = this.s.turn
    this.aim = null
    if (i === null || this.over) return
    const p = this.mid(i, pl)
    this.s = rules.play(this.s, i)
    this.laid.push({ i, pl, t0: this.time })
    this.after(0.2, () => {
      this.puff(p.x, p.y, '#FFF6E4', 10, 6)
      sfx('tap')
      buzz(14)
    })
    const won = rules.winner(this.s)
    if (won === null) return
    this.pop('No room left!', { players: PLAYERS, size: 38, color: C.yellow, hold: 1 })
    for (const d of this.laid) if (d.pl === won) {
      const q = this.mid(d.i, won)
      this.confetti(q.x, q.y, [PLAYER_COLOR[won], C.white, C.yellow], 5)
    }
    this.finish(won)
  }
}
