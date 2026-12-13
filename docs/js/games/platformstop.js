// Mind the Platform: hold to speed up, let go to brake, and bring the train to a stand at the platform. Too short? Creep on. Too far? The
// passengers have to wait for the next one. The same line for both; first to six stops.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 6, FAST = 290, GO = 120, BRAKE = 150, NEAR = 30
const NOSE = 150, RAIL = 168

/** How far it is from each stop to the next. */
export const line = (random = Math.random) => Array.from({ length: 40 }, () => 420 + Math.floor(random() * 520))

export const fresh = () => ({ x: 0, v: 0, stop: 0, n: 0, rest: 0 })

/** One moment; `due` is where the next stop is. Gives 'in' when the train stands there, 'past' when it has gone by. */
export function drive(me, hold, due, dt) {
  me.v = Math.max(0, Math.min(FAST, me.v + (hold ? GO : -BRAKE) * dt))
  me.x += me.v * dt
  if (me.x > due + NEAR) return 'past'
  return !me.v && Math.abs(me.x - due) <= NEAR ? 'in' : null
}

export class PlatformStop extends Scene {
  get hint() { return 'Hold to speed up · let go to brake · stop with the nose at the flag · first to six stops' }

  build() {
    let x = 0
    this.stops = line().map(d => (x += d))
    this.p = PLAYERS.map(() => ({ ...fresh(), ids: new Set() }))
  }

  drawStatic(ctx) { this.ground(ctx, 'railway') }

  touchDown(id, x, y, pl) { if (this.live && !this.over) { this.p[pl].ids.add(id); sfx('tick') } }
  touchUp(id, x, y, pl) { this.p[pl].ids.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time < me.rest) continue
      const what = drive(me, me.ids.size > 0, this.stops[me.stop], dt)
      if (!what) continue
      me.stop++
      if (what === 'past') { sfx('splat'); buzz(25); this.pop('Too far!', { players: [pl], size: 30, color: '#FF8A7A', hold: 0.2 }); continue }
      me.n++
      me.rest = this.time + 0.8
      sfx('pop')
      buzz(12)
      if (me.n === GOAL) return this.finish(pl)
      this.pop('All aboard!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), at = (x, y) => this.sp(x, y, pl), put = (x, y, w, h, fill, o) => { const p = at(x, y); box(ctx, p.x - w / 2, p.y - h / 2, w, h, fill, o) }
      ctx.save()
      // Only this player's strip of the line.
      const c = at(this.W / 2, RAIL + 34)
      ctx.beginPath()
      ctx.roundRect(c.x - this.W / 2 + 4, c.y - 104, this.W - 8, 208, 18)
      ctx.fillStyle = '#BFE3F5'
      ctx.fill()
      ctx.clip()
      put(this.W / 2, RAIL - 44, this.W, 56, '#8CC56B')
      for (let k = Math.floor((me.x - 200) / 30); k * 30 < me.x + 300; k++) put(NOSE + k * 30 - me.x, RAIL - 22, 9, 20, '#8A6A4B', { r: 2 })
      put(this.W / 2, RAIL - 18, this.W, 5, '#5B5870')
      // Trees go by so that the speed can be seen.
      for (let k = Math.floor((me.x * 0.6 - 260) / 110); k * 110 < me.x * 0.6 + 320; k++) { const x = NOSE + k * 110 - me.x * 0.6, p = at(x, RAIL + 52), q = at(x, RAIL - 16); seg(ctx, q.x, q.y, p.x, p.y, C.ink, 12); seg(ctx, q.x, q.y, p.x, p.y, '#9A6B45', 6); disc(ctx, p.x, p.y, 21, '#6CB54A', 4, false) }
      for (const s of this.stops) {
        const x = NOSE + s - me.x
        if (x < -80 || x > this.W + 240) continue
        put(x - 70, RAIL + 34, 190, 22, '#D8CFE8', { stroke: C.ink, line: 4, r: 4 })
        const f = at(x, RAIL + 46), g = at(x, RAIL + 100), h = at(x + 14, RAIL + 92)
        seg(ctx, f.x, f.y, g.x, g.y, C.ink, 5)
        disc(ctx, h.x, h.y, 11, C.yellow, 4, false)
      }
      for (const [x, w] of [[NOSE - 33, 66], [NOSE - 104, 66]]) {
        put(x, RAIL + 6, w, 42, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 9 })
        for (const d of [-18, 4]) put(x + d, RAIL + 12, 15, 15, '#FFF6D8', { stroke: C.ink, line: 3, r: 3 })
        for (const d of [-20, 20]) { const p = at(x + d, RAIL - 15); disc(ctx, p.x, p.y, 8, '#5B5870', 3, false) }
      }
      ctx.restore()
      const due = this.stops[me.stop] - me.x, d = at(this.W / 2, 330), t = at(this.W / 2, 42)
      if (this.live) label(ctx, this.time < me.rest ? '' : `${Math.max(0, Math.round(due / 10))} m to the flag`, d.x, d.y, 23, { angle: a, fill: due < 320 ? '#FF8A7A' : C.yellow })
      label(ctx, `${me.n} of ${GOAL} stops · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
  }
}
