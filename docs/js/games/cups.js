// Cup Shuffle: a ball hides under one of the cups, the cups trade places, and both pick one at the same time.
// The first right pick is worth 2, the second 1. First to 10.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, ball, toon, outline } from '../three-kit.js'

const WIN = 10, PICK_TIME = 5

export class CupShuffle extends Scene {
  get hint() { return 'Follow the ball · then tap its cup in your half' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.phase = 'idle'
    this.setup(3)
  }

  begin() { this.startRound() }

  setup(n) {
    this.n = n
    this.r = Math.min(46, this.W / n / 2 - 5)
    /** Each cup's place in the row; `from` and `t0` while it travels. */
    this.cups = Array.from({ length: n }, (_, i) => ({ slot: i, from: i, t0: -9, dur: 1, side: 1, lift: 0 }))
  }

  slotX(i) { return this.field.x + this.W * (i + 0.5) / this.n }

  startRound() {
    this.round++
    const n = this.round <= 2 ? 3 : this.round <= 5 ? 4 : 5
    if (n !== this.n) this.setup(n)
    this.ballCup = Math.floor(Math.random() * n)
    this.picks = [null, null]
    this.order = []
    this.phase = 'show'
    for (const c of this.cups) {
      c.lift = 0
      this.tween(c, 'lift', 1, 0.3)
    }
    this.after(1.1, () => { for (const c of this.cups) this.tween(c, 'lift', 0, 0.3) })
    const swaps = 3 + Math.min(9, this.round), dur = Math.max(0.2, 0.52 - this.round * 0.035)
    this.after(1.5, () => {
      this.phase = 'shuffle'
      for (let k = 0; k < swaps; k++) this.after(k * (dur + 0.05), () => this.trade(dur))
      this.after(swaps * (dur + 0.05) + 0.15, () => {
        this.phase = 'pick'
        this.pickAt = this.time
        this.pop('Pick!', { size: 42, color: C.yellow, hold: 0.25 })
      })
    })
  }

  trade(dur) {
    const a = Math.floor(Math.random() * this.n), b = (a + 1 + Math.floor(Math.random() * (this.n - 1))) % this.n
    const ca = this.cups.find(c => c.slot === a), cb = this.cups.find(c => c.slot === b)
    Object.assign(ca, { from: a, slot: b, t0: this.time, dur, side: 1 })
    Object.assign(cb, { from: b, slot: a, t0: this.time, dur, side: -1 })
    sfx('tick')
  }

  /** Scene point of a cup: trading cups pass around each other. */
  at(c) {
    const k = Math.max(0, Math.min(1, (this.time - c.t0) / c.dur)), e = k * k * (3 - 2 * k)
    const a = this.slotX(c.from), b = this.slotX(c.slot)
    return { x: a + (b - a) * e, y: this.midY + Math.sin(k * Math.PI) * c.side * Math.min(this.H * 0.3, this.r * 1.5) }
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#178C84'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(this.w / 2, this.midY)
      ctx.arc(this.w / 2, this.midY, this.h, a, a + Math.PI / 24)
      ctx.fillStyle = 'rgba(255,255,255,0.07)'
      ctx.fill()
    }
    const h = Math.min(this.H * 0.62, 210)
    box(ctx, this.field.x - 6, this.midY - h / 2 - 6, this.W + 12, h + 24, 'rgba(36,33,59,0.3)', { r: 40 })
    box(ctx, this.field.x - 6, this.midY - h / 2 - 6, this.W + 12, h + 12, '#C98F56', { stroke: C.ink, line: 5, r: 40 })
    box(ctx, this.field.x + 6, this.midY - h / 2 + 6, this.W - 12, h - 12, '#E2B273', { r: 30 })
    for (let k = 1; k < 5; k++) box(ctx, this.field.x + 22, this.midY - h / 2 + (h * k) / 5, this.W - 44, 3, 'rgba(120,70,20,0.18)', { r: 1.5 })
  }

  cup3(i) {
    const r = 46, g = new THREE.Group(), color = ['#FF5A6B', '#3E8BFF', '#FFC93D', '#A86BF0', '#37C77D'][i]
    // Upside down: wide at the table. Stripes are rings of two colors.
    for (let k = 0; k < 4; k++) {
      const low = r * (1 - k * 0.1), up = r * (1 - (k + 1) * 0.1)
      const m = outline(new THREE.Mesh(new THREE.CylinderGeometry(up, low, 17, 32), toon(k % 2 ? '#FFFDF7' : color)), [1.05, 1, 1.05])
      m.position.y = 8.5 + k * 17
      m.castShadow = true
      g.add(m)
    }
    const top = outline(new THREE.Mesh(new THREE.TorusGeometry(r * 0.42, 4, 8, 28), toon(color)), [1.05, 1.05, 1.3])
    top.rotation.x = Math.PI / 2
    top.position.y = 69
    const lid = new THREE.Mesh(new THREE.CircleGeometry(r * 0.4, 28), toon('#FFFDF7'))
    lid.rotation.x = -Math.PI / 2
    lid.position.y = 68.8
    g.add(top, lid)
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.cups3 = [0, 1, 2, 3, 4].map(i => v.add(this.cup3(i)))
    this.ball3 = v.add(ball(C.yellow, 17))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.cups3.forEach((m, i) => {
      m.visible = i < this.n
      if (!m.visible) return
      const c = this.cups[i], p = this.at(c)
      // Lifted cups tip over sideways and shrink, so both players see what is underneath.
      v.at(m, p, c.lift * 8)
      m.position.x += c.lift * this.r * 0.36
      m.rotation.z = -c.lift * 0.9
      m.scale.setScalar((this.r / 46) * (1 - c.lift * 0.4))
      if (this.phase === 'pick') m.position.y += Math.abs(Math.sin(t * 5 + c.slot)) * 5
    })
    const hidden = this.cups[this.ballCup ?? 0], p = this.at(hidden)
    this.ball3.visible = this.phase !== 'idle' && hidden.lift > 0.05
    v.at(this.ball3, { x: p.x - hidden.lift * this.r * 0.72, y: p.y })
    this.ball3.scale.setScalar(Math.min(1, this.r / 40))
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const angle = this.angle(pl), s = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} : ${this.score[other(pl)]}`, s.x, s.y, 32, { angle })
      const q = this.sp(this.W / 2, this.H * 0.4, pl)
      const text = this.phase === 'show' ? 'Remember the ball!' : this.phase === 'shuffle' ? 'Follow it…' : this.phase === 'pick' ? (this.picks[pl] === null ? `Tap a cup! ${Math.max(0, Math.ceil(PICK_TIME - (t - this.pickAt)))}` : 'Locked in!') : ''
      label(ctx, text, q.x, q.y, 24, { angle, fill: this.phase === 'pick' && this.picks[pl] === null ? C.yellow : C.white })
      // Both picks stay secret until the cups go up.
      if (this.phase === 'reveal' && this.picks[pl] !== null) {
        const x = this.slotX(this.picks[pl]), y = this.midY + (pl ? -1 : 1) * (this.r + 24)
        circle(ctx, x, y, 14)
        ctx.fillStyle = PLAYER_COLOR[pl]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        label(ctx, this.right(pl) ? '✓' : '✗', x, y, 18, { angle, outline: null })
      }
    }
  }

  right(pl) { return this.picks[pl] !== null && this.cups[this.ballCup].slot === this.picks[pl] }

  touchDown(id, x, y, pl) {
    if (this.phase !== 'pick' || this.picks[pl] !== null) return
    this.picks[pl] = Math.max(0, Math.min(this.n - 1, Math.floor(((x - this.field.x) / this.W) * this.n)))
    this.order.push(pl)
    buzz(15)
    if (this.order.length === 2) this.reveal()
  }

  tick() { if (this.phase === 'pick' && this.time - this.pickAt > PICK_TIME) this.reveal() }

  reveal() {
    this.phase = 'reveal'
    for (const c of this.cups) this.tween(c, 'lift', 1, 0.3)
    sfx('pop')
    this.after(0.4, () => {
      const good = this.order.filter(pl => this.right(pl))
      good.forEach((pl, i) => {
        this.score[pl] += i ? 1 : 2
        const p = this.sp(this.W / 2, this.H * 0.4, pl)
        this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 22)
        this.pop(i ? '+1' : good.length > 1 ? 'First! +2' : '+2', { players: [pl], size: 42, color: C.yellow })
      })
      for (const pl of PLAYERS) if (!good.includes(pl)) this.pop(this.picks[pl] === null ? 'Too slow!' : 'Empty!', { players: [pl], size: 34 })
    })
    this.after(1.9, () => {
      if (Math.max(...this.score) >= WIN && this.score[0] !== this.score[1]) return this.finish(leader(this.score))
      this.startRound()
    })
  }
}
