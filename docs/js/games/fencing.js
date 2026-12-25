// Fencing: the two fencers creep toward each other down the strip. Lunge when they are in reach; a lunge that falls
// short leaves you open. Parry just as the other lunges and you riposte for the touch. Hold Back to keep your
// distance. First to five touches.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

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
    // The strip: a mat of metal mesh on a wooden frame, tinted at each player's end.
    box(ctx, this.w / 2 - 56, f.y + 12, 112, f.h - 16, 'rgba(36,33,59,0.25)', { r: 16 })
    box(ctx, this.w / 2 - 56, f.y + 4, 112, f.h - 16, '#A9744A', { stroke: C.ink, line: 4, r: 16 })
    box(ctx, this.w / 2 - 47, f.y + 12, 94, f.h - 32, '#D6D9E6', { r: 10 })
    ctx.save()
    ctx.beginPath()
    ctx.rect(this.w / 2 - 47, f.y + 12, 94, f.h - 32)
    ctx.clip()
    for (let y = f.y - 80; y < f.y + f.h + 80; y += 16) for (const d of [-94, 94]) seg(ctx, this.w / 2 - 47, y, this.w / 2 + 47, y + d, 'rgba(90,96,130,0.22)', 2)
    ctx.restore()
    for (const pl of PLAYERS) this.local(ctx, pl, () => box(ctx, this.W / 2 - 47, 14, 94, 96, PLAYER_COLOR[pl] + '55', { r: 10 }))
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
    // Never closer than body to body, with room for a blade between the masks.
    const over = 2 * R + 42 - this.gap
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
    this.lit = { pl, at: this.time }
    const c = this.sp(this.W / 2, this.fencers[1 - pl].y + R, 1 - pl)
    this.spark(c.x, c.y, 0.8)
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
      const len = Math.min(34, this.gap - 2 * R - 4) + Math.max(0, ext) * (REACH - 2 * R - 20)
      ctx.save()
      ctx.translate(body.x, body.y)
      ctx.rotate(this.angle(pl))
      // Feet shuffle along the strip, and split wide apart in a lunge.
      const step = Math.sin(f.y * 0.22) * 6, wide = Math.max(0, ext) * 16
      for (const [x, y] of [[-13, 12 + step + wide], [13, 12 - step - wide * 1.6]]) { ctx.beginPath(); ctx.ellipse(x, y, 7, 11, 0, 0, Math.PI * 2); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke() }
      // The foil from a gloved hand: it bows when it lands, and sweeps across in a parry.
      const u = parrying ? Math.min(1, (t - f.parry) / 0.08) : 0, hx = 17 - u * 8, hy = -R * 0.72, tip = { x: hx - 5 - u * 38, y: -(R + len) + u * 12 }, bow = (this.lit?.pl === pl && t - this.lit.at < 0.5 ? 16 : 0) + ext * 5 + Math.sin(t * 9 + pl) * 1.5
      for (const [w, col] of [[6.5, C.ink], [3, '#F2F5FB']]) {
        ctx.beginPath()
        ctx.moveTo(hx, hy)
        ctx.quadraticCurveTo((hx + tip.x) / 2 + bow, (hy + tip.y) / 2, tip.x, tip.y)
        ctx.lineCap = 'round'
        ctx.lineWidth = w
        ctx.strokeStyle = col
        ctx.stroke()
      }
      disc(ctx, tip.x, tip.y, 3.6, C.yellow, 2, false)
      if (u && t - f.parry < 0.2) {
        ctx.beginPath()
        ctx.arc(hx, hy, len + 8, -Math.PI * 0.78, -Math.PI * 0.5)
        ctx.lineWidth = 10
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'
        ctx.stroke()
      }
      ctx.restore()
      const sorry = this.lit && this.lit.pl !== pl && t - this.lit.at < 1.2
      blob(ctx, body.x, body.y, R, PLAYER_COLOR[pl], { angle: this.angle(pl), mood: sorry ? 'sad' : 'happy', blink: t % 3.2 > 3.1, look: this.sp(this.W / 2, this.H * 2, pl) })
      ctx.save()
      ctx.translate(body.x, body.y)
      ctx.rotate(this.angle(pl))
      // The mask tipped up over the forehead, a white collar, the glove on the guard.
      ctx.beginPath()
      ctx.ellipse(0, -R * 0.78, R * 0.82, R * 0.42, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#4A4E6B'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (const x of [-10, -3.5, 3.5, 10]) seg(ctx, x, -R * 1.05, x, -R * 0.52, 'rgba(220,226,240,0.6)', 1.6)
      seg(ctx, -13, -R * 0.78, 13, -R * 0.78, 'rgba(220,226,240,0.6)', 1.6)
      ctx.beginPath()
      ctx.arc(0, 0, R - 2.5, Math.PI * 0.2, Math.PI * 0.8)
      ctx.lineWidth = 6
      ctx.strokeStyle = C.white
      ctx.stroke()
      disc(ctx, hx, hy, 8.5, '#C9CDDD', 2.5, false)
      disc(ctx, hx, hy + 4, 6, C.white, 2.5, false)
      ctx.restore()
      // The scoring lamp beside the strip.
      const on = this.lit?.pl === pl && t - this.lit.at < 1.2, lamp = this.sp(this.W / 2 + 80, this.H - 84, pl)
      if (on) disc(ctx, lamp.x, lamp.y, 24, PLAYER_COLOR[pl] + '66', 0, false)
      disc(ctx, lamp.x, lamp.y, 11, on ? PLAYER_COLOR[pl] : '#5B5670', 3.5, false)
      disc(ctx, lamp.x - 3, lamp.y - 4, 3, 'rgba(255,255,255,0.7)', 0, false)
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
