// Water Gun Race: a duck target slides along the back of your stall. Hold your finger down to squirt; the jet hits
// where your finger was a moment ago, so lead the duck. While the jet is on the duck your balloon fills; first to
// burst it wins. Both ducks move the same way.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const LAG = 0.25, FILL = 0.12, DRAIN = 0.03, DUCK = 24

/** Where the duck is at time t: two slow waves, the same for both players. */
export const duckX = (m, W, t) => W / 2 + (W / 2 - 50) * (0.65 * Math.sin(t * m[0] + m[1]) + 0.35 * Math.sin(t * m[2] + m[3]))

export class WaterGunRace extends Scene {
  get hint() { return 'Hold to squirt, slide to aim · the water lands where you aimed a moment ago · keep it on the duck to fill your balloon' }

  build() {
    this.m = [0.8 + Math.random() * 0.4, Math.random() * 6, 1.7 + Math.random() * 0.6, Math.random() * 6]
    this.p = PLAYERS.map(() => ({ id: null, aim: [], fill: 0, on: false }))
  }

  drawStatic(ctx) { this.ground(ctx, 'carnival') }

  get line() { return this.H - 70 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
    me.aim = [{ x: this.lp(x, y, pl).x, t: this.time }]
    sfx('splash')
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) me.aim.push({ x: this.lp(x, y, pl).x, t: this.time })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) Object.assign(me, { id: null, aim: [] })
  }

  /** Where the jet lands now: the aim from LAG seconds ago. */
  jet(me) {
    if (me.id === null) return null
    const old = me.aim.filter(a => a.t <= this.time - LAG)
    return old.length ? old[old.length - 1].x : null
  }

  tick(dt) {
    const dx = duckX(this.m, this.W, this.time)
    for (const pl of PLAYERS) {
      const me = this.p[pl], j = this.jet(me)
      me.aim = me.aim.filter((a, i) => i === me.aim.length - 1 || a.t > this.time - 2 * LAG)
      me.on = j !== null && Math.abs(j - dx) < DUCK
      me.fill = Math.max(0, me.fill + (me.on ? FILL : -DRAIN) * dt)
      if (me.fill >= 1 && !this.over) {
        sfx('boom')
        buzz(30)
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    const dx = duckX(this.m, this.W, this.time)
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), j = this.jet(me)
      const r0 = this.sp(20, this.line - 30, pl), r1 = this.sp(this.W - 20, this.line - 30, pl)
      seg(ctx, r0.x, r0.y, r1.x, r1.y, '#8A5A2B', 6)
      const d = this.sp(dx, this.line, pl)
      disc(ctx, d.x, d.y, DUCK, '#FFC93D', 3)
      disc(ctx, d.x, d.y, 9, me.on ? '#3F7FE0' : '#E0364F', 2, false)
      const gun = this.sp(this.W / 2, 60, pl)
      box(ctx, gun.x - 16, gun.y - 16, 32, 32, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 8 })
      if (j !== null) {
        const hit = this.sp(j, this.line, pl)
        seg(ctx, gun.x, gun.y, hit.x, hit.y, 'rgba(120,200,255,0.85)', 6)
      }
      // The balloon grows over the gun as it fills.
      const bl = this.sp(this.W - 60, 110, pl)
      disc(ctx, bl.x, bl.y, 10 + me.fill * 34, PLAYER_COLOR[pl], 3)
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Balloon ${Math.floor(me.fill * 100)}% · them ${Math.floor(this.p[1 - pl].fill * 100)}%`, t.x, t.y, 16, { angle: a })
    }
  }
}
