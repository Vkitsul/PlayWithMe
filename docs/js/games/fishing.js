// Gone Fishing: one pond for both. Slide to move along your pier, hold to lower the hook, let go to reel in.
// 45 seconds.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle, label } from '../draw.js'
import { THREE, View3D, blob, toon, outline } from '../three-kit.js'

const DURATION = 45, PIER = 84, DOWN = 250, UP = 460, HOOK_R = 9
const KINDS = {
  small: { points: 1, r: 13, v: 62, color: '#FF9A4A' },
  big: { points: 3, r: 20, v: 92, color: '#7C6BFF' },
  gold: { points: 6, r: 15, v: 150, color: '#FFD23D' },
  boot: { points: -2, r: 14, v: 40, color: '#8A6A4B' },
}
/** What swims in each row, from the middle outwards (the same on both sides). */
const ROWS = [['gold'], ['big', 'boot'], ['small', 'big'], ['small', 'boot', 'small']]

export class GoneFishing extends Scene {
  get hint() { return 'Hold to lower the hook · let go to reel in' }

  build() {
    this.timeLeft = DURATION
    this.score = [0, 0]
    this.scoreFx = [{ scale: 1 }, { scale: 1 }]
    this.rods = PLAYERS.map(() => ({ x: this.W / 2, want: this.W / 2, len: 0, id: null, fish: null }))
    this.gap = (this.H - PIER - 40) / (ROWS.length - 0.6)
    this.fish = []
    ROWS.forEach((kinds, row) => kinds.forEach((kind, i) => {
      const x = this.W * ((i + 0.5) / kinds.length), dir = (row + i) % 2 ? 1 : -1
      // Every fish has a twin on the other side of the pond; the golden one swims in the middle for both.
      for (const pl of row ? PLAYERS : [0]) this.fish.push({ kind, row, pl, x, dir, back: 0, phase: i * 2 + row, by: null, ...KINDS[kind] })
    }))
  }

  /** Scene point of a fish: `x` runs from its own side's left. */
  fishAt(f) { return this.sp(f.x, this.H - f.row * this.gap, f.pl) }
  tip(pl) { return this.sp(this.rods[pl].x, PIER - 14 + this.rods[pl].len, pl) }

  drawStatic(ctx) {
    ctx.fillStyle = '#3FA9D9'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let i = 0; i < 70; i++) {
      const x = (i * 71) % this.w, y = this.field.y + PIER + ((i * 131) % Math.max(1, this.field.h - 2 * PIER))
      seg(ctx, x, y, x + 12 + (i % 3) * 6, y, 'rgba(255,255,255,0.16)', 3)
    }
    // Water lilies.
    for (const [u, k] of [[0.12, 0.62], [0.9, 0.38], [0.8, 0.8], [0.2, 0.22]]) {
      const x = u * this.w, y = this.field.y + PIER + k * (this.field.h - 2 * PIER)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.arc(x, y, 17, 0.5, Math.PI * 2 - 0.2)
      ctx.closePath()
      ctx.fillStyle = 'rgba(76,168,96,0.75)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(36,33,59,0.45)'
      ctx.lineWidth = 2.5
      ctx.stroke()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, -20, -60, this.W + 40, PIER + 60 - 8, '#C98F56', { stroke: C.ink, line: 4 })
      for (let x = -10; x < this.W + 20; x += 34) seg(ctx, x, -60, x, PIER - 10, 'rgba(90,50,20,0.35)', 3)
      for (const x of [16, this.W - 16]) box(ctx, x - 8, PIER - 24, 16, 26, '#9C6A3B', { stroke: C.ink, line: 3, r: 5 })
    })
  }

  fish3(f) {
    const g = new THREE.Group(), r = f.r
    if (f.kind === 'boot') {
      const leg = outline(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 1.2, 14), toon(f.color)), [1.14, 1.06, 1.14])
      leg.rotation.x = Math.PI / 2
      leg.position.set(0, r * 0.5, -r * 0.2)
      const foot = outline(new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 16, 10), toon(f.color)), [1.1, 1.12, 1.1])
      foot.scale.set(1.5, 0.8, 0.9)
      foot.position.set(r * 0.5, r * 0.5, r * 0.5)
      g.add(leg, foot)
      g.traverse(o => { o.castShadow = o.isMesh })
      return g
    }
    const body = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 22, 14), toon(f.color)), [1.1, 1.1, 1.12])
    body.scale.set(1.25, 0.6, 0.8)
    const tail = outline(new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, r * 0.9, 3), toon(f.color)), [1.16, 1.12, 1.16])
    tail.scale.set(1, 1, 0.5)
    tail.rotation.set(Math.PI / 2, 0, -Math.PI / 2)
    tail.rotation.order = 'ZXY'
    tail.position.x = -r * 1.5
    g.add(body, tail)
    for (const k of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.27, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
      const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(r * 0.68, r * 0.36, k * r * 0.4)
      dot.position.set(r * 0.78, r * 0.52, k * r * 0.4)
      g.add(eye, dot)
    }
    g.tail = tail
    body.castShadow = true
    const wrap = new THREE.Group()
    wrap.add(g)
    g.position.y = r * 0.6
    wrap.tail = tail
    return wrap
  }

  build3D() {
    const v = new View3D(this)
    this.fish3s = this.fish.map(f => v.add(this.fish3(f)))
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 25, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.fish.forEach((f, i) => {
      const m = this.fish3s[i]
      m.visible = f.back <= t
      if (f.by !== null) {
        const p = this.tip(f.by)
        v.at(m, p, 16)
        m.rotation.y = -(f.by === 0 ? -Math.PI / 2 : Math.PI / 2) + Math.sin(t * 24) * 0.35
      } else {
        const p = this.fishAt(f)
        v.at(m, p, Math.sin(t * 2 + f.phase) * 2)
        const heading = (f.pl === 0 ? f.dir : -f.dir) > 0 ? 0 : Math.PI
        m.rotation.y = heading + Math.sin(t * 6 + f.phase) * 0.12
      }
      m.scale.setScalar(Math.min(1, Math.max(0.01, (t - f.back) / 0.3)))
      if (m.tail) m.tail.rotation.y = Math.sin(t * 11 + f.phase) * 0.5
    })
    for (const pl of PLAYERS) {
      const r = this.rods[pl], p = this.sp(r.x, 38, pl), q = this.tip(pl)
      v.at(this.blobs3[pl], p)
      this.blobs3[pl].look(q.x - p.x, q.y - p.y)
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const r = this.rods[pl], a = this.sp(r.x, PIER - 14, pl), b = this.tip(pl), h = this.sp(r.x, 52, pl)
      seg(ctx, h.x, h.y, a.x, a.y, C.ink, 8)
      seg(ctx, h.x, h.y, a.x, a.y, '#E2B873', 4)
      seg(ctx, a.x, a.y, b.x, b.y, 'rgba(255,255,255,0.9)', 2)
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(this.angle(pl))
      for (const [w, style] of [[8, C.ink], [4, '#F4F6FF']]) {
        ctx.beginPath()
        ctx.moveTo(0, -9)
        ctx.arc(-5, -2, 6, 0, Math.PI * 1.1)
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.strokeStyle = style
        ctx.stroke()
      }
      ctx.restore()
      const s = this.sp(44, 22, pl), k = this.sp(this.W - 40, 22, pl)
      label(ctx, String(this.score[pl]), k.x, k.y, 40, { fill: PLAYER_COLOR[pl], angle: this.angle(pl), scale: this.scoreFx[pl].scale })
      label(ctx, String(Math.max(0, Math.ceil(this.timeLeft))), s.x, s.y, 28, { angle: this.angle(pl), fill: this.timeLeft < 10 ? C.yellow : C.white })
    }
  }

  touchDown(id, x, y, pl) {
    const r = this.rods[pl]
    if (r.id !== null) return
    r.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const r = this.rods[pl]
    if (r.id === null) r.id = id
    if (r.id === id) r.want = Math.max(24, Math.min(this.W - 24, this.lp(x, y, pl).x))
  }

  touchUp(id, x, y, pl) { if (this.rods[pl].id === id) this.rods[pl].id = null }

  tick(dt) {
    this.timeLeft -= dt
    for (const f of this.fish) {
      if (f.by !== null || f.back > this.time) continue
      f.x += f.dir * f.v * dt
      if (f.x < -30) f.x = this.W + 30
      if (f.x > this.W + 30) f.x = -30
    }
    for (const pl of PLAYERS) {
      const r = this.rods[pl]
      // The pier is walked at a fixed pace, and slower with the line out.
      const step = (r.len > 6 ? 130 : 420) * dt
      r.x += Math.max(-step, Math.min(step, r.want - r.x))
      const max = 2 * (this.H - PIER) - 10
      if (r.id !== null && r.fish === null) r.len = Math.min(max, r.len + DOWN * dt)
      else r.len = Math.max(0, r.len - UP * dt)
      if (r.fish !== null) {
        if (r.len <= 0) this.land(pl)
        continue
      }
      if (r.len < 30) continue
      const tip = this.tip(pl)
      const i = this.fish.findIndex(f => f.by === null && f.back <= this.time && Math.hypot(this.fishAt(f).x - tip.x, (this.fishAt(f).y - tip.y) * 1.3) < f.r + HOOK_R)
      if (i < 0) continue
      this.fish[i].by = pl
      r.fish = i
      this.spark(tip.x, tip.y, 0.5, '#BFEBFF')
      sfx('splash')
    }
    if (this.timeLeft <= 0) this.finish(leader(this.score))
  }

  land(pl) {
    const r = this.rods[pl], f = this.fish[r.fish]
    r.fish = null
    f.by = null
    f.back = this.time + (f.kind === 'gold' ? 3 : 1.6)
    f.x = f.dir > 0 ? -30 : this.W + 30
    // Never below zero: a boot costs only what you have.
    this.score[pl] = Math.max(0, this.score[pl] + f.points)
    this.bump(this.scoreFx[pl])
    const p = this.sp(r.x, PIER - 10, pl)
    this.puff(p.x, p.y, '#BFEBFF', 12, 5)
    this.pop(f.points > 0 ? `+${f.points}` : 'A boot! -2', { players: [pl], at: { x: r.x, y: PIER + 50 }, size: 34, color: f.points > 0 ? C.yellow : C.red, hold: 0.3 })
    if (f.kind === 'gold') this.confetti(p.x, p.y, [C.yellow, C.white], 18)
    buzz(f.points > 0 ? 18 : 40)
  }
}
