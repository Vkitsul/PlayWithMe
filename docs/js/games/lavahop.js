// Lava Hop: hop from stone to stone across a river of lava. Tap a stone in the row ahead, straight on or one to the
// side; tap lava and you are stunned for a moment. Both players cross the same stones. First across wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, runner, seg } from '../draw.js'

export const ROWS = 30, LANES = 5, STUN = 0.8, GAP = 64

/** Rows of stones: every stone has another within one lane in the next row, so no path ever dead-ends. */
export function path(random = Math.random) {
  const rows = [[2]]
  for (let r = 1; r <= ROWS; r++) {
    const prev = rows[r - 1], row = new Set()
    for (const s of prev) if (![s - 1, s, s + 1].some(l => row.has(l))) row.add(Math.max(0, Math.min(LANES - 1, s - 1 + Math.floor(random() * 3))))
    while (row.size < 2) row.add(Math.floor(random() * LANES))
    rows.push([...row].sort())
  }
  return rows
}

export class LavaHop extends Scene {
  get hint() { return 'Tap a stone in the next row, straight on or one to the side · lava stuns you · first across' }

  build() {
    this.rows = path()
    this.p = PLAYERS.map(() => ({ row: 0, lane: 2, stun: -9, y: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const w = this.W - 8, h = this.H - 54, y = -this.H + 6
      box(ctx, -w / 2, y, w, h, '#F2612E', { stroke: C.ink, line: 5, r: 20 })
      box(ctx, -w / 2 + 8, y + 8, w - 16, h - 16, '#FF8A35', { r: 16 })
      for (let k = 0; k < 12; k++) {
        const x = -w / 2 + 34 + ((k * 89) % (w - 90)), v = y + 24 + ((k * 53) % (h - 50))
        seg(ctx, x, v, x + 26, v + 5, 'rgba(255,214,90,0.65)', 5)
      }
    })
  }

  laneX(l) { return this.W / 2 + (l - (LANES - 1) / 2) * Math.min(70, (this.W - 20) / LANES) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.stun < STUN) return
    const l = this.lp(x, y, pl), lane = Math.round((l.x - this.laneX(0)) / (this.laneX(1) - this.laneX(0)))
    // Taps on the next row only (a little slack around it).
    const ly = 110 + GAP
    if (Math.abs(l.y - (110 + GAP)) > GAP * 0.6 || lane < 0 || lane >= LANES || Math.abs(lane - me.lane) > 1) return
    if (!this.rows[me.row + 1].includes(lane)) {
      me.stun = this.time
      sfx('splat')
      buzz(30)
      const p = this.sp(this.laneX(lane), ly, pl)
      return this.puff(p.x, p.y, '#FF8F3A', 12, 6)
    }
    Object.assign(me, { row: me.row + 1, lane })
    sfx('tick')
    if (me.row >= ROWS && !this.over) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  tick(dt) { for (const me of this.p) me.y += (me.row - me.y) * Math.min(1, dt * 12) }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], w = Math.min(60, (this.W - 30) / LANES), stunned = this.time - me.stun < STUN, top = this.H - 10
      // Bubbles in the lava, drifting down as the player goes on.
      for (let k = 0; k < 9; k++) {
        const u = (this.time * 0.5 + k * 0.37) % 1, y = 50 + ((((k * 71 - me.y * GAP) % (top - 70)) + top - 70) % (top - 70)), x = 30 + ((k * 137) % (this.W - 60)), q = this.sp(x, y, pl)
        circle(ctx, q.x, q.y, 3 + u * 8)
        ctx.lineWidth = 3
        ctx.strokeStyle = `rgba(255,220,110,${0.8 * (1 - u)})`
        ctx.stroke()
      }
      for (let r = Math.max(0, Math.floor(me.y) - 2); r <= Math.min(ROWS, Math.ceil(me.y) + 5); r++) {
        const ly = 110 + (r - me.y) * GAP
        if (ly < 56 || ly > top - 22) continue
        for (const l of this.rows[r]) this.facing(ctx, this.laneX(l), ly, pl, () => {
          const goal = r === ROWS, near = r === me.row + 1 && Math.abs(l - me.lane) <= 1 && !stunned
          ctx.translate(0, Math.sin(this.time * 2 + l * 2 + r) * 1.5)
          box(ctx, -w / 2, -w * 0.4 + 6, w, w * 0.8, '#3B2D2A', { stroke: C.ink, line: 3, r: 15 })
          box(ctx, -w / 2, -w * 0.4, w, w * 0.8, goal ? '#9BD37E' : near ? '#B9AC9E' : '#94877A', { stroke: near ? C.yellow : C.ink, line: near ? 4 : 3, r: 15 })
          if (goal) for (const x of [-12, 0, 12]) disc(ctx, x, (x % 8) * 1.5, 4, [C.yellow, C.white, C.pink][(x + 12) / 12], 2, false)
          else {
            seg(ctx, -w * 0.3, -w * 0.2, -w * 0.08, -w * 0.27, 'rgba(255,255,255,0.5)', 4)
            seg(ctx, w * 0.08, w * 0.05, w * 0.2, w * 0.2, 'rgba(36,33,59,0.3)', 3)
            seg(ctx, w * 0.2, w * 0.2, w * 0.33, w * 0.12, 'rgba(36,33,59,0.3)', 3)
          }
        })
      }
      this.facing(ctx, this.laneX(me.lane), 112, pl, () => runner(ctx, 0, Math.abs(me.row - me.y) * -26, 16, PLAYER_COLOR[pl], { stride: me.row * 1.5 + 1, mood: stunned ? 'sad' : 'happy' }))
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, stunned ? 'Ouch, lava!' : `Row ${me.row} of ${ROWS} · them ${this.p[1 - pl].row}`, t.x, t.y, 17, { angle: this.angle(pl), fill: stunned ? '#FFB3BB' : C.white })
    }
  }
}
