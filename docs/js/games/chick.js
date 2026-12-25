// Chick Cross: tap to hop forward, swipe to hop sideways or back. Cross roads without being squashed and rivers on
// the logs. The view keeps creeping up, so dawdling is not safe either.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc, seg } from '../draw.js'
import { Solo, face } from '../solo.js'

const COLS = 9
/** Grass behind the start line. */
const EDGE = { type: 'grass', trees: [] }
const CARS = ['#FF5A6B', '#4FB4FF', '#FFC93D', '#B98CFF', '#FF8F3A']

export class ChickCross extends Solo {
  get hint() { return 'Tap to hop forward · swipe to hop sideways' }
  get countdown() { return true }

  build() {
    const f = this.field
    this.cell = f.w / COLS
    this.baseY = f.y + f.h - this.cell * 1.5
    this.lanes = []
    for (let r = 0; r < 6; r++) this.lanes.push({ type: 'grass', trees: r === 0 ? [] : this.trees(r) })
    this.me = { col: 4, row: 1, x: this.colX(4), hop: -9, from: null, dead: false }
    this.cam = 0
    this.score = 0
    this.moved = false
    this.more()
  }

  colX(c) { return this.field.x + (c + 0.5) * this.cell }
  rowY(r) { return this.baseY - (r - this.cam) * this.cell }

  trees(r) {
    const out = new Set()
    const n = Math.floor(Math.random() * 3)
    while (out.size < n) {
      const c = Math.floor(Math.random() * COLS)
      if (r < 3 && c === 4) continue
      out.add(c)
    }
    return [...out]
  }

  /** Builds lanes ahead; harder the further you get. */
  more() {
    while (this.lanes.length < this.me.row + 20) {
      const r = this.lanes.length, d = Math.min(1, r / 120), roll = Math.random(), last = this.lanes[r - 1]
      if (last.type !== 'grass' && last.run >= 2 + Math.floor(d * 3)) {
        this.lanes.push({ type: 'grass', trees: this.trees(r) })
        continue
      }
      if (roll < 0.33 && last.type !== 'grass') this.lanes.push({ type: 'grass', trees: this.trees(r) })
      else if (roll < 0.7 || last.type === 'road') {
        const dir = Math.random() < 0.5 ? 1 : -1, speed = (50 + Math.random() * 60 + d * 90) * dir
        const items = [], n = 1 + Math.floor(Math.random() * (2 + d * 1.5)), gap = (this.w + 200) / n
        for (let k = 0; k < n; k++) items.push({ x: k * gap + Math.random() * 60, w: this.cell * (Math.random() < 0.25 ? 2 : 1.25), color: CARS[Math.floor(Math.random() * CARS.length)] })
        this.lanes.push({ type: 'road', speed, items, run: last.type === 'road' ? last.run + 1 : 1 })
      } else {
        const dir = last.type === 'river' ? -Math.sign(last.speed) : Math.random() < 0.5 ? 1 : -1, speed = (40 + Math.random() * 40 + d * 40) * dir
        const items = [], n = 2 + Math.floor(Math.random() * 2), gap = (this.w + 200) / n
        for (let k = 0; k < n; k++) items.push({ x: k * gap, w: this.cell * (2.4 + Math.random() * 1.4 - d) })
        this.lanes.push({ type: 'river', speed, items, run: last.type === 'river' ? last.run + 1 : 1 })
      }
    }
  }

  touchDown(id, x, y) { this.swipe = { id, x, y } }

  touchUp(id, x, y) {
    const s = this.swipe
    if (s?.id !== id) return
    this.swipe = null
    const dx = x - s.x, dy = y - s.y
    if (Math.hypot(dx, dy) < 20) return this.hop(0, 1)
    if (Math.abs(dx) > Math.abs(dy)) this.hop(Math.sign(dx), 0)
    else this.hop(0, dy < 0 ? 1 : -1)
  }

  hop(dc, dr) {
    const me = this.me
    if (me.dead || this.time - me.hop < 0.12) return
    const col = Math.round((me.x - this.field.x) / this.cell - 0.5) + dc, row = me.row + dr
    if (col < 0 || col >= COLS || row < 0) return buzz(4)
    const lane = this.lanes[row]
    if (lane.type === 'grass' && lane.trees.includes(col)) return buzz(4)
    me.from = { x: me.x, row: me.row }
    me.row = row
    me.x = lane.type === 'river' ? me.x + dc * this.cell : this.colX(col)
    me.face = dc || me.face || 1
    me.hop = this.time
    this.moved = true
    sfx('tick')
    if (row > this.score) {
      this.score = row
      if (row % 25 === 0) {
        this.say(`${row}!`, this.w / 2, this.h * 0.35, { size: 40, color: C.yellow, hold: 0.3 })
        sfx('cheer')
      }
    }
    this.more()
  }

  lose(how) {
    const me = this.me
    me.dead = how
    me.deadAt = this.time
    this.shake(6)
    buzz(40)
    sfx(how === 'splash' ? 'splash' : 'splat')
    const p = { x: me.x, y: this.rowY(me.row) }
    if (how === 'splash') this.puff(p.x, p.y, '#BDEBFF', 14, 6)
    else this.puff(p.x, p.y, '#FFE36E', 12, 6)
    this.after(1, () => this.finish(this.score))
  }

  tick(dt) {
    const me = this.me
    for (const l of this.lanes) if (l.items) for (const it of l.items) {
      it.x += l.speed * dt
      const span = this.w + 200
      if (it.x > span) it.x -= span + it.w
      if (it.x < -it.w - 100) it.x += span + it.w
    }
    if (me.dead) return
    // The view creeps up once you start, and catches up when you get ahead.
    const want = Math.max(this.cam + (this.moved ? dt * (0.35 + Math.min(0.5, this.score / 300)) : 0), me.row - 3.5)
    this.cam += (want - this.cam) * Math.min(1, dt * 6)
    if (this.time - me.hop < 0.12) return
    const lane = this.lanes[me.row], left = me.x - this.cell * 0.28, right = me.x + this.cell * 0.28
    if (lane.type === 'road' && lane.items.some(c => right > c.x - 100 + 4 && left < c.x - 100 + c.w - 4)) return this.lose('squash')
    if (lane.type === 'river') {
      const log = lane.items.find(g => me.x > g.x - 100 && me.x < g.x - 100 + g.w)
      if (!log) return this.lose('splash')
      me.x += lane.speed * dt
      if (me.x < this.field.x || me.x > this.field.x + this.field.w) return this.lose('splash')
    }
    if (this.rowY(me.row) > this.h - this.cell * 0.2) this.lose('squash')
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#8BD36A'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  tree(ctx, x, y) {
    const c = this.cell
    box(ctx, x - c * 0.1, y - c * 0.05, c * 0.2, c * 0.35, '#8A5230', { stroke: C.ink, line: 2.5, r: 3 })
    for (const [dx, dy, r] of [[0, -0.22, 0.32], [-0.18, -0.05, 0.22], [0.18, -0.05, 0.22]]) {
      circle(ctx, x + dx * c, y + dy * c, r * c)
      ctx.fillStyle = '#3FA35A'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    circle(ctx, x - c * 0.1, y - c * 0.32, c * 0.08)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fill()
  }

  draw(ctx) {
    const c = this.cell, first = Math.floor(this.cam) - 3, last = Math.min(this.lanes.length - 1, Math.ceil(this.cam + this.h / c) + 1)
    for (let r = last; r >= first; r--) {
      const l = this.lanes[r] ?? EDGE, y = this.rowY(r) - c / 2
      if (l.type === 'grass') {
        ctx.fillStyle = r % 2 ? '#8BD36A' : '#7CC65C'
        ctx.fillRect(0, y, this.w, c + 1)
        // Tufts and flowers, always the same ones in the same row.
        for (let k = 0; k < 7; k++) {
          const u = (r * 73 + k * 131 + 9000) % 997, x = (u / 997) * this.w, v = y + c * (0.25 + ((u * 7) % 50) / 100)
          if (u % 4) for (const d of [-4, 0, 4]) seg(ctx, x + d * 0.4, v + 4, x + d, v - 4 + Math.abs(d) * 0.5, '#5FAE48', 2.5)
          else {
            for (let i = 0; i < 5; i++) disc(ctx, x + Math.cos(i * 1.257) * 3.4, v + Math.sin(i * 1.257) * 3.4, 2.6, u % 8 ? '#FFFFFF' : '#FFC2DA', 0, false)
            disc(ctx, x, v, 2.2, '#FFC93D', 0, false)
          }
        }
      } else if (l.type === 'road') {
        ctx.fillStyle = '#5B5A6E'
        ctx.fillRect(0, y, this.w, c + 1)
        if (this.lanes[r + 1]?.type === 'road') {
          ctx.fillStyle = 'rgba(255,255,255,0.7)'
          for (let x = 8; x < this.w; x += 44) ctx.fillRect(x, y - 2, 22, 4)
        } else for (let x = -20; x < this.w; x += 30) box(ctx, x, y - 3, 28, 7, x % 60 ? '#D9D6E2' : '#C3BFD0', { stroke: C.ink, line: 1.5, r: 2 })
        if (this.lanes[r - 1]?.type !== 'road') for (let x = -20; x < this.w; x += 30) box(ctx, x, y + c - 4, 28, 7, x % 60 ? '#D9D6E2' : '#C3BFD0', { stroke: C.ink, line: 1.5, r: 2 })
      } else {
        ctx.fillStyle = '#4FB4E8'
        ctx.fillRect(0, y, this.w, c + 1)
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'
        ctx.lineWidth = 2
        // Foam laps along the banks.
        for (const [bank, at] of [[r + 1, y + 2], [r - 1, y + c - 2]]) if (this.lanes[bank]?.type !== 'river') for (let x = -10; x < this.w + 20; x += 24) disc(ctx, x + Math.sin(this.time * 2 + x) * 3, at, 7 + Math.sin(this.time * 3 + x * 0.3) * 1.5, 'rgba(255,255,255,0.75)', 0, false)
        for (let x = (r * 37 + this.time * 20 * Math.sign(l.speed)) % 60 - 60; x < this.w; x += 60) {
          ctx.beginPath()
          ctx.arc(x, y + c * 0.5, 8, Math.PI * 1.1, Math.PI * 1.9)
          ctx.stroke()
        }
      }
    }
    for (let r = last; r >= first; r--) {
      const l = this.lanes[r] ?? EDGE, y = this.rowY(r)
      if (l.type === 'grass') for (const col of l.trees) this.tree(ctx, this.colX(col), y)
      else if (l.type === 'river') for (const g of l.items) {
        // A log rides low while the chick stands on it, and trails a wake.
        const x = g.x - 100, me = this.me, on = !me.dead && me.row === r && me.x > x - 6 && me.x < x + g.w + 6, back = l.speed > 0 ? x : x + g.w, sign = Math.sign(l.speed)
        ctx.save()
        ctx.translate(0, Math.sin(this.time * 2.5 + g.w + r) * 1.5 + (on ? 3 : 0))
        for (const e of [-1, 1]) seg(ctx, back - sign * 4, y + e * c * 0.2, back - sign * 20, y + e * c * 0.3, 'rgba(255,255,255,0.6)', 3)
        box(ctx, x, y - c * 0.3 + 4, g.w, c * 0.6, 'rgba(20,60,110,0.45)', { r: c * 0.3 })
        box(ctx, x, y - c * 0.3, g.w, c * 0.6, '#B4773F', { stroke: C.ink, line: 3, r: c * 0.3 })
        box(ctx, x + 10, y - c * 0.16, g.w - 20, 3, 'rgba(80,40,10,0.35)', { r: 2 })
        box(ctx, x + 14, y + c * 0.08, g.w - 28, 3, 'rgba(80,40,10,0.35)', { r: 2 })
        const end = l.speed > 0 ? x + g.w - c * 0.24 : x + c * 0.24
        disc(ctx, end, y, c * 0.24, '#E8BE86', 2.5, false)
        disc(ctx, end, y, c * 0.12, '#CF9A5B', 1.5, false)
        ctx.restore()
      } else if (l.type === 'road') for (const car of l.items) {
        const x = car.x - 100, dir = Math.sign(l.speed)
        box(ctx, x, y - c * 0.32 + 4, car.w, c * 0.64, C.ink, { r: 10 })
        box(ctx, x, y - c * 0.32, car.w, c * 0.64, car.color, { stroke: C.ink, line: 3, r: 10 })
        box(ctx, x + car.w * (dir > 0 ? 0.45 : 0.15), y - c * 0.22, car.w * 0.4, c * 0.44, '#CDEBFF', { stroke: C.ink, line: 2, r: 6 })
        circle(ctx, x + (dir > 0 ? car.w - 4 : 4), y - c * 0.18, 3.5)
        ctx.fillStyle = '#FFF6B0'
        ctx.fill()
        circle(ctx, x + (dir > 0 ? car.w - 4 : 4), y + c * 0.18, 3.5)
        ctx.fill()
      }
    }
    // The chick, mid-hop or squashed.
    const me = this.me, k = Math.min(1, (this.time - me.hop) / 0.12)
    const fromY = me.from ? this.rowY(me.from.row) : this.rowY(me.row), fromX = me.from ? me.from.x : me.x
    let x = fromX + (me.x - fromX) * k, y = fromY + (this.rowY(me.row) - fromY) * k
    y -= Math.sin(k * Math.PI) * c * 0.3
    if (me.dead === 'splash') y += Math.min(1, (this.time - me.deadAt) * 3) * 6
    const flat = me.dead === 'squash' ? 0.35 : 1
    if (!me.dead) {
      const up = Math.sin(k * Math.PI)
      ctx.beginPath()
      ctx.ellipse(x, y + up * c * 0.3 + c * 0.32, c * 0.3 * (1 - up * 0.3), c * 0.1, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
    } else if (me.dead === 'splash') for (const lag of [0, 0.25]) {
      const u = (this.time - me.deadAt - lag) / 0.7
      if (u <= 0 || u >= 1) continue
      ctx.beginPath()
      ctx.ellipse(x, y + 8, 12 + u * 34, 6 + u * 17, 0, 0, Math.PI * 2)
      ctx.lineWidth = 4 * (1 - u) + 1
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - u)})`
      ctx.stroke()
    }
    ctx.save()
    ctx.translate(x, y + c * 0.3)
    ctx.scale(1 / flat > 2 ? 1.6 : 1, flat)
    // Stretched on the way up, a little squat as it lands.
    if (!me.dead && k < 1) ctx.scale(1 - Math.sin(k * Math.PI) * 0.1, 1 + Math.sin(k * Math.PI) * 0.14)
    if (me.dead === 'splash') ctx.globalAlpha = Math.max(0, 1 - (this.time - me.deadAt) * 2)
    const r = c * 0.33
    circle(ctx, 0, -r, r)
    ctx.fillStyle = '#FFE36E'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-4, -r * 2 + 2)
    ctx.lineTo(0, -r * 2 - 8)
    ctx.lineTo(4, -r * 2 + 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo((me.face ?? 1) * r * 0.75, -r * 0.95)
    ctx.lineTo((me.face ?? 1) * (r + 8), -r * 0.8)
    ctx.lineTo((me.face ?? 1) * r * 0.75, -r * 0.6)
    ctx.closePath()
    ctx.fillStyle = C.orange
    ctx.fill()
    ctx.lineWidth = 2
    ctx.stroke()
    face(ctx, 0, -r * 1.05, r * 1.2, { mood: me.dead ? 'wow' : 'happy', blink: this.time % 3 > 2.9 })
    ctx.restore()
    this.drawHud(ctx, this.score, { title: 'STEPS' })
  }
}
