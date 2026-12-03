// Cake Tower: layers slide over your cake; tap to drop them. What hangs over falls off, a miss knocks three layers
// down. The tallest cake after 40 seconds wins.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { THREE, View3D, Pieces, block, ball, toon, outline } from '../three-kit.js'
import * as rules from '../rules/cake.js'

const DURATION = 40, LAYER = 33, TOP_AT = 0.5, MIN_W = 15
const COLORS = ['#FF9EC2', '#FFF0C9', '#9C6A3B', '#8FE0C0', '#FFC93D', '#C9A6FF', '#FF8A73', '#9FD4FF']

export class CakeTower extends Scene {
  get hint() { return 'Tap to drop the layer · line them up!' }

  build() {
    this.timeLeft = DURATION
    this.baseW = this.W * 0.46
    this.towers = PLAYERS.map(() => ({ layers: [{ x: this.W / 2, w: this.baseW, color: COLORS[2] }], moving: null, combo: 0, scroll: 0, falling: [], best: 0, dir: 1 }))
    this.running = false
  }

  begin() {
    this.running = true
    for (const pl of PLAYERS) this.next(pl)
  }

  height(pl) { return this.towers[pl].layers.length - 1 }

  next(pl) {
    const tw = this.towers[pl], top = tw.layers[tw.layers.length - 1], n = tw.layers.length
    tw.dir = -tw.dir
    tw.moving = { x: tw.dir > 0 ? 0 : this.W, w: top.w, v: tw.dir * Math.min(330, 150 + n * 8), color: COLORS[n % COLORS.length], y: 0 }
  }

  /** Local height of layer `i`'s middle, before scrolling. */
  layerY(i) { return 70 + i * LAYER }

  drawStatic(ctx) {
    ctx.fillStyle = '#FFD3E2'
    ctx.fillRect(0, 0, this.w, this.h)
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      for (let i = 0; i < 12; i++) box(ctx, -20 + i * 40, -60, 20, this.H + 60, 'rgba(255,255,255,0.28)')
      // Bunting between the two bakeries.
      for (let i = 0; i < 12; i++) {
        const x = i * (this.W / 11)
        ctx.beginPath()
        ctx.moveTo(x - 13, this.H - 3)
        ctx.lineTo(x + 13, this.H - 3)
        ctx.lineTo(x, this.H - 27)
        ctx.closePath()
        ctx.fillStyle = [C.red, C.yellow, C.blue, '#8FE0A8'][i % 4]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
    })
    box(ctx, 0, this.midY - 3, this.w, 6, C.ink)
  }

  layer3(key) {
    const [color, w] = key.split('|'), width = +w
    const g = new THREE.Group(), cake = block(color, width, 30, LAYER - 7), cream = block('#FFFDF7', width + 5, 34, 9)
    cake.position.z = 3
    cream.position.z = -LAYER / 2 + 4.5
    g.add(cake, cream)
    // Icing dripping down the front.
    for (let x = -width / 2 + 8, i = 0; x < width / 2 - 4; x += 19, i++) {
      const drip = new THREE.Mesh(new THREE.CapsuleGeometry(3.6, 3 + (i % 3) * 3, 4, 10), toon('#FFFDF7'))
      drip.rotation.x = Math.PI / 2
      drip.position.set(x, 33, -LAYER / 2 + 10 + (i % 3) * 1.5)
      g.add(drip)
    }
    return g
  }

  build3D() {
    const v = new View3D(this)
    // Widths are rounded so cut layers can share models.
    this.pool3 = new Pieces(v, key => this.layer3(key))
    this.plates3 = PLAYERS.map(pl => v.add(block('#7CC4F0', this.baseW + 46, 40, 13)))
    this.cherries3 = PLAYERS.map(() => {
      const g = ball(C.red, 10), stem = outline(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 16, 6), toon('#37B26C')), [1.8, 1.05, 1.8])
      stem.rotation.x = -0.9
      stem.position.set(3, 14, -12)
      g.add(stem)
      return v.add(g)
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.pool3.begin()
    for (const pl of PLAYERS) {
      const tw = this.towers[pl], turn = this.angle(pl)
      const want = Math.max(0, this.layerY(tw.layers.length) - this.H * TOP_AT)
      tw.scroll += (want - tw.scroll) * 0.12
      const put = (l, y, tilt = 0, lift = 0) => {
        if (y < -70 || l.w < 2) return
        const m = this.pool3.put(`${l.color}|${Math.max(4, Math.round(l.w / 3) * 3)}`, this.sp(l.x, y, pl), lift)
        m.rotation.y = turn + tilt
      }
      tw.layers.forEach((l, i) => {
        const k = t - (l.at ?? -9), squash = k < 0.4 ? Math.exp(-9 * k) * Math.cos(26 * k) : 0
        put(l, this.layerY(i) - tw.scroll + squash * 4, 0, 0)
      })
      if (tw.moving && !this.over) put(tw.moving, this.layerY(tw.layers.length) - tw.scroll + 14, Math.sin(t * 3) * 0.02, 10)
      tw.falling = tw.falling.filter(f => t - f.t0 < 1)
      for (const f of tw.falling) {
        const k = t - f.t0
        put({ ...f, x: f.x + f.vx * k }, f.y - tw.scroll - 520 * k * k + 60 * k, f.spin * k, 24)
      }
      v.at(this.plates3[pl], this.sp(this.W / 2, 46 - tw.scroll, pl))
      this.plates3[pl].visible = 46 - tw.scroll > -50
      const top = tw.layers[tw.layers.length - 1]
      v.at(this.cherries3[pl], this.sp(top.x, this.layerY(tw.layers.length - 1) + LAYER / 2 + 8 - tw.scroll, pl), 8)
      this.cherries3[pl].visible = this.over || tw.layers.length > 1
      this.cherries3[pl].rotation.y = turn
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const a = this.sp(this.W - 34, 18, pl), b = this.sp(62, 22, pl), angle = this.angle(pl)
      label(ctx, String(this.height(pl)), a.x, a.y, 42, { fill: PLAYER_COLOR[pl], angle })
      label(ctx, String(Math.max(0, Math.ceil(this.timeLeft))), b.x, b.y, 28, { angle, fill: this.timeLeft < 10 ? C.yellow : C.white })
    }
  }

  touchDown(id, x, y, pl) {
    const tw = this.towers[pl]
    if (!this.running || !tw.moving) return
    const top = tw.layers[tw.layers.length - 1], m = tw.moving, i = tw.layers.length
    const res = rules.drop(top, m, tw.combo >= 2 ? 8 : 0)
    const fall = (x, w, side) => tw.falling.push({ x, w, color: m.color, y: this.layerY(i), vx: side * 60, spin: -side * 3, t0: this.time })
    tw.moving = null
    if (!res || res.w < MIN_W) {
      fall(m.x, m.w, Math.sign(m.x - top.x) || 1)
      // Three layers go down with it, and the cake continues from what is left.
      for (let k = 0; k < 3 && tw.layers.length > 1; k++) {
        const l = tw.layers.pop()
        tw.falling.push({ ...l, y: this.layerY(tw.layers.length), vx: (k % 2 ? -1 : 1) * 50, spin: k % 2 ? 2 : -2, t0: this.time })
      }
      tw.combo = 0
      this.pop('Oops!', { players: [pl], size: 40, color: C.red, hold: 0.3 })
      this.shake(6)
      buzz(40)
      this.after(0.7, () => this.over || this.next(pl))
      return
    }
    tw.combo = res.perfect ? tw.combo + 1 : 0
    tw.layers.push({ x: res.x, w: Math.min(this.baseW, res.w), color: m.color, at: this.time })
    const p = this.sp(res.x, this.layerY(i) - tw.scroll, pl)
    if (res.perfect) {
      this.spark(p.x, p.y, 0.9, C.yellow)
      sfx('cheer')
      this.pop(tw.combo > 1 ? `Perfect ×${tw.combo}!` : 'Perfect!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.8 }, size: 30, color: C.yellow, hold: 0.2 })
    } else {
      fall(res.cut.x, res.cut.w, Math.sign(res.cut.x - res.x))
      this.puff(p.x, p.y, '#FFFDF7', 8, 4)
    }
    buzz(14)
    this.next(pl)
  }

  tick(dt) {
    if (!this.running) return
    this.timeLeft -= dt
    for (const tw of this.towers) {
      const m = tw.moving
      if (!m) continue
      m.x += m.v * dt
      if (m.x > this.W && m.v > 0 || m.x < 0 && m.v < 0) m.v = -m.v
    }
    if (this.timeLeft > 0) return
    this.running = false
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.H / 2, pl)
      if (leader([this.height(0), this.height(1)]) === pl) this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 40)
    }
    this.finish(leader([this.height(0), this.height(1)]))
  }
}
