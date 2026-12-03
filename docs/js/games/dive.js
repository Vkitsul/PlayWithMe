// High Dive: both dive at the same time. Hold to tuck and spin, let go to stretch out, and enter the water straight.
// Every full turn is worth more. Five dives.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, label, seg } from '../draw.js'

const DIVES = 5, TUCK = 10.5, OPEN = 1.7, WATER = 70, SINK = 1.1
const GRADES = [[0.22, 10, 'Perfect!'], [0.5, 7, 'Great!'], [0.85, 4, 'OK'], [9, 1, 'Belly flop!']]

export class HighDive extends Scene {
  get hint() { return 'Hold to spin · let go to enter straight' }
  get crowd() { return [[34, this.W]] }

  build() {
    this.score = [0, 0]
    this.dive = 0
    this.state = 'wait'
    this.rings = []
    this.p = PLAYERS.map(() => ({ held: null, cards: [] }))
    this.set()
  }

  set() {
    this.dive++
    /** Seconds in the air: the board goes up with every dive, give or take. */
    this.air = 1.15 + this.dive * 0.17 + Math.random() * 0.12
    this.top = this.H * (0.56 + 0.3 * Math.min(1, (this.air - 1.2) / 0.9))
    for (const p of this.p) Object.assign(p, { a: 0, turns: 0, in: null, done: false, mark: null, held: null })
  }

  begin() { this.ready() }

  ready() {
    this.state = 'ready'
    this.pop(this.dive === DIVES ? 'Last dive' : `Dive ${this.dive}`, { at: { x: this.W * 0.64, y: this.H * 0.82 }, size: 34, hold: 0.5 })
    this.after(1.25, () => {
      this.state = 'air'
      this.t0 = this.time
      sfx('go')
    })
  }

  drawStatic(ctx) {
    this.ground(ctx, 'pool')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const g = ctx.createLinearGradient(0, this.H, 0, WATER)
      g.addColorStop(0, '#7CCBFF')
      g.addColorStop(1, '#DFF5FF')
      ctx.fillStyle = g
      ctx.fillRect(-14, WATER, this.W + 28, this.H - WATER + 2)
      for (const [x, y, s] of [[0.62, 0.8, 1], [0.86, 0.55, 0.7], [0.42, 0.5, 0.6]]) for (const [dx, dy, r] of [[-22, -4, 14], [0, 2, 20], [22, -4, 15]]) {
        circle(ctx, this.W * x + dx * s, this.H * y + dy * s, r * s)
        ctx.fillStyle = 'rgba(255,255,255,0.75)'
        ctx.fill()
      }
      // Seats with flags along the far side of the pool.
      box(ctx, -14, WATER, this.W + 28, 26, '#F2C88E')
      for (let x = 0; x < this.W; x += 24) box(ctx, x, WATER + 6, 12, 12, (x / 24) % 2 ? '#FF9EB8' : '#FFC93D', { r: 3 })
      seg(ctx, -14, WATER + 26, this.W + 14, WATER + 26, C.ink, 4)
    })
  }

  get size() { return Math.min(1, this.H / 360) }

  /** Where the diver is, in local coordinates, `t` seconds into the dive. */
  place(p, t) {
    const x0 = 78, x1 = this.W * 0.6, y0 = this.top + 6 + 48 * this.size
    if (t < 0) return { x: x0, y: y0 }
    const k = t / this.air, up = this.H * 0.06
    return { x: x0 + (x1 - x0) * Math.min(1.05, k), y: y0 + up * 4 * k * (1 - k) - (y0 - WATER) * k * k }
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], since = this.state === 'ready' || this.state === 'wait' ? -1 : t - this.t0
      this.local(ctx, pl, () => {
        ctx.beginPath()
        ctx.rect(-14, -this.field.y, this.W + 28, this.H + this.field.y)
        ctx.clip()
        // The tower.
        box(ctx, 18, WATER - 30, 20, this.top - WATER + 30, '#8FA6C9', { stroke: C.ink, line: 4 })
        for (let y = WATER; y < this.top - 14; y += 18) seg(ctx, 18, y, 38, y, C.ink, 3)
        box(ctx, 8, this.top - 8, 90, 14, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 6 })
        seg(ctx, 12, this.top + 6, 12, this.top + 38, C.ink, 5)
        seg(ctx, 12, this.top + 36, 40, this.top + 36, C.ink, 5)
        this.drawPool(ctx, pl, t)
      })
      this.drawDiver(ctx, pl, p, since)
      this.local(ctx, pl, () => {
        // A light veil of water over a diver who is under it.
        ctx.beginPath()
        ctx.moveTo(-42, -60)
        for (let x = -42; x <= this.W + 42; x += 12) ctx.lineTo(x, WATER - 12 + Math.sin(x * 0.04 + t * 3) * 3)
        ctx.lineTo(this.W + 42, -60)
        ctx.closePath()
        ctx.fillStyle = 'rgba(46,160,230,0.55)'
        ctx.fill()
      })
      // The judges' cards.
      const m = p.mark
      if (m && t > m.t) {
        const age = t - m.t, q = this.sp(this.W * 0.6, WATER + 92 + Math.min(1, age / 0.25) * 18, pl), s = Math.min(1, age / 0.18)
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        ctx.scale(s, s)
        box(ctx, -46, -27, 92, 62, C.ink, { r: 12 })
        box(ctx, -46, -33, 92, 62, '#FFFDF7', { stroke: C.ink, line: 5, r: 12 })
        label(ctx, `${m.points}`, 0, -8, 34, { fill: m.points >= 12 ? '#2FA05A' : m.points > 3 ? C.ink : C.red, outline: null })
        label(ctx, m.turns ? `${m.turns} turn${m.turns > 1 ? 's' : ''}` : 'no turns', 0, 18, 14, { fill: '#7A7690', outline: null })
        ctx.restore()
      }
    }
    for (const pl of PLAYERS) for (let i = 0; i < DIVES; i++) {
      const q = this.sp(this.W / 2 + (i - 2) * 24, 22, pl), done = i < this.p[pl].cards.length
      circle(ctx, q.x, q.y, 9)
      ctx.fillStyle = done ? PLAYER_COLOR[pl] : 'rgba(255,255,255,0.6)'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    this.drawScore(ctx, this.score, this.H - 26, 24, this.W - 52)
  }

  drawPool(ctx, pl, t) {
    ctx.beginPath()
    ctx.moveTo(-42, -60)
    for (let x = -42; x <= this.W + 42; x += 12) ctx.lineTo(x, WATER + Math.sin(x * 0.035 + t * 2.4) * 4)
    ctx.lineTo(this.W + 42, -60)
    ctx.closePath()
    ctx.fillStyle = '#3FB4E8'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const x = (i * 83 + t * 12) % (this.W + 40) - 20, y = WATER - 22 - (i % 3) * 16
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 10, y + 7, x + 20, y)
      ctx.quadraticCurveTo(x + 30, y - 7, x + 40, y)
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'
      ctx.stroke()
    }
    this.rings = this.rings.filter(r => t - r.t0 < 1)
    for (const r of this.rings) if (r.pl === pl) {
      const a = t - r.t0
      ctx.beginPath()
      ctx.ellipse(r.x, WATER - 6, Math.max(0, 12 + a * 70 * r.k), Math.max(0, 4 + a * 14 * r.k), 0, 0, Math.PI * 2)
      ctx.lineWidth = 5
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.9 - a)})`
      ctx.stroke()
    }
  }

  drawDiver(ctx, pl, p, since) {
    const under = p.in === null ? 0 : this.time - p.in, l = p.in === null ? this.place(p, since) : { x: p.x + 10 * under, y: WATER - 20 - Math.min(34, under * 150) + Math.max(0, under - 0.5) * 60 }
    if (under > SINK) return
    const q = this.sp(l.x, l.y, pl), tuck = p.held !== null && this.state === 'air' && p.in === null && since > 0, s = this.size
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(pl) + (p.in !== null && under > 0.5 ? 0 : p.a))
    ctx.scale(s, s)
    const limb = (x0, y0, x1, y1, w = 11) => {
      for (const [k, c] of [[w + 6, C.ink], [w, PLAYER_COLOR[pl]]]) seg(ctx, x0, y0, x1, y1, c, k)
    }
    ctx.lineCap = 'round'
    if (tuck) {
      for (const k of [0, 1, 2]) {
        ctx.beginPath()
        ctx.arc(0, 0, 38 + k * 6, k * 2, k * 2 + 1.1)
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'
        ctx.stroke()
      }
      blob(ctx, 0, 0, 25, PLAYER_COLOR[pl], { angle: 0 })
      limb(-18, 14, 4, 20)
      limb(18, 14, -4, 20)
    } else {
      const air = this.state === 'air' && p.in === null && since > 0
      limb(-7, 18, -6, 46)
      limb(7, 18, 6, 46)
      if (air || p.in !== null) {
        limb(-13, -14, -5, -42)
        limb(13, -14, 5, -42)
      } else {
        limb(-20, 2, -30, 16)
        limb(20, 2, 30, 16)
      }
      box(ctx, -19, -6, 38, 34, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 15 })
      box(ctx, -19, 10, 38, 17, pl ? '#7A2A4A' : '#24478F', { stroke: C.ink, line: 4, r: 8 })
      blob(ctx, 0, -14, 23, PLAYER_COLOR[pl], { angle: 0, mood: p.mark?.points === 1 ? 'sad' : 'happy' })
    }
    ctx.restore()
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (p.held !== null) return
    p.held = id
    if (this.state === 'air' && p.in === null) sfx('tick')
  }

  touchUp(id, x, y, pl) { if (this.p[pl].held === id) this.p[pl].held = null }

  tick(dt) {
    if (this.state !== 'air' || this.over) return
    const t = this.time - this.t0
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (p.in !== null) continue
      // Divers lean over on their own, to be head down by the water.
      p.a += (p.held !== null ? TUCK : OPEN) * dt
      if (t >= this.air) this.enter(pl, p)
    }
    if (this.p.every(p => p.in !== null) && this.state === 'air') {
      this.state = 'marks'
      this.after(2, () => {
        if (this.dive >= DIVES) return this.finish(leader(this.score))
        this.set()
        this.ready()
      })
    }
  }

  enter(pl, p) {
    const turn = Math.PI * 2, l = this.place(p, this.air), off = Math.abs(((p.a % turn) + turn) % turn - Math.PI)
    const [, base, text] = GRADES.find(g => off <= g[0]), turns = Math.max(0, Math.floor((p.a + 0.9) / turn)), points = base === 1 ? 1 : Math.round(base * (1 + turns * 0.5))
    p.in = this.time
    p.x = l.x
    p.mark = { points, turns, t: this.time + 0.35 }
    p.cards.push(points)
    this.rings.push({ pl, x: l.x, t0: this.time, k: base === 1 ? 2 : 1 }, { pl, x: l.x, t0: this.time + 0.2, k: base === 1 ? 2 : 1 })
    const q = this.sp(l.x, WATER, pl)
    this.puff(q.x, q.y, '#FFFFFF', base === 1 ? 20 : 9, base === 1 ? 18 : 7)
    sfx('splash')
    buzz(base === 1 ? 40 : 18)
    if (base === 1) this.shake(8)
    this.pop(text, { players: [pl], at: { x: this.W / 2, y: this.H * 0.55 }, size: base === 10 ? 40 : 32, color: base === 10 ? C.yellow : base === 1 ? C.red : C.white, hold: 0.5 })
    this.after(0.4, () => {
      this.score[pl] += points
      if (base === 10) sfx('cheer')
    })
  }
}
