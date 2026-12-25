// Spider Drop: hold to let your spider down on its thread, let go to climb back up. Flies buzz across at different
// heights; be at the right height as one crosses your thread to catch it. Wasps sting and leave you dazed. Both of you
// get the same flies. First to eight.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = 8, DOWN = 170, UP = 210, TOPY = 380, BOTTOM = 60, CATCH = 24, DAZE = 1.5

/** Every bug of the game: when it sets off from a side, its height, its speed, and whether it is a wasp. */
export function bugs(W, random = Math.random) {
  const list = []
  for (let t = 1; t < 400; t += 0.9 + random() * 1.1) list.push({ id: list.length, t, y: BOTTOM + 20 + random() * (TOPY - BOTTOM - 60), v: (90 + random() * 90) * (random() < 0.5 ? 1 : -1), wasp: random() < 0.25 })
  return list
}

/** A bug's x at time `now` (it starts off one side), or null when it is not on screen. */
export function bugX(b, now, W) {
  if (now < b.t) return null
  const x = b.v > 0 ? -20 + b.v * (now - b.t) : W + 20 + b.v * (now - b.t)
  return x < -30 || x > W + 30 ? null : x
}

export class SpiderDrop extends Scene {
  get hint() { return 'Hold to drop, let go to climb · catch the flies, dodge the wasps · first to eight' }

  build() {
    this.bugs = bugs(this.W)
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ y: TOPY - 20, id: null, got: 0, gone: new Set(), dazed: 0, v: 0, x: 0, vx: 0 }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  touchDown(id, x, y, pl) {
    if (this.p[pl].id === null) this.p[pl].id = id
  }

  touchUp(id, x, y, pl) {
    if (this.p[pl].id === id) this.p[pl].id = null
  }

  tick(dt) {
    const now = this.time - this.t0
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // The spider has weight: it takes a moment to turn round, and it swings on its thread.
      if (this.time >= me.dazed) me.v += Math.max(-1500 * dt, Math.min(1500 * dt, (me.id !== null ? -DOWN : UP) - me.v))
      else me.v += (Math.sin(this.time * 9) * 25 - me.v) * Math.min(1, dt * 6)
      me.y += me.v * dt
      if (me.y < BOTTOM || me.y > TOPY - 20) (me.y = Math.max(BOTTOM, Math.min(TOPY - 20, me.y))), (me.v = 0)
      me.vx += (-me.x * 900 / (TOPY + 30 - me.y + 40) * 3 - me.vx * 1.3) * dt
      me.x += me.vx * dt
      for (const b of this.bugs) {
        if (b.t > now) break
        const x = bugX(b, now, this.W)
        if (x === null || me.gone.has(b.id) || Math.hypot(x - this.W / 2 - me.x, b.y - me.y) > CATCH) continue
        me.gone.add(b.id)
        // Whatever flies into it sets it swinging.
        me.vx += Math.max(-150, Math.min(150, b.v * (b.wasp ? 1.1 : 0.7)))
        if (b.wasp) {
          if (this.time < me.dazed) continue
          me.dazed = this.time + DAZE
          sfx('splat')
          buzz(30)
          this.pop('Ouch!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3 })
        } else if (this.time >= me.dazed) {
          me.got++
          sfx('pop')
          const at = this.sp(x, b.y, pl)
          this.puff(at.x, at.y, C.white, 9, 5)
          buzz(10)
          if (me.got >= GOAL) return this.finish(pl)
        }
      }
    }
  }

  draw(ctx) {
    const now = this.time - this.t0, mid = this.W / 2, branch = -TOPY - 10
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], cx = mid + me.x, dazed = this.time < me.dazed, y = -me.y, col = dazed ? '#9A9AAA' : PLAYER_COLOR[pl]
      // The web under the branch, and the thread the spider hangs by.
      for (let i = -3; i <= 3; i++) seg(ctx, mid, branch, mid + i * 30, branch + 62 - Math.abs(i) * 13, 'rgba(255,255,255,0.75)', 2)
      for (const r of [0.45, 0.75, 1]) for (let i = -3; i < 3; i++) seg(ctx, mid + i * 30 * r, branch + (62 - Math.abs(i) * 13) * r, mid + (i + 1) * 30 * r, branch + (62 - Math.abs(i + 1) * 13) * r, 'rgba(255,255,255,0.75)', 2)
      box(ctx, -this.field.x - 6, branch - 9, this.w + 12, 18, '#8A5A34', { stroke: C.ink, line: 4, r: 0 })
      for (let k = 0; k < 11; k++) { ctx.beginPath(); ctx.ellipse(-25 + k * 43, branch + 12 + (k % 2) * 5, 13, 7, 0.9 + (k % 3) * 0.5 + Math.sin(this.time * 1.4 + k) * 0.12, 0, Math.PI * 2); ctx.fillStyle = k % 2 ? '#6CC04A' : '#8AD45E'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke() }
      seg(ctx, mid, branch, cx, y, C.ink, 5)
      seg(ctx, mid, branch, cx, y, C.white, 2.5)
      for (const b of this.bugs) {
        if (b.t > now) break
        const x = bugX(b, now, this.W)
        if (x === null || me.gone.has(b.id)) continue
        const way = (bugX(b, now - 0.03, this.W) ?? x) > x ? -1 : 1, flap = Math.sin(this.time * 60 + b.id) * 0.5
        ctx.save()
        ctx.translate(x, -b.y + Math.sin(this.time * 7 + b.id) * 2)
        ctx.scale(way, 1)
        for (const k of [0, 1]) {
          ctx.beginPath()
          ctx.ellipse(-3 + k * 7, -12, 6, 11, (k ? 0.5 : -0.4) + flap * (k ? 1 : -1), 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(255,255,255,0.85)'
          ctx.fill()
          ctx.lineWidth = 2.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        if (b.wasp) seg(ctx, -14, 1, -22, 3, C.ink, 4)
        box(ctx, -15, -8, 27, 17, b.wasp ? C.yellow : '#57566E', { stroke: C.ink, line: 3, r: 8 })
        if (b.wasp) for (const d of [-8, -1]) seg(ctx, d, -6, d, 7, C.ink, 4)
        blob(ctx, 12, 0, 9, b.wasp ? C.yellow : '#57566E', { mood: b.wasp ? 'sad' : 'happy' })
        ctx.restore()
      }
      // Eight legs, curled on the way up and spread on the way down.
      const spread = me.id !== null ? 1 : 0.55
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const a = -0.75 + i * 0.5, kx = cx + s * (19 + 8 * Math.cos(a)), ky = y - 9 + Math.sin(a) * 20 * spread
        seg(ctx, cx + s * 10, y + a * 8, kx, ky, C.ink, 5)
        seg(ctx, kx, ky, kx + s * 7, ky + 13 + Math.sin(this.time * 9 + i) * 2, C.ink, 5)
      }
      blob(ctx, cx, y, 20, col, { mood: dazed ? 'sad' : 'happy' })
      if (dazed) for (let i = 0; i < 3; i++) label(ctx, '★', cx + Math.cos(this.time * 6 + i * 2.1) * 26, y - 26 + Math.sin(this.time * 6 + i * 2.1) * 6, 15, { fill: C.yellow })
      label(ctx, `Flies ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, mid, -22, 16)
    })
  }
}
