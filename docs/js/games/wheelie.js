// Wheelie: hold to pull the front wheel up, let go to let it drop. Metres only count while the front wheel is up;
// pull too far and you tip over and lose a second getting back on. Most metres in the time wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const TIME = 30, UP = 0.12, TIP = 1.35, SPEED = 9
const PULL = 7, FALL = 5.5, DAMP = 1.2, DOWN = 1

/** One step of the bike's angle a and spin v (radians, per second). */
export function lean(a, v, pulling, dt) {
  v += ((pulling ? PULL : 0) - FALL * Math.cos(a) - DAMP * v) * dt
  a += v * dt
  if (a <= 0) return { a: 0, v: Math.max(0, v) }
  return { a, v }
}

export class Wheelie extends Scene {
  get hint() { return 'Hold to pull the front wheel up · keep it up for metres · too far and you tip over' }

  build() {
    this.left = TIME
    this.bike = PLAYERS.map(() => ({ a: 0, v: 0, hold: null, metres: 0, down: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'desert') }

  touchDown(id, x, y, pl) { this.bike[pl].hold = id }
  touchUp(id) { for (const me of this.bike) if (me.hold === id) me.hold = null }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.bike[pl]
      if (this.time < me.down) continue
      Object.assign(me, lean(me.a, me.v, me.hold !== null, dt))
      if (me.a > UP) me.metres += SPEED * dt
      if (me.a > TIP) {
        Object.assign(me, { a: 0, v: 0, down: this.time + DOWN })
        sfx('splat')
        buzz(40)
        this.pop('Tipped!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: this.H * 0.75 } })
      }
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.bike.map(me => Math.floor(me.metres))
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.bike[pl], ang = this.angle(pl), r = 22, len = 70, back = { x: this.W / 2 - len / 2, y: this.H * 0.4 }
      // Lean in the player's own frame: the front wheel rises by angle me.a around the back wheel.
      const front = { x: back.x + Math.cos(me.a) * len, y: back.y + Math.sin(me.a) * len }
      const p = this.sp(back.x, back.y, pl), q = this.sp(front.x, front.y, pl), seat = this.sp((back.x + front.x) / 2 - Math.sin(me.a) * 26, (back.y + front.y) / 2 + Math.cos(me.a) * 26, pl)
      const g1 = this.sp(20, this.H * 0.4 - r, pl), g2 = this.sp(this.W - 20, this.H * 0.4 - r, pl)
      seg(ctx, g1.x, g1.y, g2.x, g2.y, 'rgba(36,33,59,0.35)', 4)
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, 7)
      seg(ctx, p.x, p.y, q.x, q.y, PLAYER_COLOR[pl], 4)
      for (const w of [p, q]) {
        disc(ctx, w.x, w.y, r, '#3A3550', 3)
        disc(ctx, w.x, w.y, r * 0.4, '#C9C4DA', 2)
      }
      blob(ctx, seat.x, seat.y, 17, PLAYER_COLOR[pl], { angle: ang, mood: this.time < me.down ? 'wow' : 'happy' })
      const t = this.sp(this.W / 2, 46, pl)
      label(ctx, `${Math.floor(me.metres)} m`, t.x, t.y, 26, { angle: ang, fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 46)
  }
}
