// Fanorona (rules in rules/fanorona.js): capture whole rows by rushing at them or by backing away.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, puck } from '../three-kit.js'
import * as rules from '../rules/fanorona.js'

const { COLS, ROWS, SIZE } = rules, STEP = 0.24

export class Fanorona extends Scene {
  get countdown() { return false }
  get hint() { return 'Rush at a row or back away from it to capture' }

  build() {
    this.s = rules.create()
    this.s.turn = Math.random() < 0.5 ? 0 : 1
    this.kx = (this.w - 56) / (COLS - 1)
    this.ky = Math.min(this.kx * 1.45, (this.field.h - 330) / (ROWS - 1))
    this.pick = null
    this.choice = null
    this.walk = null
    this.gone = []
    this.ids = new Map(this.s.board.flatMap((p, i) => (p === null ? [] : [[i, i]])))
    this.side = [...this.s.board]
  }

  at(i) { return { x: this.w / 2 + (i % COLS - (COLS - 1) / 2) * this.kx, y: this.midY + (Math.floor(i / COLS) - (ROWS - 1) / 2) * this.ky } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    const w = this.kx * 8 + 46, h = this.ky * 4 + 56, x = this.w / 2 - w / 2, y = this.midY - h / 2
    box(ctx, x - 1, y + 5, w + 2, h + 8, 'rgba(36,33,59,0.35)', { r: 24 })
    box(ctx, x, y, w, h, '#B8703A', { stroke: C.ink, line: 5, r: 24 })
    box(ctx, x + 6, y + 6, w - 12, h - 12, '#F3CF94', { r: 18 })
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 18)
    ctx.clip()
    for (let i = 0; i < 14; i++) {
      ctx.beginPath()
      ctx.ellipse(this.w / 2 + (i % 3) * 20, y + (h * (i + 0.5)) / 14, w * 0.55, 6 + (i % 3) * 3, 0, 0, Math.PI)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(150,90,30,0.14)'
      ctx.stroke()
    }
    ctx.restore()
    ctx.lineCap = 'round'
    for (const [lw, color] of [[7, C.ink], [3.5, '#FFF8E8']]) {
      ctx.beginPath()
      for (let i = 0; i < SIZE; i++) for (let d = 0; d < 8; d++) {
        const j = rules.step(i, d)
        if (j === null || j < i) continue
        const a = this.at(i), b = this.at(j)
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
      }
      ctx.lineWidth = lw
      ctx.strokeStyle = color
      ctx.stroke()
    }
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, rules.strong(i) ? 7 : 5)
      ctx.fillStyle = rules.strong(i) ? '#FFC93D' : '#FFF8E8'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  build3D() {
    const v = new View3D(this, { floor: false }), r = this.kx * 0.4, ink = new THREE.MeshBasicMaterial({ color: C.ink }), white = new THREE.MeshBasicMaterial({ color: '#FFFDF7' })
    this.pieces3 = this.side.map(pl => {
      if (pl === null) return null
      const g = new THREE.Group(), face = new THREE.Group(), base = puck(PLAYER_COLOR[pl], r, 11), dome = puck(pl ? '#FF8A96' : '#7FB2FF', r * 0.74, 5)
      dome.position.y = 11
      for (const k of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 12, 8), white), dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 10, 8), ink)
        eye.scale.y = dot.scale.y = 0.4
        eye.position.set(k * r * 0.28, 16.5, -r * 0.1)
        dot.position.set(k * r * 0.28, 18, -r * 0.14)
        face.add(eye, dot)
      }
      face.rotation.y = this.angle(pl)
      g.add(base, dome, face)
      return v.add(g)
    })
    return v
  }

  get all() { return rules.moves(this.s) }
  opts(from) { return this.walk || this.choice ? [] : this.all.filter(m => m.from === from) }

  ring(ctx, i, color, pulse = 1, dash = false) {
    const p = this.at(i)
    circle(ctx, p.x, p.y, this.kx * 0.46 + Math.sin(this.time * 6) * 1.5 * pulse)
    if (dash) ctx.setLineDash([6, 5])
    ctx.lineWidth = 7
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.lineWidth = 4
    ctx.strokeStyle = color
    ctx.stroke()
    ctx.setLineDash([])
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk
    const active = this.over || w || this.choice ? [] : this.all
    if (this.pick === null) for (const i of new Set(active.map(m => m.from))) {
      const p = this.at(i)
      circle(ctx, p.x, p.y + 1, this.kx * 0.47)
      ctx.fillStyle = `rgba(255,225,77,${0.5 + 0.3 * Math.sin(t * 5)})`
      ctx.fill()
    }
    for (const [i, id] of this.ids) {
      const m = this.pieces3[id]
      let p = this.at(i), y = 0
      if (w?.id === id) {
        const k = Math.min(1, (t - w.t0) / STEP), e = k * (2 - k), a = this.at(w.m.from), b = this.at(w.m.to)
        p = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
        y = Math.sin(k * Math.PI) * 20
      } else if (this.pick === i) y = 8 + Math.sin(t * 8) * 4
      else if (this.over && this.won === this.side[id]) y = Math.abs(Math.sin(t * 7 + id)) * 14
      m.rotation.y = 0
      m.scale.setScalar(1)
      v.at(m, p, y)
    }
    for (const g of this.gone) {
      const k = Math.max(0, Math.min(1, (t - g.t0) / 0.55)), m = this.pieces3[g.id]
      v.at(m, { x: g.from.x + (g.to.x - g.from.x) * k, y: g.from.y + (g.to.y - g.from.y) * k }, Math.sin(k * Math.PI) * 100)
      m.scale.setScalar(1 - k * 0.6)
      m.rotation.y = k * 7
      m.visible = k < 1
    }
    v.draw(ctx)
    if (this.choice) for (const m of this.choice) for (const i of m.take) this.ring(ctx, i, m.how === 'approach' ? C.yellow : '#FF9240')
    else if (this.pick !== null) {
      this.ring(ctx, this.pick, C.white, 0)
      const list = this.opts(this.pick)
      for (const m of list) {
        const p = this.at(m.to), a = this.at(m.from)
        ctx.beginPath()
        ctx.moveTo(a.x + (p.x - a.x) * 0.45, a.y + (p.y - a.y) * 0.45)
        ctx.lineTo(a.x + (p.x - a.x) * 0.8, a.y + (p.y - a.y) * 0.8)
        ctx.lineCap = 'round'
        ctx.lineWidth = 6
        ctx.strokeStyle = C.yellow
        ctx.stroke()
        circle(ctx, p.x, p.y, 11 + Math.sin(t * 6) * 1.5)
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        for (const i of m.take) this.ring(ctx, i, m.how === 'approach' ? C.yellow : '#FF9240', 1, true)
      }
    }
    this.drawTurnBar(ctx, s.turn)
    for (const pl of PLAYERS) {
      const mine = pl === s.turn && !this.over, p = this.sp(this.W / 2, 92, pl), n = s.board.filter(o => o === pl).length, left = rules.QUIET - s.quiet, q = this.sp(this.W / 2, 120, pl)
      if (mine && s.chain && !w) this.button(ctx, 'Done', this.doneAt, pl, C.yellow, 120)
      label(ctx, mine ? (this.choice ? 'Tap the row to take' : s.chain ? 'Go on or stop' : 'Your turn') : 'Waiting…', p.x, p.y, 22, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
      label(ctx, left <= 12 ? `${n} pieces · ${left} moves left` : `${n} pieces`, q.x, q.y, 15, { angle: this.angle(pl), alpha: 0.85 })
    }
  }

  get doneAt() { return { x: this.W / 2, y: 44 } }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < Math.max(this.kx, this.ky) * 0.62 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (this.over || s.over || this.walk) return
    if (s.chain && pl === s.turn) {
      const l = this.lp(x, y, pl), b = this.doneAt
      if (Math.abs(l.x - b.x) < 74 && Math.abs(l.y - b.y) < 32) {
        this.choice = this.pick = null
        rules.end(s)
        sfx('tap')
        buzz(8)
        return this.check()
      }
    }
    if (this.choice) {
      const i = this.near(x, y, i => this.choice.some(m => m.take.includes(i))), m = this.choice.find(m => m.take.includes(i))
      this.choice = null
      return m ? this.move(m) : undefined
    }
    const all = this.all, to = this.pick === null ? null : this.near(x, y, i => all.some(m => m.from === this.pick && m.to === i)), mine = this.near(x, y, i => all.some(m => m.from === i))
    const d = i => (i === null ? Infinity : Math.hypot(this.at(i).x - x, this.at(i).y - y))
    if (to !== null && d(to) <= d(mine)) {
      const ms = all.filter(m => m.from === this.pick && m.to === to)
      if (ms.length === 1) return this.move(ms[0])
      this.choice = ms
      return sfx('tick')
    }
    if (mine === null) {
      if (!s.chain) this.pick = null
      return
    }
    this.pick = mine === this.pick && !s.chain ? null : mine
    sfx('tick')
    buzz(6)
  }

  move(m) {
    const s = this.s, id = this.ids.get(m.from), pl = s.turn
    this.walk = { id, m, t0: this.time }
    this.pick = null
    sfx(m.how === 'withdraw' ? 'shoot' : 'tap')
    this.after(STEP, () => {
      this.walk = null
      this.ids.delete(m.from)
      this.ids.set(m.to, id)
      m.take.forEach((i, k) => {
        const p = this.at(i)
        this.gone.push({ id: this.ids.get(i), from: p, to: this.sp(this.W * 0.1, 40, pl), t0: this.time + k * 0.06 })
        this.ids.delete(i)
        this.spark(p.x, p.y, 0.9, C.yellow)
      })
      if (m.take.length) {
        this.shake(3 + m.take.length)
        sfx('hit')
        buzz(22)
      }
      if (m.take.length > 2) this.pop(`${m.take.length} at once!`, { players: [pl], size: 34, color: C.yellow, hold: 0.5 })
      rules.play(s, m)
      if (s.chain) this.pick = s.chain.at
      this.check()
    })
  }

  check() {
    const s = this.s
    if (!s.over) return
    this.after(0.5, () => {
      if (s.won !== null) for (const [i, id] of this.ids) if (this.side[id] === s.won) {
        const p = this.at(i)
        this.confetti(p.x, p.y, [PLAYER_COLOR[s.won], C.white, C.yellow], 6)
      }
      this.finish(s.won)
    })
  }
}
