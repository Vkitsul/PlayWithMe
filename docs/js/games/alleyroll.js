// Alley Roll: flick the ball up the alley; it hops off the ramp and lands as far as your flick was strong. Rings
// score 10 to 50 from the outside in, and the two little corner cups score 100. Nine balls each; the best total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const BALLS = 9, RINGS = [[12, 50], [26, 40], [42, 30], [60, 20], [80, 10]], CUP = 12, MINV = 300

/** Points for a ball landing (dx, dy) from the middle of the rings, or near a corner cup at (cx, cy) offsets. */
export function points(dx, dy, cups) {
  if (cups.some(([cx, cy]) => Math.hypot(dx - cx, dy - cy) < CUP)) return 100
  return RINGS.find(([r]) => Math.hypot(dx, dy) < r)?.[1] ?? 0
}

export class AlleyRoll extends Scene {
  get hint() { return 'Flick the ball up the alley · a stronger flick lands further · rings score 10 to 50, the corner cups 100 · nine balls' }

  build() {
    this.p = PLAYERS.map(() => ({ score: [], swipe: null, ball: null, glow: null }))
    this.mid = { x: this.W / 2, y: this.H - 90 }
    this.cups = [[-110, 60], [110, 60]]
  }

  drawStatic(ctx) { this.ground(ctx, 'arcade') }

  get ramp() { return this.H - 190 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.ball || me.score.length >= BALLS) return
    me.swipe = { id, x, y, t: this.time }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], s = me.swipe
    if (s?.id !== id) return
    me.swipe = null
    const a = this.lp(s.x, s.y, pl), b = this.lp(x, y, pl), dt = Math.max(0.04, this.time - s.t)
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt
    if (vy < MINV) return
    // Strength sets how far past the ramp it lands; the flick's slant sets the side.
    const land = { x: this.W / 2 + (vx / vy) * (this.ramp - 60), y: this.ramp + 20 + (vy - MINV) * 0.12 }
    const dx = land.x - this.mid.x, dy = land.y - this.mid.y
    me.ball = { t0: this.time, land, got: land.y > this.H + 10 ? 0 : points(dx, dy, this.cups) }
    sfx('roll')
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], b = me.ball
      if (!b || this.time - b.t0 < 1.3) continue
      me.score.push(b.got)
      me.glow = { ...b.land, got: b.got, t: this.time }
      if (b.got >= 50) { const p = this.sp(b.land.x, b.land.y, pl); this.confetti(p.x, p.y, [C.yellow, C.white, PLAYER_COLOR[pl]], b.got > 50 ? 30 : 16) }
      this.pop(b.got ? `+${b.got}` : 'Gutter', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
      sfx(b.got >= 50 ? 'cheer' : b.got ? 'pop' : 'thud')
      buzz(8)
      me.ball = null
    }
    if (!this.over && this.p.every(me => me.score.length >= BALLS && !me.ball)) {
      const [a, b] = this.p.map(me => me.score.reduce((s, v) => s + v, 0))
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), lit = me.glow && this.time - me.glow.t < 0.8 && Math.sin(this.time * 26) > 0 ? me.glow.got : -1
      const l0 = this.sp(this.W / 2 - 60, 40, pl), l1 = this.sp(this.W / 2 + 60, this.ramp, pl)
      box(ctx, Math.min(l0.x, l1.x), Math.min(l0.y, l1.y), 120, Math.abs(l1.y - l0.y), '#E9C79A', { stroke: C.ink, line: 3, r: 10 })
      // Boards and arrows on the alley, lamps along its sides.
      this.facing(ctx, this.W / 2, 40, pl, () => {
        const long = this.ramp - 40
        for (const x of [-36, -12, 12, 36]) seg(ctx, x, -6, x, -long + 10, 'rgba(138,82,48,0.35)', 2.5)
        for (let k = 1; k < 4; k++) { const y = -(long * k) / 4; seg(ctx, -9, y + 6, 0, y - 4, C.red, 5), seg(ctx, 9, y + 6, 0, y - 4, C.red, 5) }
        for (const side of [-1, 1]) for (let k = 0; k < 6; k++) disc(ctx, side * 68, -8 - (k * (long - 16)) / 5, 4.5, (Math.floor(this.time * 5) + k) % 3 ? '#8A93B8' : C.yellow, 2, false)
      })
      const r = this.sp(this.W / 2, this.ramp, pl)
      box(ctx, r.x - 60, r.y - 8, 120, 16, '#8A5A2B', { stroke: C.ink, line: 3, r: 6 })
      const m = this.sp(this.mid.x, this.mid.y, pl)
      for (const [i, [rad]] of [...RINGS].reverse().entries()) {
        // Rings stand up from the board: a shadow on the far side, light on the near rim, and the one that scored flashes.
        disc(ctx, m.x, m.y, rad, RINGS[4 - i][1] === lit ? C.white : ['#4FA0FF', '#FFE9C2', '#FFC93D', '#FFE9C2', '#E0364F'][i], 3, false)
        for (const [from, col] of [[Math.PI, 'rgba(36,33,59,0.28)'], [0, 'rgba(255,255,255,0.6)']]) { ctx.beginPath(); ctx.arc(m.x, m.y, rad - 4.5, from + a + 0.3, from + a + Math.PI - 0.3); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke() }
      }
      RINGS.forEach(([rad, n], i) => { if (!i) return; const q = this.sp(this.mid.x, this.mid.y - (rad + RINGS[i - 1][0]) / 2, pl); label(ctx, `${n}`, q.x, q.y, 11, { angle: a, plate: false }) })
      for (const [cx, cy] of this.cups) {
        const c = this.sp(this.mid.x + cx, this.mid.y + cy, pl)
        disc(ctx, c.x, c.y, CUP + 4 + (lit === 100 ? 4 : 0), lit === 100 ? C.white : C.yellow, 3, false)
        disc(ctx, c.x, c.y, CUP - 1, '#23305E', 2.5, false)
        const q = this.sp(this.mid.x + cx, this.mid.y + cy - 25, pl)
        label(ctx, '100', q.x, q.y, 12, { angle: a, fill: C.yellow, plate: false })
      }
      const b = me.ball
      if (b) {
        // Up the alley to the ramp, then a hop to where it lands.
        const k = Math.min(1, (this.time - b.t0) / 1.1), up = Math.min(1, k / 0.55), hop = Math.max(0, (k - 0.55) / 0.45)
        const lx = this.W / 2 + (b.land.x - this.W / 2) * hop, ly = 60 + (this.ramp - 60) * up + (b.land.y - this.ramp) * hop
        const high = Math.sin(hop * Math.PI), sink = b.got ? Math.max(0, (this.time - b.t0 - 1.1) / 0.2) : 0, p = this.sp(lx, ly + high * 16, pl), s = this.sp(lx, ly, pl)
        disc(ctx, s.x + 3 + high * 6, s.y + 4 + high * 5, 10 - high * 2, 'rgba(36,33,59,0.28)', 0, false)
        ctx.globalAlpha = 1 - Math.min(1, sink) * 0.7
        blob(ctx, p.x, p.y, (10 + high * 7) * (1 - Math.min(1, sink) * 0.6), PLAYER_COLOR[pl], { angle: a + up * 18 + hop * 5, mood: 'wow' })
        ctx.globalAlpha = 1
      } else if (me.score.length < BALLS) {
        const p = this.sp(this.W / 2, 60, pl)
        blob(ctx, p.x, p.y, 11, PLAYER_COLOR[pl], { angle: a })
      }
      const t = this.sp(this.W / 2, 20, pl), total = me.score.reduce((s, v) => s + v, 0)
      label(ctx, `Ball ${Math.min(BALLS, me.score.length + 1)} of ${BALLS} · ${total} · them ${this.p[1 - pl].score.reduce((s, v) => s + v, 0)}`, t.x, t.y, 15, { angle: a })
    }
  }
}
