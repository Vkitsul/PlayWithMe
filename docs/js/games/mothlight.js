// Moth Light: the moth flies after your lantern, but it is heavy and swings wide. Lead it to the white flowers, and keep it out of the webs,
// which hold it fast for a while. The same garden for both; first to twenty flowers.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const GOAL = 20, OPEN = 3, HOLD = 1.3
const PULL = 620, DRAG = 1.5

/** The webs, and the flowers in the order they open; none of them near a web or the flower before. */
export function garden(W, H, random = Math.random) {
  const any = () => ({ x: 36 + random() * (W - 72), y: 70 + random() * (H - 120) }), far = (p, l, d) => l.every(q => Math.hypot(p.x - q.x, p.y - q.y) > d), webs = [], flowers = []
  while (webs.length < 4) { const p = any(); if (far(p, [...webs, { x: W / 2, y: 120 }], 92)) webs.push(p) }
  while (flowers.length < GOAL + OPEN) { const p = any(); if (far(p, webs, 52) && far(p, flowers.slice(-OPEN), 70)) flowers.push(p) }
  return { webs, flowers }
}

export const fresh = W => ({ x: W / 2, y: 120, vx: 0, vy: 0, lamp: null, n: 0, gone: new Set(), held: 0, free: 0 })
/** The numbers of the flowers open now. */
export const open = (me, g) => g.flowers.map((_, i) => i).filter(i => !me.gone.has(i)).slice(0, OPEN)

/** Fly on for dt at time t: 'flower', 'web' or null. */
export function fly(me, g, t, dt) {
  if (t < me.held) return null
  const dx = me.lamp ? me.lamp.x - me.x : 0, dy = me.lamp ? me.lamp.y - me.y : 0, d = Math.hypot(dx, dy) || 1, pull = PULL * Math.min(1, d / 60)
  me.vx += ((dx / d) * pull - me.vx * DRAG) * dt
  me.vy += ((dy / d) * pull - me.vy * DRAG) * dt
  me.x += me.vx * dt
  me.y += me.vy * dt
  if (t > me.free && g.webs.some(w => Math.hypot(w.x - me.x, w.y - me.y) < 27)) {
    Object.assign(me, { vx: 0, vy: 0, held: t + HOLD, free: t + HOLD + 1 })
    return 'web'
  }
  const i = open(me, g).find(i => Math.hypot(g.flowers[i].x - me.x, g.flowers[i].y - me.y) < 27)
  if (i === undefined) return null
  me.gone.add(i)
  me.n++
  return 'flower'
}

export class MothLight extends Scene {
  get hint() { return 'Drag your lantern, the moth flies after it · visit the white flowers, stay out of the webs · first to twenty' }

  build() {
    this.g = garden(this.W, this.H)
    this.p = PLAYERS.map(() => fresh(this.W))
  }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }
  touchMove(id, x, y, pl) { if (this.live && !this.over) { const l = this.lp(x, y, pl); this.p[pl].lamp = { x: Math.max(16, Math.min(this.W - 16, l.x)), y: Math.max(48, Math.min(this.H - 16, l.y)) } } }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], got = fly(me, this.g, this.time, dt), s = this.sp(me.x, me.y, pl)
      if (!got) continue
      sfx(got === 'web' ? 'splat' : 'pop')
      buzz(got === 'web' ? 30 : 8)
      this.puff(s.x, s.y, got === 'web' ? '#C9CFE6' : C.yellow, 14, 7)
      if (me.n === GOAL) { sfx('cheer'); return this.finish(pl) }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], at = (x, y) => { const p = this.sp(x, y, pl); return [p.x, p.y] }, t = this.sp(this.W / 2, 22, pl)
      if (this.live || this.over) {
        for (const w of this.g.webs) {
          for (let k = 0; k < 4; k++) { const b = (k * Math.PI) / 4; seg(ctx, ...at(w.x - Math.cos(b) * 27, w.y - Math.sin(b) * 27), ...at(w.x + Math.cos(b) * 27, w.y + Math.sin(b) * 27), 'rgba(235,240,255,0.85)', 2) }
          for (const r of [10, 18, 26]) { circle(ctx, ...at(w.x, w.y), r); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(235,240,255,0.85)'; ctx.stroke() }
        }
        for (const i of open(me, this.g)) {
          const f = this.g.flowers[i]
          for (let k = 0; k < 5; k++) { const b = (k * Math.PI * 2) / 5 + i; disc(ctx, ...at(f.x + Math.cos(b) * 11, f.y + Math.sin(b) * 11), 8.5, C.white, 2.5, false) }
          disc(ctx, ...at(f.x, f.y), 7, C.yellow, 2.5, false)
        }
        if (me.lamp) {
          const l = this.sp(me.lamp.x, me.lamp.y, pl), glow = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, 62)
          glow.addColorStop(0, 'rgba(255,226,120,0.75)')
          glow.addColorStop(1, 'rgba(255,226,120,0)')
          ctx.fillStyle = glow
          ctx.fillRect(l.x - 62, l.y - 62, 124, 124)
          disc(ctx, l.x, l.y, 12, '#FFE27A', 4)
        }
      }
      // The moth: two wings on each side that beat, a furry body and feelers.
      const beat = this.time < me.held ? 0.5 : 0.75 + Math.sin(this.time * 24) * 0.25
      for (const s of [-1, 1]) for (const [dy, r] of [[7, 13], [-8, 10]]) disc(ctx, ...at(me.x + s * 15 * beat, me.y + dy), r * (0.6 + beat * 0.4), PLAYER_COLOR[pl], 3)
      for (const [w, col] of [[15, C.ink], [9, '#F3E4C4']]) seg(ctx, ...at(me.x, me.y - 9), ...at(me.x, me.y + 9), col, w)
      for (const s of [-1, 1]) { seg(ctx, ...at(me.x + s * 2, me.y + 14), ...at(me.x + s * 9, me.y + 24), C.ink, 2.5); disc(ctx, ...at(me.x + s * 3, me.y + 9), 1.8, C.ink, 0, false) }
      label(ctx, `${me.n} of ${GOAL} flowers · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: this.angle(pl), fill: C.white })
    }
  }
}
