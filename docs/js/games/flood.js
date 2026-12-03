// Color Flood (rules in rules/flood.js): pick a color, your land takes it and swallows every square of it that it touches.
// The bigger land wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D, blob } from '../three-kit.js'
import * as rules from '../rules/flood.js'

const { COLS, ROWS, SIZE, HOME, COLORS } = rules
const FILL = ['#FFD23F', '#4CC46A', '#9B6BE8', '#FF9240', '#35C9C0', '#FF8CC6'], DARK = ['#D69E12', '#2A8F48', '#6A3FB8', '#CC5F18', '#17908A', '#D4569A'], WAVE = 0.06

export class ColorFlood extends Scene {
  get countdown() { return false }
  get hint() { return 'Pick a color · swallow every square it touches' }

  build() {
    this.s = rules.create()
    this.s.turn = Math.random() < 0.5 ? 0 : 1
    this.cell = Math.min((this.w - 26) / COLS, (this.field.h - 218) / ROWS)
    this.shown = [...this.s.grid]
    this.own = [...this.s.owner]
    this.flip = Array(SIZE).fill(-9)
    this.busy = 0
    this.press = { c: -1, pl: 0, t: -9 }
  }

  at(i) { return { x: this.w / 2 + (i % COLS - (COLS - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / COLS) - (ROWS - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell, w = COLS * k, h = ROWS * k
    box(ctx, this.w / 2 - w / 2 - 9, this.midY - h / 2 - 3, w + 18, h + 20, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, this.w / 2 - w / 2 - 9, this.midY - h / 2 - 9, w + 18, h + 18, '#3B3566', { stroke: C.ink, line: 5, r: 18 })
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.kings = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], this.cell * 0.42, this.angle(pl))))
    return v
  }

  buttons() { return Array.from({ length: COLORS }, (_, c) => ({ c, x: 34 + (c * (this.W - 108)) / (COLORS - 1), y: 40 })) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, k = this.cell, g = 1.5
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), a = (t - this.flip[i]) / 0.3, sq = a >= 0 && a < 1 ? 1 + Math.sin(a * Math.PI) * 0.22 : 1, c = this.shown[i], mine = this.own[i] !== null
      ctx.save()
      ctx.translate(p.x, p.y)
      if (sq !== 1) ctx.scale(sq, 2 - sq)
      const r = k / 2 - g
      ctx.beginPath()
      ctx.roundRect(-r, -r, r * 2, r * 2, mine ? 5 : 9)
      ctx.fillStyle = DARK[c]
      ctx.fill()
      ctx.beginPath()
      ctx.roundRect(-r, -r, r * 2, r * 2 - 4, mine ? 5 : 9)
      ctx.fillStyle = FILL[c]
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(-r * 0.35, -r * 0.5, r * 0.36, r * 0.16, -0.35, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fill()
      // Each player's land carries little marks: circles for Blue, diamonds for Red.
      if (mine) {
        ctx.beginPath()
        if (this.own[i]) {
          ctx.moveTo(0, -5)
          ctx.lineTo(5, 0)
          ctx.lineTo(0, 5)
          ctx.lineTo(-5, 0)
          ctx.closePath()
        } else ctx.arc(0, 0, 4, 0, Math.PI * 2)
        ctx.fillStyle = PLAYER_COLOR[this.own[i]]
        ctx.fill()
      }
      ctx.restore()
    }
    // The borders of the lands.
    ctx.lineCap = 'round'
    for (const [w, ink] of [[9, true], [5, false]]) for (const pl of PLAYERS) {
      ctx.beginPath()
      for (let i = 0; i < SIZE; i++) if (this.own[i] === pl) {
        const p = this.at(i), x = i % COLS, y = Math.floor(i / COLS), h = k / 2, not = (j, ok) => !ok || this.own[j] !== pl
        if (not(i - 1, x > 0)) ctx.moveTo(p.x - h, p.y - h), ctx.lineTo(p.x - h, p.y + h)
        if (not(i + 1, x < COLS - 1)) ctx.moveTo(p.x + h, p.y - h), ctx.lineTo(p.x + h, p.y + h)
        if (not(i - COLS, y > 0)) ctx.moveTo(p.x - h, p.y - h), ctx.lineTo(p.x + h, p.y - h)
        if (not(i + COLS, y < ROWS - 1)) ctx.moveTo(p.x - h, p.y + h), ctx.lineTo(p.x + h, p.y + h)
      }
      ctx.lineWidth = w
      ctx.strokeStyle = ink ? C.ink : PLAYER_COLOR[pl]
      ctx.stroke()
    }
    PLAYERS.forEach(pl => {
      const m = this.kings[pl], p = this.at(HOME[pl]), q = this.at(HOME[1 - pl]), turn = pl === s.turn && !this.over
      m.look(q.x - p.x, q.y - p.y)
      v.at(m, p, this.over ? (this.won === pl ? Math.abs(Math.sin(t * 8)) * 26 : 0) : turn ? Math.abs(Math.sin(t * 5)) * 8 : 0)
    })
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const mine = pl === s.turn && !this.over && t > this.busy
      for (const b of this.buttons()) {
        const p = this.sp(b.x, b.y, pl), ok = rules.allowed(s, b.c), hit = this.press.c === b.c && this.press.pl === pl ? Math.max(0, 1 - (t - this.press.t) / 0.25) : 0
        const r = (ok ? 22 : 15) * (1 + hit * 0.25) + (mine && ok ? Math.sin(t * 5 + b.c) * 1.2 : 0)
        ctx.globalAlpha = ok ? (pl === s.turn || this.over ? 1 : 0.75) : 0.5
        circle(ctx, p.x, p.y + 4, r)
        ctx.fillStyle = C.ink
        ctx.fill()
        circle(ctx, p.x, p.y, r)
        ctx.fillStyle = FILL[b.c]
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(p.x - r * 0.3, p.y - r * 0.4, r * 0.3, r * 0.16, -0.4, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.75)'
        ctx.fill()
        ctx.globalAlpha = 1
        if (!ok) label(ctx, '✕', p.x, p.y, 16, { angle: this.angle(pl), alpha: 0.8 })
      }
      const n = [0, 1].map(o => this.own.filter(x => x === o).length)
      // How much of the board each one has, as a bar.
      const w = this.W - 40, c = this.sp(this.W / 2, 78, pl)
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -w / 2, -9, w, 18, '#FFF8E8', { stroke: C.ink, line: 4, r: 9 })
      ctx.beginPath()
      ctx.roundRect(-w / 2 + 2, -7, w - 4, 14, 7)
      ctx.clip()
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fillRect(-w / 2, -9, (w * n[pl]) / SIZE, 18)
      ctx.fillStyle = PLAYER_COLOR[1 - pl]
      ctx.fillRect(w / 2 - (w * n[1 - pl]) / SIZE, -9, (w * n[1 - pl]) / SIZE, 18)
      ctx.fillStyle = C.ink
      ctx.fillRect(-1.5, -9, 3, 18)
      label(ctx, String(n[pl]), -w / 2 + 22, 0, 15)
      label(ctx, String(n[1 - pl]), w / 2 - 22, 0, 15)
      ctx.restore()
    }
    this.drawTurnBar(ctx, s.turn)
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (this.over || s.over || pl !== s.turn || this.time < this.busy) return
    const l = this.lp(x, y, pl), b = this.buttons().map(b => ({ ...b, d: Math.hypot(b.x - l.x, b.y - l.y) })).sort((a, c) => a.d - c.d)[0]
    if (b.d > 34) return
    if (!rules.allowed(s, b.c)) return sfx('tick')
    const before = s.owner.map(o => o === pl), got = rules.play(s, b.c), far = new Map()
    this.press = { c: b.c, pl, t: this.time }
    buzz(10)
    sfx('pop')
    // The color runs out from home as a wave.
    far.set(HOME[pl], 0)
    for (const i of far.keys()) for (const j of rules.near(i)) if (!far.has(j) && s.owner[j] === pl) far.set(j, far.get(i) + 1)
    const last = Math.max(...far.values()), w = Math.min(WAVE, 0.7 / last)
    for (const [i, d] of far) this.after(d * w, () => {
      this.shown[i] = s.grid[i]
      this.own[i] = pl
      this.flip[i] = this.time
      if (!before[i]) {
        const p = this.at(i)
        this.puff(p.x, p.y, FILL[s.grid[i]], 4, 2)
        if (d % 2) sfx('tick')
      }
    })
    const done = last * w + 0.15
    this.busy = this.time + done
    if (got.length >= 10) this.after(done, () => this.pop(`+${got.length}!`, { players: [pl], size: 40, color: C.yellow, hold: 0.5 }))
    if (s.over) this.after(done + 0.5, () => {
      if (s.won !== null) {
        const p = this.at(HOME[s.won])
        this.confetti(p.x, p.y, [PLAYER_COLOR[s.won], C.white, C.yellow], 40)
      }
      this.finish(s.won)
    })
  }
}
