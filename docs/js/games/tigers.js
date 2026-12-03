// Tigers & Goats (rules in rules/tigers.js): one player leads four tigers, the other twenty goats. Tigers jump over goats
// to eat them; goats crowd in until no tiger can move. The sides swap at every rematch.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, blob, puck, outline, toon } from '../three-kit.js'
import * as rules from '../rules/tigers.js'

const { N, SIZE, TIGER, GOAT } = rules, STEP = 0.26
/** Who had the tigers last time. */
let lastTigers = Math.random() < 0.5 ? 0 : 1

export class TigersGoats extends Scene {
  get countdown() { return false }
  get coinToss() { return false }
  get hint() { return 'Tigers: jump and eat 5 · goats: block every tiger' }

  build() {
    this.cats = lastTigers = other(lastTigers)
    this.s = rules.create()
    this.cell = Math.min((this.W - 92) / (N - 1), (this.field.h - 320) / (N - 1))
    this.pick = null
    this.walk = null
    this.gone = []
    this.sits = { i: null, t: -9 }
    this.last = null
    this.stuck = []
  }

  leads(side) { return side === TIGER ? this.cats : other(this.cats) }
  get turn() { return this.leads(this.s.turn) }
  at(i) { return { x: this.w / 2 + (i % N - 2) * this.cell, y: this.midY + (Math.floor(i / N) - 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const s = this.cell * 4 + 76, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x, y + 9, s, s, 'rgba(36,33,59,0.4)', { r: 30 })
    box(ctx, x, y, s, s, '#A8632F', { stroke: C.ink, line: 5, r: 30 })
    box(ctx, x + 8, y + 8, s - 16, s - 16, '#8FCB6B', { r: 23 })
    for (let i = 0; i < 26; i++) {
      const gx = x + 24 + ((i * 89) % (s - 48)), gy = y + 24 + ((i * 151) % (s - 48))
      ctx.beginPath()
      ctx.moveTo(gx - 5, gy)
      ctx.lineTo(gx - 2, gy - 8)
      ctx.lineTo(gx, gy)
      ctx.lineTo(gx + 3, gy - 7)
      ctx.lineTo(gx + 5, gy)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(60,130,50,0.5)'
      ctx.stroke()
    }
    ctx.lineCap = 'round'
    for (const [lw, color] of [[9, C.ink], [5, '#FFE9B8']]) {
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
      circle(ctx, p.x, p.y, 9)
      ctx.fillStyle = '#FFE9B8'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  animal3(side) {
    const pl = this.leads(side), g = new THREE.Group(), cat = side === TIGER, r = Math.min(26, this.cell * (cat ? 0.31 : 0.27)), top = puck(PLAYER_COLOR[pl], r * 1.15, 7)
    const head = blob(cat ? '#ff9f3f' : '#fffaf0', r, 0), put = (geo, c, x, y, z, grow = [1.14, 1.14, 1.14]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    head.position.y = 5
    head.look(0, -1)
    g.add(top, head)
    for (const k of [-1, 1]) if (cat) {
      put(new THREE.SphereGeometry(r * 0.28, 14, 12), '#FF9F3F', k * r * 0.74, r * 1.5, -r * 0.72)
      // Stripes across the forehead.
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(r * 0.12, r * 0.06, r * 0.46), new THREE.MeshBasicMaterial({ color: C.ink }))
      stripe.position.set(k * r * 0.26, 5 + r * 1.93, -r * 0.42)
      stripe.rotation.y = k * 0.3
      g.add(stripe)
    } else {
      const horn = put(new THREE.ConeGeometry(r * 0.17, r * 0.74, 10), '#D9B98A', k * r * 0.44, r * 1.75, -r * 0.82, [1.3, 1.08, 1.3])
      horn.rotation.set(-1.1, 0, -k * 0.35)
      put(new THREE.SphereGeometry(r * 0.22, 12, 10), '#FFD9C9', k * r * 1.02, r * 1.1, -r * 0.2).scale.set(1.5, 0.6, 0.8)
    }
    g.head = head
    g.rotation.y = this.angle(pl)
    g.userData.yaw = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.animals3 = new Pieces(v, side => {
      const g = this.animal3(side)
      v.ticks.push(g.head.tick)
      return g
    })
    return v
  }

  get all() { return this.walk || this.over ? [] : rules.moves(this.s) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk, all = this.all
    if (this.last !== null) {
      const p = this.at(this.last)
      circle(ctx, p.x, p.y, this.cell * 0.4)
      ctx.fillStyle = 'rgba(255,225,77,0.55)'
      ctx.fill()
    }
    this.animals3.begin()
    s.board.forEach((side, i) => {
      if (!side) return
      const pl = this.leads(side)
      let p = this.at(i), y = 0
      if (w && w.m.from === i) {
        const k = Math.min(1, (t - w.t0) / STEP), e = k * (2 - k), b = this.at(w.m.to)
        p = { x: p.x + (b.x - p.x) * e, y: p.y + (b.y - p.y) * e }
        y = Math.sin(k * Math.PI) * (w.m.over === undefined ? 16 : 60)
      } else if (this.pick === i) y = 8 + Math.sin(t * 8) * 4
      else if (this.sits.i === i) y = Math.max(0, 1 - (t - this.sits.t) / 0.25) * 70
      else if (this.over && this.won === pl) y = Math.abs(Math.sin(t * 7 + i)) * 14
      const m = this.animals3.put(side, p, y), sad = side === TIGER && this.stuck.includes(i)
      m.head.sad(this.over ? this.won === other(pl) : sad)
    })
    this.gone = this.gone.filter(f => t - f.t0 < 0.6)
    for (const f of this.gone) {
      const k = (t - f.t0) / 0.6, m = this.animals3.put(GOAT, { x: f.p.x + (f.to.x - f.p.x) * k, y: f.p.y + (f.to.y - f.p.y) * k }, Math.sin(k * Math.PI) * 110, 1 - k * 0.5)
      m.rotation.y += k * 8
    }
    v.draw(ctx)
    if (this.pick !== null) for (const m of all.filter(m => m.from === this.pick)) {
      const p = this.at(m.to)
      circle(ctx, p.x, p.y, 12 + Math.sin(t * 6) * 1.5)
      ctx.fillStyle = m.over === undefined ? C.white : C.yellow
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      if (m.over === undefined) continue
      const q = this.at(m.over)
      circle(ctx, q.x, q.y, this.cell * 0.4)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.red
      ctx.setLineDash([7, 6])
      ctx.stroke()
      ctx.setLineDash([])
    }
    else if (s.turn === GOAT && s.hand && !this.over && !w) for (const m of all) {
      const p = this.at(m.to)
      circle(ctx, p.x, p.y, 7 + Math.sin(t * 5 + m.to) * 1.5)
      ctx.fillStyle = C.yellow
      ctx.fill()
    }
    this.drawTurnBar(ctx, this.turn)
    for (const pl of PLAYERS) {
      const cat = pl === this.cats, mine = pl === this.turn && !this.over, p = this.sp(this.W / 2, 36, pl), q = this.sp(this.W / 2, 68, pl), o = this.sp(this.W / 2, 94, pl)
      label(ctx, mine ? (cat ? 'Move a tiger' : s.hand ? 'Put down a goat' : 'Move a goat') : 'Waiting…', p.x, p.y, 22, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
      label(ctx, cat ? `Goats eaten: ${s.eaten} of ${rules.MEALS}` : `Tigers blocked: ${this.stuck.length} of 4`, q.x, q.y, 18, { angle: this.angle(pl), fill: '#FFE9A8' })
      if (!cat) label(ctx, s.hand ? `${s.hand} goats to put down` : `Eaten: ${s.eaten} of ${rules.MEALS}`, o.x, o.y, 15, { angle: this.angle(pl), alpha: 0.85 })
      else label(ctx, `Blocked: ${this.stuck.length} of 4`, o.x, o.y, 15, { angle: this.angle(pl), alpha: 0.85 })
    }
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.55 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    const s = this.s, all = this.all
    if (!all.length) return
    if (s.turn === GOAT && s.hand) {
      const to = this.near(x, y, i => s.board[i] === null)
      if (to !== null) this.move({ to })
      return
    }
    const to = this.near(x, y, i => all.some(m => m.from === this.pick && m.to === i))
    if (this.pick !== null && to !== null) return this.move(all.find(m => m.from === this.pick && m.to === to))
    const mine = this.near(x, y, i => s.board[i] === s.turn)
    if (mine !== null && !all.some(m => m.from === mine)) {
      this.pick = null
      return sfx('tick')
    }
    this.pick = mine === this.pick ? null : mine
    sfx('tick')
    buzz(6)
  }

  move(m) {
    const s = this.s, pl = this.turn
    this.pick = null
    this.walk = { m, t0: this.time }
    sfx(m.over === undefined ? 'tap' : 'shoot')
    this.after(m.from === undefined ? 0.02 : STEP, () => {
      rules.play(s, m)
      this.walk = null
      this.last = m.to
      const p = this.at(m.to), was = this.stuck.length
      if (m.from === undefined) {
        this.sits = { i: m.to, t: this.time }
        this.after(0.22, () => this.puff(p.x, p.y, '#E9F7D8', 10, 5))
      }
      if (m.over !== undefined) {
        const q = this.at(m.over)
        this.gone.push({ p: q, to: this.sp(this.W * 0.12, 60, pl), t0: this.time })
        this.spark(q.x, q.y, 1.1, C.yellow)
        this.puff(q.x, q.y, '#FFFAF0', 14, 8)
        this.shake(8)
        if (!s.over) this.pop('Yum!', { players: [pl], size: 38, color: C.yellow, hold: 0.4 })
        sfx('hit')
        this.joy = { pl, t: this.time }
      }
      this.stuck = rules.trapped(s)
      if (this.stuck.length > was && !s.over) this.pop('Tiger blocked!', { players: [other(this.cats)], size: 30, color: C.yellow, hold: 0.3 })
      buzz(12)
      if (!s.over) return
      const won = s.won === null ? null : this.leads(s.won)
      this.pop({ fed: 'The tigers are full!', trapped: 'All tigers blocked!', stuck: 'No goat can move!', repeat: 'Three times the same', quiet: 'Nobody gets through' }[s.why], { ...(won === null ? {} : { players: [won] }), size: 34, color: C.yellow, hold: 1 })
      if (won !== null) this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 40)
      this.finish(won)
    })
  }
}
