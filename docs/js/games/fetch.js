// Fetch: each player has a dog in their half. Drag to run your dog about; with the flying disc in its mouth, flick to
// throw it into the other half. A disc slows as it flies and can only be caught once it is slow enough. Catch it
// and throw it back; let it land in your half and the point is theirs, throw it out and the point is yours to lose.
// First to seven.

import { Scene, PLAYERS, Flick, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label, seg } from '../draw.js'

export const GOAL = 7, DOG = 190, CATCH = 34, GRAB = 300, LAND = 80, DRAG = 0.9, MAX = 820

/** Whether a disc this far from a dog, flying this fast, is caught. */
export const catches = (d, speed) => d < CATCH && speed < GRAB

export class Fetch extends Scene {
  get hint() { return 'Drag to run your dog · flick to throw the disc, on the run to curve it · catch it once it slows · a disc that lands on your side is their point' }

  build() {
    this.points = [0, 0]
    this.dogs = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, 110, pl), to: null, id: null, vx: 0, vy: 0, leap: -9, flick: new Flick() }))
    this.holder = Math.random() < 0.5 ? 0 : 1
    this.disc = null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    seg(ctx, 20, this.midY, this.w - 20, this.midY, 'rgba(255,255,255,0.85)', 5)
    circle(ctx, this.w / 2, this.midY, 46)
    ctx.stroke()
  }

  mine(y, pl) { return pl ? y < this.midY : y > this.midY }
  inside(x, y) { const f = this.field; return x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h }

  /** Keep a point inside the player's half, off the midline and the edges. */
  clamp(x, y, pl) {
    const f = this.field, top = pl ? f.y + 30 : this.midY + 24, bot = pl ? this.midY - 24 : f.y + f.h - 30
    return { x: Math.max(f.x + 24, Math.min(f.x + f.w - 24, x)), y: Math.max(top, Math.min(bot, y)) }
  }

  touchDown(id, x, y, pl, t) {
    const d = this.dogs[pl]
    d.id = id
    d.to = this.clamp(x, y, pl)
    d.flick.reset()
    d.flick.add({ x, y }, t)
  }

  touchMove(id, x, y, pl, t) {
    const d = this.dogs[pl]
    if (d.id !== id) return
    d.to = this.clamp(x, y, pl)
    d.flick.add({ x, y }, t)
  }

  touchUp(id, x, y, pl, t) {
    const d = this.dogs[pl]
    if (d.id !== id) return
    d.id = null
    d.flick.add({ x, y }, t)
    const v = d.flick.velocity, sp = Math.hypot(v.x, v.y)
    if (this.over || this.holder !== pl || sp < 300) return
    const k = Math.min(1, MAX / sp)
    this.disc = { x: d.x, y: d.y, vx: v.x * k, vy: v.y * k, by: pl, turn: 0, curl: Math.max(-1, Math.min(1, d.vx / 150)) * 0.9 }
    this.holder = null
    d.to = { x: d.x, y: d.y }
    sfx('shoot')
    buzz(8)
  }

  point(to) {
    this.points[to]++
    this.disc = null
    sfx('cheer')
    this.pop(`${this.points[0]} – ${this.points[1]}`, { size: 34, hold: 0.4 })
    if (this.points[to] >= GOAL) return this.finish(to)
    this.holder = 1 - to
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      // Dogs get up to speed, and skid a little when they turn.
      const d = this.dogs[pl], dx = (d.to?.x ?? d.x) - d.x, dy = (d.to?.y ?? d.y) - d.y, dist = Math.hypot(dx, dy) || 1, want = Math.min(DOG * 1.1, dist * 9)
      const ax = (dx / dist) * want - d.vx, ay = (dy / dist) * want - d.vy, a = Math.hypot(ax, ay) || 1, most = Math.min(1, (1100 * dt) / a)
      if (a > 170 && Math.random() < 0.3) this.puff(d.x, d.y + (pl ? -14 : 14), '#CDE8B5', 5, 2)
      d.vx += ax * most
      d.vy += ay * most
      Object.assign(d, this.clamp(d.x + d.vx * dt, d.y + d.vy * dt, pl))
    }
    const b = this.disc
    if (!b) return
    b.x += b.vx * dt
    b.y += b.vy * dt
    const f = Math.exp(-DRAG * dt)
    b.vx *= f
    b.vy *= f
    // Thrown on the run it curves, more and more as it slows.
    const c = b.curl * dt * (1.4 - Math.min(1, Math.hypot(b.vx, b.vy) / MAX)) * (b.by ? 1 : -1), cs = Math.cos(c), sn = Math.sin(c)
    ;[b.vx, b.vy] = [b.vx * cs - b.vy * sn, b.vx * sn + b.vy * cs]
    b.turn += 16 * dt
    const sp = Math.hypot(b.vx, b.vy), to = 1 - b.by, dog = this.dogs[to]
    if (this.mine(b.y, to) && catches(Math.hypot(dog.x - b.x, dog.y - b.y), sp)) {
      this.disc = null
      this.holder = to
      dog.leap = this.time
      sfx('pop')
      buzz(12)
      return this.puff(dog.x, dog.y, C.white, 10, 5)
    }
    // Out of the field, or landed on the thrower's own side: the other player's point.
    if (!this.inside(b.x, b.y)) return this.point(to)
    if (sp < LAND) this.point(this.mine(b.y, to) ? b.by : to)
  }

  draw(ctx) {
    this.stands(ctx)
    const b = this.disc
    for (const pl of PLAYERS) {
      const d = this.dogs[pl], l = this.lp(d.x, d.y, pl), run = Math.hypot(d.vx, d.vy) > 25, mine = this.holder === pl
      this.facing(ctx, l.x, l.y, pl, () => {
        // A dog: a wagging tail, four trotting paws, floppy ears and a snout.
        // It leaps at a catch and leans into its run.
        const u = (this.time - d.leap) / 0.4
        if (u < 1) { const k = Math.sin(u * Math.PI); circle(ctx, 8 * k, 16 * k, 20); ctx.fillStyle = 'rgba(36,33,59,0.2)'; ctx.fill(); ctx.translate(0, -16 * k); ctx.scale(1 + 0.35 * k, 1 + 0.35 * k) }
        ctx.rotate(Math.max(-0.35, Math.min(0.35, (d.vx * (pl ? -1 : 1)) / 500)))
        const wag = Math.sin(this.time * (mine ? 22 : 9)) * 9, col = PLAYER_COLOR[pl]
        for (const [w, c] of [[11, C.ink], [5, col]]) seg(ctx, 0, 18, wag, 34, c, w)
        for (const [x, y, p] of [[-13, -10, 0], [13, -10, Math.PI], [-13, 15, Math.PI], [13, 15, 0]]) disc(ctx, x, y + (run ? Math.sin(this.time * 24 + p) * 6 : 0), 6, C.white, 3, false)
        blob(ctx, 0, 0, 21, col, { mood: mine ? 'happy' : 'wow' })
        for (const s of [-1, 1]) {
          ctx.beginPath()
          ctx.ellipse(s * 19, -9, 7, 13, s * 0.5 + (run ? Math.sin(this.time * 12) * 0.15 : 0), 0, Math.PI * 2)
          ctx.fillStyle = '#8A5230'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        if (mine) disc(ctx, 0, 11, 12, '#FFD64A', 3)
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `You ${this.points[pl]} · them ${this.points[1 - pl]}`, t.x, t.y, 16, { angle: this.angle(pl) })
      if (!mine || this.over) continue
      const q = this.sp(this.W / 2, 210, pl)
      label(ctx, 'Flick to throw!', q.x, q.y, 24 + Math.sin(this.time * 8) * 1.5, { angle: this.angle(pl), fill: C.yellow })
    }
    if (!b) return
    const sp = Math.hypot(b.vx, b.vy), lift = Math.min(1, sp / GRAB), slow = sp < GRAB
    circle(ctx, b.x + 6 * lift, b.y + 12 * lift, 13)
    ctx.fillStyle = 'rgba(36,33,59,0.25)'
    ctx.fill()
    for (let k = 3; k; k--) {
      circle(ctx, b.x - b.vx * k * 0.018, b.y - b.vy * k * 0.018, 14 - k * 3)
      ctx.fillStyle = `rgba(255,255,255,${0.4 - k * 0.1})`
      ctx.fill()
    }
    disc(ctx, b.x, b.y, 14 + lift * 4, slow ? '#FFD64A' : '#FF8F3A', 3.5)
    circle(ctx, b.x, b.y, 8)
    ctx.lineWidth = 2.5
    ctx.strokeStyle = 'rgba(36,33,59,0.5)'
    ctx.stroke()
    for (const k of [0, 2.1, 4.2]) disc(ctx, b.x + Math.cos(b.turn + k) * 11, b.y + Math.sin(b.turn + k) * 11, 2.4, C.white, 0, false)
    if (!slow) return
    // Slow enough to catch.
    circle(ctx, b.x, b.y, CATCH - 4 + Math.sin(this.time * 14) * 2)
    ctx.lineWidth = 4
    ctx.strokeStyle = C.yellow
    ctx.stroke()
  }
}
