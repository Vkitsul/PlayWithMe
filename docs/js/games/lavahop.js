// Lava Hop: hop from stone to stone across a river of lava. Tap a stone in the row ahead, straight on or one to the
// side; tap lava and you are stunned for a moment. Both players cross the same stones. First across wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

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

  drawStatic(ctx) { this.ground(ctx, 'desert') }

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
      const me = this.p[pl], a = this.angle(pl), w = Math.min(60, (this.W - 30) / LANES)
      for (let r = Math.max(0, Math.floor(me.y) - 2); r <= Math.min(ROWS, Math.ceil(me.y) + 5); r++) {
        const ly = 110 + (r - me.y) * GAP
        if (ly < 20 || ly > this.H - 10) continue
        for (const l of this.rows[r]) {
          const p = this.sp(this.laneX(l), ly, pl), goal = r === ROWS
          box(ctx, p.x - w / 2, p.y - w / 2 + 4, w, w * 0.8, '#4A3A30', { r: 12 })
          box(ctx, p.x - w / 2, p.y - w / 2, w, w * 0.8, goal ? '#9BD37E' : '#8A7F74', { stroke: C.ink, line: 3, r: 12 })
        }
      }
      const p = this.sp(this.laneX(me.lane), 110, pl), stunned = this.time - me.stun < STUN
      blob(ctx, p.x, p.y - (pl ? -6 : 6), 18, PLAYER_COLOR[pl], { angle: a, mood: stunned ? 'wow' : 'happy' })
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, stunned ? 'Ouch, lava!' : `Row ${me.row} of ${ROWS} · them ${this.p[1 - pl].row}`, t.x, t.y, 17, { angle: a, fill: stunned ? '#FFB3BB' : C.white })
    }
  }
}
