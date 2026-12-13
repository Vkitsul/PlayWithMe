// Snow Plough: it keeps snowing on the four lanes of your street. A sign tells which lane the next bus takes: clear it from end to end before
// it comes. The same snow and the same buses for both; most buses through in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const DURATION = 45, LANES = 4, ROWS = 6, SPEED = 520
const LW = 80, RH = 42, LOW = 84

/** The whole winter: the squares covered at first, where it snows when, and the buses: announced at `t`, there at `due`. */
export function winter(random = Math.random) {
  const any = () => Math.floor(random() * LANES * ROWS), flakes = [], buses = []
  const first = Array.from({ length: LANES * ROWS }, () => random() < 0.5)
  for (let t = 0.3; t < DURATION; t += 0.36 - 0.18 * (t / DURATION)) flakes.push({ t, at: any() })
  let lane = -1
  for (let t = 0.5; t < DURATION - 2.6; t += 1.9 - 0.75 * (t / DURATION)) {
    lane = (lane + 1 + Math.floor(random() * (LANES - 1))) % LANES
    buses.push({ t, due: t + 2.5 - 0.9 * (t / DURATION), lane })
  }
  return { first, flakes, buses }
}

export const square = (W, i) => ({ x: W / 2 + ((i % LANES) - 1.5) * LW, y: LOW + (Math.floor(i / LANES) + 0.5) * RH })
export const fresh = all => ({ x: 189, y: 60, to: null, snow: [...all.first], f: 0, b: 0, n: 0, last: null })

/** Snow, plough and buses from t to t + dt; gives back the bus that just came, with `ok`. */
export function live(me, all, W, t, dt) {
  for (; all.flakes[me.f]?.t <= t; me.f++) me.snow[all.flakes[me.f].at] = true
  if (me.to) {
    const dx = me.to.x - me.x, dy = me.to.y - me.y, d = Math.hypot(dx, dy), k = Math.min(1, (SPEED * dt) / (d || 1))
    me.x += dx * k
    me.y += dy * k
    me.snow.forEach((on, i) => { const s = square(W, i); if (on && Math.abs(s.x - me.x) < LW / 2 && Math.abs(s.y - me.y) < RH / 2 + 4) me.snow[i] = false })
  }
  const bus = all.buses[me.b]
  if (!bus || t < bus.due) return null
  me.b++
  const stuck = Array.from({ length: ROWS }, (_, r) => ROWS - 1 - r).find(r => me.snow[r * LANES + bus.lane])
  me.last = { lane: bus.lane, t, stuck }
  if (stuck !== undefined) return { ok: false }
  me.n++
  return { ok: true }
}

export class SnowPlough extends Scene {
  get hint() { return 'Drag the plough · clear the whole lane under the bus sign before the bus comes · it keeps snowing' }

  build() {
    this.timeLeft = DURATION
    this.all = winter()
    this.p = PLAYERS.map(() => fresh(this.all))
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) {
    this.ground(ctx, 'snow')
    for (const pl of PLAYERS) {
      const m = this.sp(this.W / 2, LOW + (ROWS * RH) / 2, pl), w = LANES * LW, h = ROWS * RH
      box(ctx, m.x - w / 2 - 6, m.y - h / 2 - 6, w + 12, h + 12, '#6B7385', { stroke: C.ink, line: 5, r: 12 })
      for (const k of [1, 2, 3]) for (let j = 0; j < 9; j++) { const x = m.x - w / 2 + k * LW, y = m.y - h / 2 + 8 + j * 28; seg(ctx, x, y, x, y + 12, '#F3E7B0', 4) }
    }
  }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live && !this.over) { const l = this.lp(x, y, pl); this.p[pl].to = { x: Math.max(30, Math.min(this.W - 30, l.x)), y: Math.max(56, Math.min(LOW + ROWS * RH, l.y)) } } }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], got = live(me, this.all, this.W, this.now, dt)
      if (!got) continue
      const at = { x: square(this.W, me.last.lane).x, y: LOW + 20 }
      sfx(got.ok ? 'pop' : 'thud')
      buzz(got.ok ? 8 : 30)
      this.pop(got.ok ? '+1' : 'Stuck!', { players: [pl], at, size: 26, color: got.ok ? C.yellow : '#FF8A7A', hold: 0.2 })
    }
    this.timeLeft -= dt
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  bus(ctx, pl, x, y, k = 1) {
    const p = this.sp(x, y, pl)
    box(ctx, p.x - 21 * k, p.y - 33 * k, 42 * k, 66 * k, '#FF9F45', { stroke: C.ink, line: 4 * k, r: 9 * k })
    for (const d of [-20, 20]) box(ctx, p.x - 15 * k, p.y + d * k - 6 * k, 30 * k, 12 * k, '#CDEBFF', { stroke: C.ink, line: 2.5 * k, r: 4 * k })
  }

  draw(ctx) {
    const top = LOW + ROWS * RH
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 24, pl), at = (x, y) => { const p = this.sp(x, y, pl); return [p.x, p.y] }
      if (this.live || this.over) {
        me.snow.forEach((on, i) => {
          if (!on) return
          const s = square(this.W, i)
          for (const [dx, dy, r] of [[-22, -5, 15], [22, -4, 15], [0, 4, 19]]) disc(ctx, ...at(s.x + dx, s.y + dy), r, '#FFFFFF', 2.5, false)
        })
        // The lane of every bus that is announced, and how long it still takes.
        for (const b of this.all.buses.slice(me.b)) {
          if (b.t > this.now) break
          const x = square(this.W, b.lane).x, u = (b.due - this.now) / (b.due - b.t), hurry = u < 0.35 && Math.sin(this.time * 20) > 0
          const p = this.sp(x, top + 26, pl)
          box(ctx, p.x - 33, p.y - 15, 66, 30, hurry ? '#FF8A7A' : C.yellow, { stroke: C.ink, line: 4, r: 9 })
          label(ctx, `🚌 ${Math.max(0, b.due - this.now).toFixed(1)}`, p.x, p.y, 16, { angle: a, fill: C.ink, outline: null })
        }
        const l = me.last
        if (l && this.now - l.t < 0.75) { const stop = l.stuck === undefined ? -80 : LOW + (l.stuck + 1.4) * RH; this.bus(ctx, pl, square(this.W, l.lane).x, Math.max(stop, top - (this.now - l.t) * 620), 0.85) }
      }
      // The plough: a cab and a broad blade.
      for (const [w, col] of [[13, C.ink], [6, '#FFC93D']]) seg(ctx, ...at(me.x - 33, me.y + 17), ...at(me.x + 33, me.y + 17), col, w)
      const p = this.sp(me.x, me.y - 5, pl)
      box(ctx, p.x - 18, p.y - 16, 36, 32, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 8 })
      disc(ctx, p.x, p.y, 7, '#FFE36B', 3, false)
      label(ctx, `${me.n} buses · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
