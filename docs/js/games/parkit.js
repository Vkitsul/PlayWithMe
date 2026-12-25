// Park It: hold to drive the car towards you, let go to brake. Stop with the front bumper as close to the yellow line
// as you can; hit the wall behind it and that car scores nothing. Three cars each, the same bays for both; the
// closest total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const CARS = 3, START = 380, WALL = 40, GAS = 260, BRAKE = 420, DRAG = 0.4, MISS = 200

/** Where the line is for each car, in local y, the same for both players; well short of where the cars set off. */
export const bays = (random = Math.random, start = START) => Array.from({ length: CARS }, () => 90 + random() * Math.min(120, start - 195))

export class ParkIt extends Scene {
  get hint() { return 'Hold to drive, let go to brake · stop the bumper on the yellow line · do not hit the wall' }

  build() {
    // The whole car waits in its own half, on a short screen too.
    this.start = Math.min(START, this.H - 70)
    this.lines = bays(Math.random, this.start)
    this.p = PLAYERS.map(() => ({ car: 0, y: this.start, v: 0, held: 0, moved: false, offs: [], wait: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'city')
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      box(ctx, -78, -this.H + 4, 156, this.H - 44, '#6B6F80', { stroke: C.ink, line: 4, r: 10 })
      // The wall: red and white boards.
      box(ctx, -90, -WALL, 180, 16, C.white, { stroke: C.ink, line: 3.5, r: 4 })
      for (let x = -78; x < 80; x += 32) box(ctx, x, -WALL + 2, 15, 12, C.red, { r: 2 })
    })
  }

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
    this.after(1.2, () => { if (me.car < CARS) me.y = this.start })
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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], k = Math.min(me.car, CARS - 1), line = this.lines[k], near = Math.abs(me.y - line) < 12
      // The bay: its side lines, and the yellow stop line.
      this.facing(ctx, this.W / 2, line, pl, () => {
        for (const side of [-1, 1]) seg(ctx, side * 46, 0, side * 46, -84, C.white, 5)
        seg(ctx, -50, 0, 50, 0, C.ink, 11)
        seg(ctx, -50, 0, 50, 0, near ? '#8BE36B' : C.yellow, 6)
      })
      // The car points at the player: its bumper is at me.y.
      this.facing(ctx, this.W / 2, me.y + 32, pl, () => {
        const slow = !me.held && me.v > 0, hit = me.y <= WALL
        if (slow) for (const side of [-1, 1]) seg(ctx, side * 21, -36, side * 21, -36 - Math.min(40, me.v * 0.2), 'rgba(36,33,59,0.35)', 6)
        for (const side of [-1, 1]) for (const y of [-22, 12]) box(ctx, side * 28 - 5, y, 10, 17, C.ink, { r: 4 })
        box(ctx, -27, -34, 54, 66, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 14 })
        box(ctx, -19, -24, 38, 10, '#BFE6FF', { stroke: C.ink, line: 2.5, r: 4 })
        box(ctx, -20, 4, 40, 14, '#BFE6FF', { stroke: C.ink, line: 2.5, r: 6 })
        blob(ctx, 0, -5, 13, me.car % 3 === 1 ? '#FFD36E' : me.car % 3 ? '#B98CFF' : '#8BE3A4', { mood: hit ? 'sad' : me.v > 190 ? 'wow' : 'happy' })
        for (const side of [-1, 1]) {
          disc(ctx, side * 18, 27, 5, '#FFF3B0', 2.5, false)
          box(ctx, side * 18 - 5, -36, 10, 6, slow ? '#FF2E45' : '#A8323F', { stroke: C.ink, line: 2, r: 2 })
        }
        if (hit) for (let i = 0; i < 5; i++) seg(ctx, -24 + i * 12, 36, -30 + i * 15, 46, C.yellow, 4)
      })
      // One lamp for each car: grey until parked, then how well it went.
      for (let i = 0; i < CARS; i++) {
        const off = me.offs[i], q = this.sp(this.W - 30, 92 + i * 26, pl)
        disc(ctx, q.x, q.y, 9, off === undefined ? (i === me.car ? C.white : '#8A8FA0') : off < 10 ? '#6CCB5F' : off < 40 ? C.yellow : C.red, 3, false)
      }
      const l = this.sp(this.W / 2, 22, pl), total = me.offs.reduce((s, v) => s + v, 0)
      label(ctx, `Car ${Math.min(me.car + 1, CARS)} of ${CARS} · off by ${Math.round(total)} cm · them ${Math.round(this.p[1 - pl].offs.reduce((s, v) => s + v, 0))}`, l.x, l.y, 14, { angle: this.angle(pl) })
    }
  }
}
