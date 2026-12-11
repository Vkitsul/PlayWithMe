// Hook a Duck: ducks bob along a stream in front of you; tap to drop your hook and catch one by its ring. The hook
// takes a moment to come down, so drop it ahead of the duck. Plain ducks score 1, golden ducks 3. Both of you get the
// same ducks at the same moments. Most points in 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label, seg } from '../draw.js'

export const TIME = 40, DROP = 0.35, LIFT = 0.5, CATCH = 20, LANE = 200, TOP = 330

/** The ducks of a whole game: when each one sets off, how fast it goes, and whether it is golden. */
export function ducks(random = Math.random) {
  const list = []
  for (let t = 0.5; t < TIME; t += 0.6 + random() * 0.8) list.push({ id: list.length, t, v: 70 + random() * 90, gold: random() < 0.2 })
  return list
}

/** Where a duck is at `time` (from the left bank), or null before it sets off. */
export const duckX = (d, time) => (time < d.t ? null : -30 + d.v * (time - d.t))

export class HookADuck extends Scene {
  get hint() { return 'Tap to drop the hook ahead of a duck · golden ducks score 3 · most points in 40 s' }

  build() {
    this.list = ducks()
    this.end = Infinity
    this.p = PLAYERS.map(() => ({ score: 0, got: new Set(), drop: null, lift: 0, hooked: null }))
  }

  // The ducks and the clock start at GO, not during the countdown.
  begin() {
    for (const d of this.list) d.t += this.time
    this.end = this.time + TIME
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.drop !== null || this.time < me.lift) return
    me.drop = this.time
    sfx('tick')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.drop === null || this.time - me.drop < DROP) continue
      me.drop = null
      const d = this.list.find(d => !me.got.has(d.id) && Math.abs(duckX(d, this.time) - this.W / 2) < CATCH)
      me.lift = this.time + LIFT
      if (!d) {
        sfx('splash')
        me.hooked = null
        continue
      }
      me.got.add(d.id)
      me.hooked = d
      me.score += d.gold ? 3 : 1
      sfx(d.gold ? 'cheer' : 'pop')
      buzz(15)
      this.pop(d.gold ? '+3' : '+1', { players: [pl], size: 32, color: d.gold ? C.yellow : PLAYER_COLOR[pl], hold: 0.3 })
    }
    if (this.time >= this.end && !this.over) {
      const [a, b] = this.p.map(p => p.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      // The stream.
      const l = this.sp(0, LANE + 34, pl), r = this.sp(this.W, LANE - 34, pl)
      ctx.fillStyle = 'rgba(80,170,255,0.55)'
      ctx.fillRect(Math.min(l.x, r.x), Math.min(l.y, r.y), Math.abs(r.x - l.x), Math.abs(r.y - l.y))
      for (const d of this.list) {
        const x = duckX(d, this.time)
        if (x === null || x > this.W + 30 || me.got.has(d.id)) continue
        this.duck(ctx, pl, x, LANE + Math.sin(this.time * 4 + d.id) * 3, d.gold)
      }
      // The hook: down while dropping, up with the duck on it while lifting.
      const down = me.drop !== null ? Math.min(1, (this.time - me.drop) / DROP) : this.time < me.lift ? (me.lift - this.time) / LIFT : 0
      const hy = TOP - (TOP - LANE - 18) * down, top = this.sp(this.W / 2, TOP + 50, pl), hook = this.sp(this.W / 2, hy, pl)
      seg(ctx, top.x, top.y, hook.x, hook.y, C.ink, 3)
      disc(ctx, hook.x, hook.y, 7, PLAYER_COLOR[pl], 3, false)
      if (me.hooked && this.time < me.lift) this.duck(ctx, pl, this.W / 2, hy - 22, me.hooked.gold)
      const t = this.sp(this.W / 2, 30, pl), left = Math.max(0, Math.min(TIME, this.end - this.time))
      label(ctx, `Points ${me.score} · them ${this.p[1 - pl].score} · ${Math.ceil(left)} s`, t.x, t.y, 17, { angle: a })
    }
  }

  /** A rubber duck with a ring on its head. */
  duck(ctx, pl, lx, ly, gold) {
    const p = this.sp(lx, ly, pl), h = this.sp(lx + 12, ly + 12, pl), ring = this.sp(lx, ly + 24, pl)
    disc(ctx, ring.x, ring.y, 6, 'rgba(0,0,0,0)', 3, false)
    blob(ctx, p.x, p.y, 17, gold ? '#FFB800' : '#FFE066', { angle: this.angle(pl) })
    disc(ctx, h.x, h.y, 5, C.orange, 2, false)
  }
}
