// Mind the Platform: hold to speed up, let go to brake, and bring the train to a stand at the platform. Too short? Creep on. Too far? The
// passengers have to wait for the next one. The same line for both; first to six stops.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ ...fresh(), ids: new Set(), tilt: 0, took: [], smoke: [] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'railway') }

  touchDown(id, x, y, pl) { if (this.live && !this.over) { this.p[pl].ids.add(id); sfx('tick') } }
  touchUp(id, x, y, pl) { this.p[pl].ids.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.smoke = me.smoke.filter(s => this.time - s.t < 1.4)
      if (this.time < me.rest) { me.tilt *= Math.exp(-6 * dt); continue }
      // The train squats when it pulls and dips its nose when it brakes; steam comes in time with the wheels.
      me.tilt += ((me.ids.size ? (me.v < FAST ? -0.03 : 0) : me.v > 0 ? 0.045 : 0) - me.tilt) * Math.min(1, dt * 8)
      if (me.ids.size && this.time - (me.smoke.at(-1)?.t ?? -9) > 0.42 - me.v / 1000) me.smoke.push({ x: me.x, t: this.time })
      const what = drive(me, me.ids.size > 0, this.stops[me.stop], dt)
      if (!what) continue
      me.stop++
      if (what === 'past') { sfx('splat'); buzz(25); this.pop('Too far!', { players: [pl], size: 30, color: '#FF8A7A', hold: 0.2 }); continue }
      me.took[me.stop - 1] = this.time
      me.n++
      me.rest = this.time + 0.8
      sfx('pop')
      buzz(12)
      if (me.n === GOAL) return this.finish(pl)
      this.pop('All aboard!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), at = (x, y) => this.sp(x, y, pl), put = (x, y, w, h, fill, o) => { const p = at(x, y); box(ctx, p.x - w / 2, p.y - h / 2, w, h, fill, o) }
      ctx.save()
      // Only this player's strip of the line.
      const c = at(this.W / 2, RAIL + 34)
      ctx.beginPath()
      ctx.rect(-5, c.y - 104, this.w + 10, 208)
      ctx.fillStyle = '#BFE3F5'
      ctx.fill()
      ctx.clip()
      // Hills far off, clouds farther still.
      for (const [slow, gap, r, col, y] of [[0.08, 150, 17, '#FFFFFF', RAIL + 104], [0.22, 170, 78, '#A8D89A', RAIL - 28]]) for (let k = Math.floor((me.x * slow - 300) / gap); k * gap < me.x * slow + 400; k++) {
        const p = at(NOSE + k * gap - me.x * slow, y)
        disc(ctx, p.x, p.y, r, col, 0, false)
        if (r < 20) for (const d of [-17, 17]) disc(ctx, p.x + d, p.y + (pl ? -4 : 4), r * 0.7, col, 0, false)
      }
      put(this.W / 2, RAIL - 44, this.w + 60, 56, '#8CC56B')
      for (let k = Math.floor((me.x - 200) / 30); k * 30 < me.x + 300; k++) put(NOSE + k * 30 - me.x, RAIL - 22, 9, 20, '#8A6A4B', { r: 2 })
      put(this.W / 2, RAIL - 18, this.w + 60, 5, '#5B5870')
      // Trees go by so that the speed can be seen.
      for (let k = Math.floor((me.x * 0.6 - 260) / 110); k * 110 < me.x * 0.6 + 320; k++) { const x = NOSE + k * 110 - me.x * 0.6, p = at(x, RAIL + 52), q = at(x, RAIL - 16); seg(ctx, q.x, q.y, p.x, p.y, C.ink, 12); seg(ctx, q.x, q.y, p.x, p.y, '#9A6B45', 6); disc(ctx, p.x, p.y, 21, '#6CB54A', 4, false) }
      for (const [i, s] of this.stops.entries()) {
        const x = NOSE + s - me.x
        if (x < -80 || x > this.W + 240) continue
        // A little station with an awning.
        for (const d of [-150, -14]) { const p = at(x + d, RAIL + 40), q = at(x + d, RAIL + 90); seg(ctx, p.x, p.y, q.x, q.y, C.ink, 8); seg(ctx, p.x, p.y, q.x, q.y, '#8A5A34', 4) }
        for (let k = 0; k < 8; k++) put(x - 156 + k * 21, RAIL + 90, 21, 14, k % 2 ? C.white : '#FF7A6B', { stroke: C.ink, line: 2.5, r: 4 })
        put(x - 70, RAIL + 13, 190, 60, '#A99BC4', { stroke: C.ink, line: 4, r: 4 })
        put(x - 70, RAIL + 38, 190, 13, '#E6DEF2', { stroke: C.ink, line: 4, r: 4 })
        const f = at(x, RAIL + 46), g = at(x, RAIL + 100), h = at(x + 14, RAIL + 92)
        seg(ctx, f.x, f.y, g.x, g.y, C.ink, 5)
        disc(ctx, h.x, h.y, 11, C.yellow, 4, false)
        // Passengers wait for the train, hop on when it stands there, and look on sadly when it does not.
        for (const k of [0, 1, 2]) {
          const u = me.took[i] === undefined ? 0 : Math.max(0, Math.min(1, (this.time - me.took[i] - k * 0.14) / 0.45)), gone = i < me.stop && me.took[i] === undefined
          if (u === 1) continue
          const p = at(x - 40 - k * 34, RAIL + 57 - u * 42 + Math.sin(u * Math.PI) * 26 + (gone ? 0 : Math.abs(Math.sin(this.time * 4 + k * 1.3 + i)) * 3))
          blob(ctx, p.x, p.y, 12 - u * 4, ['#FFB84D', '#7BD389', '#B388EB', '#FF9EB8'][(i + k) % 4], { angle: a, mood: gone ? 'sad' : u ? 'wow' : 'happy' })
        }
      }
      // Chimney, couplings and the shine along the roof lean with the train.
      const nose = at(NOSE - 70, RAIL - 15)
      ctx.translate(nose.x, nose.y)
      ctx.rotate(me.tilt)
      ctx.translate(-nose.x, -nose.y)
      put(NOSE - 14, RAIL + 34, 13, 18, '#5B5870', { stroke: C.ink, line: 4, r: 3 })
      put(NOSE - 69, RAIL - 4, 16, 7, C.ink)
      if (!me.ids.size && me.v > 40) for (const d of [-13, -53, -84, -124]) { const p = at(NOSE + d, RAIL - 22), q = at(NOSE + d - 8 - Math.random() * 10, RAIL - 18 + Math.random() * 8); seg(ctx, p.x, p.y, q.x, q.y, C.yellow, 2.5) }
      for (const [x, w] of [[NOSE - 33, 66], [NOSE - 104, 66]]) {
        put(x, RAIL + 6, w, 42, PLAYER_COLOR[pl], { stroke: C.ink, line: 5, r: 9 })
        put(x, RAIL + 22, w - 14, 4, 'rgba(255,255,255,0.4)', { r: 2 })
        for (const d of [-18, 4]) put(x + d, RAIL + 12, 15, 15, '#FFF6D8', { stroke: C.ink, line: 3, r: 3 })
        for (const d of [-20, 20]) { const p = at(x + d, RAIL - 15), q = me.x / 8; disc(ctx, p.x, p.y, 9, '#5B5870', 3, false); seg(ctx, p.x - Math.cos(q) * 6, p.y - Math.sin(q) * 6, p.x + Math.cos(q) * 6, p.y + Math.sin(q) * 6, '#D5DAE8', 2.5) }
      }
      for (const s of me.smoke) { const u = (this.time - s.t) / 1.4, p = at(NOSE - 14 - (me.x - s.x) - u * 10, RAIL + 44 + u * 46); disc(ctx, p.x, p.y, 6 + u * 13, `rgba(255,255,255,${0.85 * (1 - u)})`, 0, false) }
      ctx.restore()
      for (const e of [-104, 104]) seg(ctx, -5, c.y + e, this.w + 5, c.y + e, C.ink, 4)
      const due = this.stops[me.stop] - me.x, d = at(this.W / 2, 330), t = at(this.W / 2, 42)
      if (this.live) label(ctx, this.time < me.rest ? '' : `${Math.max(0, Math.round(due / 10))} m to the flag`, d.x, d.y, 23, { angle: a, fill: due < 320 ? '#FF8A7A' : C.yellow })
      label(ctx, `${me.n} of ${GOAL} stops · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
  }
}
