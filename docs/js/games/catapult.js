// Catapult: hold to wind the arm and let go to fling. The longer you hold, the further it flies, but wind it too
// far and the rope slips back to nothing. Both aim at the same tower, which moves each throw. Five throws; most hits
// wins, and a tie goes to whoever landed closer in all.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const THROWS = 5, WIND = 1.5, FLIGHT = 1, HIT = 18, NEAR = 50, FAR = 330

/** Power while holding for t seconds: climbs to full, then the rope slips back to zero and climbs again. */
export const power = t => (t % WIND) / WIND
/** Where the stone lands, in pixels from the catapult. */
export const reach = p => NEAR + p * (FAR - NEAR)

export class Catapult extends Scene {
  get hint() { return 'Hold to wind the arm, let go to fling · past full power the rope slips back · hit the tower · five throws' }

  build() {
    this.towers = Array.from({ length: THROWS }, () => 120 + Math.random() * (FAR - 140))
    this.p = PLAYERS.map(() => ({ hold: null, shots: [], fly: null, last: null }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    this.vista(ctx, 96)
  }

  /** Side view across the half: the catapult on the left, distance to the right. */
  get x0() { return 30 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.fly || me.shots.length >= THROWS || me.hold || (me.last && this.time - me.last.at < 1.1)) return
    me.hold = { id, t0: this.time }
    sfx('tick')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.hold?.id !== id) return
    const d = reach(power(this.time - me.hold.t0))
    me.hold = null
    me.fly = { d, t0: this.time }
    sfx('shoot')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], f = me.fly
      if (!f || this.time - f.t0 < FLIGHT) continue
      const goal = this.towers[me.shots.length], off = Math.abs(f.d - goal), hit = off < HIT
      me.shots.push({ hit, off, d: f.d })
      me.last = { at: this.time, hit }
      const s = this.sp(this.x0 + (f.d / FAR) * (this.W - this.x0 - 30), 118, pl)
      this.puff(s.x, s.y, hit ? '#D8D2E6' : '#D9B27A', hit ? 18 : 12, hit ? 10 : 6)
      me.fly = null
      sfx(hit ? 'hit' : 'thud')
      buzz(hit ? 20 : 8)
      this.pop(hit ? 'Hit!' : f.d < goal ? 'Short' : 'Long', { players: [pl], size: 30, color: hit ? C.yellow : '#FFB3BB', hold: 0.3 })
    }
    if (this.over || !this.p.every(m => m.shots.length >= THROWS)) return
    const [a, b] = this.p.map(m => m.shots.filter(s => s.hit).length)
    if (a !== b) return this.finish(a > b ? 0 : 1)
    const [x, y] = this.p.map(m => m.shots.reduce((s, q) => s + q.off, 0))
    this.finish(Math.abs(x - y) < 1 ? null : x < y ? 0 : 1)
  }

  /** A tower of six stones; `at` is when it was hit, and then they fly apart and fall. */
  tower(ctx, x, y, at) {
    const t = at === null ? 0 : this.time - at
    for (let k = 0; k < 6; k++) {
      const row = Math.floor(k / 2), side = k % 2 ? 1 : -1, vx = 40 + 50 * row + side * 45, vy = 120 + 70 * row
      const up = -row * 21 - 11 - (t ? vy * t - 420 * t * t : 0), low = Math.min(-8, up)
      ctx.save()
      ctx.translate(x + side * 10 + vx * Math.min(t, 0.9), y + low)
      ctx.rotate(t ? side * t * 7 * (low < -8 ? 1 : 0.6) : 0)
      box(ctx, -10, -10, 20, 21, k % 3 ? '#B9B3C9' : '#A39CB8', { stroke: C.ink, line: 3, r: 4 })
      ctx.restore()
    }
    if (t) return
    for (const u of [-1, 0, 1]) box(ctx, x + u * 14 - 5, y - 75, 10, 12, '#B9B3C9', { stroke: C.ink, line: 3, r: 2 })
    seg(ctx, x, y - 72, x, y - 100, C.ink, 4)
    box(ctx, x, y - 101, 20 + Math.sin(this.time * 6) * 2, 12, C.yellow, { stroke: C.ink, line: 2.5, r: 2 })
  }

  draw(ctx) {
    // Side view across the half: FAR px of throw fits its width.
    const sx = d => this.x0 + (d / FAR) * (this.W - this.x0 - 30)
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], y = -112, fresh = me.last && this.time - me.last.at < 1.1
      box(ctx, -this.field.x - 8, y, this.w + 16, 34, '#B57A4A', { stroke: C.ink, line: 4, r: 0 })
      box(ctx, -this.field.x - 8, y + 2, this.w + 16, 9, '#7CC85A')
      for (const s of me.shots) if (!s.hit) disc(ctx, sx(s.d), y + 3, 7, '#8A5A34', 0, false)
      if (fresh) this.tower(ctx, sx(this.towers[me.shots.length - 1]), y, me.last.hit ? me.last.at : null)
      else if (me.shots.length < THROWS) this.tower(ctx, sx(this.towers[me.shots.length]), y, null)
      // The arm winds back against its rope, then snaps up and quivers against the beam.
      const p = me.hold ? power(this.time - me.hold.t0) : 0, gone = me.fly ? this.time - me.fly.t0 : 9
      const arm = me.hold ? 2.2 + p * 0.95 : gone < 0.9 ? 1.05 + Math.sin(gone * 45) * 0.25 * Math.exp(-gone * 6) : 2.2, x = this.x0 + 8, tip = [x + Math.cos(arm) * 52, y - 24 - Math.sin(arm) * 52]
      for (const [w, c] of [[10, C.ink], [5, '#A8642F']]) { seg(ctx, x - 14, y - 4, x, y - 34, c, w); seg(ctx, x + 14, y - 4, x, y - 34, c, w) }
      for (const [w, c] of [[11, C.ink], [6, '#D99A5B']]) seg(ctx, x - Math.cos(arm) * 14, y - 24 + Math.sin(arm) * 14, ...tip, c, w)
      disc(ctx, ...tip, 9, '#8A5A34', 3, false)
      if (!me.fly && me.shots.length < THROWS && !fresh) disc(ctx, tip[0], tip[1] - 7, 8, '#9AA3B8', 3, false)
      for (const u of [-14, 14]) disc(ctx, x + u, y - 4, 8, '#C98A4A', 3, false)
      blob(ctx, x - 16, y + 15, 15, PLAYER_COLOR[pl], { mood: p > 0.85 ? 'wow' : 'happy' })
      if (me.fly) {
        const at = f => [this.x0 + 20 + (sx(me.fly.d) - this.x0 - 20) * f, y - 66 * (1 - f) - 4 * f * (1 - f) * (70 + me.fly.d * 0.32)]
        const f = Math.min(1, (this.time - me.fly.t0) / FLIGHT)
        for (let k = 1; k < 7; k++) if (f - k * 0.035 > 0) disc(ctx, ...at(f - k * 0.035), 8 - k, `rgba(255,255,255,${0.6 - k * 0.08})`, 0, false)
        disc(ctx, ...at(f), 10, '#9AA3B8', 3, false)
      }
      if (me.hold) {
        box(ctx, this.W / 2 - 84, -300, 168, 22, C.cream, { stroke: C.ink, line: 4, r: 11 })
        if (p > 0.05) box(ctx, this.W / 2 - 80, -296, 160 * p, 14, p > 0.85 ? '#E0364F' : '#FFC93D', { r: 7 })
      }
      const hits = me.shots.filter(s => s.hit).length
      label(ctx, `Throw ${Math.min(THROWS, me.shots.length + 1)} of ${THROWS} · ${hits} hit${hits === 1 ? '' : 's'} · them ${this.p[1 - pl].shots.filter(s => s.hit).length}`, this.W / 2, -34, 15)
    })
  }
}
