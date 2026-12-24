// Pearl Dive: hold to dive and steer with your finger; let go to float up. Shells open and shut: take the pearl while
// one is open, and keep off the jellyfish, whose sting costs air. Pearls only count once you are back at the surface. Run out of air and you drop what you carry. Most pearls banked
// when time runs out wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const TIME = 50, AIR = 6, SURFACE = 70, PEARLS = 6
const DOWN = 170, UP = 210, SIDE = 260

export class PearlDive extends Scene {
  get hint() { return 'Hold to dive, let go to rise · take pearls from open shells, off the jellyfish · they count once you surface' }

  build() {
    this.d = PLAYERS.map(() => ({ x: this.W / 2, y: SURFACE - 20, air: AIR, carry: 0, bank: 0, hold: null, tx: this.W / 2, vx: 0, vy: 0, stung: -9 }))
    this.pearls = PLAYERS.map(() => [])
    this.left = TIME
    for (const pl of PLAYERS) for (let k = 0; k < PEARLS; k++) this.spawn(pl)
  }

  spawn(pl) { this.pearls[pl].push({ x: 30 + Math.random() * (this.W - 60), y: this.H * 0.45 + Math.random() * (this.H * 0.5 - 14), phase: Math.random() * 6 }) }

  drawStatic(ctx) {
    this.ground(ctx, 'sea')
    // Bright near the surface, dark blue down in the middle.
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const g = ctx.createLinearGradient(0, -SURFACE, 0, -this.H)
      g.addColorStop(0, 'rgba(120,215,245,0.2)')
      g.addColorStop(1, 'rgba(16,40,110,0.75)')
      ctx.fillStyle = g
      ctx.fillRect(-60, -this.H, this.W + 120, this.H - SURFACE)
    })
  }

  /** How far a shell is open, 0 to 1. */
  open(p) { return Math.max(0, Math.min(1, Math.sin(this.time * 1.3 + p.phase) * 2 + 1.1)) }

  /** Where the jellyfish drifts, the same for both. */
  jelly() { return { x: this.W / 2 + Math.sin(this.time * 0.6) * this.W * 0.36, y: this.H * 0.5 + Math.sin(this.time * 0.43 + 1) * this.H * 0.17 } }

  touchDown(id, x, y, pl) {
    const me = this.d[pl]
    me.hold = id
    me.tx = this.lp(x, y, pl).x
  }

  touchMove(id, x, y) {
    for (const pl of PLAYERS) if (this.d[pl].hold === id) this.d[pl].tx = this.lp(x, y, pl).x
  }

  touchUp(id) { for (const me of this.d) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.d[pl], under = me.y > SURFACE
      // Water: speed builds up slowly and dies away slowly.
      me.vy += ((me.hold !== null && me.air > 0 ? DOWN * 1.15 : -UP * 1.1) - me.vy) * Math.min(1, dt * 3.4)
      me.vx += (Math.max(-SIDE, Math.min(SIDE, (me.tx - me.x) * 5)) - me.vx) * Math.min(1, dt * 6)
      me.y += me.vy * dt
      me.x = Math.max(20, Math.min(this.W - 20, me.x + me.vx * dt))
      if (me.y < SURFACE - 20) {
        if (me.vy < -90) { const s = this.sp(me.x, SURFACE - 6, pl); this.puff(s.x, s.y, '#E6F8FF', 14, 8) }
        me.y = SURFACE - 20
        me.vy = Math.max(0, -me.vy * 0.25)
      }
      if (me.y > this.H - 24) (me.y = this.H - 24), (me.vy = 0)
      const j = this.jelly()
      if (under && this.time - me.stung > 1.6 && Math.hypot(j.x - me.x, j.y - me.y) < 40) {
        me.stung = this.time
        me.air = Math.max(0.4, me.air - 1.6)
        me.vx += (me.x < j.x ? -1 : 1) * 260
        sfx('hit')
        buzz(30)
        this.pop('Zap!', { players: [pl], size: 28, color: '#FFB3F0', hold: 0.2 })
      }
      if (under) me.air = Math.max(0, me.air - dt)
      else {
        me.air = Math.min(AIR, me.air + dt * 3)
        if (me.carry) {
          me.bank += me.carry
          sfx('cheer')
          this.pop(`+${me.carry}`, { players: [pl], size: 30, color: C.yellow, hold: 0.2, at: { x: this.W / 2, y: 120 } })
          me.carry = 0
        }
      }
      if (under && me.air <= 0 && me.carry) {
        sfx('splat')
        buzz(30)
        this.pop('Out of air!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: 120 } })
        me.carry = 0
      }
      const list = this.pearls[pl], got = list.find(p => this.open(p) > 0.4 && Math.hypot(p.x - me.x, p.y - me.y) < 30)
      if (got && me.air > 0) {
        list.splice(list.indexOf(got), 1)
        const s = this.sp(got.x, got.y, pl)
        this.spark(s.x, s.y, 0.6, C.white)
        me.carry++
        sfx('pop')
        buzz(5)
        this.spawn(pl)
      }
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.d.map(me => me.bank)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.d[pl], a = this.angle(pl)
      this.facing(ctx, 0, 0, pl, () => {
        // Rays of sun, a rolling surface, weed on the sea floor and a shoal going by.
        for (let k = 0; k < 4; k++) {
          const x = 40 + k * 100 + Math.sin(this.time * 0.4 + k) * 20
          ctx.beginPath()
          for (const [u, v] of [[x, -SURFACE], [x + 34, -SURFACE], [x + 4, -this.H + 40], [x - 56, -this.H + 40]]) ctx.lineTo(u, v)
          ctx.closePath()
          ctx.fillStyle = 'rgba(255,255,255,0.07)'
          ctx.fill()
        }
        for (let k = 0; k < 9; k++) {
          const x = 14 + k * 45
          let ox = x, oy = -this.H
          for (let i = 1; i < 5; i++) { const nx = x + Math.sin(this.time * 1.3 + k + i * 0.8) * i * 3, ny = -this.H + i * (8 + (k % 3) * 4); seg(ctx, ox, oy, nx, ny, k % 2 ? '#2E9E6B' : '#4CC38A', 8 - i); ox = nx; oy = ny }
        }
        for (let k = 0; k < 5; k++) {
          const x = ((this.time * 26 + k * 24 + (k % 2) * 9) % (this.W + 160)) - 60, y = -this.H * 0.42 + Math.sin(this.time + k) * 5 + (k % 3) * 13
          ctx.beginPath()
          ctx.ellipse(x, y, 8, 4, 0, 0, Math.PI * 2)
          ctx.moveTo(x - 6, y)
          ctx.lineTo(x - 13, y - 5)
          ctx.lineTo(x - 13, y + 5)
          ctx.fillStyle = 'rgba(255,214,110,0.8)'
          ctx.fill()
        }
        ctx.beginPath()
        for (let x = -20; x <= this.W + 20; x += 8) ctx.lineTo(x, -SURFACE + Math.sin(x * 0.05 + this.time * 2) * 4)
        ctx.lineWidth = 5
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'
        ctx.stroke()
        // The jellyfish pulses along.
        const j = this.jelly(), beat = Math.sin(this.time * 4) * 0.12
        for (let i = -2; i <= 2; i++) { let px = j.x + i * 8, py = -j.y + 4; for (let q = 1; q < 5; q++) { const nx = j.x + i * 8 + Math.sin(this.time * 5 + q + i) * 4, ny = -j.y + 4 + q * 8; seg(ctx, px, py, nx, ny, '#F2A8E8', 3.5); px = nx; py = ny } }
        ctx.beginPath()
        ctx.ellipse(j.x, -j.y + 4, 23 * (1 + beat), 24 * (1 - beat), 0, Math.PI, 0)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = '#E58ADB'
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        for (const s of [-1, 1]) disc(ctx, j.x + s * 7, -j.y - 5, 3, C.ink, 0, false)
      })
      for (const p of this.pearls[pl]) this.facing(ctx, p.x, p.y, pl, () => {
        // A shell with ribs that opens and shuts, the pearl shining in it.
        const open = this.open(p)
        if (open > 0.3) disc(ctx, 0, 1, 7.5, C.white, 2.5, false)
        ctx.save()
        ctx.translate(0, 4 - open * 7)
        ctx.scale(1, 0.55 + open * 0.45)
        ctx.translate(0, -4)
        ctx.beginPath()
        ctx.arc(0, 4, 17, Math.PI, 0)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = '#FF9EB8'
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        for (const u of [-9, 0, 9]) seg(ctx, u * 0.4, 1, u, -8, 'rgba(36,33,59,0.35)', 2)
        ctx.restore()
        if (open > 0.3) disc(ctx, 0, 1, 7.5, C.white, 2.5, false)
        box(ctx, -16, 5, 32, 9, '#F27C9C', { stroke: C.ink, line: 3.5, r: 5 })
      })
      const p = this.sp(me.x, me.y, pl)
      const tilt = Math.max(-0.5, Math.min(0.5, me.vx / 420)) + (this.time - me.stung < 0.5 ? Math.sin(this.time * 60) * 0.2 : 0)
      blob(ctx, p.x, p.y, 20, PLAYER_COLOR[pl], { angle: a + tilt, mood: me.air < 2 && me.y > SURFACE ? 'wow' : 'happy' })
      this.facing(ctx, me.x, me.y, pl, () => {
        ctx.rotate(tilt)
        // A diving mask with a snorkel, flippers and bubbles while under water.
        ctx.beginPath()
        ctx.rect(-14, -11, 28, 16)
        ctx.lineJoin = 'round'
        ctx.lineWidth = 4
        ctx.strokeStyle = C.yellow
        ctx.stroke()
        for (const [w, col] of [[8, C.ink], [4, C.orange]]) seg(ctx, 22, 4, 24, -24, col, w)
        for (const side of [-1, 1]) for (const [w, col] of [[11, C.ink], [6, C.yellow]]) seg(ctx, side * 8, 20, side * (12 + Math.sin(this.time * 8) * 4 * side), 31, col, w)
        if (me.y > SURFACE) for (let k = 0; k < 3; k++) { const u = (this.time * 0.8 + k / 3) % 1; disc(ctx, 26 + Math.sin(u * 9 + k) * 4, -28 - u * 34, 5 - u * 2.5, 'rgba(255,255,255,0.7)', 2, false) }
      })
      if (me.carry) label(ctx, `🦪${me.carry}`, p.x + 26, p.y, 14, { angle: a, outline: null })
      // Air meter and score along the player's edge.
      const bar = this.sp(this.W / 2, 22, pl)
      box(ctx, bar.x - 80, bar.y - 6, 160, 12, 'rgba(36,33,59,0.4)', { r: 6 })
      box(ctx, bar.x - 80, bar.y - 6, (160 * me.air) / AIR, 12, me.air < 2 ? '#FF5A6B' : '#7CC4F0', { r: 6 })
      const s = this.sp(40, 46, pl)
      label(ctx, `${me.bank}`, s.x, s.y, 24, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
