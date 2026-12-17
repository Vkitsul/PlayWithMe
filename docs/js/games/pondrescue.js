// Pond Rescue: paper boats drift across the pond. Row to them, three fit on board, and bring them to the jetty: a point each, and one more
// for a full load. Reeds slow you down. The same boats for both; most points in forty-five seconds.

import { Scene, PLAYERS, buzz, leader, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const DURATION = 45, ROOM = 3, SPEED = 210
const JETTY = { x: 189, y: 78, r: 46 }, REEDS = [{ x: 88, y: 178 }, { x: 290, y: 178 }, { x: 189, y: 268 }], REED = 36
const SAIL = ['#FFFDF4', '#FFD5DC', '#FFE89A', '#CBEBFF']

/** What drifts by: when, how high up, how fast, and from which side. */
export function drift(W, random = Math.random) {
  const out = []
  for (let t = 0.1; t < DURATION - 3; t += 1.5 - 0.5 * (t / DURATION) + random() * 0.5) out.push({ t, y: 135 + random() * 225, v: 38 + random() * 26 + t * 0.5, way: random() < 0.5 ? 1 : -1, W })
  return out
}

export const where = (b, t) => ({ x: b.way > 0 ? -16 + b.v * (t - b.t) : b.W + 16 - b.v * (t - b.t), y: b.y + Math.sin(t * 1.3 + b.t * 5) * 7 })
export const afloat = (b, t) => t >= b.t && b.v * (t - b.t) < b.W + 32

export const fresh = () => ({ x: JETTY.x, y: JETTY.y + 30, vx: 0, vy: 0, to: null, load: 0, n: 0, took: new Set() })

/** Row on for dt; gives back what happened: 'scoop' or the points brought home. */
export function row(me, boats, t, dt) {
  const dx = me.to ? me.to.x - me.x : 0, dy = me.to ? me.to.y - me.y : 0, d = Math.hypot(dx, dy)
  const top = SPEED * (REEDS.some(r => Math.hypot(r.x - me.x, r.y - me.y) < REED) ? 0.4 : 1) * Math.min(1, d / 40), k = Math.min(1, dt * 5)
  me.vx += ((d ? (dx / d) * top : 0) - me.vx) * k
  me.vy += ((d ? (dy / d) * top : 0) - me.vy) * k
  me.x += me.vx * dt
  me.y += me.vy * dt
  if (me.load && Math.hypot(me.x - JETTY.x, me.y - JETTY.y) < JETTY.r) {
    const got = me.load + (me.load === ROOM)
    me.n += got
    me.load = 0
    return got
  }
  if (me.load === ROOM) return null
  const i = boats.findIndex((b, i) => !me.took.has(i) && afloat(b, t) && Math.hypot(where(b, t).x - me.x, where(b, t).y - me.y) < 33)
  if (i < 0) return null
  me.took.add(i)
  me.load++
  return 'scoop'
}

export class PondRescue extends Scene {
  get hint() { return 'Drag to row · three paper boats fit on board · bring them to the jetty, a full load is worth one more' }

  build() {
    this.timeLeft = DURATION
    this.boats = drift(this.W)
    this.p = PLAYERS.map(fresh)
  }

  get now() { return DURATION - this.timeLeft }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    for (const pl of PLAYERS) {
      const j = this.sp(JETTY.x, JETTY.y - 14, pl)
      box(ctx, j.x - 52, j.y - 20, 104, 40, '#C98F55', { stroke: C.ink, line: 4, r: 6 })
      for (const k of [-26, 0, 26]) seg(ctx, j.x + k, j.y - 17, j.x + k, j.y + 17, '#8A5C35', 3)
      for (const r of REEDS) for (let k = 0; k < 9; k++) {
        const a = k * 2.4, d = 8 + (k % 3) * 11, p = this.sp(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, pl)
        disc(ctx, p.x, p.y, 9, k % 2 ? '#4F9E5A' : '#6BBB6A', 2.5)
      }
    }
  }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }

  touchMove(id, x, y, pl) {
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl)
    this.p[pl].to = { x: Math.max(20, Math.min(this.W - 20, l.x)), y: Math.max(70, Math.min(this.H - 26, l.y)) }
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], got = row(me, this.boats, this.now, dt), s = this.sp(me.x, me.y, pl)
      if (got === 'scoop') { sfx('pop'); buzz(8); this.puff(s.x, s.y, C.white, 12, 6) }
      else if (got) { sfx('cheer'); buzz(15); this.pop(`+${got}`, { players: [pl], at: { x: JETTY.x, y: JETTY.y + 45 }, size: 30, color: C.yellow, hold: 0.2 }) }
    }
    this.timeLeft -= dt
    if (this.timeLeft <= 0) this.finish(leader(this.p.map(p => p.n)))
  }

  /** A folded boat at local (x, y). */
  paper(ctx, pl, x, y, fill, k = 1) {
    const at = (dx, dy) => { const p = this.sp(x + dx * k, y + dy * k, pl); return [p.x, p.y] }
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3 * k
    ctx.strokeStyle = C.ink
    ctx.fillStyle = fill
    for (const shape of [[[-7, 0], [0, 13], [7, 0]], [[-18, 3], [-9, -9], [9, -9], [18, 3], [0, -1]]]) {
      ctx.beginPath()
      for (const c of shape) ctx.lineTo(...at(...c))
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], t = this.sp(this.W / 2, 22, pl)
      if (this.live || this.over) this.boats.forEach((b, i) => { if (afloat(b, this.now) && !me.took.has(i)) { const p = where(b, this.now); if (p.x > -8 && p.x < this.W + 8) this.paper(ctx, pl, p.x, p.y, SAIL[i % 4]) } })
      const at = (dx, dy) => { const p = this.sp(me.x + dx, me.y + dy, pl); return [p.x, p.y] }, pull = Math.sin(this.time * 7) * Math.min(1, Math.hypot(me.vx, me.vy) / 90) * 9
      for (const s of [-1, 1]) seg(ctx, ...at(s * 14, 0), ...at(s * 36, pull - 4), '#7A5236', 5)
      for (const [w, col] of [[38, C.ink], [30, '#B5713C'], [19, '#8A5229']]) seg(ctx, ...at(-10, 0), ...at(10, 0), col, w)
      for (const s of [-1, 1]) for (const [w, col] of [[13, C.ink], [8, '#D99A5B']]) seg(ctx, ...at(s * 35, pull - 6), ...at(s * 38, pull + 6), col, w)
      blob(ctx, ...at(0, 3), 14, PLAYER_COLOR[pl], { angle: this.angle(pl), mood: me.load === ROOM ? 'wow' : 'happy' })
      for (let k = 0; k < me.load; k++) this.paper(ctx, pl, me.x + (k - 1) * 17, me.y + 27, C.white, 0.55)
      label(ctx, `${me.n} points · them ${this.p[1 - pl].n}${me.load === ROOM ? ' · full, go home!' : ''}`, t.x, t.y, 17, { angle: this.angle(pl) })
    }
    this.drawClock(ctx, this.timeLeft, DURATION, 44, 24)
  }
}
