// Biathlon: ski by tapping left and right in turn (the same side twice slips), then stop at the range and shoot five
// targets: tap when the wobbling sight is on the target. Every miss is a penalty loop of extra skiing. Ski on to the
// finish; first there wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, road, runner, seg } from '../draw.js'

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
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], shooting = me.phase === 'shoot', top = this.H - 12
      if (shooting) {
        // The range: five targets on a board, black when open, flipped to green or grey once shot at.
        const k = me.shots.length, s = sight(this.time, me.ph), x = (k - 2) * 60 + s.x, y = -230 - s.y
        for (const d of [-120, 120]) seg(ctx, d, -196, d, -164, C.ink, 9)
        box(ctx, -156, -266, 312, 72, '#8A6BBE', { stroke: C.ink, line: 4, r: 14 })
        for (let i = 0; i < TARGETS; i++) {
          const done = me.shots[i], cx = (i - 2) * 60
          if (i === k) circle(ctx, cx, -230, 27), (ctx.lineWidth = 4), (ctx.strokeStyle = C.yellow), ctx.stroke()
          disc(ctx, cx, -230, 22, done === undefined ? C.white : done ? '#6CCB5F' : '#B9B4C4', 3.5, false)
          if (done === undefined) disc(ctx, cx, -230, HIT, C.ink, 0, false)
          else label(ctx, done ? '✓' : '✗', cx, -230, 20)
        }
        runner(ctx, 0, -112, 26, PLAYER_COLOR[pl])
        const aim = Math.atan2(x, 100)
        ctx.save()
        ctx.translate(10, -118)
        ctx.rotate(aim)
        for (const [w, col] of [[12, C.ink], [6, '#8A5A34']]) seg(ctx, 0, 14, 0, -18, col, w)
        for (const [w, col] of [[8, C.ink], [3, '#C9D2DE']]) seg(ctx, 0, -18, 0, -48, col, w)
        ctx.restore()
        if (k < TARGETS) {
          const on = Math.hypot(s.x, s.y) < HIT
          for (const [w, col] of [[8, C.ink], [4, on ? '#9BE37E' : '#FF5A6B']]) {
            circle(ctx, x, y, 18)
            ctx.lineWidth = w
            ctx.strokeStyle = col
            ctx.stroke()
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) seg(ctx, x + dx * 12, y + dy * 12, x + dx * 25, y + dy * 25, col, w)
          }
        }
      } else {
        // The trail runs by between the fir trees, the opponent a little way off if close.
        const at = -150, PX = 0.55, gap = (them.d - me.d) * PX
        ctx.save()
        ctx.beginPath()
        ctx.rect(-this.W / 2, -top, this.W, top - 92)
        ctx.clip()
        road(ctx, -84, -top - 20, 168, top, '#DDEFFC', { shift: me.d * PX, line: 'rgba(120,170,220,0.5)', lanes: 3 })
        const span = 92, lane = Math.floor((me.d * PX) / span)
        for (let i = -1; i < 5; i++) for (const s of [-1, 1]) {
          const y = at + 40 - (i * span - ((me.d * PX) % span)) - (s > 0 ? 44 : 0), x = s * (122 + (((lane + i) * 7) % 3) * 12)
          seg(ctx, x, y, x, y + 10, C.ink, 9)
          for (const [w, h] of [[22, 0], [17, -15], [11, -29]]) {
            ctx.beginPath()
            ctx.moveTo(x - w, y + h)
            ctx.lineTo(x, y + h - 24)
            ctx.lineTo(x + w, y + h)
            ctx.closePath()
            ctx.lineJoin = 'round'
            ctx.fillStyle = h ? '#57B86A' : '#3F9A57'
            ctx.fill()
            ctx.lineWidth = 3
            ctx.strokeStyle = C.ink
            ctx.stroke()
          }
        }
        const ski = (who, x, y, r, col) => {
          const side = who.last === null ? 0 : who.last ? 1 : -1
          for (const s of [-1, 1]) for (const [w, c] of [[r * 0.34, C.ink], [r * 0.16, '#FF8F3A']]) seg(ctx, x + s * r * 0.45, y + r * 1.7, x + s * r * 0.45 + s * r * 0.1, y - r * 1.5, c, w)
          for (const s of [-1, 1]) seg(ctx, x + s * r * 1.1, y - (s === side ? r * 0.5 : 0), x + s * r * 1.45, y + r * 1.5, C.ink, 3)
          runner(ctx, x, y, r, col, { stride: side * 1.4 })
        }
        if (Math.abs(gap) < 400 && them.phase === 'ski') ski(them, 50, at - gap, 14, PLAYER_COLOR[1 - pl])
        ski(me, -24, at, 24, PLAYER_COLOR[pl])
        ctx.restore()
        for (const s of [-1, 1]) {
          const next = me.last === null || (me.last ? 1 : -1) !== s
          box(ctx, s * 134 - 32, -106, 64, 54, C.ink, { r: 17 })
          box(ctx, s * 134 - 32, -110, 64, 54, next ? '#9BE37E' : '#CFC8BC', { stroke: C.ink, line: 3.5, r: 17 })
          label(ctx, s < 0 ? 'L' : 'R', s * 134, -83, 26, { fill: C.ink, outline: null, alpha: next ? 1 : 0.4 })
        }
      }
      // Progress along the course, with the range marked.
      const bar = 190, pos = who => -bar / 2 + bar * Math.min(1, who.d / who.total)
      seg(ctx, -bar / 2, -56, bar / 2, -56, C.ink, 10)
      seg(ctx, -bar / 2, -56, bar / 2, -56, '#DDEFFC', 5)
      disc(ctx, -bar / 2 + (bar * LEG) / me.total, -56, 7, '#FF5A6B', 2.5, false)
      blob(ctx, pos(them), -56, 8, PLAYER_COLOR[1 - pl])
      blob(ctx, pos(me), -56, 11, PLAYER_COLOR[pl])
      label(ctx, shooting ? `Shot ${Math.min(TARGETS, me.shots.length + 1)} of ${TARGETS} · tap on the green` : `${Math.round(me.v / 8)} km/h · ${Math.max(0, Math.round(me.total - me.d))} m to go`, 0, -24, 15)
    })
  }
}
