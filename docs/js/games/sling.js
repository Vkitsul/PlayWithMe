// Sling Puck: pull your discs back into the elastic band and shoot them through the gap. First to clear their own half
// wins the round, or the emptier side when time is up; first to 2 rounds. Any number of fingers.

import { Scene, PLAYERS, other, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle, label } from '../draw.js'
import { View3D, puck, block, topSticker } from '../three-kit.js'
import { clampSpeed } from '../physics.js'

const WIN = 2, DISCS = 5, R = 17, GAP = 30, BAND = 88, POWER = 17, MAX = 1500, ROUND = 45, ROUNDS = 5

export class SlingPuck extends Scene {
  get hint() { return 'Pull your discs back and let go · clear your side' }

  build() {
    const f = this.field, gl = f.x + this.W / 2 - GAP, gr = f.x + this.W / 2 + GAP
    this.score = [0, 0]
    for (const [ax, ay, bx, by] of [[f.x, f.y, f.x + f.w, f.y], [f.x + f.w, f.y, f.x + f.w, f.y + f.h], [f.x + f.w, f.y + f.h, f.x, f.y + f.h], [f.x, f.y + f.h, f.x, f.y]]) this.world.seg(ax, ay, bx, by)
    for (const dy of [-8, 8]) {
      this.world.seg(f.x, this.midY + dy, gl, this.midY + dy)
      this.world.seg(gr, this.midY + dy, f.x + f.w, this.midY + dy)
    }
    for (const x of [gl, gr]) this.world.seg(x, this.midY - 8, x, this.midY + 8)
    this.discs = PLAYERS.flatMap(pl => Array.from({ length: DISCS }, (_, i) => Object.assign(this.world.body({ r: R, m: 1, e: 0.72, damping: 0.85 }), { home: pl, i })))
    this.grabs = new Map()
    this.bands = [0, 0]
    this.snap = [-9, -9]
    this.phase = 'wait'
    this.deal()
  }

  deal() {
    for (const d of this.discs) {
      const p = this.sp(this.W / 2 + (d.i - 2) * (R * 2 + 14), BAND + 34, d.home)
      Object.assign(d, { x: p.x, y: p.y, vx: 0, vy: 0, stuck: 0 })
    }
    this.grabs.clear()
    this.left = ROUND
  }

  begin() { this.phase = 'play' }

  get crowd() { return [[44, this.W]] }

  drawStatic(ctx) {
    const f = this.field
    this.ground(ctx, 'carnival')
    box(ctx, f.x - 9, f.y - 9, f.w + 18, f.h + 18, '#8A5230', { stroke: C.ink, line: 5, r: 24 })
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, 0, 0, this.W, this.H, '#EBC07E')
      for (let i = 0; i < 9; i++) seg(ctx, 12 + i * (this.W / 8.4), 6, 12 + i * (this.W / 8.4), this.H - 6, i % 2 ? 'rgba(150,90,30,0.12)' : 'rgba(255,255,255,0.2)', 5)
      box(ctx, 0, 0, this.W, BAND, PLAYER_COLOR[pl] + '40')
      circle(ctx, this.W / 2, this.H, 74)
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(140,80,30,0.3)'
      ctx.stroke()
    })
    box(ctx, f.x, f.y, f.w, f.h, null, { stroke: C.ink, line: 4, r: 8 })
  }

  build3D() {
    const v = new View3D(this), f = this.field
    const stick = topSticker('#FFC93D', '★')
    this.discs3 = this.discs.map(() => v.add(puck('#FFC93D', R, 15, stick)))
    for (const s of [-1, 1]) {
      const a = { x: f.x + this.W / 2 + s * GAP + s * 5, y: this.midY }, b = { x: f.x + this.W / 2 + s * (this.W / 2), y: this.midY }
      v.wall('#A8632F', a, b, 14, 26)
      v.at(v.add(puck('#FF8F3A', 11, 34)), a)
    }
    for (const pl of PLAYERS) for (const x of [8, this.W - 8]) v.at(v.add(puck(PLAYER_COLOR[pl], 10, 24)), this.sp(x, BAND, pl))
    this.band3 = PLAYERS.map(() => [0, 1].map(() => v.add(block('#E25555', 100, 7, 6))))
    return v
  }

  /** The lowest point a disc pulls `pl`'s band to, if any (local). */
  pulled(pl) {
    let best = null
    for (const d of this.discs) {
      const l = this.lp(d.x, d.y, pl)
      if (l.y - R < BAND - 3 && l.y < this.H && [...this.grabs.values()].includes(d) && (!best || l.y < best.y)) best = l
    }
    return best
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.discs.forEach((d, i) => {
      const held = [...this.grabs.values()].includes(d)
      v.at(this.discs3[i], { x: d.x, y: d.y }, held ? 3 : 0)
    })
    for (const pl of PLAYERS) {
      const p = this.pulled(pl), k = t - this.snap[pl], wob = k < 0.4 ? Math.sin(k * 60) * 14 * (1 - k / 0.4) : 0
      const mid = p ? { x: p.x, y: Math.min(BAND, p.y - R) } : { x: this.W / 2, y: BAND + wob }
      ;[8, this.W - 8].forEach((x, i) => {
        const a = this.sp(x, BAND, pl), b = this.sp(mid.x, mid.y, pl), m = this.band3[pl][i], len = Math.hypot(b.x - a.x, b.y - a.y)
        v.at(m, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 9)
        m.scale.set(len / 100, 1, 1)
        m.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x)
      })
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const n = this.count(pl), p = this.sp(34, this.H - 40, pl)
      label(ctx, String(n), p.x, p.y, 34, { angle: this.angle(pl), fill: n <= 1 ? C.yellow : C.white })
    }
    this.drawScore(ctx, this.score, this.H - 40, 20, this.W - 46)
    if (this.left < 15) this.drawClock(ctx, this.left, ROUND, this.W / 2, this.H - 54, 16)
  }

  count(pl) { return this.discs.filter(d => this.lp(d.x, d.y, pl).y < this.H).length }

  touchDown(id, x, y, pl) {
    if (this.phase !== 'play') return
    let best = null
    for (const d of this.discs) {
      if (this.lp(d.x, d.y, pl).y > this.H - 4 || [...this.grabs.values()].includes(d)) continue
      const k = Math.hypot(d.x - x, d.y - y)
      if (k < 42 && (!best || k < best.k)) best = { d, k }
    }
    if (!best) return
    this.grabs.set(id, best.d)
    Object.assign(best.d, { tx: x, ty: y, owner: pl, from: null })
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const d = this.grabs.get(id)
    if (!d) return this.touchDown(id, x, y, pl)
    const l = this.lp(x, y, pl), q = this.sp(Math.max(R, Math.min(this.W - R, l.x)), Math.max(R, Math.min(this.H - R - 12, l.y)), pl)
    d.tx = q.x
    d.ty = q.y
  }

  touchUp(id) {
    const d = this.grabs.get(id)
    if (!d) return
    this.grabs.delete(id)
    const pl = d.owner, l = this.lp(d.x, d.y, pl), pull = BAND - (l.y - R)
    if (pull < 8 || this.phase !== 'play') return
    // Straight out of the band, against the sideways pull since the disc met it.
    const dx = ((d.from ?? l.x) - l.x) * POWER * 1.1, dy = pull * POWER, s = this.sv(dx, dy, pl)
    d.vx = s.x
    d.vy = s.y
    clampSpeed(d, MAX)
    this.snap[pl] = this.time
    sfx('shoot')
    buzz(12)
  }

  tick(dt) {
    if (this.phase !== 'play') return
    for (const d of this.grabs.values()) {
      const l = this.lp(d.x, d.y, d.owner)
      if (l.y - R < BAND) d.from ??= l.x
      else d.from = null
      d.vx = (d.tx - d.x) * 20
      d.vy = (d.ty - d.y) * 20
      clampSpeed(d, 1400)
    }
    for (const d of this.discs) {
      if ([...this.grabs.values()].includes(d)) continue
      const l = this.lp(d.x, d.y, 0).y, slow = Math.hypot(d.vx, d.vy) < 30
      // The band gives way to a disc drifting in, and pushes it gently out again.
      for (const pl of PLAYERS) {
        const q = this.lp(d.x, d.y, pl)
        if (q.y - R < BAND - 2 && q.y < this.H) {
          const s = this.sv(0, 900 * dt, pl)
          if (this.sv(d.vx, d.vy, pl).y < 120) d.vy += s.y
        }
      }
      // Nothing may rest in the gap.
      if (Math.abs(l - this.H) < R + 8 && slow) {
        d.stuck += dt
        if (d.stuck > 0.4) d.vy += (l > this.H ? -1 : 1) * 160 * (Math.random() < 0.9 ? 1 : -1)
      } else d.stuck = 0
    }
    this.left -= dt
    const n = PLAYERS.map(pl => this.count(pl))
    if (!n[0] || !n[1]) this.round(n[0] ? 1 : 0)
    else if (this.left <= 0) this.round(n[0] === n[1] ? null : leader([n[1], n[0]]))
  }

  round(pl) {
    this.phase = 'show'
    this.played = (this.played ?? 0) + 1
    this.grabs.clear()
    if (pl === null) this.pop('Same on both sides!', { size: 30 })
    else {
      this.score[pl]++
      const p = this.sp(this.W / 2, this.H / 2, pl)
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 36)
      this.pop('Cleared!', { players: [pl], size: 52, color: C.yellow })
      this.pop('Too slow!', { players: [other(pl)], size: 36 })
      buzz(35)
      if (this.score[pl] >= WIN) return this.after(0.6, () => this.finish(pl))
    }
    this.after(1.6, () => {
      if (this.played >= ROUNDS) return this.finish(leader(this.score))
      this.deal()
      this.pop('Go!', { size: 48, color: C.yellow, hold: 0.2 })
      this.phase = 'play'
    })
  }
}
