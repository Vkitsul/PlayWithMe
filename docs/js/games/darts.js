// Darts: both throw at their own board at the same time, from 201 down to exactly zero. Hold and drag to aim,
// let go to throw: the aim sways less the longer you hold, then your arm gets tired.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, seg, label } from '../draw.js'
import { THREE, View3D, Pieces, toon, outline } from '../three-kit.js'
import * as rules from '../rules/darts.js'

const FLY = 0.28, SET = 3, DURATION = 120

export class Darts extends Scene {
  get hint() { return 'Hold and drag to aim · let go to throw · 201 to exactly 0' }

  build() {
    this.R = Math.min(this.W * 0.4, (this.H - 86) / 2.4)
    this.boardY = this.H - this.R * 1.2 - 10
    this.p = PLAYERS.map(() => ({ left: rules.START, darts: [], aim: null, wait: false }))
    this.timeLeft = DURATION
    this.running = false
  }

  begin() { this.running = true }

  center(pl) { return this.sp(this.W / 2, this.boardY, pl) }

  drawStatic(ctx) {
    ctx.fillStyle = '#2C6B4C'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let y = 0, row = 0; y < this.h; y += 26, row++) for (let x = row % 2 ? -30 : 0; x < this.w; x += 60) box(ctx, x + 1.5, y + 1.5, 57, 23, row % 3 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)', { r: 4 })
    const { R } = this, k = rules.RINGS
    for (const pl of PLAYERS) {
      const c = this.center(pl), up = pl ? Math.PI / 2 : -Math.PI / 2
      circle(ctx, c.x + 3, c.y + 8, R * 1.2)
      ctx.fillStyle = 'rgba(20,20,40,0.35)'
      ctx.fill()
      circle(ctx, c.x, c.y, R * 1.2)
      ctx.fillStyle = '#2B2D4F'
      ctx.fill()
      ctx.lineWidth = 6
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
      const ring = (from, to, i, fill) => {
        const a = up + ((i - 0.5) / 20) * Math.PI * 2, b = a + Math.PI / 10
        ctx.beginPath()
        ctx.arc(c.x, c.y, R * to, a, b)
        ctx.arc(c.x, c.y, R * from, b, a, true)
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
        ctx.lineWidth = 1.6
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      for (let i = 0; i < 20; i++) {
        ring(k.outer, k.doubleIn, i, i % 2 ? '#FFF3DE' : '#3B3F5C')
        const bright = i % 2 ? '#37B26C' : C.red
        ring(k.tripleIn, k.tripleOut, i, bright)
        ring(k.doubleIn, k.doubleOut, i, bright)
        const a = up + (i / 20) * Math.PI * 2
        label(ctx, String(rules.SECTORS[i]), c.x + Math.cos(a) * R * 1.1, c.y + Math.sin(a) * R * 1.1, Math.max(11, R * 0.11), { angle: this.angle(pl), outline: null })
      }
      for (const [r, fill] of [[k.outer, '#37B26C'], [k.bull, C.red]]) {
        circle(ctx, c.x, c.y, R * r)
        ctx.fillStyle = fill
        ctx.fill()
        ctx.stroke()
      }
    }
    box(ctx, -10, this.midY - 3, this.w + 20, 6, C.ink)
  }

  dart3(pl) {
    const g = new THREE.Group(), tilt = new THREE.Group()
    const part = (geo, color, y, grow) => {
      const m = outline(new THREE.Mesh(geo, toon(color)), grow)
      m.position.y = y
      m.castShadow = true
      tilt.add(m)
      return m
    }
    part(new THREE.CylinderGeometry(1.2, 0.5, 12, 8), '#D9DEEA', 6, [1.9, 1.02, 1.9])
    part(new THREE.CylinderGeometry(3.4, 2.6, 18, 12), '#FFC93D', 20, [1.35, 1.05, 1.35])
    part(new THREE.CylinderGeometry(1.4, 1.4, 12, 8), '#2B2D4F', 34, [1.6, 1.02, 1.6])
    for (const a of [0, Math.PI / 2]) part(new THREE.BoxGeometry(17, 13, 1.4), PLAYER_COLOR[pl], 42, [1.14, 1.16, 2.6]).rotation.y = a + Math.PI / 4
    // Leaning towards its thrower.
    tilt.rotation.x = 0.5
    g.add(tilt)
    g.rotation.y = this.angle(pl)
    const wrap = new THREE.Group()
    wrap.add(g)
    return wrap
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.darts3 = new Pieces(v, pl => this.dart3(pl))
    return v
  }

  /** Where a held dart points right now: the finger's spot above the thumb, plus the sway. */
  aimAt(pl) {
    const a = this.p[pl].aim, held = this.time - a.t0
    const tired = Math.max(0, held - 2) * 14, sway = (12 + 26 * Math.exp(-held * 1.7) + tired) * (this.R / 140)
    return { x: a.x + Math.sin(this.time * 2.9 + a.seed) * sway, y: a.y + Math.sin(this.time * 4.1 + a.seed * 2) * sway }
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.darts3.begin()
    for (const pl of PLAYERS) {
      for (const d of this.p[pl].darts) {
        const k = Math.min(1, (t - d.t0) / FLY), from = this.sp(this.W / 2, 30, pl), gone = d.leave ? Math.min(1, (t - d.leave) / 0.35) : 0
        if (gone >= 1) continue
        const x = from.x + (d.x - from.x) * k, y = from.y + (d.y - from.y) * k
        const wobble = k === 1 ? Math.exp(-8 * (t - d.t0 - FLY)) * Math.sin(50 * (t - d.t0 - FLY)) * 0.25 : 0
        const m = this.darts3.put(pl, { x, y }, Math.sin(k * Math.PI) * 120 + gone * 60, 1 - gone)
        m.rotation.z = wobble
      }
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl], angle = this.angle(pl)
      if (p.aim) {
        const a = this.aimAt(pl), held = t - p.aim.t0, color = held > 2 ? C.red : C.yellow
        for (const [w, style] of [[6, C.ink], [3, color]]) {
          circle(ctx, a.x, a.y, 13)
          ctx.lineWidth = w
          ctx.strokeStyle = style
          ctx.stroke()
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) seg(ctx, a.x + dx * 8, a.y + dy * 8, a.x + dx * 20, a.y + dy * 20, style, w)
        }
      }
      const s = this.sp(this.W / 2, 34, pl)
      label(ctx, String(p.left), s.x, s.y, 46, { angle, fill: PLAYER_COLOR[pl] })
      const n = p.darts.filter(d => !d.leave).length
      for (let i = 0; i < SET; i++) {
        const q = this.sp(this.W / 2 + 76 + i * 22, 34, pl)
        label(ctx, '➹', q.x, q.y, 22, { angle: angle - 0.6, fill: i < SET - n ? C.yellow : 'rgba(255,255,255,0.25)' })
      }
      const c = this.sp(this.W / 2 - 96, 34, pl)
      label(ctx, `${Math.max(0, Math.ceil(this.timeLeft))} s`, c.x, c.y, 18, { angle, fill: this.timeLeft < 15 ? C.yellow : 'rgba(255,255,255,0.7)' })
    }
  }

  /** The aim sits a little above the finger, so it stays visible. */
  lift(pl) { return pl ? 46 : -46 }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (!this.running || p.aim || p.wait) return
    p.aim = { id, x, y: y + this.lift(pl), t0: this.time, seed: Math.random() * 9 }
  }

  touchMove(id, x, y, pl) {
    const a = this.p[pl].aim
    if (a?.id === id) Object.assign(a, { x, y: y + this.lift(pl) })
  }

  touchUp(id, x, y, pl) {
    const p = this.p[pl]
    if (p.aim?.id !== id) return
    const at = this.aimAt(pl)
    p.aim = null
    const d = { ...at, t0: this.time, leave: null }
    p.darts.push(d)
    sfx('shoot')
    p.wait = true
    this.after(FLY, () => this.land(pl, d))
  }

  land(pl, d) {
    const p = this.p[pl], c = this.center(pl), k = pl ? -1 : 1
    if (this.over) return
    const res = rules.hit(((d.x - c.x) * k) / this.R, (-(d.y - c.y) * k) / this.R)
    const { left, bust } = rules.after(p.left, res.points)
    p.left = left
    buzz(20)
    if (res.points) this.spark(d.x, d.y, res.points >= 25 ? 1 : 0.5, C.yellow)
    else this.puff(d.x, d.y, C.white, 8, 4)
    this.pop(bust ? 'Too much!' : res.points ? (res.points >= 25 && res.name !== '25' ? `${res.name} ${res.points}` : res.name) : 'Off!', { players: [pl], at: { x: this.W / 2, y: 92 }, size: res.points >= 25 ? 32 : 25, color: bust || !res.points ? C.red : res.points >= 25 ? C.yellow : C.white, hold: 0.25 })
    if (!p.left) {
      this.confetti(d.x, d.y, [PLAYER_COLOR[pl], C.yellow, C.white], 44)
      return this.finish(pl)
    }
    const stuck = p.darts.filter(o => !o.leave)
    if (stuck.length < SET) {
      p.wait = false
      return
    }
    this.after(0.55, () => {
      for (const o of stuck) o.leave = this.time
      this.after(0.3, () => {
        p.darts = p.darts.filter(o => !stuck.includes(o))
        p.wait = false
      })
    })
  }

  tick(dt) {
    if (!this.running) return
    this.timeLeft -= dt
    if (this.timeLeft > 0) return
    const [a, b] = this.p
    this.finish(a.left === b.left ? null : a.left < b.left ? 0 : 1)
  }
}
