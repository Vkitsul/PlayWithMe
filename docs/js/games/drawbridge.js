// Drawbridge: hold to raise the bridge, let go to lower it. Boats need it up, cars need it down, and whoever is on the way when it moves
// costs a point. The same traffic for both; most through in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'

export const DURATION = 45
const MID = 189, ROAD = 205, LEFT = 128, LOW = 148, COLORS = ['#FF6B6B', '#FFC93D', '#6CB54A', '#B07CE8', '#FF9F45']

/** What comes and when: cars and boats in little groups, each in their own time, and more and more of them. */
export function traffic(random = Math.random) {
  const out = []
  for (const boat of [false, true]) for (let t = 0.5 + random() * 2; t < DURATION;) {
    for (let k = 1 + Math.floor(random() * 3); k > 0; k--) { out.push({ t, boat, color: COLORS[out.length % COLORS.length] }); t += (boat ? 0.75 : 0.5) + random() * 0.3 }
    t += 1 - t * 0.02 + random()
  }
  return out.sort((a, b) => a.t - b.t)
}

export const fresh = () => ({ up: 0, hold: false, cars: [], boats: [], n: 0, lost: 0, next: 0 })

/** One moment at one bridge; `t` is the time, and the answer is what happened: 'car', 'boat', 'splash', 'crunch'. */
export function flow(me, all, t, dt) {
  const news = []
  me.up = Math.max(0, Math.min(1, me.up + (me.hold ? 1 : -1) * dt * 1.8))
  while (all[me.next]?.t <= t) {
    const { boat, color } = all[me.next++], line = boat ? me.boats : me.cars
    line.push({ at: Math.min(boat ? -20 : -25, (line.at(-1)?.at ?? 999) - (boat ? 52 : 44)), color })
  }
  const go = (line, v, stop, gap, clear, end, ok, bad, good, harm) => {
    line.forEach((o, i) => {
      const limit = Math.min(i ? line[i - 1].at - gap : 1e9, o.at <= stop && !ok ? stop : 1e9), was = o.at
      o.at = Math.max(o.at, Math.min(limit, o.at + v * dt))
      if (was < clear && o.at >= clear) { me.n++; news.push(good) }
      if (bad && o.at > stop + 8 && o.at < clear) { o.gone = true; me.n = Math.max(0, me.n - 1); me.lost++; news.push(harm) }
    })
    return line.filter(o => !o.gone && o.at < end)
  }
  me.cars = go(me.cars, 165, LEFT, 44, 248, 410, me.up < 0.06, me.up > 0.3, 'car', 'splash')
  me.boats = go(me.boats, 120, LOW, 52, 256, 400, me.up > 0.94, me.up < 0.7, 'boat', 'crunch')
  return news
}

export class Drawbridge extends Scene {
  get hint() { return 'Hold: bridge up for the boats · let go: down for the cars · never while somebody is on the way' }

  build() {
    this.timeLeft = DURATION
    this.all = traffic()
    this.p = PLAYERS.map(() => ({ ...fresh(), ids: new Set() }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, MID - 42, -40, 84, this.H + 41, '#4BA9E0')
      for (const x of [-42, 42]) seg(ctx, MID + x, -40, MID + x, this.H + 1, C.ink, 5)
      for (const x of [-30, MID + 44]) box(ctx, x, ROAD - 25, 180 + (x < 0 ? -7 : 30), 50, '#6E6A80', { stroke: C.ink, line: 4 })
    })
  }

  touchDown(id, x, y, pl) { if (this.live && !this.over) { this.p[pl].ids.add(id); this.p[pl].hold = true; sfx('tick') } }
  touchUp(id, x, y, pl) { const me = this.p[pl]; me.ids.delete(id); me.hold = me.ids.size > 0 }

  tick(dt) {
    this.timeLeft -= dt
    for (const pl of PLAYERS) for (const what of flow(this.p[pl], this.all, DURATION - this.timeLeft, dt)) {
      const p = this.sp(MID, ROAD, pl)
      if (what === 'car' || what === 'boat') { sfx('pop'); continue }
      sfx(what === 'splash' ? 'splash' : 'thud')
      buzz(35)
      this.puff(p.x, p.y, what === 'splash' ? '#BFE6FF' : '#FFF6E4', 16, 8)
      this.pop(what === 'splash' ? 'Splash! −1' : 'Crunch! −1', { players: [pl], size: 28, color: '#FF8A7A', hold: 0.3 })
    }
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), up = pl ? 1 : -1, at = (x, y) => this.sp(x, y, pl), t = at(this.W / 2, 24)
      for (const o of me.boats) {
        // Out of sight at the bend before the middle.
        const p = at(MID, o.at), fade = Math.max(0, Math.min(1, (385 - o.at) / 40))
        ctx.save()
        ctx.globalAlpha = fade
        // A little sailing boat seen from above: wake, planked hull, a full sail across it.
        ctx.translate(p.x, p.y)
        ctx.rotate(up > 0 ? 0 : Math.PI)
        ctx.rotate(Math.sin(this.time * 3 + o.at * 0.03) * 0.05)
        for (const e of [-1, 1]) seg(ctx, e * 8, -20, e * 15, -33, 'rgba(255,255,255,0.7)', 3)
        const shape = (path, fill) => {
          ctx.beginPath()
          path()
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.fill()
          ctx.lineJoin = 'round'
          ctx.lineWidth = 3.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        shape(() => { ctx.moveTo(-11, -20); ctx.lineTo(11, -20); ctx.quadraticCurveTo(17, 4, 0, 25); ctx.quadraticCurveTo(-17, 4, -11, -20) }, '#B9783F')
        seg(ctx, 0, -15, 0, 14, '#8A5230', 3)
        shape(() => { ctx.moveTo(-20, -5); ctx.quadraticCurveTo(0, 17, 20, -5); ctx.quadraticCurveTo(0, 2, -20, -5) }, o.color)
        seg(ctx, -9, 1.5, 9, 1.5, 'rgba(255,255,255,0.6)', 2.5)
        ctx.restore()
      }
      // The two leaves get shorter as they rise.
      const long = 45 * (1 - me.up * 0.82)
      for (const side of [-1, 1]) {
        const p = at(MID + side * (45 - long / 2), ROAD)
        box(ctx, p.x - long / 2, p.y - 23, long, 46, me.up > 0.06 ? '#E0A25E' : '#C98A4B', { stroke: C.ink, line: 4, r: 3 })
      }
      for (const o of me.cars) {
        const p = at(o.at, ROAD)
        box(ctx, p.x - 18, p.y - 12, 36, 24, o.color, { stroke: C.ink, line: 4, r: 8 })
        const w = at(o.at + 5, ROAD)
        box(ctx, w.x - 4, w.y - 8, 8, 16, '#CFEBFA', { stroke: C.ink, line: 2, r: 3 })
      }
      for (const [x, y, ok] of [[LEFT + 4, ROAD + 37, me.up < 0.06], [MID + 58, LOW - 4, me.up > 0.94]]) { const p = at(x, y); disc(ctx, p.x, p.y, 8, ok ? '#7BC043' : '#FF5A5A', 3, false) }
      label(ctx, `${me.n} through · them ${this.p[1 - pl].n}`, t.x, t.y, 18, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
