// Spider Drop: hold to let your spider down on its thread, let go to climb back up. Flies buzz across at different
// heights; be at the right height as one crosses your thread to catch it. Wasps sting and leave you dazed. Both of you
// get the same flies. First to eight.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, runner, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ y: TOPY - 20, id: null, got: 0, gone: new Set(), dazed: 0 }))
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
      if (this.time >= me.dazed) me.y = Math.max(BOTTOM, Math.min(TOPY - 20, me.y + (me.id !== null ? -DOWN : UP) * dt))
      for (const b of this.bugs) {
        if (b.t > now) break
        const x = bugX(b, now, this.W)
        if (x === null || me.gone.has(b.id) || Math.hypot(x - this.W / 2, b.y - me.y) > CATCH) continue
        me.gone.add(b.id)
        if (b.wasp) {
          if (this.time < me.dazed) continue
          me.dazed = this.time + DAZE
          sfx('splat')
          buzz(30)
          this.pop('Ouch!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3 })
        } else if (this.time >= me.dazed) {
          me.got++
          sfx('pop')
          buzz(10)
          if (me.got >= GOAL) return this.finish(pl)
        }
      }
    }
  }

  draw(ctx) {
    const now = this.time - this.t0
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const top = this.sp(this.W / 2, TOPY + 10, pl), s = this.sp(this.W / 2, me.y, pl)
      seg(ctx, 0 + this.sp(0, TOPY + 10, pl).x, top.y, this.sp(this.W, TOPY + 10, pl).x, top.y, '#7A5230', 10)
      seg(ctx, top.x, top.y, s.x, s.y, 'rgba(255,255,255,0.85)', 2)
      for (const b of this.bugs) {
        if (b.t > now) break
        const x = bugX(b, now, this.W)
        if (x === null || me.gone.has(b.id)) continue
        const p = this.sp(x, b.y, pl)
        for (const k of [-1, 1]) disc(ctx, p.x + k * 7, p.y - 6, 6, 'rgba(255,255,255,0.8)', 2, false)
        disc(ctx, p.x, p.y, 9, b.wasp ? C.yellow : '#3A3A4A', 3, false)
        if (b.wasp) seg(ctx, p.x - 7, p.y, p.x + 7, p.y, C.ink, 3)
      }
      runner(ctx, s.x, s.y, 18, this.time < me.dazed ? '#9A9AAA' : PLAYER_COLOR[pl], { angle: a, mood: this.time < me.dazed ? 'sad' : 'happy' })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Flies ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
