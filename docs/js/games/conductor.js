// Band Leader: lead the band with your finger. Each beat has its place, down, left, right or up; be there at the moment the ring closes.
// The music gets faster. The same tune for both; most points in forty-five seconds.

import { Scene, PLAYERS, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label, seg } from '../draw.js'

export const DURATION = 45, NEAR = 30, FAR = 62, SOON = 0.9
/** Where the beats lie: down, left, right, up. */
const SINGERS = ['#B48CFF', '#FF9EC4', '#7BD88F', '#FFB45C']
export const SPOTS = [{ x: 189, y: 92 }, { x: 76, y: 196 }, { x: 302, y: 196 }, { x: 189, y: 300 }]
/** How two, three and four to the bar are beaten. */
const BARS = [[0, 3], [0, 2, 3], [0, 1, 2, 3]]

/** The beats of a tune: when, and where. Two bars of a kind follow each other. */
export function tune(random = Math.random) {
  const out = []
  let t = 1.4
  while (t < DURATION - 0.3) {
    const bar = BARS[Math.floor(random() * 3)]
    for (const at of [...bar, ...bar]) { if (t < DURATION - 0.3) out.push({ t, at }); t += 0.82 - 0.4 * (t / DURATION) }
  }
  return out
}

/** Points for a hand at h when the beat falls at spot s. */
export const worth = (h, s) => { const d = h ? Math.hypot(h.x - s.x, h.y - s.y) : 999; return d < NEAR ? 2 : d < FAR ? 1 : 0 }

export class Conductor extends Scene {
  get hint() { return 'Slide your finger to the lit spot and be there when the ring closes · dead on is worth two' }

  build() {
    this.timeLeft = DURATION
    this.beats = tune()
    this.k = 0
    this.p = PLAYERS.map(() => ({ id: null, h: null, n: 0, hit: SPOTS.map(() => -9), last: 0, path: [] }))
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  go(pl, x, y) { this.p[pl].h = this.lp(x, y, pl) }
  touchDown(id, x, y, pl) { if (this.p[pl].id === null) { this.p[pl].id = id; this.go(pl, x, y) } }
  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.go(pl, x, y) }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) { this.p[pl].id = null; this.p[pl].h = null } }

  tick(dt) {
    this.timeLeft -= dt
    for (const me of this.p) { if (me.h) me.path.push({ ...me.h, t: this.time }); me.path = me.path.filter(q => this.time - q.t < 0.25) }
    while (this.k < this.beats.length && this.beats[this.k].t <= this.now) {
      const { at } = this.beats[this.k++]
      sfx(`note${at}`)
      for (const pl of PLAYERS) {
        const me = this.p[pl], n = worth(me.h, SPOTS[at])
        me.n += n
        me.last = n
        me.hit[at] = this.time
      }
    }
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  draw(ctx) {
    const next = this.beats.slice(this.k, this.k + 2)
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 24, pl)
      SPOTS.forEach((s, i) => {
        const p = this.sp(s.x, s.y, pl), on = next[0]?.at === i, then = next[1]?.at === i, age = this.time - me.hit[i]
        // A singer on every spot: up on its toes before the beat, mouth open on it, and the note flies off.
        const sing = age < 0.5, wait0 = on ? Math.max(0, Math.min(1, (next[0].t - this.now) / SOON)) : 1, high = me.last && sing ? Math.sin((age / 0.5) * Math.PI) * 13 : 0
        this.facing(ctx, s.x, s.y, pl, () => {
          ctx.beginPath()
          ctx.ellipse(0, NEAR - 2, NEAR + 6, 10, 0, 0, Math.PI * 2)
          ctx.fillStyle = on ? C.yellow : then ? '#E9D9A6' : '#5C5590'
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.stroke()
          const dip = on ? (1 - wait0) * 0.12 : 0
          ctx.translate(0, NEAR - 4 - high)
          ctx.scale(1 + dip, 1 - dip)
          ctx.translate(0, -NEAR + 4)
          blob(ctx, 0, 0, NEAR - 4, SINGERS[i], { mood: sing ? (me.last ? 'wow' : 'sad') : 'happy' })
        })
        if (sing && me.last) for (const e of [-1, 1]) { const q = this.sp(s.x + e * (24 + age * 46), s.y + 18 + age * 74, pl); label(ctx, '♪', q.x, q.y, 24, { angle: a + e * 0.3, fill: SINGERS[i], alpha: 1 - age * 2 }) }
        if (on) {
          const wait = Math.max(0, Math.min(1, (next[0].t - this.now) / SOON))
          circle(ctx, p.x, p.y, NEAR + 46 * wait)
          ctx.lineWidth = 5
          ctx.strokeStyle = C.white
          ctx.stroke()
        }
        if (age < 0.45) { const q = this.sp(s.x, s.y + 40 + age * 30, pl); label(ctx, ['miss', '+1', '+2'][me.last], q.x, q.y, 24, { angle: a, fill: me.last ? C.yellow : '#FF8A7A', alpha: 1 - age * 2 }) }
      })
      // The baton, its tip at the finger, with a streak of light behind it.
      me.path.forEach((q, k) => { const o = me.path[k - 1]; if (!o) return; const u = this.sp(o.x, o.y, pl), v = this.sp(q.x, q.y, pl); seg(ctx, u.x, u.y, v.x, v.y, `rgba(255,240,170,${0.7 * (k / me.path.length)})`, 3 + 9 * (k / me.path.length)) })
      if (me.h) this.facing(ctx, me.h.x, me.h.y, pl, () => {
        for (const [w, col] of [[9, C.ink], [4.5, C.white]]) seg(ctx, 0, 0, 26, 40, col, w)
        for (const [w, col] of [[17, C.ink], [10, PLAYER_COLOR[pl]]]) seg(ctx, 27, 42, 34, 53, col, w)
        disc(ctx, 0, 0, 7, C.yellow, 3, false)
      })
      label(ctx, `${me.n} points · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
