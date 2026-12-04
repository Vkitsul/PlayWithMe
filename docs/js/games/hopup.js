// Hop Up: the blob bounces by itself; slide a finger left and right to land it on the clouds above.
// Springs fling it high, cracked clouds break, the sky gets darker the higher it goes. Falling ends the run.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, circle } from '../draw.js'
import { Solo } from '../solo.js'

const G = 2100, JUMP = 930, SPRING = 1500

export class HopUp extends Solo {
  get hint() { return 'Slide your finger left and right · land on the clouds' }
  get countdown() { return true }

  build() {
    const f = this.field
    this.r = 18
    this.me = { x: this.w / 2, y: f.y + f.h - 80, vx: 0, vy: -JUMP, look: 1 }
    this.cam = 0
    this.top = this.me.y
    this.score = 0
    this.pads = [{ x: this.w / 2, y: f.y + f.h - 40, w: 90, kind: 'cloud' }]
    this.highest = this.pads[0].y
    this.fill()
    this.target = this.me.x
  }

  /** Adds clouds up to a screen above the camera; gaps and tricks grow with height. */
  fill() {
    const f = this.field
    while (this.highest > this.cam + f.y - this.h) {
      const height = Math.max(0, -this.highest) / 1000
      const gap = Math.min(170, 70 + height * 9 + Math.random() * 40)
      const y = this.highest - gap, w = Math.max(56, 92 - height * 3)
      const roll = Math.random()
      const kind = height > 1.5 && roll < Math.min(0.25, height * 0.03) ? 'crack' : height > 0.8 && roll < 0.45 ? 'move' : 'cloud'
      const pad = { x: f.x + w / 2 + Math.random() * (f.w - w), y, w, kind, phase: Math.random() * 6, speed: 50 + Math.random() * 60 }
      if (kind !== 'crack' && Math.random() < 0.09) pad.spring = true
      this.pads.push(pad)
      // A cracked cloud always has a safe one near it.
      if (kind === 'crack') this.pads.push({ ...pad, x: f.x + w / 2 + Math.random() * (f.w - w), y: y - 24, kind: 'cloud', spring: false })
      this.highest = y - (kind === 'crack' ? 24 : 0)
    }
    this.pads = this.pads.filter(p => p.y < this.cam + this.h + 60 && !p.gone)
  }

  touchDown(id, x) { this.finger = { id, x0: x, me0: this.me.x } }
  touchMove(id, x) { if (this.finger?.id === id) this.target = this.finger.me0 + (x - this.finger.x0) * 1.3 }
  touchUp(id) { if (this.finger?.id === id) this.finger = null }

  tick(dt) {
    const me = this.me, f = this.field
    const want = this.target
    me.vx = (want - me.x) * 14
    me.x += me.vx * dt
    if (Math.abs(me.vx) > 20) me.look = Math.sign(me.vx)
    // Off one side, back on the other.
    if (me.x < f.x - this.r) {
      me.x += f.w + this.r * 2
      this.target += f.w + this.r * 2
      if (this.finger) this.finger.me0 += f.w + this.r * 2
    }
    if (me.x > f.x + f.w + this.r) {
      me.x -= f.w + this.r * 2
      this.target -= f.w + this.r * 2
      if (this.finger) this.finger.me0 -= f.w + this.r * 2
    }
    const before = me.y
    me.vy += G * dt
    me.y += me.vy * dt
    for (const p of this.pads) {
      if (p.kind === 'move') p.x = f.x + p.w / 2 + (Math.sin(this.time * p.speed / 60 + p.phase) * 0.5 + 0.5) * (f.w - p.w)
      if (p.fall !== undefined) p.fall += dt
    }
    if (me.vy > 0) for (const p of this.pads) {
      if (p.fall !== undefined || Math.abs(me.x - p.x) > p.w / 2 + this.r * 0.5) continue
      if (before + this.r <= p.y && me.y + this.r >= p.y) {
        me.y = p.y - this.r
        if (p.kind === 'crack') {
          p.fall = 0
          sfx('hit')
          this.puff(p.x, p.y, '#FFFFFF', 12, 5)
          continue
        }
        me.vy = p.spring ? -SPRING : -JUMP
        me.squash = this.time
        p.hit = this.time
        sfx(p.spring ? 'shoot' : 'tap')
        buzz(p.spring ? 20 : 6)
        if (p.spring) this.puff(p.x, p.y, '#FFF6E4', 10, 4)
        break
      }
    }
    // The camera only goes up.
    this.cam = Math.min(this.cam, me.y - this.h * 0.42)
    const score = Math.max(this.score, Math.floor((f.y + f.h - 80 - me.y) / 10))
    if (Math.floor(score / 100) > Math.floor(this.score / 100)) {
      this.say(`${Math.floor(score / 100) * 100}!`, this.w / 2, this.h * 0.4, { size: 40, color: C.yellow, hold: 0.3 })
      sfx('cheer')
    }
    if (score !== this.score && score % 10 === 0) this.bumpHud()
    this.score = score
    this.fill()
    if (me.y - this.cam > this.h + 60) {
      sfx('big')
      this.finish(this.score)
    }
  }

  drawStatic(ctx) { this.backdrop(ctx, 'sky') }

  draw(ctx) {
    // The sky darkens towards space as the score climbs.
    const k = Math.min(1, this.score / 1500)
    const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`
    const sky = ctx.createLinearGradient(0, 0, 0, this.h)
    sky.addColorStop(0, mix([79, 180, 255], [28, 30, 90]))
    sky.addColorStop(1, mix([79, 180, 255], [74, 58, 158]))
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, this.w, this.h)
    // The illustrated sky the climb starts from slides away below.
    if (this.cam > -this.h * 2) ctx.drawImage(this.bg, 0, -this.cam * 0.5, this.w, this.h)
    if (k > 0.3) for (let i = 0; i < 30; i++) {
      const x = (i * 97) % this.w, y = (((i * 173) - this.cam * 0.1) % this.h + this.h) % this.h
      ctx.globalAlpha = (k - 0.3) * (0.5 + 0.5 * Math.sin(this.time * 2 + i))
      circle(ctx, x, y, 1.5 + (i % 3))
      ctx.fillStyle = C.white
      ctx.fill()
    }
    ctx.globalAlpha = 1
    // Big soft clouds far behind.
    for (let i = 0; i < 5; i++) {
      const y = (((i * 260) - this.cam * 0.3) % (this.h + 200) + this.h + 200) % (this.h + 200) - 100
      ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`
      for (const [dx, r] of [[-40, 34], [0, 46], [44, 30]]) {
        circle(ctx, ((i * 151) % this.w) + dx, y, r)
        ctx.fill()
      }
    }
    ctx.save()
    ctx.translate(0, -this.cam)
    for (const p of this.pads) {
      const drop = p.fall ? p.fall * p.fall * 900 : 0, sink = p.hit ? Math.max(0, 1 - (this.time - p.hit) / 0.2) * 6 : 0
      const y = p.y + drop + sink
      if (p.fall) ctx.globalAlpha = Math.max(0, 1 - p.fall * 2)
      const fill = p.kind === 'move' ? '#CFE9FF' : p.kind === 'crack' ? '#E8DCCB' : C.white
      for (const [dx, r] of [[-p.w * 0.3, 12], [0, 15], [p.w * 0.3, 12]]) {
        circle(ctx, p.x + dx, y + 2, r)
        ctx.fillStyle = C.ink
        ctx.fill()
      }
      box(ctx, p.x - p.w / 2, y - 6, p.w, 18, fill, { stroke: C.ink, line: 3, r: 9 })
      for (const [dx, r] of [[-p.w * 0.3, 10], [0, 13], [p.w * 0.3, 10]]) {
        circle(ctx, p.x + dx, y - 3, r)
        ctx.fillStyle = fill
        ctx.fill()
      }
      if (p.kind === 'crack') {
        ctx.beginPath()
        ctx.moveTo(p.x - 8, y - 10)
        ctx.lineTo(p.x, y)
        ctx.lineTo(p.x - 5, y + 6)
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 2.5
        ctx.stroke()
      }
      if (p.spring) {
        const up = p.hit && this.time - p.hit < 0.2 ? 10 : 0
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 3
        ctx.beginPath()
        for (let k2 = 0; k2 < 5; k2++) ctx.lineTo(p.x + (k2 % 2 ? 6 : -6), y - 12 - k2 * (3 + up / 5))
        ctx.stroke()
        box(ctx, p.x - 12, y - 30 - up, 24, 7, C.red, { stroke: C.ink, line: 2.5, r: 3 })
      }
      ctx.globalAlpha = 1
    }
    const me = this.me, sq = me.squash && this.time - me.squash < 0.15 ? 1 - Math.sin(((this.time - me.squash) / 0.15) * Math.PI) * 0.25 : 1
    ctx.save()
    ctx.translate(me.x, me.y + this.r)
    ctx.scale(2 - sq, sq)
    blob(ctx, 0, -this.r, this.r, C.blue, { look: { x: me.look * 40, y: -this.r + (me.vy > 0 ? 30 : -30) }, mood: me.vy > 600 ? 'sad' : 'happy' })
    ctx.restore()
    ctx.restore()
    this.drawHud(ctx, this.score, { title: 'HEIGHT' })
  }
}
