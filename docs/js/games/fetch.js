// Fetch: each player has a dog in their half. Drag to run your dog about; with the flying disc in its mouth, flick to
// throw it into the other half. A disc slows as it flies and can only be caught once it is slow enough. Catch it
// and throw it back; let it land in your half and the point is theirs, throw it out and the point is yours to lose.
// First to seven.

import { Scene, PLAYERS, Flick, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label } from '../draw.js'

export const GOAL = 7, DOG = 190, CATCH = 34, GRAB = 300, LAND = 80, DRAG = 0.9, MAX = 820

/** Whether a disc this far from a dog, flying this fast, is caught. */
export const catches = (d, speed) => d < CATCH && speed < GRAB

export class Fetch extends Scene {
  get hint() { return 'Drag to run your dog · flick to throw the disc · catch it once it slows · a disc that lands on your side is their point' }

  build() {
    this.points = [0, 0]
    this.dogs = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, 110, pl), to: null, id: null, flick: new Flick() }))
    this.holder = Math.random() < 0.5 ? 0 : 1
    this.disc = null
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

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
    this.disc = { x: d.x, y: d.y, vx: v.x * k, vy: v.y * k, by: pl }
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
    for (const d of this.dogs) if (d.to) {
      const dx = d.to.x - d.x, dy = d.to.y - d.y, dist = Math.hypot(dx, dy), step = Math.min(dist, DOG * dt)
      if (dist > 0.5) (d.x += (dx / dist) * step), (d.y += (dy / dist) * step)
    }
    const b = this.disc
    if (!b) return
    b.x += b.vx * dt
    b.y += b.vy * dt
    const f = Math.exp(-DRAG * dt)
    b.vx *= f
    b.vy *= f
    const sp = Math.hypot(b.vx, b.vy), to = 1 - b.by, dog = this.dogs[to]
    if (this.mine(b.y, to) && catches(Math.hypot(dog.x - b.x, dog.y - b.y), sp)) {
      this.disc = null
      this.holder = to
      sfx('pop')
      buzz(12)
      return this.puff(dog.x, dog.y, C.white, 10, 5)
    }
    // Out of the field, or landed on the thrower's own side: the other player's point.
    if (!this.inside(b.x, b.y)) return this.point(to)
    if (sp < LAND) this.point(this.mine(b.y, to) ? b.by : to)
  }

  draw(ctx) {
    const b = this.disc
    if (b) {
      const sp = Math.hypot(b.vx, b.vy), lift = Math.min(1, sp / GRAB)
      disc(ctx, b.x + 6 * lift, b.y + 10 * lift, 13, 'rgba(36,33,59,0.25)', 0, false)
      disc(ctx, b.x, b.y, 13 + lift * 3, sp < GRAB ? '#FFD64A' : '#FF8F3A', 3)
    }
    for (const pl of PLAYERS) {
      const d = this.dogs[pl], a = this.angle(pl)
      // A blob dog: floppy ears, and the disc in its mouth when it holds it.
      for (const s of [-1, 1]) disc(ctx, d.x + s * 16, d.y - 10 * (pl ? -1 : 1), 8, '#8A5230', 2.5)
      blob(ctx, d.x, d.y, 20, PLAYER_COLOR[pl], { angle: a, mood: this.holder === pl ? 'happy' : 'wow' })
      if (this.holder === pl) disc(ctx, d.x, d.y + (pl ? -1 : 1) * 18, 11, '#FFD64A', 3)
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, this.holder === pl ? 'Flick to throw!' : `${this.points[pl]} – ${this.points[1 - pl]}`, t.x, t.y, 18, { angle: a })
    }
  }
}
