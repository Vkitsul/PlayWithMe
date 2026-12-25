// Hook a Duck: ducks bob along a stream in front of you; tap where to drop your hook and catch one by its ring. The hook
// takes a moment to come down, so drop it ahead of the duck. Plain ducks score 1, golden ducks 3. Both of you get the
// same ducks at the same moments. Most points in 40 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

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
  get hint() { return 'Tap where the hook should drop, ahead of a duck · golden ducks score 3 · most points in 40 s' }

  build() {
    this.list = ducks()
    this.end = Infinity
    this.p = PLAYERS.map(() => ({ score: 0, x: this.W / 2, got: new Set(), drop: null, lift: 0, hooked: null }))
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
    me.x = Math.max(24, Math.min(this.W - 24, this.lp(x, y, pl).x))
    me.drop = this.time
    sfx('tick')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.drop === null || this.time - me.drop < DROP) continue
      me.drop = null
      const d = this.list.find(d => !me.got.has(d.id) && Math.abs(duckX(d, this.time) - me.x) < CATCH)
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
      const wx = Math.min(l.x, r.x), wy = Math.min(l.y, r.y), wh = Math.abs(r.y - l.y)
      box(ctx, wx - 8, wy - 9, this.W + 16, wh + 18, '#C98A4A', { stroke: C.ink, line: 4, r: 4 })
      box(ctx, wx - 8, wy, this.W + 16, wh, '#5AB8F0', { stroke: C.ink, line: 3 })
      for (let k = 0; k < 12; k++) {
        const x = ((k * 73 + this.time * 30) % (this.W + 40)) - 20, q = this.sp(x, LANE - 24 + (k % 4) * 16, pl)
        ctx.beginPath()
        ctx.arc(q.x, q.y, 9, pl ? 3.6 : 0.5, pl ? 5.8 : 2.6)
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'
        ctx.stroke()
      }
      for (const d of this.list) {
        const x = duckX(d, this.time)
        if (x === null || x > this.W + 30 || me.got.has(d.id)) continue
        this.duck(ctx, pl, x, LANE + Math.sin(this.time * 4 + d.id) * 3, d.gold)
      }
      // The hook: down while dropping, up with the duck on it while lifting.
      const down = me.drop !== null ? Math.min(1, (this.time - me.drop) / DROP) : this.time < me.lift ? (me.lift - this.time) / LIFT : 0
      const hy = TOP - (TOP - LANE - 18) * down, top = this.sp(me.x, TOP + 50, pl), hook = this.sp(me.x, hy, pl)
      seg(ctx, top.x, top.y, hook.x, hook.y, C.ink, 3)
      this.facing(ctx, me.x, hy, pl, () => {
        // The rod's float and the hook under it.
        for (const [w, col] of [[8, C.ink], [3.5, '#DCE3EA']]) {
          ctx.beginPath()
          ctx.moveTo(0, 2)
          ctx.lineTo(0, 10)
          ctx.arc(-6, 10, 6, 0, Math.PI * 0.95)
          ctx.lineWidth = w
          ctx.lineCap = 'round'
          ctx.strokeStyle = col
          ctx.stroke()
        }
        disc(ctx, 0, -4, 8, C.white, 3, false)
        box(ctx, -8, -5, 16, 8, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 4 })
      })
      if (me.hooked && this.time < me.lift) this.duck(ctx, pl, me.x, hy - 22, me.hooked.gold)
      const t = this.sp(this.W / 2, 30, pl), left = Math.max(0, Math.min(TIME, this.end - this.time))
      label(ctx, `Points ${me.score} · them ${this.p[1 - pl].score} · ${Math.ceil(left)} s`, t.x, t.y, 17, { angle: a })
    }
  }

  /** A rubber duck with a ring on its head. */
  duck(ctx, pl, lx, ly, gold) {
    this.facing(ctx, lx, ly, pl, () => {
      // A rubber duck swimming to the right, with the ring on its head.
      const col = gold ? '#FFB800' : '#FFE066'
      ctx.beginPath()
      ctx.moveTo(-26, -6)
      ctx.quadraticCurveTo(-24, 17, 0, 17)
      ctx.quadraticCurveTo(20, 17, 18, 2)
      ctx.quadraticCurveTo(-8, 4, -26, -6)
      ctx.fillStyle = col
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.lineJoin = 'round'
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, 5, -27, 6)
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.white
      ctx.stroke()
      box(ctx, 14, -11, 14, 9, C.orange, { stroke: C.ink, line: 2.5, r: 4 })
      blob(ctx, 5, -8, 13, col)
      if (gold) disc(ctx, -10, 9, 3, C.white, 0, false)
    })
  }
}
