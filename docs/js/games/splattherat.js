// Splat the Rat, the village-fair game: a cloth rat is dropped down a drainpipe and shoots out across the mat at the
// bottom. Splat it while it is on the mat. The first splat scores 2, the second 1. Tap before it is out and your bat
// is down for that rat. Ten rats; the pipe sometimes rattles with nothing in it.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const RATS = 10, SLIDE = 0.55, EXIT = 230, END = 50, REACH = 60

/** When the next rat comes out, after `now`, and up to two rattles before it with nothing in the pipe. */
export function drop(now, random = Math.random) {
  const out = now + 1.2 + random() * 2.6, fakes = []
  for (let k = 0; k < 2; k++) if (random() < 0.5) fakes.push(now + 0.4 + random() * (out - now - 0.6))
  return { out, fakes }
}

/** Where the rat is on the mat at `time` (local y), or null when it is not on it. */
export const ratY = (out, time) => (time < out || time > out + SLIDE ? null : EXIT - ((time - out) / SLIDE) * (EXIT - END))

export class SplatTheRat extends Scene {
  get hint() { return 'Splat the rat while it is on the mat · first splat 2, second 1 · don’t tap before it’s out' }

  build() {
    this.p = PLAYERS.map(() => ({ score: 0, hit: null, down: false }))
    this.rat = 0
    this.out = Infinity
    this.fakes = []
  }

  begin() { this.next(1) }

  next(delay) {
    const d = drop(this.time + delay)
    this.out = d.out
    this.fakes = d.fakes
    for (const me of this.p) Object.assign(me, { hit: null, down: false })
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.down || me.hit !== null) return
    const ry = ratY(this.out, this.time), l = this.lp(x, y, pl)
    if (ry === null || Math.abs(l.y - ry) > REACH) {
      me.down = true
      sfx('thud')
      buzz(30)
      return this.pop(this.time < this.out ? 'Too soon!' : 'Missed!', { players: [pl], size: 28, color: '#FFB3BB', hold: 0.3 })
    }
    const first = this.p[1 - pl].hit === null
    me.hit = ry
    me.score += first ? 2 : 1
    sfx('splat')
    buzz(20)
    this.pop(first ? '+2' : '+1', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  tick() {
    if (this.time <= this.out + SLIDE + 0.2) return
    this.rat++
    if (this.rat >= RATS) {
      const [a, b] = this.p.map(p => p.score)
      return this.finish(a === b ? null : a > b ? 0 : 1)
    }
    this.next(0.8)
  }

  draw(ctx) {
    const ry = ratY(this.out, this.time), rattle = this.fakes.some(t => Math.abs(this.time - t) < 0.25) || (this.time < this.out && this.out - this.time < 0.25)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), s = rattle ? Math.sin(this.time * 70) * 4 : 0
      // The drainpipe comes down from the middle to the top of the mat.
      const top = this.sp(this.W / 2 - 26 + s, this.H, pl), bottom = this.sp(this.W / 2 + 26 + s, EXIT + 30, pl)
      box(ctx, Math.min(top.x, bottom.x), Math.min(top.y, bottom.y), 52, Math.abs(bottom.y - top.y), '#9AA6B2', { stroke: C.ink, line: 4, r: 6 })
      const m1 = this.sp(this.W / 2 - 90, EXIT + 20, pl), m2 = this.sp(this.W / 2 + 90, END - 30, pl)
      box(ctx, Math.min(m1.x, m2.x), Math.min(m1.y, m2.y), 180, Math.abs(m2.y - m1.y), '#C9773C', { stroke: C.ink, line: 4, r: 12 })
      const y = me.hit ?? ry
      if (y !== null) {
        const p = this.sp(this.W / 2, y, pl), tail = this.sp(this.W / 2, y + 30, pl)
        disc(ctx, tail.x, tail.y, 5, '#8A7F8E', 2, false)
        disc(ctx, p.x, p.y, me.hit !== null ? 26 : 20, '#8A7F8E', 4)
        if (me.hit === null) {
          const e = this.sp(this.W / 2, y - 8, pl)
          disc(ctx, e.x - 6, e.y, 3, C.ink, 0, false)
          disc(ctx, e.x + 6, e.y, 3, C.ink, 0, false)
        }
      }
      const t = this.sp(this.W / 2, 22, pl)
      const status = me.down ? 'Bat down: wait for the next rat' : `Rat ${Math.min(RATS, this.rat + 1)} of ${RATS} · you ${me.score} · them ${this.p[1 - pl].score}`
      label(ctx, status, t.x, t.y, 16, { angle: a, fill: me.down ? '#FFB3BB' : C.white })
    }
  }
}
