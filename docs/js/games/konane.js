// Konane (rules in rules/konane.js): take a stone off each, then only jumps. Whoever cannot jump loses.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, outline, toon } from '../three-kit.js'
import * as rules from '../rules/konane.js'

const { N } = rules, HOP = 0.28

export class Konane extends Scene {
  get countdown() { return false }
  get hint() { return 'Jump over the other stones · no jump left and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.min((this.W - 26) / N, (this.field.h - 190) / N)
    this.pick = null
    this.opts = new Map()
    this.walk = null
    this.gone = []
    this.ids = new Map(this.s.board.map((_, i) => [i, i]))
    this.side = [...this.s.board]
  }

  at(i) { return { x: this.w / 2 + (i % N - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    const k = this.cell, s = N * k, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x - 11, y - 2, s + 22, s + 24, 'rgba(36,33,59,0.35)', { r: 26 })
    box(ctx, x - 11, y - 11, s + 22, s + 22, '#5B5666', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, x - 4, y - 4, s + 8, s + 8, '#6E6879', { r: 20 })
    // Lava stone, with little pits.
    for (let i = 0; i < 150; i++) {
      circle(ctx, x + ((i * 89) % s), y + ((i * 137) % s), 1.4 + (i % 3))
      ctx.fillStyle = i % 2 ? 'rgba(30,24,44,0.22)' : 'rgba(255,255,255,0.09)'
      ctx.fill()
    }
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i)
      circle(ctx, p.x, p.y + 2, k * 0.4)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      circle(ctx, p.x, p.y, k * 0.4)
      ctx.fillStyle = '#4A4556'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(24,20,38,0.6)'
      ctx.stroke()
    }
  }

  /** A rounded pebble with a carved face. */
  stone3(pl) {
    const r = this.cell * 0.36, g = new THREE.Group(), inner = new THREE.Group()
    const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18), toon(PLAYER_COLOR[pl])), [1.09, 1.09, 1.09])
    m.scale.y = 0.62
    m.position.y = r * 0.62
    m.castShadow = true
    inner.add(m)
    const white = new THREE.MeshBasicMaterial({ color: '#FFFDF7' }), ink = new THREE.MeshBasicMaterial({ color: C.ink })
    const put = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const o = new THREE.Mesh(geo, mat)
      o.position.set(x * r, y * r, z * r)
      o.scale.set(sx, sy, sz)
      inner.add(o)
      return o
    }
    for (const k of [-1, 1]) {
      put(new THREE.BoxGeometry(r * 0.42, r * 0.1, r * 0.16), ink, k * 0.34, 1.16, -0.42).rotation.y = k * 0.3
      put(new THREE.SphereGeometry(r * 0.22, 14, 10), white, k * 0.34, 1.14, -0.12, 1, 0.5, 1)
      put(new THREE.SphereGeometry(r * 0.11, 10, 8), ink, k * 0.34, 1.26, -0.12, 1, 0.5, 1)
    }
    put(new THREE.BoxGeometry(r * 0.7, r * 0.1, r * 0.28), ink, 0, 1.1, 0.4)
    for (const k of [-1, 0, 1]) put(new THREE.BoxGeometry(r * 0.17, r * 0.1, r * 0.16), white, k * 0.21, 1.14, 0.4)
    inner.rotation.y = this.angle(pl)
    g.add(inner)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.stones3 = this.s.board.map(pl => v.add(this.stone3(pl)))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk
    const open = rules.openings(s), can = w || this.over ? [] : s.opening ? open : rules.movable(s)
    for (const i of can) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, this.cell * 0.46 + Math.sin(t * 5) * 1.5)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    }
    for (const [i, id] of this.ids) {
      const m = this.stones3[id]
      let p = this.at(i), y = 0
      if (w?.id === id) {
        const k = Math.min(w.path.length - 1.001, (t - w.t0) / HOP), n = Math.floor(k), a = this.at(w.path[n]), b = this.at(w.path[n + 1])
        p = { x: a.x + (b.x - a.x) * (k - n), y: a.y + (b.y - a.y) * (k - n) }
        y = Math.sin((k - n) * Math.PI) * 52
      } else if (this.pick === i) y = 9 + Math.sin(t * 8) * 4
      else if (s.opening && open.includes(i)) y = Math.abs(Math.sin(t * 5)) * 8
      else if (this.over && this.won === this.side[id]) y = Math.abs(Math.sin(t * 7 + id)) * 14
      v.at(m, p, y)
      m.scale.setScalar(1)
      m.visible = true
    }
    // Stones taken off fly to the side of whoever took them.
    for (const g of this.gone) {
      const k = Math.min(1, (t - g.t0) / 0.6), m = this.stones3[g.id]
      const q = { x: g.from.x + (g.to.x - g.from.x) * k, y: g.from.y + (g.to.y - g.from.y) * k }
      v.at(m, q, Math.sin(k * Math.PI) * 110)
      m.scale.setScalar(1 - k * 0.6)
      m.rotation.y = k * 7
      m.visible = k < 1
    }
    v.draw(ctx)
    for (const to of this.opts.keys()) {
      const p = this.at(to)
      circle(ctx, p.x, p.y, this.cell * 0.18 + Math.sin(t * 6 + to) * 1.5)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, s.turn)
    this.drawTurnText(ctx, s.turn, 46, s.opening ? 'Take one off' : 'Your turn')
    if (!s.opening && !this.over) for (const pl of PLAYERS) {
      const n = rules.movable({ ...s, turn: pl }).length, p = this.sp(this.W / 2, 78, pl)
      label(ctx, `${n} can jump`, p.x, p.y, 15, { angle: this.angle(pl), alpha: 0.85 })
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

  off(i, pl) {
    const p = this.at(i)
    this.gone.push({ id: this.ids.get(i), from: p, to: this.sp(this.W * 0.1, 40, pl), t0: this.time })
    this.ids.delete(i)
    this.puff(p.x, p.y, '#FFF6E4', 8, 5)
  }

  touchDown(id, x, y) {
    const s = this.s
    if (this.over || this.walk) return
    if (s.opening) {
      const i = this.near(x, y, j => rules.openings(s).includes(j))
      if (i === null) return
      this.s = rules.take(s, i)
      this.off(i, s.turn)
      sfx('pop')
      buzz(12)
      return this.check()
    }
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
    const s = this.s, over = this.opts.get(to), id = this.ids.get(from), pl = s.turn, path = [from]
    for (const o of over) path.push(2 * o - path[path.length - 1])
    this.walk = { id, path, t0: this.time }
    this.pick = null
    this.opts = new Map()
    over.forEach((o, k) => {
      this.after((k + 0.55) * HOP, () => this.off(o, pl))
      this.after((k + 1) * HOP, () => {
        sfx('pop')
        buzz(12)
      })
    })
    this.after(over.length * HOP, () => {
      this.s = rules.play(s, from, to)
      this.ids.delete(from)
      this.ids.set(to, id)
      this.walk = null
      if (over.length > 1) this.pop(`${over.length} jumps!`, { players: [pl], at: { x: this.W / 2, y: 106 }, size: 32, color: C.yellow, hold: 0.3 })
      this.check()
    })
  }

  check() {
    const won = rules.winner(this.s)
    if (won === null) return
    for (const [i, id] of this.ids) if (this.side[id] === won) {
      const p = this.at(i)
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 6)
    }
    this.pop('No more jumps!', { players: [won], size: 40, color: C.yellow, hold: 1 })
    this.finish(won)
  }
}
