// Zip Line: you race down four wires, each steeper or gentler than the last. Hold to brake, let go to fly. Reach the
// platform too fast and you crash into it, which costs a while; brake too early and you crawl. Same wires for both.
// First to the end.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, scenery, seg } from '../draw.js'

export const WIRES = 4, LONG = 900, SAFE = 130, BRAKE = 420, CRASH = 4, REST = 0.7, CREEP = 40

/** One step down a wire: gravity pulls with `steep`, the brake holds back, and you never quite stop. */
export const ride = (v, steep, braking, dt) => Math.max(CREEP, v + (braking ? steep - BRAKE : steep - v * 0.12) * dt)

export class ZipLine extends Scene {
  get hint() { return 'Hold to brake, let go to fly · reach the platform with the bar in the green · first down four wires' }

  build() {
    this.steep = Array.from({ length: WIRES }, () => 130 + Math.random() * 120)
    this.p = PLAYERS.map(() => ({ wire: 0, s: 0, v: CREEP, ids: new Set(), wait: 0, crashed: false }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => scenery(ctx, -this.field.x - 6, this.w - this.field.x + 6, -this.H, -58, 0))
  }

  touchDown(id, x, y, pl) { this.p[pl].ids.add(id) }
  touchUp(id, x, y, pl) { this.p[pl].ids.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time < me.wait) continue
      if (me.s >= LONG) Object.assign(me, { wire: me.wire + 1, s: 0, v: CREEP, crashed: false })
      me.v = ride(me.v, this.steep[me.wire], me.ids.size > 0, dt)
      me.s = Math.min(LONG, me.s + me.v * dt)
      if (me.s < LONG) continue
      me.crashed = me.v > SAFE
      me.wait = this.time + (me.crashed ? CRASH : REST)
      sfx(me.crashed ? 'boom' : 'pop')
      buzz(me.crashed ? 35 : 8)
      this.pop(me.crashed ? 'Crash!' : 'Landed!', { players: [pl], size: 32, color: me.crashed ? '#FFB3BB' : PLAYER_COLOR[pl], hold: 0.3 })
      if (me.crashed) continue
      if (me.wire === WIRES - 1) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), flip = me.wire % 2 ? -1 : 1
      // Steeper wires start higher; every other one runs back the other way.
      const steep = this.steep[me.wire], x = k => this.W / 2 + flip * (k - 0.5) * 290, y = k => 110 + (1 - k) * (90 + (steep - 130) * 1.1) + 14
      const p = this.sp(x(0), y(0), pl), q = this.sp(x(1), y(1), pl), k = me.s / LONG
      for (const [at, post] of [[0, '#B57A4A'], [1, '#E0A860']]) {
        const top = this.sp(x(at), y(at) + 12, pl), foot = this.sp(x(at), 62, pl)
        seg(ctx, top.x, top.y, foot.x, foot.y, C.ink, 17)
        seg(ctx, top.x, top.y, foot.x, foot.y, post, 10)
      }
      this.facing(ctx, x(0), y(0) + 12, pl, () => {
        // Leaves on the tall tree, and a mat with a flag at the far end.
        for (const [dx, dy, r] of [[-14, 2, 15], [14, 2, 15], [0, -10, 18]]) disc(ctx, dx, dy, r, '#57AE62', 3.5, false)
      })
      this.facing(ctx, x(1), y(1) - 44, pl, () => box(ctx, -34, 0, 68, 13, me.crashed ? C.red : C.yellow, { stroke: C.ink, line: 3.5, r: 5 }))
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, 7)
      seg(ctx, p.x, p.y, q.x, q.y, '#C9D2DE', 2.5)
      const w = this.sp(x(k), y(k), pl), b = this.sp(x(k), y(k) - 34, pl), braking = me.ids.size > 0 && this.live && this.time >= me.wait
      seg(ctx, w.x, w.y, b.x, b.y, C.ink, 4)
      disc(ctx, w.x, w.y, 8, braking ? C.red : '#C9D2DE', 3, false)
      blob(ctx, b.x, b.y, 19, PLAYER_COLOR[pl], { angle: a, mood: me.crashed ? 'sad' : me.v > SAFE * 2 ? 'wow' : 'happy' })
      this.facing(ctx, x(k), y(k) - 34, pl, () => {
        // A helmet, and lines of speed behind it.
        ctx.beginPath()
        ctx.arc(0, -4, 19, Math.PI * 1.06, -Math.PI * 0.06)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        if (me.v > SAFE) for (const v of [-6, 4, 14]) seg(ctx, -flip * 26, v, -flip * (26 + me.v * 0.08), v, 'rgba(255,255,255,0.75)', 4)
      })
      // The speed bar: green up to the fastest safe landing.
      this.local(ctx, pl, () => {
        box(ctx, 60, 42, 260, 14, '#E8B0B8', { stroke: C.ink, line: 3, r: 7 })
        box(ctx, 60, 42, (260 * SAFE) / 600, 14, '#7BD88F', { stroke: C.ink, line: 3, r: 7 })
        box(ctx, 60 + Math.min(250, (260 * me.v) / 600) - 4, 37, 10, 24, C.yellow, { stroke: C.ink, line: 3, r: 4 })
      })
      const t = this.sp(this.W / 2, 20, pl)
      label(ctx, `Wire ${me.wire + 1} of ${WIRES} · them ${this.p[1 - pl].wire + 1}`, t.x, t.y, 17, { angle: a })
    }
  }
}
