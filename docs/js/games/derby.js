// Derby Race: roll balls up your side into the holes. The near holes move your horse 1, the middle ones 2, the far
// little one 3. Flick gently: a ball that rolls past every hole is wasted. First horse to the finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const FINISH = 15, BALL = 11
const FRICTION = 2.2, SLOW = 60, CATCH = 260

/** Holes in the player's own coordinates: value, x as a share of the width, y as a share of the half height. */
export const HOLES = [
  { v: 1, x: 0.25, y: 0.42, r: 30 }, { v: 1, x: 0.75, y: 0.42, r: 30 },
  { v: 2, x: 0.35, y: 0.62, r: 24 }, { v: 2, x: 0.65, y: 0.62, r: 24 }, { v: 3, x: 0.5, y: 0.8, r: 19 },
]

/** The hole a slow ball at (x, y) drops into, if any; W and H are the side's size. */
export const holeAt = (x, y, W, H) => HOLES.find(h => Math.hypot(h.x * W - x, h.y * H - y) < h.r - BALL * 0.3) ?? null

export class DerbyRace extends Scene {
  get hint() { return 'Flick a ball up into the holes · near 1, middle 2, far 3 · first horse home wins' }

  build() {
    this.horse = [0, 0]
    this.ball = [null, null]
    this.swipe = new Map()
  }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    for (const pl of PLAYERS) {
      const a = this.sp(this.W / 2, this.H * 0.6, pl)
      box(ctx, a.x - this.W / 2 + 14, a.y - this.H * 0.5, this.W - 28, this.H * 0.82, '#2E6B4F', { stroke: C.ink, line: 4, r: 18 })
      for (const h of HOLES) {
        const p = this.sp(h.x * this.W, h.y * this.H, pl)
        // A ring in the colour of its value round a deep hole.
        disc(ctx, p.x, p.y, h.r + 6, ['#8EE6A5', '#FFD34D', '#FF8A7A'][h.v - 1], 3)
        disc(ctx, p.x, p.y, h.r - 1, '#12241C', 3, false)
        label(ctx, String(h.v), p.x, p.y, h.r * 0.8, { angle: this.angle(pl), fill: 'rgba(255,255,255,0.55)', outline: null })
      }
    }
  }

  touchDown(id, x, y, pl) { this.swipe.set(id, { pl, x, y, t: this.time }) }

  touchUp(id, x, y) {
    const s = this.swipe.get(id)
    this.swipe.delete(id)
    if (!s || !this.live || this.over || this.ball[s.pl]) return
    const a = this.lp(s.x, s.y, s.pl), b = this.lp(x, y, s.pl), dt = Math.max(0.05, this.time - s.t)
    const vy = (b.y - a.y) / dt, vx = (b.x - a.x) / dt
    if (vy < 80) return
    const k = Math.min(1, 1500 / Math.hypot(vx, vy))
    this.ball[s.pl] = { x: this.W / 2, y: 50, vx: vx * k, vy: vy * k }
    sfx('roll')
    buzz(6)
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const b = this.ball[pl]
      if (!b) continue
      b.x += b.vx * dt
      b.y += b.vy * dt
      // The board dips towards every hole, so a ball that brushes one is drawn round it.
      for (const h of HOLES) {
        const dx = h.x * this.W - b.x, dy = h.y * this.H - b.y, d = Math.hypot(dx, dy)
        if (d < h.r + 14 && d > 1) (b.vx += (dx / d) * 620 * dt), (b.vy += (dy / d) * 620 * dt)
      }
      const f = Math.exp(-FRICTION * dt)
      b.vx *= f
      b.vy *= f
      if (b.x < 26 || b.x > this.W - 26) (b.x = Math.max(26, Math.min(this.W - 26, b.x))), (b.vx *= -0.8), sfx('tick')
      const speed = Math.hypot(b.vx, b.vy), hole = speed < CATCH ? holeAt(b.x, b.y, this.W, this.H) : null
      if (hole) {
        const hx = hole.x * this.W, hy = hole.y * this.H
        ;(this.sunk ??= [])[pl] = { at: this.time, x: hx, y: hy, a: Math.atan2(b.y - hy, b.x - hx), far: Math.hypot(b.x - hx, b.y - hy) }
        this.ball[pl] = null
        this.horse[pl] = Math.min(FINISH, this.horse[pl] + hole.v)
        sfx(hole.v === 3 ? 'big' : 'pop')
        buzz(10)
        if (this.horse[pl] >= FINISH && !this.over) {
          sfx('cheer')
          this.finish(pl)
        }
      } else if (speed < SLOW || b.y > this.H * 0.98) {
        this.ball[pl] = null
        sfx('thud')
      }
    }
  }

  /** A horse at a gallop facing right, with the mascot riding it; `t` runs its legs. */
  steed(ctx, color, coat, t) {
    const leg = (x, ph) => { const s = Math.sin(t + ph) * 8; for (const [w, c] of [[8, C.ink], [4, coat]]) { ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x + s * 0.4, 11); ctx.lineTo(x + s, 18 - Math.max(0, Math.cos(t + ph)) * 5); ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.stroke() } }
    ctx.translate(0, -Math.abs(Math.sin(t)) * 3)
    for (const [w, c] of [[9, C.ink], [4.5, '#4B3428']]) { ctx.beginPath(); ctx.moveTo(-17, -2); ctx.quadraticCurveTo(-28, -2 + Math.sin(t) * 4, -31, 8 + Math.sin(t) * 4); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke() }
    leg(-11, 0); leg(-6, 2.6); leg(9, 1.4); leg(14, 4)
    box(ctx, -18, -8, 37, 17, coat, { stroke: C.ink, line: 3, r: 8 })
    for (const [w, c] of [[16, C.ink], [10, coat]]) { seg(ctx, 15, -3, 23, -17, c, w); seg(ctx, 23, -18, 31, -14, c, w * 0.85) }
    seg(ctx, 12, -11, 18, -22, '#4B3428', 5)
    disc(ctx, 25, -19, 1.8, C.ink, 0, false)
    blob(ctx, -1, -17, 10, color, {})
  }

  draw(ctx) {
    // The horses race along the middle of the table, catching up with their score at a gallop.
    this.at ??= [0, 0]
    box(ctx, 16, this.midY - 30, this.w - 32, 60, '#C99B62', { stroke: C.ink, line: 4, r: 14 })
    seg(ctx, 24, this.midY, this.w - 24, this.midY, 'rgba(255,255,255,0.6)', 3)
    for (let y = -26; y < 26; y += 8) for (const k of [0, 1]) box(ctx, this.w - 52 + k * 8, this.midY + y, 8, 8, (y / 8 + k) & 1 ? C.ink : C.white, {})
    for (const pl of [1, 0]) {
      const to = this.horse[pl] / FINISH, gap = to - this.at[pl]
      this.at[pl] += gap * 0.06
      ctx.save()
      ctx.translate(48 + (this.w - 100) * this.at[pl], this.midY + (pl ? -12 : 15))
      ctx.scale(0.82, 0.82)
      this.steed(ctx, PLAYER_COLOR[pl], pl ? '#E8C79A' : '#B5764A', gap > 0.004 ? this.time * 17 : 0.6)
      ctx.restore()
    }
    for (const pl of PLAYERS) {
      const b = this.ball[pl], sunk = this.sunk?.[pl]
      if (sunk && this.time - sunk.at < 0.35) {
        const k = (this.time - sunk.at) / 0.35, r = sunk.far * (1 - k), p = this.sp(sunk.x + Math.cos(sunk.a + k * 9) * r, sunk.y + Math.sin(sunk.a + k * 9) * r, pl)
        disc(ctx, p.x, p.y, BALL * (1 - k * 0.7), '#FFFDF7', 3, false)
      }
      if (!b && this.over) continue
      const p = b ? this.sp(b.x, b.y, pl) : this.sp(this.W / 2, 50, pl)
      disc(ctx, p.x, p.y, BALL, '#FFFDF7', 3)
      ctx.beginPath()
      ctx.arc(p.x, p.y, BALL * 0.55, (b?.y ?? 0) * 0.09, (b?.y ?? 0) * 0.09 + 1.5)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
    }
  }
}
