// Elevator: passengers wait on five floors, each the colour of the floor they want. Tap a floor to send your lift
// there; people get in and out by themselves, three at a time. Both buildings get the same passengers. First to
// bring twenty-five home.

import { Scene, PLAYERS, sfx } from '../engine.js'
import { C, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 25, FLOORS = 5, ROOM = 3, SPEED = 110, DOORS = 0.35, COLORS = ['#FF5A6B', '#FFC93D', '#37B26C', '#4FB4FF', '#A86BF0']
export const floorY = k => 62 + k * 64

/** Everyone who will turn up: when, on which floor, and which floor they want. Four are there from the start. */
export const crowd = (random = Math.random) => Array.from({ length: 150 }, (_, i) => {
  const from = Math.floor(random() * FLOORS)
  return { t: Math.max(0, i - 3) * 1.3, from, to: (from + 1 + Math.floor(random() * (FLOORS - 1))) % FLOORS }
})

/** The lift at floor k: riders for k get out, and those waiting get in while there is room. */
export function stop(riders, waiting, k) {
  const stay = riders.filter(p => p.to !== k), here = waiting.filter(p => p.from === k).slice(0, ROOM - stay.length)
  return { riders: [...stay, ...here], waiting: waiting.filter(p => !here.includes(p)), out: riders.length - stay.length, in: here.length }
}

export class Elevator extends Scene {
  get hint() { return 'Tap a floor to send your lift · bring everyone to the floor of their colour · first to twenty-five' }

  build() {
    this.people = crowd()
    this.t0 = 0
    this.p = PLAYERS.map(() => ({ y: floorY(0), to: null, floor: 0, busy: 0, riders: [], waiting: [], came: 0, score: 0 }))
  }

  begin() { this.t0 = this.time }

  drawStatic(ctx) { this.ground(ctx, 'city') }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), k = Math.round((l.y - floorY(0)) / 64)
    if (!this.live || this.over || k < 0 || k >= FLOORS) return
    Object.assign(this.p[pl], { to: k, floor: null })
    sfx('tick')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      while (this.people[me.came]?.t <= this.time - this.t0) me.waiting.push(this.people[me.came++])
      if (this.time < me.busy) continue
      if (me.to !== null) {
        const d = floorY(me.to) - me.y
        me.y += Math.sign(d) * Math.min(Math.abs(d), SPEED * dt)
        if (me.y === floorY(me.to)) Object.assign(me, { floor: me.to, to: null })
      }
      if (me.floor === null) continue
      const s = stop(me.riders, me.waiting, me.floor)
      if (!s.out && !s.in) continue
      Object.assign(me, { riders: s.riders, waiting: s.waiting, busy: this.time + DOORS, score: me.score + s.out })
      sfx(s.out ? 'pop' : 'tap')
      if (s.out) this.pop(`+${s.out}`, { players: [pl], size: 28, color: COLORS[me.floor], hold: 0.2 })
      if (me.score >= GOAL) return this.finish(pl)
    }
  }

  draw(ctx) {
    const left = 62, right = this.W - 14
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      this.local(ctx, pl, () => {
        box(ctx, 14, floorY(0) - 34, right - 14, 64 * FLOORS + 4, '#F4E9D8', { stroke: C.ink, line: 4, r: 8 })
        for (let k = 0; k < FLOORS; k++) {
          // A corridor with its own wallpaper, lamps and a carpet in the floor's color.
          const y = floorY(k)
          box(ctx, 88, y - 22, right - 92, 54, `${COLORS[k]}2E`)
          for (let x = 104; x < right - 8; x += 22) seg(ctx, x, y - 20, x, y + 30, 'rgba(255,255,255,0.4)', 4)
          for (const x of [0.42, 0.78]) { seg(ctx, right * x, y + 31, right * x, y + 24, C.ink, 2.5); disc(ctx, right * x, y + 22, 5, '#FFF3B0', 2.5, false) }
          box(ctx, 16, y - 30, right - 18, 9, COLORS[k], { stroke: C.ink, line: 2.5 })
        }
        box(ctx, 20, floorY(0) - 30, 66, 64 * FLOORS - 4, '#4A5064', { stroke: C.ink, line: 3, r: 4 })
        for (const x of [27, 79]) seg(ctx, x, floorY(0) - 26, x, floorY(FLOORS - 1) + 30, '#7C839A', 3)
        // The cable and the weight on its other end.
        seg(ctx, 53, me.y + 20, 53, floorY(FLOORS - 1) + 32, C.ink, 3)
      })
      const car = this.sp(left - 9, me.y, pl)
      const open = this.time < me.busy
      box(ctx, car.x - 31, car.y - 25, 62, 50, open ? '#FFF1B8' : '#E4E9F2', { stroke: C.ink, line: 3.5, r: 7 })
      this.facing(ctx, left - 9, me.y, pl, () => { box(ctx, -28, 13, 56, 9, '#8A93A8', { r: 3 }); disc(ctx, 0, -20, 3.5, open ? '#6CCB5F' : '#FF5A6B', 2, false) })
      me.riders.forEach((p, i) => {
        const q = this.sp(left - 27 + i * 18, me.y - 4, pl)
        blob(ctx, q.x, q.y, 9, COLORS[p.to], { angle: a })
      })
      // Glass doors, which slide apart while it stops at a floor.
      this.facing(ctx, left - 9, me.y, pl, () => { const w = open ? 7 : 27; for (const e of [-1, 1]) box(ctx, e > 0 ? 28 - w : -28, -15, w, 28, 'rgba(150,210,245,0.45)', { stroke: C.ink, line: 2, r: 3 }) })
      for (let k = 0; k < FLOORS; k++) {
        const there = me.waiting.filter(p => p.from === k)
        there.slice(0, 7).forEach((p, i) => {
          const q = this.sp(left + 52 + i * 33, floorY(k) - 6 + Math.abs(Math.sin(this.time * 3 + i * 1.7)) * 3, pl)
          blob(ctx, q.x, q.y, 14, COLORS[p.to], { angle: a, look: { x: this.sp(left, 0, pl).x - q.x, y: 0 } })
        })
        if (there.length > 7) {
          const q = this.sp(right - 16, floorY(k) + 18, pl)
          label(ctx, `+${there.length - 7}`, q.x, q.y, 14, { angle: a })
        }
      }
      const t = this.sp(this.W / 2, 16, pl)
      label(ctx, `Home ${me.score} · them ${this.p[1 - pl].score} · first to ${GOAL}`, t.x, t.y, 16, { angle: a, fill: C.white })
    }
  }
}
