// Hurdles: tap the left and right pads one after the other to run, the middle pad to jump. Clip a hurdle and you
// stumble. Both run the same 100 meters with the same nine hurdles; first across the line wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, fans, label, runner, seg } from '../draw.js'

const RACE = 100, HURDLES = [14, 24, 34, 44, 54, 64, 74, 84, 92], PX = 34, GROUND = 215, RUNNER_X = 0.3
const GAIN = 1.05, DRAG = 0.75, TOP = 11, JUMP = 8.6, G = 24, CLEAR = 0.85, PAD_Y = 70

export class Hurdles extends Scene {
  get hint() { return 'Tap left, right, left, right to run · middle pad to jump' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.runners = PLAYERS.map(() => ({ d: 0, v: 0, z: 0, vz: 0, foot: -1, trip: 0, down: new Set(), done: null, step: 0 }))
  }

  /** Screen point at race distance `d` meters (relative to the runner's view) and height `z` meters in `pl`'s half. */
  at(pl, d, z = 0) {
    const r = this.runners[pl]
    return this.sp(this.W * RUNNER_X + (d - r.d) * PX, GROUND + z * PX, pl)
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const left = -this.field.x - 6, wide = this.w + 12
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      // The stand, with a striped banner in front of it.
      box(ctx, left, GROUND + 14, wide, this.H - GROUND - 46, '#5A6BB8', { stroke: C.ink, line: 4, r: 0 })
      for (let k = 0; k < 8; k++) box(ctx, left + (wide * k) / 8, GROUND + 4, wide / 8, 20, k % 2 ? '#5B6CE0' : '#FFF3DE', { stroke: C.ink, line: 3, r: 0 })
      box(ctx, left, GROUND - 34, wide, 36, '#D9744F', { stroke: C.ink, line: 4, r: 0 })
      for (const [k, name] of ['L', 'JUMP', 'R'].entries()) {
        const x = (this.W / 3) * k + 8, w = this.W / 3 - 16
        box(ctx, x, PAD_Y - 32 - 4, w, 64, C.ink, { r: 18 })
        box(ctx, x, PAD_Y - 32, w, 64, name === 'JUMP' ? C.yellow : PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 18 })
      }
    })
    for (const pl of PLAYERS) for (const [k, name] of ['L', 'JUMP', 'R'].entries()) {
      const p = this.sp((this.W / 3) * (k + 0.5), PAD_Y, pl)
      label(ctx, name, p.x, p.y, name === 'JUMP' ? 20 : 26, { angle: this.angle(pl) })
    }
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const r = this.runners[pl], seats = [], wide = Math.ceil((this.w + 60) / 27) * 27
      // The people in the stand slide by more slowly than the track, and jump up for the last metres.
      for (let row = 0, y = GROUND + 38; y < this.H - 42; row++, y += 23) for (let k = 0; k < wide / 27; k++) seats.push([((((k + (row % 2) / 2) * 27 - r.d * PX * 0.35) % wide) + wide) % wide - this.field.x - 20, -y])
      this.facing(ctx, 0, 0, pl, () => {
        ctx.beginPath()
        ctx.rect(-this.field.x - 6, -this.H + 34, this.w + 12, this.H - GROUND - 60)
        ctx.clip()
        fans(ctx, seats, t, r.d > RACE * 0.75 ? 1 : 0.25)
        box(ctx, -this.field.x - 6, -this.H, this.w + 12, this.H - GROUND - 16, 'rgba(58,70,140,0.35)')
      })
      // Lane marks slide by to show the speed; the finish line is a checkered strip.
      for (let m = Math.floor(r.d - 12); m < r.d + 16; m++) {
        if (m % 2) continue
        const a = this.at(pl, m, -0.45), b = this.at(pl, m + 0.6, -0.45)
        seg(ctx, a.x, a.y, b.x, b.y, 'rgba(255,255,255,0.55)', 3)
      }
      const fin = this.at(pl, RACE)
      for (let k = 0; k < 4; k++) {
        const a = this.at(pl, RACE, -1 + k * 0.25), b = this.at(pl, RACE, -0.75 + k * 0.25)
        seg(ctx, a.x, a.y, b.x, b.y, k % 2 ? C.ink : C.white, 8)
      }
      if (Math.abs(fin.x - this.at(pl, r.d).x) < this.w) {
        const top = this.at(pl, RACE, 3)
        seg(ctx, fin.x, fin.y, top.x, top.y, C.ink, 3)
      }
      for (const [i, h] of HURDLES.entries()) {
        if (h < r.d - 12 || h > r.d + 16) continue
        // Standing: a post and a striped bar; knocked down: the bar lies flat past it.
        const down = r.down.has(i), z = down ? 0.12 : CLEAR + 0.08, foot = this.at(pl, h), post = this.at(pl, h, z)
        const bar0 = this.at(pl, h - (down ? 0 : 0.32), z), bar1 = this.at(pl, h + (down ? 0.9 : 0.32), z)
        const heel = this.at(pl, h - 0.4), toe = this.at(pl, h + 0.4)
        seg(ctx, heel.x, heel.y, toe.x, toe.y, C.ink, 6)
        for (const [w, col] of [[10, C.ink], [5, '#FFC93D']]) if (!down) seg(ctx, foot.x, foot.y, post.x, post.y, col, w)
        seg(ctx, bar0.x, bar0.y, bar1.x, bar1.y, C.ink, 14)
        seg(ctx, bar0.x, bar0.y, bar1.x, bar1.y, '#FFFFFF', 8)
        seg(ctx, (bar0.x * 2 + bar1.x) / 3, (bar0.y * 2 + bar1.y) / 3, (bar0.x + bar1.x * 2) / 3, (bar0.y + bar1.y * 2) / 3, '#FF5A6B', 8)
      }
      // The runner pumps arms and legs with the steps, and leans when stumbling.
      const body = this.at(pl, r.d, r.z + 0.78), air = r.z > 0.05
      const sh = this.at(pl, r.d, 0)
      ctx.beginPath()
      ctx.ellipse(sh.x, sh.y, 18 - r.z * 4, 5, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      runner(ctx, body.x, body.y, 24, PLAYER_COLOR[pl], { angle: this.angle(pl) + (r.trip > 0 ? 0.5 : air ? -0.15 : 0.1), stride: air ? Math.PI / 2 : r.step * Math.PI, mood: r.trip > 0 ? 'sad' : 'happy', blink: (t + pl) % 3.3 > 3.2 })
      // Both runners on a little map along the top of each half.
      const y = this.H - 18, a = this.sp(20, y, pl), b = this.sp(this.W - 20, y, pl)
      seg(ctx, a.x, a.y, b.x, b.y, 'rgba(36,33,59,0.35)', 6)
      for (const q of [1 - pl, pl]) {
        const p = this.sp(20 + (this.W - 40) * Math.min(1, this.runners[q].d / RACE), y, pl)
        ctx.beginPath()
        ctx.arc(p.x, p.y, q === pl ? 8 : 6, 0, Math.PI * 2)
        ctx.fillStyle = PLAYER_COLOR[q]
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      const sp = this.sp(this.W / 2, GROUND - 56, pl)
      label(ctx, `${Math.round(Math.max(0, RACE - r.d))} m to go`, sp.x, sp.y, 18, { angle: this.angle(pl), alpha: 0.85 })
    }
  }

  touchDown(id, x, y, pl) {
    const r = this.runners[pl], l = this.lp(x, y, pl)
    if (r.done !== null || l.y > PAD_Y + 60) return
    const pad = Math.floor(l.x / (this.W / 3))
    if (pad === 1) {
      if (r.z > 0.02) return
      r.vz = JUMP
      sfx('tap')
      return buzz(8)
    }
    const foot = pad === 0 ? 0 : 1
    if (r.trip > 0) return
    // Alternate feet to speed up; the same foot twice is only half a step.
    r.v = Math.min(TOP, r.v + (foot === r.foot ? GAIN * 0.3 : GAIN))
    r.foot = foot
    buzz(3)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const r = this.runners[pl]
      if (r.done !== null) continue
      r.trip -= dt
      r.v *= Math.exp(-DRAG * dt)
      const was = r.d
      r.d += r.v * dt
      r.step += r.v * dt * 0.9
      if (r.z > 0 || r.vz > 0) {
        r.vz -= G * dt
        r.z = Math.max(0, r.z + r.vz * dt)
        if (r.z === 0) r.vz = 0
      }
      for (const [i, h] of HURDLES.entries()) {
        if (r.down.has(i) || was > h || r.d < h) continue
        if (r.z < CLEAR) {
          r.down.add(i)
          r.v *= 0.3
          r.trip = 0.45
          const p = this.at(pl, h, 0.5)
          this.puff(p.x, p.y, '#FFFFFF', 7, 4)
          this.shake(2)
          sfx('hit')
          buzz(25)
        }
      }
      if (r.d >= RACE) {
        r.done = this.time
        this.finishLine(pl)
      }
    }
  }

  finishLine(pl) {
    if (this.over) return
    const p = this.at(pl, RACE, 1)
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 30)
    this.pop('First across!', { players: [pl], size: 36, color: C.yellow, hold: 0.8 })
    this.finish(pl)
  }
}
