// Biathlon: ski by tapping left and right in turn (the same side twice slips), then stop at the range and shoot five
// targets: tap when the wobbling sight is on the target. Every miss is a penalty loop of extra skiing. Ski on to the
// finish; first there wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner } from '../draw.js'

export const LEG = 1500, LOOP = 250, KICK = 34, MAXV = 230, GLIDE = 0.7, TARGETS = 5, HIT = 13, WOBBLE = 34

/** Speed after a stride on `side`: alternate sides push, the same side twice slips. */
export const stride = (v, side, last) => (side === last ? v * 0.5 : Math.min(MAXV, v + KICK))
/** Where the wobbling sight is relative to the target at time t. */
export const sight = (t, ph) => ({ x: WOBBLE * Math.sin(t * 2.3 + ph), y: WOBBLE * 0.7 * Math.sin(t * 3.7 + ph * 2) })

export class Biathlon extends Scene {
  get hint() { return 'Tap left and right in turn to ski · at the range, tap when the sight is on the target · misses add a penalty loop' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, v: 0, last: null, phase: 'ski', shots: [], total: 2 * LEG, ph: Math.random() * 6, wait: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    if (me.phase === 'ski') {
      const side = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1
      me.v = stride(me.v, side, me.last)
      if (side === me.last) sfx('thud')
      me.last = side
      return
    }
    if (me.phase !== 'shoot' || this.time < me.wait) return
    const s = sight(this.time, me.ph), hit = Math.hypot(s.x, s.y) < HIT
    me.shots.push(hit)
    me.wait = this.time + 0.35
    sfx(hit ? 'hit' : 'shoot')
    if (!hit) me.total += LOOP
    if (me.shots.length < TARGETS) return
    me.phase = 'ski'
    me.last = null
    const miss = me.shots.filter(h => !h).length
    this.pop(miss ? `${miss} penalty loop${miss > 1 ? 's' : ''}` : 'Clean shooting!', { players: [pl], size: 28, color: PLAYER_COLOR[pl], hold: 0.4 })
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.phase !== 'ski') continue
      me.v *= Math.exp(-GLIDE * dt)
      me.d += me.v * dt
      if (!me.shots.length && me.d >= LEG) {
        Object.assign(me, { d: LEG, v: 0, phase: 'shoot', wait: this.time + 0.4 })
        sfx('tick')
      }
      if (me.d >= me.total && !this.over) {
        sfx('cheer')
        buzz(20)
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      // Progress along the course, with the range marked.
      const b0 = this.sp(40, 70, pl), share = d => d / me.total
      const bar = this.W - 80
      box(ctx, Math.min(b0.x, this.sp(40 + bar, 70, pl).x), b0.y - 6, bar, 12, 'rgba(36,33,59,0.35)', { r: 6 })
      const rng = this.sp(40 + bar * share(LEG), 70, pl)
      box(ctx, rng.x - 3, rng.y - 12, 6, 24, '#E0364F', { r: 3 })
      const me0 = this.sp(40 + bar * Math.min(1, share(me.d)), 70, pl)
      runner(ctx, me0.x, me0.y, 12, PLAYER_COLOR[pl], { angle: a })
      const them = this.p[1 - pl], t0 = this.sp(40 + bar * Math.min(1, them.d / them.total), 92, pl)
      disc(ctx, t0.x, t0.y, 6, PLAYER_COLOR[1 - pl], 2, false)
      if (me.phase === 'shoot') {
        // Five targets in a row; the next one has the sight on it.
        for (let k = 0; k < TARGETS; k++) {
          const q = this.sp(this.W / 2 + (k - 2) * 60, 230, pl), done = me.shots[k]
          disc(ctx, q.x, q.y, 22, done === undefined ? C.white : done ? '#3FBF5A' : '#8A8FA0', 3, false)
          disc(ctx, q.x, q.y, HIT, done === undefined ? C.ink : 'rgba(0,0,0,0.2)', 0, false)
        }
        const k = me.shots.length, s = sight(this.time, me.ph), q = this.sp(this.W / 2 + (k - 2) * 60 + s.x, 230 + s.y, pl)
        ctx.beginPath()
        ctx.arc(q.x, q.y, 16, 0, Math.PI * 2)
        ctx.lineWidth = 3
        ctx.strokeStyle = '#E0364F'
        ctx.stroke()
      } else {
        const p = this.sp(this.W / 2, 220, pl)
        runner(ctx, p.x, p.y, 28, PLAYER_COLOR[pl], { angle: a })
        for (const side of [0, 1]) {
          const q = this.sp(this.W / 2 + (side ? 90 : -90), 220, pl)
          box(ctx, q.x - 8, q.y - 40, 16, 80, me.last === side ? '#FFE28A' : C.white, { stroke: C.ink, line: 2.5, r: 8 })
        }
      }
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, me.phase === 'shoot' ? `Shot ${me.shots.length + 1} of ${TARGETS}` : `${Math.round(me.v / 8)} km/h · ${Math.max(0, Math.round(me.total - me.d))} m to go`, t.x, t.y, 16, { angle: a })
    }
  }
}
