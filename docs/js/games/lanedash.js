// Lane Dash: both runners race down the same three-lane road, which keeps speeding up. Tap the left or right side of
// your half to change lanes and dodge the crates. Three bumps and you are out; the last runner left wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, road, runner, seg, treetop } from '../draw.js'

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
      const me = this.p[pl], top = this.H - 8, wide = this.laneX(1) - this.laneX(0)
      this.facing(ctx, this.W / 2, 0, pl, () => road(ctx, -wide * 1.5, -this.H, wide * 3, this.H + 60, '#7A7F92', { shift: this.dist, lanes: 2 }))
      // The pavement on both sides: trees, lamps and hydrants go by.
      for (let k = 0; k < 8; k++) {
        const e = k % 2 ? 1 : -1, ly = 60 + ((((k * 97 - this.dist) % (top - 50)) + top - 50) % (top - 50)), x = this.W / 2 + e * (wide * 1.5 + 17)
        if (ly < 74 || ly > top - 14) continue
        this.facing(ctx, x, ly, pl, () => {
          if (k % 3 === 0) treetop(ctx, 0, 0, 14)
          else if (k % 3 === 1) { seg(ctx, 0, 10, 0, -12, C.ink, 6); seg(ctx, 0, 10, 0, -12, '#6E7390', 2.5); disc(ctx, 0, -15, 7, '#FFE27A', 2.5, false) }
          else { box(ctx, -6, -6, 12, 16, '#E0364F', { stroke: C.ink, line: 2.5, r: 4 }); box(ctx, -10, -1, 20, 5, '#E0364F', { stroke: C.ink, line: 2, r: 2 }) }
        })
      }
      for (const r of this.road) {
        const ly = RUN + r.d - this.dist
        if (ly < -30 || ly > top - 26) continue
        r.lanes.forEach((on, l) => {
          if (on) this.facing(ctx, this.laneX(l), ly, pl, () => {
            // Crates, barrels and cones, the same for both.
            const kind = (Math.round(r.d / 10) + l) % 3
            ctx.fillStyle = 'rgba(36,33,59,0.25)'
            ctx.fillRect(-22, 18, 48, 10)
            if (kind === 0) {
              box(ctx, -23, -23, 46, 46, '#D69A58', { stroke: C.ink, line: 3.5, r: 5 })
              seg(ctx, -16, -16, 16, 16, '#8A5230', 6)
              seg(ctx, 16, -16, -16, 16, '#8A5230', 6)
              box(ctx, -23, -23, 46, 46, null, { stroke: '#8A5230', line: 5, r: 5 })
              box(ctx, -25, -25, 50, 50, null, { stroke: C.ink, line: 3, r: 6 })
            } else if (kind === 1) {
              box(ctx, -19, -24, 38, 48, '#E0566A', { stroke: C.ink, line: 3.5, r: 11 })
              for (const y of [-13, 5]) box(ctx, -19, y, 38, 8, C.white, { stroke: C.ink, line: 2.5, r: 2 })
            } else {
              box(ctx, -24, 12, 48, 11, '#FF8F3A', { stroke: C.ink, line: 3, r: 4 })
              ctx.beginPath()
              for (const [x, y] of [[-15, 13], [-4, -24], [4, -24], [15, 13]]) ctx.lineTo(x, y)
              ctx.closePath()
              ctx.lineJoin = 'round'
              ctx.fillStyle = '#FF8F3A'
              ctx.fill()
              ctx.lineWidth = 3
              ctx.strokeStyle = C.ink
              ctx.stroke()
              seg(ctx, -8, -2, 8, -2, C.white, 8)
            }
          })
        })
      }
      const hurt = this.time - me.hurt < SAFE
      if (me.hearts && !(hurt && Math.floor(this.time * 10) % 2)) this.facing(ctx, this.laneX(me.x), RUN, pl, () => {
        ctx.rotate((me.lane - me.x) * 0.35)
        // Puffs of dust at every other step.
        if (Math.random() < 0.12) { const q = this.sp(this.laneX(me.x), RUN - 18, pl); this.puff(q.x, q.y, '#D9DCE8', 8, 1) }
        runner(ctx, 0, 0, 20, PLAYER_COLOR[pl], { stride: this.dist * 0.05, mood: hurt ? 'sad' : 'happy' })
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, me.hearts ? `${'♥'.repeat(me.hearts)} · ${Math.round(this.dist / 40)} m` : 'Out!', t.x, t.y, 19, { angle: this.angle(pl) })
    }
  }
}
