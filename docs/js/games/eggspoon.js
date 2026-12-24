// Egg & Spoon: drag your finger up your side to walk. Walk too fast or wave sideways and the egg wobbles; let it
// wobble too far and it falls, and you lose a little ground while you pick it up. First to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, runner, seg } from '../draw.js'

export const GOAL = 2600
const CALM = 620, SPRING = 10, DAMP = 1.6, PICKUP = 1.2

/** One step of the wobble: `w` the tilt (falls past 1), `v` its speed. Returns the new [w, v]. */
export function wobble(w, v, dt) {
  v += (-SPRING * w - DAMP * v) * dt
  return [w + v * dt, v]
}

export class EggSpoon extends Scene {
  get hint() { return 'Drag up your side to walk · steady pace, or the egg falls' }

  build() {
    this.p = PLAYERS.map(() => ({ dist: 0, w: 0, v: 0, down: -9, last: null }))
    this.fingers = new Map()
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) { this.fingers.set(id, { pl, x, y, t: this.time }) }
  touchUp(id) { this.fingers.delete(id) }

  touchMove(id, x, y) {
    const f = this.fingers.get(id)
    if (!f || !this.live || this.over) return
    const me = this.p[f.pl], a = this.lp(f.x, f.y, f.pl), b = this.lp(x, y, f.pl), dt = Math.max(1 / 120, this.time - f.t)
    Object.assign(f, { x, y, t: this.time })
    if (this.time - me.down < PICKUP) return
    const dx = b.x - a.x, dy = b.y - a.y, speed = Math.hypot(dx, dy) / dt
    if (dy > 0) me.dist += dy
    // Sideways waves and rushing both push the egg off balance.
    me.v += dx * 0.012 + (speed > CALM ? (speed - CALM) * 0.0009 * (me.w >= 0 ? 1 : -1) : 0)
    if (me.dist >= GOAL) {
      me.dist = GOAL
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[f.pl], C.white, C.yellow], 30)
      this.finish(f.pl)
    }
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time - me.down < PICKUP) continue
      ;[me.w, me.v] = wobble(me.w, me.v, dt)
      if (Math.abs(me.w) > 1) {
        me.down = this.time
        me.w = me.v = 0
        me.dist = Math.max(0, me.dist - 260)
        sfx('splat')
        buzz(40)
        this.pop('Splat!', { players: [pl], size: 34, color: '#FFE48A', hold: 0.3, at: { x: this.W / 2, y: this.H * 0.7 } })
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), since = this.time - me.down, down = since < PICKUP
      // A mown track with tufts and flowers that go by beside it.
      const m0 = this.sp(this.W / 2 - 92, 0, pl), m1 = this.sp(this.W / 2 + 92, this.H, pl)
      ctx.fillStyle = 'rgba(214,240,150,0.45)'
      ctx.fillRect(Math.min(m0.x, m1.x), Math.min(m0.y, m1.y), 184, this.H)
      for (let k = 0; k < 9; k++) {
        const y = ((k * 62 - me.dist) % 558 + 558) % 558 + 10
        if (y < this.H) this.facing(ctx, k % 2 ? 58 + (k % 3) * 9 : this.W - 58 - (k % 3) * 9, y, pl, () => {
          for (const x of [-7, 0, 7]) seg(ctx, x * 0.4, 4, x, -8 + Math.abs(x) * 0.5, '#3F9A4E', 4)
          if (k % 3) { for (let j = 0; j < 5; j++) disc(ctx, Math.cos(j * 1.257) * 5, -12 + Math.sin(j * 1.257) * 5, 4, k % 3 === 1 ? '#FF9EC4' : C.white, 0, false); disc(ctx, 0, -12, 3.5, C.yellow, 0, false) }
        })
      }
      // The lane scrolls under the walker.
      for (let k = -1; k < 8; k++) {
        const p = this.sp(this.W / 2, ((k * 70 - me.dist) % 560 + 560) % 560 + 40, pl)
        const y = ((k * 70 - me.dist) % 560 + 560) % 560 + 40
        if (y > this.H - 12) continue
        box(ctx, p.x - 70, p.y - 3, 140, 6, 'rgba(255,255,255,0.45)', { r: 3 })
        for (const e of [-1, 1]) disc(ctx, p.x + e * 84, p.y, 7, k % 2 ? C.red : C.white, 3, false)
      }
      const body = this.sp(this.W / 2, 110, pl)
      runner(ctx, body.x, body.y, 28, PLAYER_COLOR[pl], { angle: a, stride: me.dist * 0.05, look: this.sp(this.W / 2, 200, pl), mood: down ? 'sad' : Math.abs(me.w) > 0.6 ? 'wow' : 'happy' })
      // The spoon held out toward the middle, with the egg tipping on it.
      const s = this.sp(this.W / 2, 170, pl)
      ctx.save()
      ctx.translate(s.x, s.y)
      ctx.rotate(a + me.w * 0.6)
      box(ctx, -4, 0, 8, 40, '#C9CBD9', { stroke: C.ink, line: 2, r: 4 })
      ctx.beginPath()
      ctx.ellipse(0, -4, 26, 12, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#E3E5EF'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      if (!down) {
        ctx.beginPath()
        ctx.ellipse(me.w * 14, -18, 14, 18, me.w * 0.6, 0, Math.PI * 2)
        ctx.fillStyle = '#FFFDF2'
        ctx.fill()
        ctx.stroke()
        for (const e of [-1, 1]) disc(ctx, me.w * 14 + e * 5, -19, 2.4, C.ink, 0, false)
      }
      ctx.restore()
      // A dropped egg lies broken in front.
      if (down && since < 0.3) this.facing(ctx, this.W / 2 + 34 * (since / 0.3), 188 - 10 * (since / 0.3) + Math.sin((since / 0.3) * Math.PI) * 26, pl, () => { ctx.rotate(since * 14); ctx.beginPath(); ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2); ctx.fillStyle = '#FFFDF2'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke() })
      else if (down) this.facing(ctx, this.W / 2 + 34, 178, pl, () => { for (const [x, y, r] of [[0, 0, 15], [13, 5, 10], [-12, 5, 10]]) disc(ctx, x, y, r + 3, C.ink, 0, false); for (const [x, y, r] of [[0, 0, 15], [13, 5, 10], [-12, 5, 10]]) disc(ctx, x, y, r, C.white, 0, false); disc(ctx, 0, 0, 8, C.yellow, 2.5, false) })
      const bar = this.sp(22, 60, pl), len = this.H - 100
      const top = this.sp(22, 60 + len, pl)
      box(ctx, bar.x - 7, Math.min(bar.y, top.y), 14, len, 'rgba(255,255,255,0.3)', { stroke: C.ink, line: 2, r: 7 })
      const me2 = this.sp(22, 60 + (len * me.dist) / GOAL, pl), them = this.sp(22, 60 + (len * this.p[1 - pl].dist) / GOAL, pl)
      blob(ctx, them.x, them.y, 9, PLAYER_COLOR[1 - pl], { angle: a })
      blob(ctx, me2.x, me2.y, 11, PLAYER_COLOR[pl], { angle: a })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, down ? 'Picking it up…' : 'Steady…', t.x, t.y, 17, { angle: a, alpha: 0.85 })
    }
  }
}
