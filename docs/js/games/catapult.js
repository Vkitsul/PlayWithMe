// Catapult: hold to wind the arm and let go to fling. The longer you hold, the further it flies, but wind it too
// far and the rope slips back to nothing. Both aim at the same tower, which moves each throw. Five throws; most hits
// wins, and a tie goes to whoever landed closer in all.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const THROWS = 5, WIND = 1.5, FLIGHT = 1, HIT = 18, NEAR = 50, FAR = 330

/** Power while holding for t seconds: climbs to full, then the rope slips back to zero and climbs again. */
export const power = t => (t % WIND) / WIND
/** Where the stone lands, in pixels from the catapult. */
export const reach = p => NEAR + p * (FAR - NEAR)

export class Catapult extends Scene {
  get hint() { return 'Hold to wind the arm, let go to fling · past full power the rope slips back · hit the tower · five throws' }

  build() {
    this.towers = Array.from({ length: THROWS }, () => 120 + Math.random() * (FAR - 140))
    this.p = PLAYERS.map(() => ({ hold: null, shots: [], fly: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  /** Side view across the half: the catapult on the left, distance to the right. */
  get x0() { return 30 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.fly || me.shots.length >= THROWS || me.hold) return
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
      me.shots.push({ hit, off })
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

  draw(ctx) {
    const ground = 150
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), k = Math.min(me.shots.length, THROWS - 1)
      const g0 = this.sp(10, ground, pl), g1 = this.sp(this.W - 10, ground, pl)
      seg(ctx, g0.x, g0.y, g1.x, g1.y, '#6B4A3A', 6)
      // Scale: FAR px of throw fits the half's width.
      const sx = d => this.x0 + (d / FAR) * (this.W - this.x0 - 30)
      const tw = this.sp(sx(this.towers[k]), ground + 40, pl)
      box(ctx, tw.x - 14, tw.y - 40, 28, 80, '#B9B3C9', { stroke: C.ink, line: 3, r: 4 })
      const base = this.sp(this.x0, ground + 14, pl)
      box(ctx, base.x - 16, base.y - 14, 32, 28, '#8A5A2B', { stroke: C.ink, line: 3, r: 4 })
      const p = me.hold ? power(this.time - me.hold.t0) : 0, arm = -0.3 - p * 1.4
      const tip = this.sp(this.x0 + Math.cos(arm) * 40, ground + 20 - Math.sin(arm) * 40, pl)
      seg(ctx, base.x, base.y, tip.x, tip.y, '#6B4A3A', 6)
      if (me.fly) {
        const f = Math.min(1, (this.time - me.fly.t0) / FLIGHT), d = sx(me.fly.d)
        const s = this.sp(this.x0 + (d - this.x0) * f, ground + 30 + Math.sin(f * Math.PI) * 140, pl)
        disc(ctx, s.x, s.y, 8, '#8A8FA0', 2.5)
      }
      if (me.hold) {
        const m = this.sp(this.W / 2, 280, pl)
        box(ctx, m.x - 80, m.y - 8, 160, 16, 'rgba(36,33,59,0.4)', { r: 8 })
        box(ctx, m.x - 80, m.y - 8, 160 * p, 16, p > 0.85 ? '#E0364F' : '#FFC93D', { r: 8 })
      }
      const t = this.sp(this.W / 2, 40, pl), hits = me.shots.filter(s => s.hit).length
      label(ctx, `Throw ${Math.min(THROWS, me.shots.length + 1)} of ${THROWS} · ${hits} hit${hits === 1 ? '' : 's'} · them ${this.p[1 - pl].shots.filter(s => s.hit).length}`, t.x, t.y, 15, { angle: a })
    }
  }
}
