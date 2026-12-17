// Puddle Jump: hold to crouch, let go to jump: the longer you hold, the further you fly. Land on dry ground, or it is wet
// socks and back to where you were. A long jump may skip a whole island. The same puddles for both. First past fifteen.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner } from '../draw.js'

export const GOAL = 15, POWER = 250, MOST = 300, FLY = 0.38, WET = 0.9
const AT = 70, LOW = 130

/** Dry islands as [start, end]; every puddle can be jumped from the near end. */
export function islands(random = Math.random) {
  const list = [[-60, 40]]
  while (list.length < GOAL + 8) { const a = list.at(-1)[1] + 45 + random() * 110; list.push([a, a + 38 + random() * 45]) }
  return list
}

export class PuddleJump extends Scene {
  get hint() { return 'Hold, then let go to jump · longer is further · land dry · first past fifteen puddles' }

  build() {
    this.land = islands()
    this.p = PLAYERS.map(() => ({ x: 0, on: 0, id: null, from: 0, fly: null, wet: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || me.fly || this.time - me.wet < WET) return
    Object.assign(me, { id, from: this.time })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    me.fly = { at: this.time, x: me.x, far: this.power(me) }
    sfx('tap')
    buzz(5)
  }

  power(me) { return Math.min(MOST, (this.time - me.from) * POWER) }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], f = me.fly
      if (!f) continue
      const k = Math.min(1, (this.time - f.at) / FLY)
      me.x = f.x + f.far * k
      if (k < 1) continue
      me.fly = null
      const on = this.land.findIndex(([a, b]) => me.x >= a - 4 && me.x <= b + 4)
      if (on < 0) {
        me.wet = this.time
        sfx('splash')
        buzz(25)
        this.after(WET * 0.6, () => (me.x = f.x))
        continue
      }
      if (on > me.on) sfx(`note${on % 4}`)
      me.on = on
      if (on >= GOAL) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), k = me.fly ? (this.time - me.fly.at) / FLY : 0, wet = this.time - me.wet < WET, low = me.id !== null ? this.power(me) / MOST : 0
      // The world scrolls under the jumper.
      const cam = me.x - AT, up = Math.sin(Math.PI * Math.min(1, k)) * 70
      this.local(ctx, pl, () => {
        box(ctx, 3, LOW - 46, this.W - 6, 40, '#4FB4FF', { stroke: C.ink, line: 4, r: 8 })
        for (const [s, e] of this.land) {
          const x1 = Math.max(5, s - cam), x2 = Math.min(this.W - 5, e - cam)
          if (x2 > x1 + 4) box(ctx, x1, LOW - 50, x2 - x1, 50, '#7BC86C', { stroke: C.ink, line: 4, r: 9 })
        }
      })
      const p = this.sp(AT, LOW + 18 - low * 8 + up - (wet ? 22 : 0), pl)
      runner(ctx, p.x, p.y, 19 - low * 4, wet ? '#7ED0F5' : PLAYER_COLOR[pl], { angle: a })
      const bar = this.sp(this.W / 2, 215, pl), t = this.sp(this.W / 2, 34, pl)
      box(ctx, bar.x - 100, bar.y - 11, 200, 22, 'rgba(255,255,255,0.8)', { stroke: C.ink, line: 4, r: 11 })
      if (low > 0.04) box(ctx, pl ? bar.x + 97 - 194 * low : bar.x - 97, bar.y - 8, 194 * low, 16, PLAYER_COLOR[pl], { r: 8 })
      label(ctx, `Puddle ${me.on} of ${GOAL} · them ${this.p[1 - pl].on}`, t.x, t.y, 17, { angle: a })
    }
  }
}
