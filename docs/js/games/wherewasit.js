// Where Was It?: look at the things on the cards, then they turn over. Where was the one that is asked for? A wrong card and
// you look again. The same cards for both, more and more of them. First to answer twelve.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { thing } from './lanternhunt.js'

/** Cards on each table (three in a row), and how many questions about them. */
export const TABLES = [[6, 3], [9, 4], [12, 5]]

/** Seconds to look at n cards. */
export const look = n => 0.8 + 0.4 * n

/** n different things on the cards, and the cards asked for. */
export function table([n, ask], random = Math.random) {
  const mix = k => [...Array(k).keys()].map(i => [random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])
  return { things: mix(12).slice(0, n), ask: mix(n).slice(0, ask) }
}

export class WhereWasIt extends Scene {
  get hint() { return 'Remember the cards, then tap where the thing was · first to answer twelve' }

  build() {
    this.all = TABLES.map(t => table(t))
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, t0: 0, wrong: -9, at: -1 }))
  }

  begin() { for (const me of this.p) me.t0 = this.time }

  looking(me) { return this.time < me.t0 + look(TABLES[me.k][0]) }
  xy(i, n) { const rows = n / 3; return { x: this.W / 2 + ((i % 3) - 1) * 88, y: 186 + (Math.floor(i / 3) - (rows - 1) / 2) * 68 } }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), { things, ask } = this.all[me.k]
    if (!this.live || this.over || this.looking(me)) return
    const i = things.findIndex((_, k) => { const q = this.xy(k, things.length); return Math.abs(q.x - l.x) < 42 && Math.abs(q.y - l.y) < 33 })
    if (i < 0 || ask.slice(0, me.n).includes(i)) return
    if (i !== ask[me.n]) {
      // Two seconds to look again.
      Object.assign(me, { wrong: this.time, at: i, t0: this.time + 2 - look(things.length) })
      sfx('splat')
      return buzz(25)
    }
    sfx('pop')
    buzz(5)
    if (++me.n < ask.length) return
    sfx('cheer')
    if (me.k === TABLES.length - 1) return this.finish(pl)
    Object.assign(me, { turned: [], k: me.k + 1, n: 0, t0: this.time + 0.4 })
    this.pop('Well seen!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { things, ask } = this.all[me.k], on = this.live || this.over, up = on && (this.looking(me) || this.over), done = TABLES.slice(0, me.k).reduce((s, t) => s + t[1], 0) + me.n, them = this.p[1 - pl]
      things.forEach((c, i) => {
        const q = this.xy(i, things.length), p = this.sp(q.x, q.y, pl), open = up || ask.slice(0, me.n).includes(i), bad = me.at === i && this.time - me.wrong < 0.6
        // Cards turn over one after another, and the wrong one shivers.
        const all = (me.turned ??= []), o = (all[i] = Math.max(0, Math.min(1, (all[i] ?? 0) + (open && on ? 0.09 : -0.09) * (1 - i * 0.045)))), face = o > 0.5, flip = Math.max(0.04, Math.abs(Math.cos(o * Math.PI)))
        ctx.save()
        ctx.translate(p.x + (bad ? Math.sin(this.time * 50) * 4 : 0), p.y)
        ctx.scale(flip, 1 + (1 - flip) * 0.08)
        box(ctx, -40, -26, 80, 62, 'rgba(10,8,40,0.4)', { r: 11 })
        box(ctx, -40, -31, 80, 62, bad ? '#FFB3A7' : face ? C.cream : PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 11 })
        if (face) thing(ctx, c, 0, 0, 18, a)
        else {
          box(ctx, -33, -24, 66, 48, 'rgba(0,0,0,0)', { stroke: 'rgba(255,255,255,0.55)', line: 2.5, r: 7 })
          for (const [u, v] of [[-24, -15], [24, -15], [-24, 15], [24, 15]]) disc(ctx, u, v, 2.6, 'rgba(255,255,255,0.6)', 0, false)
          label(ctx, '?', 0, 0, 28, { angle: a })
        }
        ctx.restore()
      })
      const t = this.sp(this.W / 2, 28, pl), w = this.sp(this.W / 2 - 34, 358, pl), s = this.sp(this.W / 2 + 60, 358, pl)
      label(ctx, `${done} of 12 · them ${TABLES.slice(0, them.k).reduce((z, r) => z + r[1], 0) + them.n}`, t.x, t.y, 18, { angle: a })
      if (!on || this.over) continue
      if (up) { const m = this.sp(this.W / 2, 358, pl); label(ctx, 'Look well…', m.x, m.y, 24, { angle: a, fill: C.yellow }) } else {
        label(ctx, 'Where was', w.x, w.y, 24, { angle: a, fill: C.yellow })
        box(ctx, s.x - 26, s.y - 26, 52, 52, C.cream, { stroke: C.ink, line: 4, r: 10 })
        thing(ctx, things[ask[me.n]], s.x, s.y, 15, a)
      }
    }
  }
}
