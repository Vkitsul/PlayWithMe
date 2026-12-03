// The Royal Game of Ur (rules in rules/ur.js): throw the pyramids, tap a piece. Rosettes throw again; land on the other
// player in the shared lane to send them home. First to bring five pieces off.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, outline, puck, toon, topSticker } from '../three-kit.js'
import * as rules from '../rules/ur.js'

const STEP = 0.15, ROLL_TIME = 0.75, DIE = 17

export class RoyalUr extends Scene {
  get countdown() { return false }
  get hint() { return 'Throw, then tap a piece · rosettes throw again · bring all five off' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    // 'roll', 'rolling', 'move', 'walking', 'stuck'
    this.phase = 'roll'
    this.toss = [1, 0, 1, 0]
    this.cell = Math.min((this.W - 22) / 8, 58)
    this.walk = null
    this.sent = []
  }

  get roll() { return this.toss.reduce((a, b) => a + b, 0) }

  grid(c, row) { return { x: this.w / 2 + (c - 3.5) * this.cell, y: this.midY + row * (this.cell + 4) } }

  /** Where `pl`'s piece number `i` stands at place `at`. Both private rows run the same way along the screen. */
  spot(pl, i, at) {
    const row = pl ? -1 : 1
    if (at === rules.HOME) return this.sp(this.W / 2 + (i - 2) * this.cell * 0.98, this.trayY, pl)
    if (at === rules.OFF) return this.sp(this.W / 2 + (i - 2) * this.cell * 0.98, this.trayY, pl)
    if (at <= 4) return this.grid(4 - at, row)
    if (at <= 12) return this.grid(at - 5, 0)
    return this.grid(20 - at, row)
  }

  get trayY() { return this.H - this.cell * 1.5 - 62 }
  buttonAt() { return { x: this.W / 2, y: Math.max(54, this.trayY * 0.36) } }
  diceAt(pl) { return this.sp(this.W / 2, (this.trayY - 30 + this.buttonAt().y + 22) / 2, pl) }

  rosette(ctx, x, y, r) {
    for (let k = 0; k < 8; k++) {
      ctx.beginPath()
      ctx.ellipse(x + Math.cos(k * Math.PI / 4) * r * 0.55, y + Math.sin(k * Math.PI / 4) * r * 0.55, r * 0.46, r * 0.22, k * Math.PI / 4, 0, Math.PI * 2)
      ctx.fillStyle = k % 2 ? '#FF6B7E' : '#FFC93D'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    circle(ctx, x, y, r * 0.26)
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.stroke()
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell
    const slab = (c0, c1, r0, r1, dy, pad, fill, stroke) => {
      const a = this.grid(c0, r0), b = this.grid(c1, r1)
      box(ctx, a.x - k / 2 - pad, a.y - k / 2 - pad + dy, b.x - a.x + k + pad * 2, b.y - a.y + k + pad * 2, fill, { r: 14, ...(stroke ? { stroke, line: 5 } : {}) })
    }
    const parts = [[0, 3, -1, 1], [4, 5, 0, 0], [6, 7, -1, 1]]
    for (const p of parts) slab(...p, 9, 8, 'rgba(10,6,40,0.45)')
    for (const p of parts) slab(...p, 0, 8, '#1F3F8F', C.ink)
    slab(3, 6, 0, 0, 0, 2, '#1F3F8F')
    for (const p of parts) slab(...p, 0, 3, '#27509F')
    slab(3, 6, 0, 0, 0, 1, '#27509F')
    const seen = new Set()
    for (const pl of PLAYERS) for (let at = 1; at <= 14; at++) {
      const q = this.spot(pl, 0, at), key = `${Math.round(q.x)},${Math.round(q.y)}`
      if (seen.has(key)) continue
      seen.add(key)
      const s = k / 2 - 2, own = !rules.shared(at)
      box(ctx, q.x - s, q.y - s, s * 2, s * 2, own ? (pl ? '#FFD3D3' : '#CFE4FF') : '#F6E3B8', { stroke: C.ink, line: 3, r: 8 })
      box(ctx, q.x - s + 4, q.y - s + 4, s * 2 - 8, s * 2 - 8, null, { stroke: own ? PLAYER_COLOR[pl] + '88' : '#C99A4E', line: 2, r: 5 })
      if (rules.ROSETTES.includes(at)) this.rosette(ctx, q.x, q.y, s * 0.86)
      else if (own || at % 2) for (const [x, y] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) {
        circle(ctx, q.x + x * s * 0.42, q.y + y * s * 0.42, s * 0.14)
        ctx.fillStyle = own ? PLAYER_COLOR[pl] : '#C9763A'
        ctx.fill()
      } else {
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(Math.PI / 4)
        for (const r of [0.48, 0.28]) box(ctx, -s * r, -s * r, s * r * 2, s * r * 2, r > 0.4 ? '#2F9C95' : '#F6E3B8', { r: 3 })
        ctx.restore()
      }
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, this.W / 2 - k * 2.6, this.trayY - k * 0.52, k * 5.2, k * 1.04, 'rgba(10,6,40,0.4)', { stroke: PLAYER_COLOR[pl], line: 4, r: k * 0.5 })
    })
  }

  die3() {
    const g = new THREE.Group()
    const geo = new THREE.TetrahedronGeometry(DIE)
    const m = outline(new THREE.Mesh(geo, toon('#FFF6E4')), [1.2, 1.2, 1.2])
    m.castShadow = true
    g.body = m
    const tip = outline(new THREE.Mesh(new THREE.SphereGeometry(6, 14, 10), toon('#FFC93D')), [1.2, 1.2, 1.2])
    tip.position.y = DIE * 0.9
    g.tip = tip
    g.add(m, tip)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pieces3 = PLAYERS.map(pl => this.s.pos[pl].map(() => v.add(puck(PLAYER_COLOR[pl], this.cell * 0.33, 14, topSticker(PLAYER_COLOR[pl], '✦')))))
    this.dice3d = this.toss.map(() => v.add(this.die3()))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), s = this.s, t = this.time
    const legal = this.phase === 'move' ? rules.moves(s, this.roll) : []
    this.sent = this.sent.filter(f => t - f.t0 < 0.5)
    for (const pl of PLAYERS) s.pos[pl].forEach((at, i) => {
      const m = this.pieces3[pl][i]
      let p = this.spot(pl, i, at), y = at === rules.OFF ? -2 : 0
      const w = this.walk?.pl === pl && this.walk.piece === i ? this.walk : null
      const f = this.sent.find(q => q.pl === pl && q.piece === i)
      if (w) {
        const k = Math.min(w.path.length - 1.001, (t - w.t0) / STEP), n = Math.floor(k), a = w.path[n], b = w.path[n + 1]
        p = { x: a.x + (b.x - a.x) * (k - n), y: a.y + (b.y - a.y) * (k - n) }
        y = Math.sin((k - n) * Math.PI) * 20
      } else if (f) {
        const k = (t - f.t0) / 0.5
        p = { x: f.from.x + (p.x - f.from.x) * k, y: f.from.y + (p.y - f.from.y) * k }
        y = Math.sin(k * Math.PI) * 120
      } else if (pl === s.turn && legal.some(q => q.from === at)) y = Math.abs(Math.sin(t * 5 + i)) * 10
      else if (this.over && this.won === pl) y = Math.abs(Math.sin(t * 7 + i)) * 14
      v.at(m, p, y)
      m.rotation.y = this.angle(pl) + (f ? (t - f.t0) * 20 : 0)
      m.scale.setScalar(at === rules.OFF && !w ? 0.8 : 1)
    })
    const c = this.diceAt(s.turn), rolling = this.phase === 'rolling'
    this.dice3d.forEach((g, i) => {
      const x = c.x + (i - 1.5) * 46 * (s.turn ? -1 : 1), a = t * 13 + i * 1.9
      v.at(g, { x, y: c.y + (i % 2 ? 5 : -5) }, rolling ? 14 + Math.abs(Math.sin(a * 0.8)) * 34 : 8)
      if (rolling) g.body.rotation.set(a, a * 1.3, a * 0.7)
      else g.body.rotation.set(-0.615, 0, Math.PI / 4)
      g.rotation.y = i * 1.3
      g.tip.visible = !rolling && this.phase !== 'roll' && !!this.toss[i]
    })
    v.draw(ctx)
    for (const m of legal) {
      const p = this.spot(s.turn, m.piece, m.to)
      circle(ctx, p.x, p.y, 8 + Math.sin(t * 7) * 1.5)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    for (const pl of PLAYERS) s.pos[pl].forEach((at, i) => {
      if (at !== rules.OFF || (this.walk?.pl === pl && this.walk.piece === i)) return
      const p = this.spot(pl, i, at)
      label(ctx, '✓', p.x, p.y, this.cell * 0.5, { angle: this.angle(pl), fill: C.yellow })
    })
    this.drawTurnBar(ctx, s.turn)
    if (this.over) return
    const b = this.buttonAt()
    for (const pl of PLAYERS) {
      const p = this.sp(b.x, b.y, pl), mine = pl === s.turn
      if (mine && this.phase === 'roll') this.button(ctx, 'Throw', b, pl, C.yellow, 160)
      else label(ctx, !mine ? 'Waiting…' : this.phase === 'move' ? `${this.roll}: tap a piece` : this.phase === 'stuck' ? (this.roll ? `${this.roll}: no move` : 'Nothing!') : '', p.x, p.y, 22, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
    }
  }

  touchDown(id, x, y) {
    const s = this.s
    if (this.over) return
    if (this.phase === 'roll') {
      const b = this.sp(this.buttonAt().x, this.buttonAt().y, s.turn), c = this.diceAt(s.turn)
      if ((Math.abs(x - b.x) < 100 && Math.abs(y - b.y) < 36) || (Math.abs(x - c.x) < 100 && Math.abs(y - c.y) < 36)) this.throw()
      return
    }
    if (this.phase !== 'move') return
    let best = null
    for (const m of rules.moves(s, this.roll)) {
      const spots = [this.spot(s.turn, m.piece, m.to)]
      // Any piece still at home stands for all of them.
      s.pos[s.turn].forEach((at, i) => { if (at === m.from) spots.push(this.spot(s.turn, i, at)) })
      for (const p of spots) {
        const d = Math.hypot(x - p.x, y - p.y)
        if (d < this.cell * 0.85 && (!best || d < best.d)) best = { m, d }
      }
    }
    if (best) this.go(best.m)
  }

  throw() {
    this.phase = 'rolling'
    buzz(12)
    sfx('tap')
    this.after(ROLL_TIME, () => {
      this.toss = rules.toss()
      buzz(18)
      const ms = rules.moves(this.s, this.roll)
      if (!ms.length) {
        this.phase = 'stuck'
        this.after(1.1, () => {
          this.s = rules.pass(this.s)
          this.phase = 'roll'
        })
        return
      }
      this.phase = 'move'
      // Nothing to choose: it goes by itself.
      if (ms.length === 1) this.after(0.55, () => this.phase === 'move' && this.go(ms[0]))
    })
  }

  go(m) {
    const s = this.s, pl = s.turn, path = [this.spot(pl, m.piece, m.from)]
    for (let at = m.from + 1; at <= m.to; at++) path.push(this.spot(pl, m.piece, at))
    this.phase = 'walking'
    this.walk = { pl, piece: m.piece, path, t0: this.time }
    for (let k = 1; k < path.length; k++) this.after(k * STEP, () => sfx('tick'))
    this.after((path.length - 1) * STEP, () => {
      const { state, hit, again } = rules.play(s, m), p = path[path.length - 1]
      this.walk = null
      this.s = state
      buzz(14)
      if (hit !== null) {
        this.sent.push({ pl: 1 - pl, piece: hit, from: p, t0: this.time })
        this.puff(p.x, p.y)
        this.shake(7)
        sfx('big')
        this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 18)
        this.pop('Back you go!', { players: [pl], size: 34, color: C.yellow })
      } else if (m.to === rules.OFF) this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 22)
      if (rules.winner(state) !== null) {
        this.pop('All off!', { players: [pl], size: 54, color: C.yellow, hold: 1 })
        return this.finish(pl)
      }
      if (again) {
        this.spark(p.x, p.y, 0.8, '#FFC93D')
        this.pop('Throw again!', { players: [pl], size: 32, color: C.yellow, hold: 0.3 })
      }
      this.after(hit !== null ? 0.55 : 0.2, () => { this.phase = 'roll' })
    })
  }
}
