// Windy Washing: six things on the line and only two pairs of pegs. A cloud shows where the next gust will blow; tap that thing and your oldest peg
// moves over to it. What has no peg when the gust comes flies away for a while. The same wind for both; most gusts survived wins.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const DURATION = 45, THINGS = 6, PEGS = 2
const WARN = 2, AWAY = 1.6, LINE = 246, PAINT = ['#FF9AA8', '#8FD3FF', '#FFD76E', '#A8E6A1', '#C9A7F5', '#FFB778']

/** The gusts: when each is seen, when it blows, and at what. Never two waiting for one thing. */
export function wind(random = Math.random) {
  const out = []
  for (let t = 2.2; t < DURATION; t += 0.85 - 0.4 * (t / DURATION)) {
    const busy = out.filter(g => g.hit > t - WARN).map(g => g.k), free = [...Array(THINGS).keys()].filter(k => !busy.includes(k))
    if (free.length) out.push({ seen: t - WARN, hit: t, k: free[Math.floor(random() * free.length)] })
  }
  return out
}

export const fresh = () => ({ pegs: [1, 4], next: 0, n: 0, away: Array(THINGS).fill(-9) })

/** The peg that has been in place longest goes to k; a thing that has one already gets it anew. */
export function peg(me, k) {
  const had = me.pegs.includes(k)
  me.pegs = [...(had ? me.pegs.filter(p => p !== k) : me.pegs.slice(1)), k]
}

/** The gusts that have blown by time t: the next one's { k, ok }, or null. */
export function blow(me, all, t) {
  const g = all[me.next]
  if (!g || t < g.hit) return null
  me.next++
  const ok = me.pegs.includes(g.k)
  if (ok) me.n++
  else me.away[g.k] = t
  return { k: g.k, ok }
}

export class WindyWashing extends Scene {
  get hint() { return 'A cloud shows the next gust · tap that thing, your oldest peg goes there · so do not tap too early · 45 seconds' }

  build() {
    this.timeLeft = DURATION
    this.all = wind()
    this.p = PLAYERS.map(fresh)
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    this.vista(ctx, 120, false)
  }

  x(k) { return this.W / 2 + (k - (THINGS - 1) / 2) * 60 }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), k = [...Array(THINGS).keys()].find(k => Math.abs(this.x(k) - l.x) < 30)
    if (!this.live || this.over || k === undefined || l.y > 350) return
    peg(this.p[pl], k)
    sfx('tap')
    buzz(5)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], got = blow(me, this.all, this.now)
      if (!got) continue
      const s = this.sp(this.x(got.k), LINE - 40, pl)
      sfx(got.ok ? 'pop' : 'splash')
      if (!got.ok) buzz(25)
      this.puff(s.x, s.y, got.ok ? C.white : PAINT[got.k], 14, got.ok ? 5 : 9)
    }
    this.timeLeft -= dt
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  /** Shirt, sock, towel and so on, hanging from (x, y) down. */
  thing(ctx, k, x, y, tilt) {
    const shape = [
      [[-20, 0], [20, 0], [26, -16], [16, -20], [15, -56], [-15, -56], [-16, -20], [-26, -16]],
      [[-9, 0], [9, 0], [9, -34], [21, -44], [17, -56], [4, -56], [-9, -44]],
      [[-19, 0], [19, 0], [19, -60], [-19, -60]],
      [[-17, 0], [17, 0], [19, -58], [5, -58], [0, -24], [-5, -58], [-19, -58]],
      [[-11, 0], [11, 0], [24, -58], [-24, -58]],
      [[-21, 0], [21, 0], [8, -26], [-8, -26]],
    ][k], s = Math.sin(tilt), c = Math.cos(tilt)
    ctx.beginPath()
    for (const [a, b] of shape) ctx.lineTo(x + a * c - b * s, y + a * s + b * c)
    ctx.closePath()
    ctx.fillStyle = PAINT[k]
    ctx.fill()
    ctx.lineWidth = 4
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  draw(ctx) {
    const now = this.now
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], t = this.sp(this.W / 2, 26, pl)
      this.local(ctx, pl, () => {
        for (const px of [10, this.W - 10]) for (const [w, col] of [[14, C.ink], [7, '#A9713F']]) seg(ctx, px, 92, px, LINE + 22, col, w)
        seg(ctx, 10, LINE + 6, this.W - 10, LINE + 6, C.ink, 4)
        for (let k = 0; k < THINGS; k++) {
          const x = this.x(k), gone = now - me.away[k], on = this.live || this.over
          if (gone < AWAY) {
            // Off it flies, and comes back in from above.
            const f = gone / AWAY
            this.thing(ctx, k, x + Math.sin(f * Math.PI) * 60, LINE + 4 - Math.sin(f * Math.PI) * 70, Math.sin(f * Math.PI) * 2)
          } else this.thing(ctx, k, x, LINE + 4, Math.sin(now * 3 + k) * 0.05)
          if (me.pegs.includes(k)) for (const d of [-9, 9]) box(ctx, x + d - 4.5, LINE - 8, 9, 24, me.pegs[0] === k ? '#D9DEE8' : PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 3 })
          const g = on && this.all.find((g, i) => i >= me.next && g.k === k && now >= g.seen)
          if (!g) continue
          const left = (g.hit - now) / WARN
          for (const [dx, dy, r] of [[-13, 0, 11], [13, 0, 11], [0, 6, 14], [0, -2, 12]]) disc(ctx, x + dx, LINE + 62 + dy, r, left < 0.35 ? '#8C97B8' : '#EEF3FF', 0, false)
          // A ring that runs out.
          ctx.beginPath()
          ctx.arc(x, LINE + 64, 22, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * left)
          ctx.lineWidth = 5
          ctx.strokeStyle = left < 0.35 ? '#E8485A' : C.ink
          ctx.stroke()
        }
      })
      label(ctx, `${me.n} gusts · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
