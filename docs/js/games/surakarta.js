// Surakarta (rules in rules/surakarta.js): step to any square around, capture only by riding a loop at the corners.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, puck } from '../three-kit.js'
import * as rules from '../rules/surakarta.js'

const { N } = rules, LINES = ['#3DBFA8', '#FF8F3A'], STEP = 0.22, RIDE = 620

export class Surakarta extends Scene {
  get countdown() { return false }
  get hint() { return 'Step one square · capture by riding a loop' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    // Five gaps between the lines and two more for the loops on each side.
    this.cell = Math.min((this.W - 20) / 9.3, (this.field.h - 150) / 9.3)
    this.pick = null
    this.opts = new Map()
    this.walk = null
    this.gone = []
    this.ids = new Map(this.s.board.flatMap((p, i) => (p === -1 ? [] : [[i, i]])))
    this.side = [...this.s.board]
  }

  at(i) { return { x: this.w / 2 + (i % N - 2.5) * this.cell, y: this.midY + (Math.floor(i / N) - 2.5) * this.cell } }

  /** The corner of loop `l` and the angles of its ends, in the order the circuit travels. */
  loop(l) {
    const h = 2.5 * this.cell, [sx, sy] = [[-1, -1], [-1, 1], [1, 1], [1, -1]][l]
    return { x: this.w / 2 + sx * h, y: this.midY + sy * h, from: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][l], to: [Math.PI * 2, Math.PI * 1.5, Math.PI, Math.PI * 2.5][l] }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell, s = k * 9.3, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x - 4, y + 4, s + 8, s + 14, 'rgba(36,33,59,0.35)', { r: 34 })
    box(ctx, x - 4, y - 4, s + 8, s + 8, '#D99A55', { stroke: C.ink, line: 5, r: 34 })
    box(ctx, x + 4, y + 4, s - 8, s - 8, '#F6D8A0', { r: 28 })
    for (let i = 0; i < 12; i++) {
      ctx.beginPath()
      ctx.ellipse(this.w / 2, y + (s * (i + 0.5)) / 12, s * 0.46, 5 + (i % 3) * 3, 0, 0, Math.PI)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(150,90,30,0.13)'
      ctx.stroke()
    }
    const c = this.w / 2 - 2.5 * k, r = this.midY - 2.5 * k
    ctx.lineCap = 'round'
    const stroke = (color, w, paint) => {
      for (const [col, lw] of [[C.ink, w + 5], [color, w]]) {
        ctx.beginPath()
        paint()
        ctx.lineWidth = lw
        ctx.strokeStyle = col
        ctx.stroke()
      }
    }
    for (const i of [0, 5]) {
      stroke('#FFFDF7', 3, () => {
        ctx.moveTo(c + i * k, r)
        ctx.lineTo(c + i * k, r + 5 * k)
        ctx.moveTo(c, r + i * k)
        ctx.lineTo(c + 5 * k, r + i * k)
      })
    }
    // Outer ring first, so the inner one stays readable on top.
    for (const ring of [1, 0]) stroke(LINES[ring], 6, () => {
      for (const i of [ring + 1, 4 - ring]) {
        ctx.moveTo(c + i * k, r)
        ctx.lineTo(c + i * k, r + 5 * k)
        ctx.moveTo(c, r + i * k)
        ctx.lineTo(c + 5 * k, r + i * k)
      }
      for (let l = 0; l < 4; l++) {
        const o = this.loop(l), R = (ring + 1) * k
        ctx.moveTo(o.x + Math.cos(o.from) * R, o.y + Math.sin(o.from) * R)
        ctx.arc(o.x, o.y, R, o.from, o.to, o.to < o.from)
      }
    })
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, k * 0.16)
      ctx.fillStyle = '#FFFDF7'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false }), r = this.cell * 0.36, ink = new THREE.MeshBasicMaterial({ color: C.ink }), white = new THREE.MeshBasicMaterial({ color: '#FFFDF7' })
    this.pieces3 = this.side.map(pl => {
      if (pl === -1) return null
      const g = new THREE.Group(), face = new THREE.Group()
      const base = puck(PLAYER_COLOR[pl], r, 12), dome = puck(pl ? '#FF8A96' : '#7FB2FF', r * 0.74, 5)
      dome.position.y = 12
      for (const k of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 12, 8), white), dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 10, 8), ink)
        eye.scale.y = dot.scale.y = 0.4
        eye.position.set(k * r * 0.28, 17.5, -r * 0.16)
        dot.position.set(k * r * 0.28, 19, -r * 0.2)
        face.add(eye, dot)
      }
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(r * 0.2, r * 0.055, 8, 14, Math.PI), ink)
      mouth.rotation.x = Math.PI / 2
      mouth.position.set(0, 17.6, r * 0.16)
      face.add(mouth)
      face.rotation.y = this.angle(pl)
      g.add(base, dome, face)
      return v.add(g)
    })
    return v
  }

  /** Every point a piece passes on its way, loops included. */
  track(path) {
    const pts = []
    for (const q of path) {
      if (typeof q === 'number') {
        pts.push(this.at(q))
        continue
      }
      const o = this.loop(q.loop), R = (q.ring + 1) * this.cell, [a, b] = q.d > 0 ? [o.from, o.to] : [o.to, o.from]
      for (let i = 1; i < 14; i++) {
        const u = a + ((b - a) * i) / 14
        pts.push({ x: o.x + Math.cos(u) * R, y: o.y + Math.sin(u) * R })
      }
    }
    let d = 0
    return pts.map((p, i) => {
      if (i) d += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y)
      return { ...p, d }
    })
  }

  along(pts, d) {
    for (let i = 1; i < pts.length; i++) if (d <= pts[i].d) {
      const a = pts[i - 1], b = pts[i], k = (d - a.d) / (b.d - a.d || 1)
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
    }
    return pts[pts.length - 1]
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk
    // The way each possible capture would travel.
    for (const [to, path] of this.opts) if (s.board[to] !== -1) {
      ctx.beginPath()
      for (const p of this.track(path)) ctx.lineTo(p.x, p.y)
      ctx.setLineDash([9, 9])
      ctx.lineDashOffset = -t * 40
      ctx.lineJoin = ctx.lineCap = 'round'
      ctx.lineWidth = 5
      ctx.strokeStyle = C.white
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (this.pick !== null) {
      const p = this.at(this.pick)
      circle(ctx, p.x, p.y, this.cell * 0.46 + Math.sin(t * 5) * 1.5)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    }
    for (const [i, id] of this.ids) {
      const m = this.pieces3[id]
      let p = this.at(i), y = 0
      if (w?.id === id) {
        const k = Math.min(1, (t - w.t0) / w.time)
        p = this.along(w.pts, w.pts[w.pts.length - 1].d * (w.ride ? k : k * (2 - k)))
        y = w.ride ? 8 + Math.sin(t * 30) * 2 : Math.sin(k * Math.PI) * 18
        if (w.ride) m.rotation.y = t * 14
        else m.rotation.y = 0
      } else {
        m.rotation.y = 0
        if (this.pick === i) y = 8 + Math.sin(t * 8) * 4
        else if (this.over && this.won === this.side[id]) y = Math.abs(Math.sin(t * 7 + id)) * 14
      }
      v.at(m, p, y)
    }
    for (const g of this.gone) {
      const k = Math.min(1, (t - g.t0) / 0.6), m = this.pieces3[g.id]
      v.at(m, { x: g.from.x + (g.to.x - g.from.x) * k, y: g.from.y + (g.to.y - g.from.y) * k }, Math.sin(k * Math.PI) * 110)
      m.scale.setScalar(1 - k * 0.6)
      m.rotation.y = k * 7
      m.visible = k < 1
    }
    v.draw(ctx)
    for (const to of this.opts.keys()) {
      const p = this.at(to), hit = s.board[to] !== -1
      circle(ctx, p.x, p.y, hit ? this.cell * 0.44 + Math.sin(t * 6) * 2 : this.cell * 0.17 + Math.sin(t * 6 + to) * 1.5)
      if (!hit) {
        ctx.fillStyle = C.yellow
        ctx.fill()
      }
      ctx.lineWidth = hit ? 5 : 3
      ctx.strokeStyle = hit ? C.yellow : C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, s.turn)
    this.drawTurnText(ctx, s.turn, 46, 'Your turn')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 78, pl), quiet = rules.QUIET - s.quiet
      label(ctx, quiet <= 12 ? `${rules.count(s, pl)} pieces · ${quiet} moves left` : `${rules.count(s, pl)} pieces`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.85 })
    }
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.75 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    const s = this.s
    if (this.over || this.walk) return
    const to = this.pick === null ? null : this.near(x, y, i => this.opts.has(i)), mine = this.near(x, y, i => rules.moves(s, i).size > 0)
    const d = i => (i === null ? Infinity : Math.hypot(this.at(i).x - x, this.at(i).y - y))
    if (to !== null && d(to) <= d(mine)) return this.move(this.pick, to)
    if (mine === null || mine === this.pick) {
      this.pick = null
      this.opts = new Map()
      return
    }
    this.pick = mine
    this.opts = rules.moves(s, mine)
    sfx('tick')
    buzz(6)
  }

  move(from, to) {
    const s = this.s, pts = this.track(this.opts.get(to)), ride = s.board[to] !== -1, id = this.ids.get(from), pl = s.turn
    const time = ride ? pts[pts.length - 1].d / RIDE : STEP
    this.walk = { id, pts, ride, t0: this.time, time }
    this.pick = null
    this.opts = new Map()
    sfx(ride ? 'shoot' : 'tap')
    this.after(time, () => {
      if (ride) {
        const p = this.at(to)
        this.gone.push({ id: this.ids.get(to), from: p, to: this.sp(this.W * 0.1, 30, pl), t0: this.time })
        this.ids.delete(to)
        this.spark(p.x, p.y, 1, C.yellow)
        this.shake(5)
        sfx('hit')
        buzz(22)
      }
      this.s = rules.play(s, from, to)
      this.ids.delete(from)
      this.ids.set(to, id)
      this.walk = null
      this.check()
    })
  }

  check() {
    const won = rules.winner(this.s)
    if (won === null) return
    if (won === 'draw') return this.finish(null)
    for (const [i, id] of this.ids) if (this.side[id] === won) {
      const p = this.at(i)
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 6)
    }
    this.finish(won)
  }
}
