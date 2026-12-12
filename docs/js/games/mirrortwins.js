// Mirror Twins: the arrows move both of them, but the twin on the right goes left when the other goes right. Bushes hold them
// up. Get both onto their stars at the same time. The same gardens for both. First to finish four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const WIDE = 4, HIGH = 5, LONG = [3, 5, 7, 9]
export const WAYS = [[-1, 0], [1, 0], [0, 1], [0, -1]]
const CELL = 41, MID = 274, PADS = [{ x: 89, y: 94 }, { x: 289, y: 94 }, { x: 189, y: 130 }, { x: 189, y: 66 }], QUICK = 0.1

/** Where one of them comes from square i by going [dx, dy]; bushes and the fence hold it. */
export function go(bushes, i, [dx, dy]) {
  const x = (i % WIDE) + dx, y = Math.floor(i / WIDE) + dy, to = y * WIDE + x
  return x < 0 || y < 0 || x >= WIDE || y >= HIGH || bushes.includes(to) ? i : to
}
export const both = (g, [a, b], [dx, dy]) => [go(g.bushes[0], a, [dx, dy]), go(g.bushes[1], b, [-dx, dy])]

/** Fewest moves from `from` to every pair of squares. */
export function far(g, from) {
  const out = new Map([[`${from}`, 0]])
  for (let row = [from], n = 1; row.length; n++) {
    const next = []
    for (const s of row) for (const w of WAYS) { const t = both(g, s, w); if (!out.has(`${t}`)) (out.set(`${t}`, n), next.push(t)) }
    row = next
  }
  return out
}

/** Two gardens with bushes, a start, and stars that take exactly n moves. */
export function garden(n, random = Math.random) {
  for (;;) {
    const some = k => { const s = new Set(); while (s.size < k) s.add(Math.floor(random() * WIDE * HIGH)); return [...s] }
    const [a, b] = [some(6), some(6)], g = { bushes: [a.slice(1), b.slice(1)], from: [a[0], b[0]] }, ends = [...far(g, g.from)].filter(([, k]) => k === n)
    if (ends.length) return { ...g, stars: ends[Math.floor(random() * ends.length)][0].split(',').map(Number) }
  }
}

export class MirrorTwins extends Scene {
  get hint() { return 'The right twin does left and right the other way round · both onto a star at the same time · first to finish four' }

  build() {
    this.all = LONG.map(n => garden(n))
    this.p = PLAYERS.map(() => ({ k: 0, at: this.all[0].from, t: -9, pad: -1 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k]
    if (!this.live || this.over || this.time - me.t < QUICK) return
    const k = PADS.findIndex(q => Math.abs(q.x - l.x) < 50 && Math.abs(q.y - l.y) < 31)
    if (k < 0) return
    const to = both(g, me.at, WAYS[k])
    sfx(`${to}` === `${me.at}` ? 'thud' : 'tap')
    buzz(4)
    Object.assign(me, { at: to, t: this.time, pad: k })
    if (`${to}` !== `${g.stars}`) return
    sfx('cheer')
    if (me.k === LONG.length - 1) return this.finish(pl)
    me.k++
    me.at = this.all[me.k].from
    this.pop('Both there!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over
      for (const side of [0, 1]) {
        const at = i => this.sp(this.W / 2 + (side ? 88 : -88) + ((i % WIDE) - 1.5) * CELL, MID + (Math.floor(i / WIDE) - 2) * CELL, pl)
        for (let i = 0; i < WIDE * HIGH; i++) {
          const p = at(i), bush = on && g.bushes[side].includes(i)
          box(ctx, p.x - 19, p.y - 19, 38, 38, bush ? '#3F8F4A' : '#CDEBB8', { stroke: C.ink, line: 3, r: bush ? 16 : 7 })
        }
        if (!on) continue
        const s = at(g.stars[side]), b = at(me.at[side])
        label(ctx, '★', s.x, s.y, 32, { angle: a, fill: C.yellow })
        blob(ctx, b.x, b.y, 15, side ? '#FFB547' : PLAYER_COLOR[pl], { angle: a })
      }
      PADS.forEach((q, k) => {
        const p = this.sp(q.x, q.y, pl), hit = me.pad === k && this.time - me.t < 0.12, [dx, dy] = WAYS[k], at = (u, v) => this.sp(q.x + dx * u - dy * v, q.y + dy * u + dx * v, pl), tip = at(13, 0)
        box(ctx, p.x - 46, p.y - 28, 92, 56, hit ? C.yellow : C.white, { stroke: C.ink, line: 4, r: 16 })
        for (const [u, v] of [[-13, 0], [2, 10], [2, -10]]) { const e = at(u, v); seg(ctx, e.x, e.y, tip.x, tip.y, C.ink, 6) }
      })
      const t = this.sp(this.W / 2, 20, pl)
      label(ctx, `Garden ${me.k + 1} of ${LONG.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
