// Dot Dash: send the signal shown as dots and dashes. Hold anywhere: a short press is a dot, a long one a dash. A wrong one
// and the signal starts again. The same signals for both. First to send six.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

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
      const me = this.p[pl], want = this.all[Math.min(me.k, GOAL - 1)], down = me.id !== null, dash = down && this.time - me.t0 >= LONG, glow = dash ? '#FF8A3D' : C.yellow
      this.facing(ctx, this.W / 2, 150, pl, () => {
        // A ship's signal lamp: rays while the key is down, shutters while it is not.
        if (down) for (let k = 0; k < 12; k++) {
          const u = (k * Math.PI) / 6 + this.time * 0.6
          seg(ctx, Math.cos(u) * 70, Math.sin(u) * 70, Math.cos(u) * (dash ? 104 : 88), Math.sin(u) * (dash ? 104 : 88), glow, 7)
        }
        box(ctx, -13, 52, 26, 40, '#5C6284', { stroke: C.ink, line: 4, r: 4 })
        box(ctx, -44, 84, 88, 15, '#7D84A8', { stroke: C.ink, line: 4, r: 7 })
        disc(ctx, 0, 0, 64, PLAYER_COLOR[pl], 5)
        disc(ctx, 0, 0, 50, down ? glow : '#3C415E', 4, false)
        if (!down) for (const y of [-26, -9, 8, 25]) seg(ctx, -Math.sqrt(2100 - y * y), y, Math.sqrt(2100 - y * y), y, '#767DA3', 9)
        else disc(ctx, -15, -17, 10, 'rgba(255,255,255,0.75)', 0, false)
        for (const u of [0.8, 2.35, 3.95, 5.5]) disc(ctx, Math.cos(u) * 57, Math.sin(u) * 57, 3.5, C.white, 2, false)
        label(ctx, down ? (dash ? 'Dash' : 'Dot') : 'Hold', 0, 0, 24, { plate: false })
      })
      if (this.live || this.over) {
        const size = want.map(d => (d ? 48 : 20)), all = size.reduce((s, v) => s + v + 12, -12)
        this.facing(ctx, this.W / 2, 286, pl, () => {
          box(ctx, -all / 2 - 22, -24, all + 44, 48, C.cream, { stroke: C.ink, line: 4, r: 24 })
          let x = -all / 2
          want.forEach((d, i) => {
            const done = i < me.n || me.k === GOAL, next = i === me.n && !done
            box(ctx, x, -10, size[i], 20, done ? '#7BD88F' : this.time - me.wrong < 0.5 ? '#FF7A6B' : next ? C.yellow : '#B9C2D0', { stroke: C.ink, line: 4, r: 10 })
            x += size[i] + 12
          })
        })
      }
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `Sent ${me.k} of ${GOAL} · them ${this.p[1 - pl].k}`, t.x, t.y, 18, { angle: this.angle(pl) })
    }
  }
}
