// Drum Duel: the same beat rolls from the middle towards both players. Tap each drum when its note arrives;
// long streaks multiply the points.

import { Scene, PLAYERS, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D, Pieces, puck, topSticker } from '../three-kit.js'
import * as rules from '../rules/drums.js'

const TRAVEL = 1.35, PAD_Y = 94, COLORS = ['#FF7A59', '#FFC93D', '#4FC3F7']

export class DrumDuel extends Scene {
  get hint() { return 'Tap each drum when its note lands on it' }

  build() {
    this.notes = rules.chart()
    /** Per player: the result of each note (undefined until played or missed). */
    this.done = PLAYERS.map(() => [])
    this.score = [0, 0]
    this.combo = [0, 0]
    this.hits = PLAYERS.map(() => [0, 0, 0].map(() => ({ scale: 1 })))
    this.scoreFx = [{ scale: 1 }, { scale: 1 }]
    this.r = Math.min(44, this.W / 8)
    this.clock = null
    this.beat = -1
  }

  begin() { this.clock = this.time }

  get now() { return this.clock === null ? 0 : this.time - this.clock }
  padX(d) { return this.W * (d + 0.5) / 3 }
  multiplier(pl) { return Math.min(4, 1 + Math.floor(this.combo[pl] / 10)) }

  drawStatic(ctx) {
    ctx.fillStyle = '#4B3A78'
    ctx.fillRect(0, 0, this.w, this.h)
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      for (let d = 0; d < 3; d++) {
        const x = this.padX(d)
        // Lanes widen towards the player, like a stage.
        ctx.beginPath()
        ctx.moveTo(x - this.r * 0.72, this.H)
        ctx.lineTo(x + this.r * 0.72, this.H)
        ctx.lineTo(x + this.r * 1.05, -60)
        ctx.lineTo(x - this.r * 1.05, -60)
        ctx.closePath()
        ctx.fillStyle = COLORS[d] + '33'
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.14)'
        ctx.lineWidth = 2
        ctx.stroke()
      }
    })
    box(ctx, -10, this.midY - 22, this.w + 20, 44, C.ink)
    for (let x = 18; x < this.w; x += 26) {
      circle(ctx, x, this.midY, 6)
      ctx.fillStyle = ['#FFC93D', '#FF7A9A', '#7CE0FF'][Math.floor(x / 26) % 3]
      ctx.fill()
    }
  }

  build3D() {
    const v = new View3D(this)
    this.drums3 = PLAYERS.map(pl => [0, 1, 2].map(d => {
      const base = v.add(v.at(puck(PLAYER_COLOR[pl], this.r, 18), this.sp(this.padX(d), PAD_Y, pl)))
      const skin = v.add(v.at(puck(COLORS[d], this.r * 0.84, 5, topSticker(COLORS[d], '')), this.sp(this.padX(d), PAD_Y, pl), 18))
      return { base, skin }
    }))
    this.notes3 = new Pieces(v, d => puck(COLORS[d], this.r * 0.5, 14, topSticker(COLORS[d], '♪')))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), now = this.now, pulse = 1 - ((now / rules.BEAT) % 1)
    this.notes3.begin()
    for (const pl of PLAYERS) {
      this.notes.forEach((n, i) => {
        const k = (now - (n.t - TRAVEL)) / TRAVEL
        if (this.done[pl][i] !== undefined || k < 0 || k > 1.2) return
        const m = this.notes3.put(n.drum, this.sp(this.padX(n.drum), this.H - 24 - (this.H - 24 - PAD_Y) * k, pl), 24 + Math.abs(Math.sin(k * 9)) * 5, 0.7 + 0.3 * Math.min(1, k))
        m.rotation.y = -this.angle(pl)
      })
      for (let d = 0; d < 3; d++) {
        const s = this.hits[pl][d].scale, { base, skin } = this.drums3[pl][d]
        base.scale.set(s + pulse * 0.03, 2 - s, s + pulse * 0.03)
        skin.scale.setScalar(s)
        skin.position.y = 18 * (2 - s)
      }
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const a = this.sp(44, 14, pl), b = this.sp(this.W / 2, 14, pl), angle = this.angle(pl)
      label(ctx, String(this.score[pl]), this.sp(this.W - 46, 14, pl).x, this.sp(this.W - 46, 14, pl).y, 34, { fill: PLAYER_COLOR[pl], angle, scale: this.scoreFx[pl].scale })
      if (this.combo[pl] > 2) label(ctx, `${this.combo[pl]} in a row`, b.x, b.y, 16, { angle, fill: C.yellow })
      if (this.multiplier(pl) > 1) label(ctx, `×${this.multiplier(pl)}`, a.x, a.y, 26, { angle, fill: C.orange })
    }
    // How much of the song is left, along the middle.
    const k = Math.min(1, now / rules.LENGTH)
    box(ctx, this.field.x, this.midY - 2.5, this.W * k, 5, C.white, { r: 2.5 })
  }

  touchDown(id, x, y, pl) {
    if (this.clock === null) return
    const l = this.lp(x, y, pl), d = Math.max(0, Math.min(2, Math.floor((l.x / this.W) * 3)))
    this.hits[pl][d].scale = 1.18
    this.tween(this.hits[pl][d], 'scale', 1, 0.16)
    sfx(`drum${d}`)
    const now = this.now
    let best = -1
    this.notes.forEach((n, i) => {
      if (n.drum !== d || this.done[pl][i] !== undefined || !rules.judge(now - n.t)) return
      if (best < 0 || Math.abs(now - n.t) < Math.abs(now - this.notes[best].t)) best = i
    })
    const at = { x: this.padX(d), y: PAD_Y + this.r + 34 }
    if (best < 0) {
      this.combo[pl] = 0
      return
    }
    const p = rules.judge(now - this.notes[best].t), c = this.sp(this.padX(d), PAD_Y, pl)
    this.done[pl][best] = p
    this.combo[pl]++
    this.score[pl] += p * this.multiplier(pl)
    this.bump(this.scoreFx[pl], 'scale', 1.2)
    this.spark(c.x, c.y, p === 2 ? 1 : 0.5, COLORS[d])
    this.pop(p === 2 ? 'Perfect!' : 'Good', { players: [pl], at, size: p === 2 ? 24 : 19, color: p === 2 ? C.yellow : C.white, hold: 0.05 })
    if (this.combo[pl] % 10 === 0) this.confetti(c.x, c.y, COLORS, 16)
  }

  tick() {
    if (this.clock === null) return
    const now = this.now, beat = Math.floor(now / rules.BEAT)
    if (beat !== this.beat) {
      this.beat = beat
      sfx('beat')
    }
    for (const pl of PLAYERS) this.notes.forEach((n, i) => {
      if (this.done[pl][i] !== undefined || now < n.t + 0.15) return
      this.done[pl][i] = 0
      this.combo[pl] = 0
      this.pop('Miss', { players: [pl], at: { x: this.padX(n.drum), y: PAD_Y + this.r + 34 }, size: 17, color: 'rgba(255,255,255,0.75)', hold: 0.05 })
    })
    if (now > rules.LENGTH) this.finish(leader(this.score))
  }
}
