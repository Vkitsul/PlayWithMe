// Stargazer: lines join some of the stars to a picture, then they fade. Tap the stars that belonged to it. A wrong star and the
// lines come back for a moment. The same sky for both. First to find four pictures.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const SIZES = [4, 5, 6, 7], MANY = 22, GAP = 44
export const sight = n => 0.8 + 0.35 * n

/** Stars, none too close to another, and the ones of the picture in the order of its lines. */
export function sky(n, random = Math.random) {
  for (;;) {
    const stars = []
    for (let k = 0; k < 900 && stars.length < MANY; k++) {
      const s = { x: 30 + random() * 318, y: 112 + random() * 256 }
      if (stars.every(t => Math.hypot(t.x - s.x, t.y - s.y) > GAP)) stars.push(s)
    }
    if (stars.length < MANY) continue
    const path = [Math.floor(random() * MANY)]
    while (path.length < n) {
      // On to one of the three nearest that are still free.
      const at = stars[path.at(-1)], near = stars.map((s, i) => [Math.hypot(s.x - at.x, s.y - at.y), i]).filter(([, i]) => !path.includes(i)).sort((a, b) => a[0] - b[0]).slice(0, 3)
      path.push(near[Math.floor(random() * 3)][1])
    }
    return { stars, path }
  }
}

export class Stargazer extends Scene {
  get hint() { return 'Remember the picture, then tap its stars in any order · first to find four' }

  build() {
    this.all = SIZES.map(n => sky(n))
    this.p = PLAYERS.map(() => ({ k: 0, got: new Set(), t0: 0, wrong: -9, at: -1 }))
  }

  begin() { for (const me of this.p) me.t0 = this.time }

  shown(me) { return this.time < me.t0 + sight(SIZES[me.k]) }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k]
    if (!this.live || this.over || this.shown(me)) return
    const [d, i] = g.stars.map((s, k) => [Math.hypot(s.x - l.x, s.y - l.y), k]).sort((a, b) => a[0] - b[0])[0]
    if (d > 28 || me.got.has(i)) return
    if (!g.path.includes(i)) {
      Object.assign(me, { wrong: this.time, at: i, t0: this.time + 1.6 - sight(SIZES[me.k]) })
      sfx('splat')
      return buzz(25)
    }
    me.got.add(i)
    sfx('pop')
    buzz(5)
    if (me.got.size < g.path.length) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, got: new Set(), t0: this.time + 0.4 })
    this.pop('Beautiful!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, lines = on && (this.shown(me) || this.over)
      if (lines) g.path.slice(1).forEach((i, k) => { const u = g.stars[g.path[k]], v = g.stars[i], p = this.sp(u.x, u.y, pl), q = this.sp(v.x, v.y, pl); seg(ctx, p.x, p.y, q.x, q.y, '#8FD3FF', 5) })
      if (on) g.stars.forEach((s, i) => {
        const p = this.sp(s.x, s.y, pl), got = me.got.has(i), bad = me.at === i && this.time - me.wrong < 0.6
        if (got || bad || (lines && g.path.includes(i))) disc(ctx, p.x, p.y, 17, got ? PLAYER_COLOR[pl] : bad ? '#FF5A5A' : '#5B8DEF', 3, false)
        label(ctx, '★', p.x, p.y, 24, { angle: a, fill: C.yellow })
      })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Picture ${me.k + 1} of ${SIZES.length}, ${me.got.size} of ${SIZES[me.k]} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
