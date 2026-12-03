// Ludo (rules in rules/ludo.js): roll, then tap a pawn. A six lets a pawn out and rolls again; landing on the other
// player's pawn sends it back. All three pawns home wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, toon, outline } from '../three-kit.js'
import { dice3, tumble, lay } from '../dice3.js'
import * as rules from '../rules/ludo.js'

const N = 11, DIE = 34, ROLL_TIME = 0.6, STEP = 0.13
/** The loop as [column, row], from Blue's start; Red's is half a lap on. */
const LOOP = (() => {
  const out = [], go = (c, r, dc, dr, n) => { for (let k = 0; k < n; k++) out.push([c + dc * k, r + dr * k]) }
  go(4, 10, 0, -1, 4); go(4, 6, -1, 0, 4); go(0, 6, 0, -1, 2); go(0, 4, 1, 0, 4)
  go(4, 4, 0, -1, 4); go(4, 0, 1, 0, 2); go(6, 0, 0, 1, 4); go(6, 4, 1, 0, 4)
  go(10, 4, 0, 1, 2); go(10, 6, -1, 0, 4); go(6, 6, 0, 1, 4); go(6, 10, -1, 0, 2)
  return out
})()
const YARD = [[1.2, 8.2], [2.8, 8.2], [2, 9.5]]

export class Ludo extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll, then tap a pawn · a six lets one out · bring all three home' }

  build() {
    this.state = rules.initial(Math.random() < 0.5 ? 0 : 1)
    // 'roll', 'rolling', 'move', 'walking', 'stuck'
    this.phase = 'roll'
    this.die = 6
    this.size = Math.min(this.W, this.field.h * 0.58)
    this.cell = this.size / N
    this.walk = null
    this.sent = []
  }

  grid(c, r, pl = 0) {
    const s = pl ? -1 : 1
    return { x: this.w / 2 + s * (c - 5) * this.cell, y: this.midY + s * (r - 5) * this.cell }
  }

  /** Where `pl`'s pawn number `i` stands at place `at`. */
  spot(pl, i, at) {
    if (at < 0) return this.grid(...YARD[i], pl)
    if (at >= rules.LOOP) return this.grid(5, 9 - (at - rules.LOOP), pl)
    return this.grid(...LOOP[at], pl)
  }

  buttonAt() { return { x: this.W / 2, y: (this.H - this.size / 2) / 2 + 12 } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    const s = this.size, x = this.w / 2 - s / 2, y = this.midY - s / 2, k = this.cell
    box(ctx, x - 3, y + 7, s + 6, s, 'rgba(36,33,59,0.35)', { r: 24 })
    box(ctx, x - 3, y - 3, s + 6, s + 6, '#FFF0CF', { stroke: C.ink, line: 5, r: 24 })
    for (const pl of PLAYERS) {
      // The yard, and two corners that only decorate.
      const a = this.grid(2, 8.8, pl), b = this.grid(8, 8.8, pl)
      box(ctx, a.x - k * 1.75, a.y - k * 1.75, k * 3.5, k * 3.5, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 18 })
      for (const q of YARD) {
        const p = this.grid(...q, pl)
        circle(ctx, p.x, p.y, k * 0.48)
        ctx.fillStyle = 'rgba(255,255,255,0.85)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      circle(ctx, b.x, b.y, k * 1.5)
      ctx.fillStyle = pl ? '#FFD56B' : '#9FE0B5'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.fillStyle = C.white
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const t = (i * Math.PI) / 5 - Math.PI / 2, d = k * (i % 2 ? 0.42 : 0.95)
        ctx.lineTo(b.x + Math.cos(t) * d, b.y + Math.sin(t) * d)
      }
      ctx.closePath()
      ctx.fill()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3
      ctx.stroke()
    }
    const dot = (p, fill, r = 0.43) => {
      circle(ctx, p.x, p.y, k * r)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.beginPath()
    LOOP.forEach(q => { const p = this.grid(...q); ctx.lineTo(p.x, p.y) })
    ctx.closePath()
    ctx.lineWidth = 6
    ctx.strokeStyle = C.ink
    ctx.stroke()
    LOOP.forEach((q, i) => dot(this.grid(...q), C.white))
    for (const pl of PLAYERS) {
      dot(this.grid(...LOOP[0], pl), PLAYER_COLOR[pl])
      for (let i = 0; i < rules.HOME; i++) dot(this.grid(5, 9 - i, pl), pl ? '#FF9AA4' : '#8FBDFF')
      // An arrow on the start square.
      const p = this.grid(...LOOP[0], pl)
      label(ctx, '▲', p.x, p.y, k * 0.42, { angle: this.angle(pl), outline: null })
    }
  }

  pawn3(pl) {
    const r = this.cell * 0.36, g = new THREE.Group(), color = PLAYER_COLOR[pl]
    const part = (geo, y, grow) => {
      const m = outline(new THREE.Mesh(geo, toon(color)), grow)
      m.position.y = y
      m.castShadow = true
      g.add(m)
      return m
    }
    part(new THREE.CylinderGeometry(r * 0.95, r * 1.08, r * 0.5, 24), r * 0.25, [1.1, 1.25, 1.1])
    part(new THREE.ConeGeometry(r * 0.82, r * 1.9, 24), r * 1.2, [1.1, 1.04, 1.1])
    part(new THREE.SphereGeometry(r * 0.62, 20, 14), r * 2.2, [1.14, 1.14, 1.14])
    // A face on the head, towards its player.
    for (const k of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 8, 6), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(k * r * 0.24, r * 2.68, r * 0.1)
      pupil.position.set(k * r * 0.24, r * 2.81, r * 0.12)
      g.add(eye, pupil)
    }
    g.rotation.y = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pawns3 = PLAYERS.map(pl => Array.from({ length: rules.PAWNS }, () => v.add(this.pawn3(pl))))
    this.die3 = dice3(v, 1, DIE * 0.84)[0]
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), s = this.state, t = this.time
    const legal = this.phase === 'move' ? rules.moves(s, this.die) : []
    this.sent = this.sent.filter(f => t - f.t0 < 0.5)
    for (const pl of PLAYERS) s.pawns[pl].forEach((at, i) => {
      const m = this.pawns3[pl][i]
      let p = this.spot(pl, i, at), y = 0
      const w = this.walk?.pl === pl && this.walk.pawn === i ? this.walk : null
      const f = this.sent.find(q => q.pl === pl && q.pawn === i)
      if (w) {
        const k = Math.min(w.path.length - 1.001, (t - w.t0) / STEP), n = Math.floor(k), a = w.path[n], b = w.path[n + 1]
        p = { x: a.x + (b.x - a.x) * (k - n), y: a.y + (b.y - a.y) * (k - n) }
        y = Math.sin((k - n) * Math.PI) * 16
      } else if (f) {
        const k = (t - f.t0) / 0.5
        p = { x: f.from.x + (p.x - f.from.x) * k, y: f.from.y + (p.y - f.from.y) * k }
        y = Math.sin(k * Math.PI) * 130
      } else if (legal.some(q => q.pawn === i) && pl === s.turn) y = Math.abs(Math.sin(t * 5)) * 10
      else if (this.over && this.won === pl) y = Math.abs(Math.sin(t * 7 + i)) * 14
      v.at(m, p, y)
      m.rotation.z = f ? (t - f.t0) * 14 : 0
    })
    const c = this.grid(5, 5)
    if (this.phase === 'rolling') v.at(this.die3, c, tumble(this.die3, t, 1, DIE * 0.84))
    else {
      lay(this.die3, this.die, this.angle(s.turn) + 0.12)
      v.at(this.die3, c, DIE * 0.42)
    }
    v.draw(ctx)
    for (const m of legal) {
      const p = this.spot(s.turn, m.pawn, m.to)
      circle(ctx, p.x, p.y, 7 + Math.sin(t * 7) * 1.5)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, s.turn)
    if (this.over) return
    const b = this.buttonAt()
    for (const pl of PLAYERS) {
      const p = this.sp(b.x, b.y, pl), mine = pl === s.turn
      if (mine && this.phase === 'roll') this.button(ctx, s.tries ? `Roll (${rules.TRIES - s.tries} left)` : 'Roll', b, pl, C.yellow, 160)
      else label(ctx, !mine ? 'Waiting…' : this.phase === 'move' ? 'Tap a pawn' : this.phase === 'stuck' ? 'No move' : '', p.x, p.y, 22, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
    }
  }

  touchDown(id, x, y, pl) {
    const s = this.state
    if (this.over || pl === undefined) return
    if (this.phase === 'roll') {
      const b = this.sp(this.buttonAt().x, this.buttonAt().y, s.turn), c = this.grid(5, 5)
      if ((Math.abs(x - b.x) < 95 && Math.abs(y - b.y) < 36) || Math.hypot(x - c.x, y - c.y) < 34) this.roll()
      return
    }
    if (this.phase !== 'move') return
    // A pawn or the square it would go to, whichever is nearest the finger.
    let best = null
    for (const m of rules.moves(s, this.die)) for (const at of [s.pawns[s.turn][m.pawn], m.to]) {
      const p = this.spot(s.turn, m.pawn, at), d = Math.hypot(x - p.x, y - p.y)
      if (d < this.cell * 0.95 && (!best || d < best.d)) best = { m, d }
    }
    if (best) this.go(best.m)
  }

  roll() {
    this.phase = 'rolling'
    buzz(12)
    sfx('tap')
    this.after(ROLL_TIME, () => {
      this.die = 1 + Math.floor(Math.random() * 6)
      buzz(18)
      const ms = rules.moves(this.state, this.die)
      if (this.die === 6) this.pop('Six!', { players: [this.state.turn], at: { x: this.W / 2, y: this.buttonAt().y + 30 }, size: 36, color: C.yellow, hold: 0.2 })
      if (!ms.length) {
        this.phase = 'stuck'
        this.after(0.9, () => this.pass())
        return
      }
      this.phase = 'move'
      // Nothing to choose: it goes by itself.
      if (new Set(ms.map(m => m.to)).size === 1) this.after(0.35, () => this.phase === 'move' && this.go(ms[0]))
    })
  }

  pass() {
    this.state = rules.next(this.state, this.die)
    this.phase = 'roll'
  }

  go(m) {
    const s = this.state, pl = s.turn, from = s.pawns[pl][m.pawn]
    const path = [this.spot(pl, m.pawn, from)]
    for (let at = from < 0 ? m.to : from + 1; at <= m.to; at++) path.push(this.spot(pl, m.pawn, at))
    this.phase = 'walking'
    this.walk = { pl, pawn: m.pawn, path, t0: this.time }
    for (let k = 1; k < path.length; k++) this.after(k * STEP, () => sfx('tick'))
    this.after((path.length - 1) * STEP, () => {
      const { state, hit } = rules.play(s, m), p = path[path.length - 1]
      this.walk = null
      this.state = state
      buzz(14)
      if (hit !== null) {
        this.sent.push({ pl: 1 - pl, pawn: hit, from: p, t0: this.time })
        this.puff(p.x, p.y)
        this.shake(7)
        sfx('big')
        this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 18)
        this.pop('Back you go!', { players: [pl], size: 34, color: C.yellow })
      } else if (m.to >= rules.LOOP) this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 22)
      if (rules.winner(state) !== null) {
        this.pop('Home!', { players: [pl], size: 54, color: C.yellow, hold: 1 })
        return this.finish(pl)
      }
      this.after(hit !== null ? 0.55 : 0.2, () => this.pass())
    })
  }
}
