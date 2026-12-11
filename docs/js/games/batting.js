// Batting: the same ten pitches come to both. Tap to swing as the ball reaches the plate. Right on time is a home run
// (4), a little off is a hit (1), more off is a strike. Slow pitches and fast ones are mixed; most runs wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const PITCHES = 10, HOMER = 0.045, HIT = 0.11, GAP = 1.6, PLATE = 70, MOUND = 340

/** The pitches: how long each takes to reach the plate, and a little sideways curve. */
export const pitches = (random = Math.random) => Array.from({ length: PITCHES }, () => ({ time: 0.45 + random() * 0.55, curve: (random() - 0.5) * 80 }))
/** Runs for a swing `off` seconds from the ball reaching the plate. */
export const runs = off => (Math.abs(off) < HOMER ? 4 : Math.abs(off) < HIT ? 1 : 0)

export class Batting extends Scene {
  get hint() { return 'Tap to swing as the ball reaches the plate · right on time is a home run · ten pitches, most runs wins' }

  build() {
    this.list = pitches()
    this.p = PLAYERS.map(() => ({ k: 0, t0: null, swung: null, runs: 0, log: [] }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.t0 === null || me.swung !== null || this.time < me.t0) return
    const off = this.time - me.t0 - this.list[me.k].time
    me.swung = off
    const r = runs(off)
    me.runs += r
    me.log.push(r)
    sfx(r === 4 ? 'cheer' : r ? 'hit' : 'tick')
    buzz(r ? 20 : 5)
    this.pop(r === 4 ? 'Home run!' : r ? 'Hit!' : off < 0 ? 'Too early' : 'Too late', { players: [pl], size: 30, color: r ? C.yellow : '#FFB3BB', hold: 0.3 })
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.k >= PITCHES) continue
      if (me.t0 === null) me.t0 = this.time + 0.8
      const p = this.list[me.k], since = this.time - me.t0
      // A pitch that is never swung at is a strike once it has gone by.
      if (me.swung === null && since > p.time + HIT + 0.1) {
        me.swung = 9
        me.log.push(0)
      }
      if (me.swung !== null && since > p.time + 0.6) {
        me.k++
        me.swung = null
        me.t0 = this.time + GAP - 0.6
      }
    }
    if (!this.over && this.p.every(m => m.k >= PITCHES)) {
      const [a, b] = this.p.map(m => m.runs)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const pl0 = this.sp(this.W / 2, PLATE, pl), mound = this.sp(this.W / 2, MOUND, pl)
      disc(ctx, mound.x, mound.y, 26, '#C9A27A', 2.5, false)
      seg(ctx, pl0.x - 18, pl0.y, pl0.x + 18, pl0.y, C.white, 6)
      const bat = this.sp(this.W / 2 - 40, PLATE - 10, pl)
      blob(ctx, bat.x, bat.y, 16, PLAYER_COLOR[pl], { angle: a })
      if (me.k < PITCHES && me.t0 !== null && this.time >= me.t0) {
        const p = this.list[me.k], f = (this.time - me.t0) / p.time
        if (me.swung === null || me.swung === 9 || f < 1.6) {
          const y = MOUND + (PLATE - MOUND) * Math.min(f, 1.6), x = this.W / 2 + Math.sin(Math.min(f, 1) * Math.PI) * p.curve * 0.5
          const b = this.sp(x, y, pl)
          disc(ctx, b.x, b.y, 7, C.white, 2.5)
        }
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Pitch ${Math.min(PITCHES, me.k + 1)} of ${PITCHES} · ${me.runs} runs · them ${this.p[1 - pl].runs}`, t.x, t.y, 15, { angle: a })
    }
  }
}
