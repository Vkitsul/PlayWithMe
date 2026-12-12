// Dot Dash: send the signal shown as dots and dashes. Hold anywhere: a short press is a dot, a long one a dash. A wrong one
// and the signal starts again. The same signals for both. First to send six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 6, LONG = 0.28

/** n marks, true for a dash, never all alike. */
export function signal(n, random = Math.random) {
  for (;;) { const s = Array.from({ length: n }, () => random() < 0.5); if (s.includes(true) && s.includes(false)) return s }
}

export class DotDash extends Scene {
  get hint() { return 'Short press for a dot, long press for a dash · a mistake starts the signal again · first to six' }

  build() {
    this.all = Array.from({ length: GOAL }, (_, i) => signal(3 + Math.ceil(i / 2)))
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, id: null, t0: 0, wrong: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (this.live && !this.over && me.id === null && this.time - me.wrong > 0.5) Object.assign(me, { id, t0: this.time })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.over) return
    const dash = this.time - me.t0 >= LONG, want = this.all[me.k]
    if (want[me.n] !== dash) {
      Object.assign(me, { n: 0, wrong: this.time })
      sfx('splat')
      return buzz(25)
    }
    sfx(dash ? 'note0' : 'note3')
    if (++me.n < want.length) return
    Object.assign(me, { k: me.k + 1, n: 0 })
    sfx('cheer')
    if (me.k === GOAL) return this.finish(pl)
    this.pop('Received!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), want = this.all[Math.min(me.k, GOAL - 1)], down = me.id !== null, dash = down && this.time - me.t0 >= LONG
      const lamp = this.sp(this.W / 2, 160, pl)
      disc(ctx, lamp.x, lamp.y, 62, down ? (dash ? '#FF8A3D' : C.yellow) : '#5C6284', 6)
      label(ctx, down ? (dash ? 'Dash' : 'Dot') : 'Hold', lamp.x, lamp.y, 24, { angle: a })
      if (this.live || this.over) {
        const size = want.map(d => (d ? 48 : 20)), all = size.reduce((s, v) => s + v + 12, -12)
        let x = this.W / 2 - all / 2
        want.forEach((d, i) => {
          const p = this.sp(x + size[i] / 2, 286, pl), done = i < me.n || me.k === GOAL
          box(ctx, p.x - size[i] / 2, p.y - 10, size[i], 20, done ? '#7BD88F' : this.time - me.wrong < 0.5 ? '#FF7A6B' : C.white, { stroke: C.ink, line: 4, r: 10 })
          x += size[i] + 12
        })
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, `Sent ${me.k} of ${GOAL} · them ${this.p[1 - pl].k}`, t.x, t.y, 18, { angle: a })
    }
  }
}
