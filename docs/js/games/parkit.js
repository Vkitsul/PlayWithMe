// Park It: hold to drive the car towards you, let go to brake. Stop with the front bumper as close to the yellow line
// as you can; hit the wall behind it and that car scores nothing. Three cars each, the same bays for both; the
// closest total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const CARS = 3, START = 380, WALL = 40, GAS = 260, BRAKE = 420, DRAG = 0.4, MISS = 200

/** Where the line is for each car, in local y, the same for both players. */
export const bays = (random = Math.random) => Array.from({ length: CARS }, () => 90 + random() * 120)

export class ParkIt extends Scene {
  get hint() { return 'Hold to drive, let go to brake · stop the bumper on the yellow line · do not hit the wall' }

  build() {
    this.lines = bays()
    this.p = PLAYERS.map(() => ({ car: 0, y: START, v: 0, held: 0, moved: false, offs: [], wait: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.car >= CARS || this.time < me.wait) return
    me.held++
    me.moved = true
  }

  touchUp(id, x, y, pl) { this.p[pl].held = Math.max(0, this.p[pl].held - 1) }

  park(me, pl, off) {
    me.offs.push(off)
    me.car++
    me.held = 0
    me.moved = false
    me.v = 0
    me.wait = this.time + 1.2
    this.pop(off >= MISS ? 'Crunch!' : `${Math.round(off)} cm`, { players: [pl], size: 30, color: off >= MISS ? '#FFB3BB' : off < 10 ? C.yellow : C.white, hold: 0.5 })
    sfx(off >= MISS ? 'boom' : off < 10 ? 'cheer' : 'pop')
    this.after(1.2, () => { if (me.car < CARS) me.y = START })
    if (this.p.every(m => m.car >= CARS)) {
      const [a, b] = this.p.map(m => m.offs.reduce((s, v) => s + v, 0))
      this.after(1, () => this.finish(Math.abs(a - b) < 0.5 ? null : a < b ? 0 : 1))
    }
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (me.car >= CARS || !me.moved || this.time < me.wait) continue
      me.v = me.held ? me.v + GAS * dt - DRAG * me.v * dt : Math.max(0, me.v - BRAKE * dt)
      me.y -= me.v * dt
      if (me.y <= WALL) {
        buzz(40)
        this.park(me, pl, MISS)
      } else if (!me.held && me.v === 0) this.park(me, pl, Math.abs(me.y - this.lines[me.car]))
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), k = Math.min(me.car, CARS - 1)
      const w0 = this.sp(this.W / 2, WALL - 8, pl)
      box(ctx, w0.x - 90, w0.y - 8, 180, 16, '#7A6A5A', { stroke: C.ink, line: 3, r: 4 })
      const ln = this.sp(this.W / 2, this.lines[k], pl)
      seg(ctx, ln.x - 70, ln.y, ln.x + 70, ln.y, C.yellow, 5)
      const c = this.sp(this.W / 2, me.y + 32, pl)
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(a)
      // The car points at the player: its bumper is at me.y.
      box(ctx, -26, -32, 52, 64, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 12 })
      box(ctx, -18, -2, 36, 18, '#BFE6FF', { stroke: C.ink, line: 2, r: 5 })
      ctx.restore()
      const l = this.sp(this.W / 2, 22, pl), total = me.offs.reduce((s, v) => s + v, 0)
      label(ctx, `Car ${Math.min(me.car + 1, CARS)} of ${CARS} · off by ${Math.round(total)} cm · them ${Math.round(this.p[1 - pl].offs.reduce((s, v) => s + v, 0))}`, l.x, l.y, 14, { angle: a })
    }
  }
}
