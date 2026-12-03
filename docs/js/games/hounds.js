// Hare & Hounds (rules in rules/hounds.js): three hounds close in on one hare, and never step back. The sides swap after
// every hunt; first to win two.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, puck, outline, toon } from '../three-kit.js'
import * as rules from '../rules/hounds.js'

const { SIZE, LINKS } = rules, STEP = 0.28, WIN = 2, HUNTS = 4
/** Who led the hounds first last time. */
let lastPack = Math.random() < 0.5 ? 0 : 1

export class HareHounds extends Scene {
  get countdown() { return false }
  get coinToss() { return false }
  get hint() { return 'Hounds: trap the hare, never step back · hare: slip past' }

  build() {
    this.pack = lastPack = other(lastPack)
    this.score = [0, 0]
    this.hunt = 1
    this.dy = Math.min((this.field.h - 270) / 4, 112)
    this.dx = Math.min((this.W - 130) / 2, this.dy * 1.05)
    this.reset()
  }

  reset() {
    this.s = rules.create()
    this.pick = null
    this.walk = null
    this.last = null
    this.rest = false
  }

  leads(side) { return side === 'h' ? this.pack : other(this.pack) }
  get turn() { return this.leads(this.s.turn) }
  at(i) { return this.sp(this.W / 2 + (rules.col(i) - 1) * this.dx, this.H + (rules.row(i) - 2) * this.dy, this.pack) }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const w = this.dx * 2 + 84, h = this.dy * 4 + 84, x = this.w / 2 - w / 2, y = this.midY - h / 2
    box(ctx, x, y + 9, w, h, 'rgba(36,33,59,0.4)', { r: 46 })
    box(ctx, x, y, w, h, '#8A5A33', { stroke: C.ink, line: 5, r: 46 })
    box(ctx, x + 9, y + 9, w - 18, h - 18, '#8FCB6B', { r: 38 })
    for (let i = 0; i < 24; i++) {
      const gx = x + 30 + ((i * 89) % (w - 60)), gy = y + 30 + ((i * 151) % (h - 60))
      ctx.beginPath()
      ctx.moveTo(gx - 5, gy)
      ctx.lineTo(gx - 2, gy - 8)
      ctx.lineTo(gx, gy)
      ctx.lineTo(gx + 3, gy - 7)
      ctx.lineTo(gx + 5, gy)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(60,130,50,0.55)'
      ctx.stroke()
    }
    ctx.lineCap = 'round'
    for (const [lw, color] of [[12, C.ink], [7, '#F4DFA8']]) {
      ctx.beginPath()
      LINKS.forEach((l, i) => l.forEach(j => {
        if (j < i) return
        const a = this.at(i), b = this.at(j)
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
      }))
      ctx.lineWidth = lw
      ctx.strokeStyle = color
      ctx.stroke()
    }
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, 19)
      ctx.fillStyle = C.ink
      ctx.fill()
      circle(ctx, p.x, p.y, 15)
      ctx.fillStyle = i % 10 ? '#FFF1CC' : '#FFC93D'
      ctx.fill()
    }
  }

  animal3(hare) {
    const g = new THREE.Group(), r = Math.min(23, this.dx * 0.26), color = hare ? '#fffaf0' : '#b9783f', head = blob(color, r, 0)
    g.top = new THREE.Group()
    g.tops = PLAYERS.map(pl => {
      const p = puck(PLAYER_COLOR[pl], r * 1.2, 7)
      g.add(p)
      return p
    })
    head.position.y = 5
    g.add(head)
    g.head = head
    for (const k of [-1, 1]) {
      const ear = outline(new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 14, 12), toon(hare ? color : '#7A4A2A')), [1.16, 1.12, 1.16])
      ear.castShadow = true
      if (hare) {
        ear.scale.set(0.75, 0.6, 2.1)
        ear.position.set(k * r * 0.36, r * 1.35, -r * 1.15)
        ear.rotation.y = -k * 0.22
        const inner = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 12, 10), toon('#FF9EB8'))
        inner.scale.set(0.7, 0.4, 2.1)
        inner.position.set(k * r * 0.36, r * 1.5, -r * 1.12)
        inner.rotation.y = -k * 0.22
        g.add(inner)
      } else {
        ear.scale.set(0.8, 0.6, 1.5)
        ear.position.set(k * r * 0.92, r * 1.25, -r * 0.3)
        ear.rotation.y = k * 0.35
      }
      g.add(ear)
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 12, 10), new THREE.MeshBasicMaterial({ color: hare ? '#FF7A9A' : C.ink }))
    nose.position.set(0, 5 + r * 1.97, r * 0.08)
    g.add(nose)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.animals3 = [0, 1, 2, 3].map(i => {
      const g = v.add(this.animal3(i === 3))
      v.ticks.push(g.head.tick)
      return g
    })
    return v
  }

  get all() { return this.walk || this.over || this.rest ? [] : rules.moves(this.s) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk, all = this.all
    if (this.last !== null) {
      const p = this.at(this.last)
      circle(ctx, p.x, p.y, 30)
      ctx.fillStyle = 'rgba(255,225,77,0.6)'
      ctx.fill()
    }
    const movers = new Set(this.pick === null ? all.map(m => m.from) : [])
    for (const i of movers) {
      const p = this.at(i)
      circle(ctx, p.x, p.y, 31 + Math.sin(t * 5) * 2)
      ctx.lineWidth = 4
      ctx.strokeStyle = C.yellow
      ctx.stroke()
    }
    this.animals3.forEach((m, n) => {
      const hare = n === 3, i = hare ? s.hare : s.hounds[n], pl = this.leads(hare ? 'r' : 'h')
      let p = this.at(i), y = 0
      if (w && w.m.from === i) {
        const k = Math.min(1, (t - w.t0) / STEP), e = k * (2 - k), b = this.at(w.m.to)
        p = { x: p.x + (b.x - p.x) * e, y: p.y + (b.y - p.y) * e }
        y = Math.sin(k * Math.PI) * (hare ? 46 : 22)
      } else if (this.pick === i) y = 8 + Math.sin(t * 8) * 4
      else if (s.over && this.leads(s.won) === pl) y = Math.abs(Math.sin(t * 7 + n)) * 16
      m.tops.forEach((q, k) => { q.visible = k === pl })
      m.rotation.y = this.angle(pl)
      m.head.sad(s.over && this.leads(s.won) !== pl)
      const prey = hare ? this.at(s.hounds[0]) : this.at(s.hare), sg = pl ? -1 : 1
      m.head.look((prey.x - p.x) * sg, (prey.y - p.y) * sg)
      v.at(m, p, y)
    })
    v.draw(ctx)
    if (this.pick !== null) for (const m of all.filter(m => m.from === this.pick)) {
      const p = this.at(m.to)
      circle(ctx, p.x, p.y, 13 + Math.sin(t * 6) * 1.5)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawTurnBar(ctx, this.turn)
    for (const pl of PLAYERS) {
      const hounds = pl === this.pack, mine = pl === this.turn && !this.over && !this.rest, p = this.sp(this.W / 2, 36, pl), q = this.sp(this.W / 2, 64, pl)
      label(ctx, mine ? (hounds ? 'Move a hound' : 'Move the hare') : 'Waiting…', p.x, p.y, 22, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
      label(ctx, hounds ? 'You lead the hounds' : s.still > 4 ? `Hounds tire in ${rules.PATIENCE - s.still}` : 'You are the hare', q.x, q.y, 16, { angle: this.angle(pl), fill: '#FFE9A8' })
    }
    this.drawScore(ctx, this.score, 92, 22)
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < 44 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    const all = this.all
    if (!all.length) return
    const to = this.near(x, y, i => all.some(m => m.from === (this.pick ?? this.only(all)) && m.to === i))
    if (to !== null) return this.move({ from: this.pick ?? this.only(all), to })
    const mine = this.near(x, y, i => all.some(m => m.from === i))
    this.pick = mine === this.pick ? null : mine
    sfx('tick')
    buzz(6)
  }

  /** The hare is alone, so tapping a point is enough. */
  only(all) { return this.s.turn === 'r' ? all[0].from : null }

  move(m) {
    this.pick = null
    this.walk = { m, t0: this.time }
    sfx(this.s.turn === 'r' ? 'pop' : 'tap')
    this.after(STEP, () => {
      const s = this.s
      rules.play(s, m)
      this.walk = null
      this.last = m.to
      const p = this.at(m.to)
      this.puff(p.x, p.y, '#E9F7D8', 8, 4)
      buzz(12)
      if (s.over) this.ended(p)
    })
  }

  ended(p) {
    const s = this.s, w = this.leads(s.won)
    this.rest = true
    this.score[w]++
    this.joy = { pl: w, t: this.time }
    this.pop({ trapped: 'Trapped!', past: 'Slipped past!', stall: 'The hounds gave up!', stuck: 'No hound can move!' }[s.why], { players: [w], size: 36, color: C.yellow, hold: 0.9 })
    this.pop(s.won === 'h' ? 'The hounds win' : 'The hare got away', { players: [other(w)], size: 28, color: C.red, hold: 0.9 })
    this.confetti(p.x, p.y, [PLAYER_COLOR[w], C.white, C.yellow], 40)
    sfx('cheer')
    const end = this.score[w] >= WIN
    this.after(end ? 0.8 : 2, () => {
      if (end) return this.finish(w)
      if (this.hunt === HUNTS) return this.finish(null)
      this.hunt++
      this.pack = other(this.pack)
      this.reset()
      this.paintBackground()
      this.pop('Swap sides!', { size: 40, hold: 0.5 })
    })
  }
}
