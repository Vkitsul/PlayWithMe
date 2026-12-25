// Bubble Wand: hold to blow a bubble, let go to send it off. The bigger it gets, the more it scores, but every
// bubble has its own breaking point and pops if you blow past it. It starts to wobble when it is close. Five
// bubbles each, the biggest total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const ROUNDS = 5, START = 10, GROW = 42, LOW = 55, HIGH = 115, WOBBLE = 0.78

/** How much a bubble of radius r wobbles when it breaks at `limit`: nothing until WOBBLE of the way, then more and more. */
export const wobble = (r, limit) => Math.max(0, r / limit - WOBBLE) / (1 - WOBBLE)

export class BubbleWand extends Scene {
  get hint() { return 'Hold to blow, let go to send the bubble off · it wobbles before it pops · five bubbles each' }

  build() {
    this.p = PLAYERS.map(() => ({ total: 0, round: 0, r: 0, id: null, limit: this.limit(), done: false, gone: null, popped: 0 }))
  }

  limit() { return LOW + Math.random() * (HIGH - LOW) }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    this.vista(ctx, 56)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.done) return
    me.id = id
    me.r = START
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (me.done || this.over) return
    const got = Math.round(me.r)
    me.total += got
    me.gone = { r: me.r, at: this.time }
    sfx('note2')
    this.pop(`+${got}`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    this.next(pl)
  }

  /** This bubble is over: the next one comes after a moment, or the game ends when both have blown all five. */
  next(pl) {
    const me = this.p[pl]
    me.done = true
    me.r = 0
    this.after(1.1, () => {
      me.round++
      if (me.round < ROUNDS) Object.assign(me, { done: false, limit: this.limit() })
      if (this.p.every(p => p.round >= ROUNDS) && !this.over) {
        const [a, b] = this.p.map(p => p.total)
        this.finish(a === b ? null : a > b ? 0 : 1)
      }
    })
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.id === null || me.done) continue
      me.r += GROW * dt
      if (me.r >= me.limit) {
        me.id = null
        me.popped = this.time
        sfx('pop')
        buzz(20)
        this.pop('Pop!', { players: [pl], size: 34, color: '#FFB3BB', hold: 0.3 })
        this.next(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), wand = this.sp(this.W / 2, 90, pl), ring = this.sp(this.W / 2, 130, pl)
      const blowing = me.id !== null && me.r > 0
      this.facing(ctx, this.W / 2, 130, pl, () => {
        // The mascot puffs at the ring; the soap stands beside it.
        blob(ctx, -44, 32, blowing ? 26 : 23, PLAYER_COLOR[pl], { look: { x: 0, y: 0 }, mood: blowing || this.time - me.popped < 0.5 ? 'wow' : 'happy' })
        if (blowing) for (const u of [-5, 5]) { const k = (this.time * 4 + u) % 1; seg(ctx, -24 + k * 8, 14 + u - k * 5, -15 + k * 8, 9 + u - k * 5, C.white, 3.5) }
        box(ctx, 34, 12, 34, 42, '#FF9EC4', { stroke: C.ink, line: 4, r: 8 })
        box(ctx, 31, 4, 40, 12, C.white, { stroke: C.ink, line: 3.5, r: 5 })
        for (const [x, y, r] of [[44, 30, 4], [55, 38, 6], [56, 25, 3]]) disc(ctx, x, y, r, 'rgba(255,255,255,0.8)', 0, false)
      })
      seg(ctx, wand.x, wand.y, ring.x, ring.y, C.ink, 11)
      seg(ctx, wand.x, wand.y, ring.x, ring.y, C.yellow, 6)
      if (me.r > 0) this.bubble(ctx, pl, this.W / 2, 130 + me.r, me.r, wobble(me.r, me.limit))
      if (me.gone) {
        const t = this.time - me.gone.at
        if (t < 2) this.bubble(ctx, pl, this.W / 2 + Math.sin(t * 2.2) * 26, 130 + me.gone.r + 150 * (t - 0.25 * (1 - Math.exp(-t * 4))), me.gone.r, 0.35 * Math.exp(-t * 2))
      }
      if (this.time - me.popped < 0.3) {
        const c = this.sp(this.W / 2, 140, pl)
        // The film tears into a ring of droplets that fly out and fall.
        const f = (this.time - me.popped) / 0.3
        for (let k = 0; k < 16; k++) { const u = k * 0.393, d = 34 + 46 * f; disc(ctx, c.x + Math.cos(u) * d, c.y + Math.sin(u) * d + f * f * 26 * (pl ? -1 : 1), (k % 3 + 2) * (1 - f * 0.7), k % 2 ? '#BFE6FF' : '#FFD0E4', 0, false) }
      }
      for (const [w, col] of [[11, C.ink], [5.5, C.yellow]]) { circle(ctx, ring.x, ring.y, 14); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
      const t = this.sp(this.W / 2, 30, pl), left = Math.min(ROUNDS, me.round + 1)
      label(ctx, `Bubble ${left} of ${ROUNDS} · you ${me.total} · them ${this.p[1 - pl].total}`, t.x, t.y, 16, { angle: a })
    }
  }

  /** A soap bubble with a rainbow sheen; `w` squashes it from side to side as it gets close to popping. */
  bubble(ctx, pl, lx, ly, r, w) {
    const p = this.sp(lx, ly, pl), t = this.time, soft = 0.012 + 0.05 * w
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.beginPath()
    // Its skin ripples in two waves that never quite line up.
    for (let k = 0; k < 48; k++) {
      const u = (k / 48) * Math.PI * 2, d = r * (1 + soft * (Math.sin(u * 2 + t * 9) + 0.6 * Math.sin(u * 3 - t * 13)))
      ctx.lineTo(Math.cos(u) * d, Math.sin(u) * d)
    }
    ctx.closePath()
    const film = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.15, 0, 0, Math.max(1, r * 1.1))
    for (const [at, col] of [[0, 'rgba(255,255,255,0.10)'], [0.55, 'rgba(191,230,255,0.22)'], [0.75, 'rgba(255,190,235,0.42)'], [0.88, 'rgba(255,240,150,0.45)'], [1, 'rgba(120,225,255,0.65)']]) film.addColorStop(at, col)
    ctx.fillStyle = film
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(36,33,59,0.6)'
    ctx.stroke()
    // A window mirrored in it, bent by the curve.
    ctx.beginPath()
    ctx.ellipse(r * 0.42, r * 0.45, r * 0.12, r * 0.2, -0.8, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.82, Math.PI * 1.1, Math.PI * 1.45)
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = Math.max(3, r * 0.08)
    ctx.lineCap = 'round'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.9, Math.PI * 0.1, Math.PI * 0.5)
    ctx.strokeStyle = 'rgba(255,158,184,0.6)'
    ctx.stroke()
    ctx.restore()
  }
}
