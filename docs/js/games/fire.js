// Fire Crew: each has a house on fire. Hold and drag to aim the hose; flames left alone spread, and the tank has to
// refill. First house with no fire wins the round; two rounds.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label, seg } from '../draw.js'
import { View3D, blob } from '../three-kit.js'

const WIN = 2, COLS = 3, ROWS = 3, START = 5, WATER = 1.25, USE = 0.3, FILL = 0.42, LONG = 45

export class FireCrew extends Scene {
  get hint() { return 'Hold and drag to aim the hose' }

  build() {
    this.score = [0, 0]
    this.state = 'wait'
    this.house = { x: 34, y: this.H * 0.36, w: this.W - 68, h: this.H * 0.6 }
    this.p = PLAYERS.map(() => ({ aim: null, tank: 1, fires: [], drops: [], out: 0, dry: false }))
    this.fresh()
  }

  fresh() {
    const spots = [...Array(COLS * ROWS).keys()].sort(() => Math.random() - 0.5).slice(0, START)
    for (const p of this.p) {
      p.fires = Array.from({ length: COLS * ROWS }, (_, i) => ({ heat: spots.includes(i) ? 0.75 : 0, spread: 2.5 + Math.random() * 2 }))
      p.tank = 1
      p.dry = false
      p.out = 0
      p.drops = []
      p.embers = []
    }
    this.age = 0
  }

  begin() { this.bout(true) }

  bout(first) {
    this.state = 'go'
    if (!first) this.pop('Fire!', { size: 46, color: C.yellow, hold: 0.2 })
  }

  window(i) {
    const h = this.house, w = h.w / COLS, r = (h.h - 20) / ROWS
    return { x: h.x + (i % COLS + 0.5) * w, y: h.y + (Math.floor(i / COLS) + 0.5) * r, w: w * 0.6, h: r * 0.64 }
  }

  get nozzle() { return { x: this.W / 2, y: 74 } }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const h = this.house, wall = pl ? '#FFC9A8' : '#FFE6A8'
      // Pavement and street.
      box(ctx, -14, -this.field.y, this.W + 28, h.y + this.field.y, '#8A8CA6')
      box(ctx, -14, h.y - 22, this.W + 28, 22, '#D9D3C4')
      seg(ctx, -14, h.y - 22, this.W + 14, h.y - 22, C.ink, 4)
      for (let x = 0; x < this.W; x += 52) box(ctx, x, 40, 28, 7, 'rgba(255,255,255,0.7)', { r: 3 })
      // The house.
      box(ctx, h.x + 7, h.y - 7, h.w, h.h, 'rgba(36,33,59,0.35)', { r: 8 })
      box(ctx, h.x, h.y, h.w, h.h, wall, { stroke: C.ink, line: 5, r: 8 })
      for (let j = 0; j * 16 < h.h - 12; j++) for (let i = 0; i < h.w / 34; i++) if ((i * 7 + j * 5) % 4 === 0) box(ctx, h.x + 8 + i * 34 + (j % 2) * 10, h.y + 8 + j * 16, 22, 9, 'rgba(180,90,50,0.22)', { r: 3 })
      box(ctx, h.x - 10, h.y + h.h - 13, h.w + 20, 16, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 8 })
      for (let i = 0; i < COLS * ROWS; i++) {
        const q = this.window(i)
        box(ctx, q.x - q.w / 2 - 5, q.y - q.h / 2 - 5, q.w + 10, q.h + 10, '#FFFDF7', { stroke: C.ink, line: 4, r: 8 })
        box(ctx, q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, '#7FC4EE', { stroke: C.ink, line: 3, r: 5 })
        ctx.beginPath()
        ctx.moveTo(q.x - q.w * 0.34, q.y - q.h * 0.1)
        ctx.lineTo(q.x - q.w * 0.04, q.y + q.h * 0.36)
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'
        ctx.stroke()
        seg(ctx, q.x, q.y - q.h / 2, q.x, q.y + q.h / 2, C.ink, 3)
        box(ctx, q.x - q.w / 2 - 9, q.y - q.h / 2 - 12, q.w + 18, 9, '#C98A4B', { stroke: C.ink, line: 3, r: 4 })
      }
      // The fire engine.
      box(ctx, 24, 8, this.W - 48, 52, 'rgba(36,33,59,0.35)', { r: 14 })
      box(ctx, 24, 14, this.W - 48, 48, '#E8404F', { stroke: C.ink, line: 5, r: 14 })
      box(ctx, 30, 48, this.W - 60, 8, 'rgba(255,255,255,0.35)', { r: 4 })
      box(ctx, this.W - 92, 26, 52, 26, '#BFE6FF', { stroke: C.ink, line: 4, r: 6 })
      for (const x of [62, this.W - 62]) for (const [r, c] of [[19, C.ink], [9, '#DDE4F2']]) {
        circle(ctx, x, 10, r)
        ctx.fillStyle = c
        ctx.fill()
      }
    })
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 26, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) this.drawHouse(ctx, pl, t)
    PLAYERS.forEach(pl => {
      const p = this.p[pl], b = this.blobs3[pl], n = this.nozzle, a = p.aim, win = this.over && this.won === pl
      const look = a ? this.sv(a.x - n.x, a.y - n.y, pl) : this.sv(0, 1, pl)
      b.look(look.x, look.y)
      b.sad(p.fires.filter(f => f.heat > 0).length > 6)
      v.at(b, this.sp(n.x, n.y - 14, pl), win ? Math.abs(Math.sin(t * 8)) * 24 : 0)
    })
    v.draw(ctx)
    for (const pl of PLAYERS) this.drawHose(ctx, pl, t)
    this.drawScore(ctx, this.score, this.H * 0.36 - 30, 20, 36)
    this.drawClock(ctx, Math.max(0, LONG - this.age), LONG, this.W - 28, this.H * 0.36 - 30, 16)
  }

  drawHouse(ctx, pl, t) {
    const p = this.p[pl]
    this.local(ctx, pl, () => {
      p.fires.forEach((f, i) => {
        const q = this.window(i)
        // Soot stays where it burned.
        if (f.burned) {
          ctx.beginPath()
          ctx.ellipse(q.x, q.y + q.h * 0.55, q.w * 0.5, q.h * 0.22, 0, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(36,33,59,0.28)'
          ctx.fill()
        }
        if (f.heat <= 0) return
        box(ctx, q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, '#5A2A2A', { r: 5 })
        const s = 0.45 + f.heat * 0.65
        for (const [k, c] of [[1, C.ink], [0.9, '#FF6B2C'], [0.66, '#FFA62C'], [0.38, '#FFE45C']]) {
          ctx.beginPath()
          const w = q.w * 0.62 * s * k, h = q.h * 1.25 * s * k, y0 = q.y - q.h * 0.46
          const wob = j => Math.sin(t * 9 + i * 2 + j * 1.7) * 0.12
          ctx.moveTo(q.x - w, y0 + h * 0.16)
          ctx.quadraticCurveTo(q.x - w * 1.05, y0 + h * (0.5 + wob(0)), q.x - w * 0.62, y0 + h * (0.72 + wob(1)))
          ctx.quadraticCurveTo(q.x - w * 0.5, y0 + h * 0.46, q.x - w * 0.18, y0 + h * 0.6)
          ctx.quadraticCurveTo(q.x - w * 0.2, y0 + h * 0.9, q.x + w * 0.06, y0 + h * (1.1 + wob(2)))
          ctx.quadraticCurveTo(q.x + w * 0.14, y0 + h * 0.8, q.x + w * 0.4, y0 + h * 0.58)
          ctx.quadraticCurveTo(q.x + w * 0.62, y0 + h * 0.6, q.x + w * 0.7, y0 + h * (0.8 + wob(3)))
          ctx.quadraticCurveTo(q.x + w * 1.1, y0 + h * 0.45, q.x + w, y0 + h * 0.16)
          ctx.quadraticCurveTo(q.x, y0 - h * 0.1, q.x - w, y0 + h * 0.16)
          ctx.fillStyle = c
          ctx.fill()
          if (c === C.ink) {
            ctx.lineWidth = 4
            ctx.strokeStyle = C.ink
            ctx.stroke()
          }
        }
      })
      // Embers on their way from the other house.
      for (const e of p.embers) {
        const k = Math.min(1, (t - e.t0) / 0.7), q = this.window(e.i), x = q.x, y = this.H + 10 + (q.y - this.H - 10) * k
        circle(ctx, x + Math.sin(k * 7) * 12, y, 9)
        ctx.fillStyle = '#FFA62C'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    })
  }

  drawHose(ctx, pl, t) {
    const p = this.p[pl], n = this.nozzle
    this.local(ctx, pl, () => {
      const a = p.aim ?? { x: n.x, y: n.y + 80 }, d = Math.hypot(a.x - n.x, a.y - n.y) || 1, ux = (a.x - n.x) / d, uy = (a.y - n.y) / d
      if (this.spraying(p)) {
        // The jet: a wobbling stream of drops.
        for (const [w, c] of [[17, C.ink], [12, '#4CB8F5'], [5, '#DDF4FF']]) {
          ctx.beginPath()
          ctx.moveTo(n.x + ux * 24, n.y + uy * 24)
          const bx = (n.x + a.x) / 2 - uy * Math.sin(t * 14) * 5, by = (n.y + a.y) / 2 + ux * Math.sin(t * 14) * 5
          ctx.quadraticCurveTo(bx, by, a.x, a.y)
          ctx.lineCap = 'round'
          ctx.lineWidth = w
          ctx.strokeStyle = c
          ctx.stroke()
        }
        for (let i = 0; i < 7; i++) {
          const k = (t * 3 + i / 7) % 1, an = i * 2.4
          circle(ctx, a.x + Math.cos(an) * k * 30, a.y + Math.sin(an) * k * 30, 5 * (1 - k) + 1)
          ctx.fillStyle = '#DDF4FF'
          ctx.fill()
        }
      }
      ctx.beginPath()
      ctx.moveTo(n.x + ux * 2, n.y + uy * 2)
      ctx.lineTo(n.x + ux * 30, n.y + uy * 30)
      for (const [w, c] of [[18, C.ink], [11, '#FFC93D']]) {
        ctx.lineCap = 'round'
        ctx.lineWidth = w
        ctx.strokeStyle = c
        ctx.stroke()
      }
    })
    // The tank.
    const q = this.sp(this.W / 2, 22, pl), w = this.W * 0.42
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(pl))
    box(ctx, -w / 2, -10, w, 20, '#FFFDF7', { stroke: C.ink, line: 4, r: 10 })
    if (p.tank > 0.04) box(ctx, -w / 2 + 3, -7, (w - 6) * p.tank, 14, p.dry ? C.red : '#4CB8F5', { r: 7 })
    if (p.dry) label(ctx, 'Refilling', 0, 0, 13, { fill: C.ink, outline: null })
    ctx.restore()
  }

  spraying(p) { return p.aim && !p.dry && this.state === 'go' && !this.over }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (p.aim) return
    p.id = id
    this.point(p, x, y, pl)
  }

  point(p, x, y, pl) {
    const l = this.lp(x, y, pl)
    // The aim sits a little above the finger, so the window stays visible.
    p.aim = { x: Math.max(10, Math.min(this.W - 10, l.x)), y: Math.max(this.house.y - 10, Math.min(this.H - 14, l.y + 26)) }
  }

  touchMove(id, x, y, pl) {
    const p = this.p[pl]
    if (!p.aim) return this.touchDown(id, x, y, pl)
    if (p.id === id) this.point(p, x, y, pl)
  }

  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].aim = null }

  tick(dt) {
    if (this.state !== 'go' || this.over) return
    const t = this.time
    this.age += dt
    for (const pl of PLAYERS) {
      const p = this.p[pl], wet = this.spraying(p)
      p.tank = wet ? Math.max(0, p.tank - USE * dt) : Math.min(1, p.tank + FILL * dt)
      if (p.tank <= 0 && !p.dry) {
        p.dry = true
        sfx('splat')
        buzz(20)
      }
      if (p.dry && p.tank > 0.45) p.dry = false
      if (wet && Math.floor(t * 8) !== Math.floor((t - dt) * 8)) sfx('beat')
      p.embers = p.embers.filter(e => {
        if (t - e.t0 < 0.7) return true
        const f = p.fires[e.i]
        if (f.heat <= 0) {
          f.heat = 0.35
          f.spread = 3
        }
        return false
      })
      p.fires.forEach((f, i) => {
        if (f.heat <= 0) return
        const q = this.window(i), dx = wet ? Math.max(0, Math.abs(p.aim.x - q.x) - q.w / 2) : 99, dy = wet ? Math.max(0, Math.abs(p.aim.y - q.y) - q.h / 2) : 99
        if (Math.hypot(dx, dy) < 14) {
          f.heat -= WATER * dt
          f.burned = true
          if (f.heat <= 0) this.doused(pl, i)
        } else f.heat = Math.min(1, f.heat + 0.09 * dt)
        if (f.heat < 0.9) return
        f.spread -= dt
        if (f.spread > 0) return
        f.spread = 4.2 + Math.random() * 1.6
        const next = [i % COLS && i - 1, i % COLS < COLS - 1 && i + 1, i - COLS, i + COLS].filter(j => j !== false && j >= 0 && j < COLS * ROWS && j !== i && p.fires[j].heat <= 0)
        if (!next.length) return
        const j = next[Math.floor(Math.random() * next.length)]
        Object.assign(p.fires[j], { heat: 0.3, spread: 3 + Math.random() })
        sfx('shoot')
      })
    }
    const safe = PLAYERS.filter(pl => !this.p[pl].embers.length && this.p[pl].fires.every(f => f.heat <= 0))
    if (!safe.length && this.age < LONG) return
    const total = pl => this.p[pl].fires.reduce((a, f) => a + Math.max(0, f.heat), 0)
    const w = safe.length === 1 ? safe[0] : safe.length === 2 || Math.abs(total(0) - total(1)) < 0.05 ? null : total(0) < total(1) ? 0 : 1
    this.state = 'done'
    if (w === null) this.pop('Too close!', { size: 40, color: C.white })
    else {
      this.score[w]++
      this.pop('All clear!', { players: [w], size: 44, color: C.yellow })
      this.pop('Too slow!', { players: [other(w)], size: 38, color: C.red })
      const q = this.sp(this.W / 2, this.H * 0.6, w)
      this.confetti(q.x, q.y, [PLAYER_COLOR[w], C.yellow, '#4CB8F5'], 40)
      sfx('cheer')
    }
    const end = PLAYERS.find(pl => this.score[pl] >= WIN)
    if (end !== undefined) return this.after(0.8, () => this.finish(end))
    this.after(1.8, () => {
      this.fresh()
      this.bout()
    })
  }

  doused(pl, i) {
    const p = this.p[pl], q = this.window(i), c = this.sp(q.x, q.y, pl)
    p.fires[i].heat = 0
    p.out++
    this.puff(c.x, c.y, '#FFFDF7', 13, 8)
    sfx('pop')
    buzz(16)
    // Every third fire put out throws an ember over to the other house.
    if (p.out % 3 || !p.fires.some(f => f.heat > 0)) return
    const o = this.p[other(pl)], free = o.fires.map((f, j) => j).filter(j => o.fires[j].heat <= 0)
    if (!free.length) return
    o.embers.push({ i: free[Math.floor(Math.random() * free.length)], t0: this.time })
    this.pop('Ember!', { players: [other(pl)], at: { x: this.W / 2, y: this.H * 0.3 }, size: 28, color: C.orange, hold: 0.3 })
  }
}
