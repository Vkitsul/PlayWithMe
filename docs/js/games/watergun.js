// Water Gun Race: a duck target slides along the back of your stall. Hold your finger down to squirt; the jet hits
// where your finger was a moment ago, so lead the duck. While the jet is on the duck your balloon fills; first to
// burst it wins. Both ducks move the same way.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, duck, label, seg } from '../draw.js'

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

  /** The jet at a share u of its way: that water left the gun u * LAG ago, so a quick finger whips it. */
  water(me, u) {
    const a = me.aim.findLast(a => a.t <= this.time - u * LAG) ?? me.aim[0]
    return { x: this.W / 2 + (a.x - this.W / 2) * u, y: 60 + (this.line - 60) * u }
  }

  tick(dt) {
    const dx = duckX(this.m, this.W, this.time)
    for (const pl of PLAYERS) {
      const me = this.p[pl], j = this.jet(me)
      // Keep the last aim that has landed: dropping it would cut off the jet of a finger that rested and then moved.
      me.aim.splice(0, Math.max(0, me.aim.findLastIndex(a => a.t <= this.time - LAG)))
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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), j = this.jet(me), v = (duckX(this.m, this.W, this.time + 0.05) - dx) / 0.05
      const r0 = this.sp(20, this.line - 30, pl), r1 = this.sp(this.W - 20, this.line - 30, pl)
      seg(ctx, r0.x, r0.y, r1.x, r1.y, '#8A5A2B', 6)
      this.facing(ctx, dx, this.line, pl, () => {
        // A tin duck on a stick; the bullseye on its chest lights up when it is hit.
        ctx.translate(me.on ? Math.sin(this.time * 60) * 2.5 : 0, 0)
        ctx.rotate(Math.max(-0.3, Math.min(0.3, v * 0.0018)) - (me.on ? 0.14 : 0))
        seg(ctx, 0, 14, 0, 32, C.ink, 7)
        ctx.scale(v > 0 ? -1.15 : 1.15, 1.15)
        duck(ctx, C.yellow, { mood: me.on ? 'wow' : 'happy' })
        disc(ctx, -5, 9, 9, me.on ? '#3F7FE0' : '#E0364F', 2, false)
        disc(ctx, -5, 9, 4, C.white, 0, false)
      })
      // Two rows of painted waves slide in front of the duck.
      this.facing(ctx, 0, this.line - 30, pl, () => [['#2F8FC0', 0, 0.8], ['#4FB4E8', 9, -1]].forEach(([col, y, way]) => {
        ctx.beginPath()
        ctx.moveTo(16, y + 16)
        for (let x = 16; x <= this.W - 16; x += 6) ctx.lineTo(x, y - 6 + Math.abs(Math.sin(x * 0.075 + this.time * way)) * 9)
        ctx.lineTo(this.W - 16, y + 16)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = col
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }))
      if (j !== null) {
        const hit = this.sp(j, this.line, pl)
        for (const [w, col] of [[12, C.ink], [7.5, '#6FC4FF'], [2.5, C.white]]) { ctx.beginPath(); for (let k = 0; k <= 12; k++) { const q = this.water(me, k / 12), p = this.sp(q.x, q.y, pl); ctx.lineTo(p.x, p.y) } ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
        for (let k = 0; k < 6; k++) { const u = (this.time * 3 + k / 6) % 1, t = k * 1.047; disc(ctx, hit.x + Math.cos(t) * u * 26, hit.y + Math.sin(t) * u * 26, 5 * (1 - u) + 1.5, '#BFE6FF', 2, false) }
      }
      this.facing(ctx, this.W / 2, 60, pl, () => {
        // The gun turns to where it squirts, on a fixed stand.
        box(ctx, -24, 8, 48, 16, '#8A93B8', { stroke: C.ink, line: 3.5, r: 7 })
        ctx.rotate(j === null ? 0 : Math.atan2(me.aim.at(-1).x - this.W / 2, this.line - 60))
        box(ctx, -5, -36, 10, 24, '#DCE3EA', { stroke: C.ink, line: 3, r: 4 })
        box(ctx, -15, -18, 30, 34, PLAYER_COLOR[pl], { stroke: C.ink, line: 3.5, r: 10 })
        disc(ctx, 0, 0, 8, '#BFE6FF', 3, false)
      })
      // The balloon grows over the gun as it fills.
      this.facing(ctx, this.W - 60, 110, pl, () => {
        const r = 11 + me.fill * 34
        ctx.rotate(Math.sin(this.time * 2 + pl) * 0.08)
        if (me.on) ctx.scale(1 + Math.sin(this.time * 30) * 0.03, 1 - Math.sin(this.time * 30) * 0.03)
        seg(ctx, 0, r, 0, r + 14, C.ink, 5)
        blob(ctx, 0, 0, r, PLAYER_COLOR[pl], { mood: me.fill > 0.75 ? 'wow' : 'happy' })
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Balloon ${Math.floor(me.fill * 100)}% · them ${Math.floor(this.p[1 - pl].fill * 100)}%`, t.x, t.y, 16, { angle: a })
    }
  }
}
