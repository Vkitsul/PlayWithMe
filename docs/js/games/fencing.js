// Fencing: the two fencers creep toward each other down the strip. Lunge when they are in reach; a lunge that falls
// short leaves you open. Parry just as the other lunges and you riposte for the touch. Hold Back to keep your
// distance. First to five touches.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

const GOAL = 5, CREEP = 34, RETREAT = 90, WIND = 0.16, THRUST = 0.12, REACH = 120, PARRY = 0.32, REST = 0.55, START = 150, R = 24
const PADS = [['Back', 0.2], ['Parry', 0.5], ['Lunge', 0.8]]

export class Fencing extends Scene {
  get hint() { return 'Lunge in reach · parry their lunge · hold Back to step away' }

  build() {
    this.score = [0, 0]
    this.reset()
  }

  reset() {
    /** y: distance from the player's own end; lunge/parry: when they started; rest: busy until then. */
    this.fencers = PLAYERS.map(() => ({ y: this.H - START, lunge: -9, parry: -9, rest: -9, back: false, hit: false }))
    this.pause = this.time + 0.8
  }

  get gap() { return 2 * this.H - this.fencers[0].y - this.fencers[1].y }

  drawStatic(ctx) {
    this.ground(ctx, 'dojo')
    const f = this.field
    box(ctx, this.w / 2 - 48, f.y + 8, 96, f.h - 16, '#C9C2D6', { stroke: C.ink, line: 4, r: 14 })
    for (const pl of PLAYERS) for (const ly of [this.H - START, this.H - 2]) {
      const p = this.sp(this.W / 2, ly, pl)
      seg(ctx, p.x - 44, p.y, p.x + 44, p.y, 'rgba(36,33,59,0.5)', 3)
    }
  }

  pad(pl, k) { return { ...this.sp(this.W * PADS[k][1], 56, pl), w: this.W * 0.27, h: 64 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time < this.pause) return
    const f = this.fencers[pl], t = this.time
    const k = PADS.findIndex((_, j) => { const b = this.pad(pl, j); return Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2 + 10 })
    if (k === 0) return (f.back = id)
    if (t < f.rest) return
    if (k === 1) {
      f.parry = t
      f.rest = t + PARRY + 0.25
      sfx('tick')
    } else if (k === 2) {
      f.lunge = t
      f.hit = false
      f.rest = t + WIND + THRUST + REST
      sfx('shoot')
    }
  }

  touchUp(id, x, y, pl) { if (this.fencers[pl].back === id) this.fencers[pl].back = false }

  tick(dt) {
    if (this.time < this.pause) return
    const t = this.time
    for (const pl of PLAYERS) {
      const f = this.fencers[pl], lunging = t - f.lunge < WIND + THRUST + REST
      if (f.back !== false && !lunging) f.y = Math.max(40, f.y - RETREAT * dt)
      else if (!lunging) f.y += CREEP * dt
    }
    // Never closer than body to body.
    const over = 2 * R + 8 - this.gap
    if (over > 0) for (const f of this.fencers) f.y -= over / 2
    for (const pl of PLAYERS) {
      const f = this.fencers[pl], o = this.fencers[1 - pl], e = t - f.lunge
      if (f.hit || e < WIND || e > WIND + THRUST) continue
      f.hit = true
      if (this.gap > REACH) continue
      if (t - o.parry < PARRY) return this.touch(1 - pl, 'Parry! Riposte!')
      return this.touch(pl, 'Touché!')
    }
  }

  touch(pl, text) {
    this.score[pl]++
    const p = this.sp(this.W / 2, this.H - 10, pl)
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 20)
    this.pop(text, { players: [pl], size: 32, color: C.yellow, at: { x: this.W / 2, y: this.H * 0.55 }, hold: 0.5 })
    this.pop('Touched!', { players: [1 - pl], size: 32, color: '#FF5A6B', at: { x: this.W / 2, y: this.H * 0.55 }, hold: 0.5 })
    sfx('hit')
    buzz(30)
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.pause = Infinity
    this.after(1.2, () => this.reset())
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const f = this.fencers[pl], e = t - f.lunge
      const ext = e < WIND ? -0.3 * (e / WIND) : e < WIND + THRUST ? -0.3 + 1.3 * ((e - WIND) / THRUST) : e < WIND + THRUST + REST ? 1 - (e - WIND - THRUST) / REST : 0
      const parrying = t - f.parry < PARRY
      const body = this.sp(this.W / 2, f.y + Math.max(0, ext) * 26, pl), dir = pl ? 1 : -1
      // The blade: pointing at the other fencer, swung across when parrying.
      const len = 34 + Math.max(0, ext) * (REACH - 2 * R - 20)
      const tipX = body.x + (parrying ? -dir * 26 : 8 * dir), tipY = body.y + dir * (R + len)
      seg(ctx, body.x + 8 * dir, body.y + dir * R * 0.6, tipX, tipY, C.ink, 7)
      seg(ctx, body.x + 8 * dir, body.y + dir * R * 0.6, tipX, tipY, '#E6E9F2', 4)
      blob(ctx, body.x, body.y, R, PLAYER_COLOR[pl], { angle: this.angle(pl), blink: t % 3.2 > 3.1, look: this.sp(this.W / 2, this.H * 2, pl) })
      const busy = t < f.rest
      PADS.forEach(([name], k) => {
        const b = this.pad(pl, k), on = k === 0 ? f.back !== false : !busy
        box(ctx, b.x - b.w / 2, b.y - b.h / 2 + 5, b.w, b.h, C.ink, { r: 18 })
        box(ctx, b.x - b.w / 2, b.y - b.h / 2 + (k === 0 && on ? 5 : 0), b.w, b.h, k === 2 ? (on ? PLAYER_COLOR[pl] : '#9C93AE') : k === 1 ? (on ? C.yellow : '#9C93AE') : C.cream, { stroke: C.ink, line: 3, r: 18 })
        label(ctx, name, b.x, b.y + (k === 0 && on ? 5 : 0), 19, { angle: this.angle(pl), fill: k === 2 ? C.white : C.ink, outline: k === 2 ? C.ink : null })
      })
    }
    this.drawScore(ctx, this.score, this.H - 40, 22, this.W - 44)
  }
}
