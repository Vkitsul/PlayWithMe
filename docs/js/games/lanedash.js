// Lane Dash: both runners race down the same three-lane road, which keeps speeding up. Tap the left or right side of
// your half to change lanes and dodge the crates. Three bumps and you are out; the last runner left wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const HEARTS = 3, START = 280, RAMP = 9, GAP = 240, SAFE = 1, RUN = 110

/** Road speed after t seconds. */
export const speed = t => START + RAMP * t

/** Rows of crates: each blocks one or two of the three lanes, never all three. */
export function rows(n, random = Math.random) {
  return Array.from({ length: n }, (_, k) => {
    const open = Math.floor(random() * 3), both = random() < 0.45
    return { d: 500 + k * GAP, lanes: [0, 1, 2].map(l => l !== open && (both || l === (open + 1) % 3)) }
  })
}

export class LaneDash extends Scene {
  get hint() { return 'Tap the left or right of your half to change lanes · dodge the crates · three bumps and you are out' }

  build() {
    this.road = rows(400)
    this.dist = 0
    this.p = PLAYERS.map(() => ({ lane: 1, x: 1, hearts: HEARTS, hurt: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  laneX(l) { return this.W / 2 + (l - 1) * Math.min(this.W / 3.4, 110) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || !me.hearts) return
    me.lane = Math.max(0, Math.min(2, me.lane + (this.lp(x, y, pl).x < this.W / 2 ? -1 : 1)))
    sfx('tick')
  }

  tick(dt) {
    const before = this.dist
    this.dist += speed(this.time) * dt
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.x += (me.lane - me.x) * Math.min(1, dt * 14)
      if (!me.hearts || this.time - me.hurt < SAFE) continue
      // A crate row reaches the runner: bumped if it blocks the lane the runner is (mostly) in.
      const row = this.road.find(r => r.d > before && r.d <= this.dist)
      if (row && row.lanes[Math.round(me.x)]) {
        me.hearts--
        me.hurt = this.time
        sfx('thud')
        buzz(40)
        const p = this.sp(this.laneX(me.x), RUN, pl)
        this.puff(p.x, p.y, '#C98A4A', 14, 8)
      }
    }
    const out = PLAYERS.filter(pl => !this.p[pl].hearts)
    if (out.length && !this.over) this.finish(out.length === 2 ? null : 1 - out[0])
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), top = this.H - 10
      for (const l of [0.5, 1.5]) {
        const x = (this.laneX(l - 0.5) + this.laneX(l + 0.5)) / 2, p = this.sp(x, 20, pl), q = this.sp(x, top, pl)
        seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.55)', 4)
      }
      for (const r of this.road) {
        const ly = RUN + r.d - this.dist
        if (ly < 20 || ly > top) continue
        r.lanes.forEach((on, l) => {
          if (!on) return
          const p = this.sp(this.laneX(l), ly, pl), s = 46
          box(ctx, p.x - s / 2, p.y - s / 2, s, s, '#C98A4A', { stroke: C.ink, line: 3, r: 6 })
          seg(ctx, p.x - s / 2 + 6, p.y - s / 2 + 6, p.x + s / 2 - 6, p.y + s / 2 - 6, '#8A5230', 4)
        })
      }
      const hurt = this.time - me.hurt < SAFE, p = this.sp(this.laneX(me.x), RUN, pl)
      if (me.hearts && !(hurt && Math.floor(this.time * 10) % 2)) blob(ctx, p.x, p.y, 22, PLAYER_COLOR[pl], { angle: a, mood: hurt ? 'wow' : 'happy' })
      const t = this.sp(this.W / 2, 66, pl)
      label(ctx, me.hearts ? '❤️'.repeat(me.hearts) : 'Out!', t.x, t.y, 20, { angle: a, outline: null })
    }
  }
}
