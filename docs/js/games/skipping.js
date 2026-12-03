// Jump Rope: a rope turns around the middle. Jump over the low one, duck under the high one. It speeds up and
// sometimes turns back. Three hearts each.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, puck, outline, toon } from '../three-kit.js'

const HEARTS = 3, JUMP = 0.56, LOW = 0.3, MAX = 4.7

export class JumpRope extends Scene {
  get hint() { return 'Jump over the low rope · duck under the high bar' }

  build() {
    this.hearts = [HEARTS, HEARTS]
    this.spot = this.H * 0.5
    this.p = PLAYERS.map(() => ({ jump: -9, ducks: new Set(), hurt: -9, duck: 0 }))
    this.a = 0
    this.dir = Math.random() < 0.5 ? 1 : -1
    this.speed = 0
    this.pace = 1.5
    this.high = false
    this.lift = 0
    this.turns = 0
    this.turning = 0
    this.running = false
  }

  begin() { this.running = true }

  get crowd() { return [[44, this.W]] }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const c = { x: this.w / 2, y: this.midY }, R = this.spot + 46
    for (const [r, fill] of [[R + 5, C.ink], [R, '#F6D79A'], [R - 16, '#FBE7BE']]) {
      ctx.beginPath()
      ctx.ellipse(c.x, c.y, Math.min(r, this.w), r, 0, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.setLineDash([14, 12])
    circle(ctx, c.x, c.y, this.spot)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(160,100,30,0.35)'
    ctx.stroke()
    ctx.setLineDash([])
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, this.H - this.spot, pl)
      circle(ctx, p.x, p.y, 36)
      ctx.fillStyle = PLAYER_COLOR[pl] + '55'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
    }
  }

  build3D() {
    const v = new View3D(this)
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 28, this.angle(pl))))
    const post = puck('#A86BF0', 24, 34)
    v.at(v.add(post), { x: this.w / 2, y: this.midY })
    this.star3 = outline(new THREE.Mesh(new THREE.SphereGeometry(13, 18, 12), toon('#FFC93D')), [1.14, 1.14, 1.14])
    v.at(v.add(this.star3), { x: this.w / 2, y: this.midY }, 40)
    // Beads along each arm: a striped rope when low, a thick red bar when high.
    this.arms3 = [0, 1].map(() => Array.from({ length: 22 }, (_, i) => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), toon(i % 2 ? '#FFFDF7' : '#3FC3E8')), [1.22, 1.22, 1.22])
      m.castShadow = true
      return v.add(m)
    }))
    this.tint = ['#FFFDF7', '#3FC3E8', '#FF5A6B', '#FFC93D'].map(c => new THREE.Color(c))
    return v
  }

  height(p) {
    const k = (this.time - p.jump) / JUMP
    return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, mid = { x: this.w / 2, y: this.midY }
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.blobs3[pl], h = this.height(p), hurt = t - p.hurt
      p.duck += ((p.ducks.size && !h ? 1 : 0) - p.duck) * 0.35
      const q = this.sp(this.W / 2 + (hurt < 0.6 ? Math.sin(hurt * 40) * 9 * (1 - hurt / 0.6) : 0), this.H - this.spot, pl)
      v.at(m, { ...q, vx: 0, vy: 0 }, h * 74)
      m.scale.set(1 + p.duck * 0.28, 1 - p.duck * 0.55, 1 + p.duck * 0.28)
      m.visible = hurt > 1 || hurt < 0.35 || Math.floor(t * 14) % 2 === 0
      m.look(Math.cos(this.a * 1) * (pl ? 1 : -1), pl ? 1 : -1)
    }
    this.lift += ((this.high ? 1 : 0) - this.lift) * 0.14
    const L = this.spot + 34
    this.arms3.forEach((arm, k) => {
      const a = this.a + k * Math.PI
      arm.forEach((m, i) => {
        const u = (i + 0.9) / arm.length, d = 24 + u * (L - 24), lag = (1 - this.lift) * Math.sin(u * Math.PI) * 0.22 * this.dir * (this.speed / MAX)
        const sag = 1 - this.lift
        v.at(m, { x: mid.x + Math.cos(a - lag) * d, y: mid.y + Math.sin(a - lag) * d }, 10 + sag * Math.sin(u * Math.PI) * 6 + this.lift * 34 + (1 - u) * sag * 18)
        m.scale.setScalar(1 + this.lift * 0.35)
        m.material.color.copy(this.high ? this.tint[2 + (Math.floor(i / 2) % 2)] : this.tint[i % 2])
      })
    })
    this.star3.scale.setScalar(1 + (this.turning > 0 ? Math.abs(Math.sin(t * 16)) * 0.5 : 0))
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl], h = this.sp(this.W / 2, 46, pl)
      ctx.save()
      ctx.translate(h.x, h.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -46, -16, 92, 32, 'rgba(36,33,59,0.72)', { r: 16 })
      for (let i = 0; i < HEARTS; i++) label(ctx, '♥', (i - 1) * 27, 1, 24, { fill: i < this.hearts[pl] ? '#FF6B7E' : 'rgba(255,255,255,0.22)', outline: null })
      ctx.restore()
      this.button(ctx, 'Duck', { x: this.W * 0.17, y: 46 - (p.ducks.size ? 4 : 0) }, pl, p.ducks.size ? '#FFE08A' : '#FF8A96', 104)
      this.button(ctx, 'Jump', { x: this.W * 0.83, y: 46 - (t - p.jump < 0.15 ? 4 : 0) }, pl, t - p.jump < 0.15 ? '#FFE08A' : '#7FD4F2', 104)
    }
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (this.lp(x, y, pl).x < this.W / 2) {
      p.ducks.add(id)
      sfx('tick')
    } else if (this.time - p.jump > JUMP) {
      p.jump = this.time
      p.ducks.clear()
      sfx('pop')
      buzz(6)
    }
  }

  touchUp(id, x, y, pl) { this.p[pl].ducks.delete(id) }

  tick(dt) {
    if (!this.running) return
    const was = this.a
    if (this.turning > 0) {
      // Slowing down to turn back, well before it reaches anybody.
      this.turning -= dt
      this.speed *= Math.exp(-5 * dt)
      if (this.turning <= 0) {
        this.dir = -this.dir
        sfx('go')
      }
    } else {
      this.speed += (this.pace - this.speed) * Math.min(1, dt * 2.2)
      this.pace = Math.min(MAX, this.pace + dt * 0.085)
    }
    this.a += this.dir * this.speed * dt
    // Both arms are sideways at the same moment: the only time the rope may change.
    const half = a => Math.floor(a / Math.PI)
    if (half(was) !== half(this.a)) {
      this.turns++
      if (this.turns > 3) this.high = Math.random() < 0.42
      if (this.turns > 6 && Math.random() < 0.14) this.turning = 0.55
    }
    const mid = a => Math.floor((a + Math.PI / 2) / Math.PI)
    if (mid(was) !== mid(this.a)) this.sweep()
  }

  /** The arms pass over both players. */
  sweep() {
    const out = PLAYERS.filter(pl => {
      const p = this.p[pl]
      return this.high ? !p.ducks.size || this.height(p) > 0 : this.height(p) < LOW
    })
    if (this.turns < 1) return
    for (const pl of PLAYERS) {
      const q = this.sp(this.W / 2, this.H - this.spot, pl)
      if (!out.includes(pl)) {
        this.puff(q.x, q.y, '#FFF6E4', 7, 3)
        continue
      }
      this.hearts[pl]--
      this.p[pl].hurt = this.time
      this.spark(q.x, q.y, 1.4, C.red)
      this.pop(this.high ? 'Duck!' : 'Jump!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.8 }, size: 38, color: C.red, hold: 0.3 })
      this.shake(6)
      sfx('big')
      buzz(35)
    }
    if (!out.length) return sfx('beat')
    if (this.hearts.every(h => h > 0)) {
      // A breather after a hit.
      this.pace = Math.max(1.5, this.pace - 0.5)
      this.speed *= 0.7
      return
    }
    this.running = false
    this.finish(this.hearts[0] === this.hearts[1] ? null : this.hearts[0] > this.hearts[1] ? 0 : 1)
  }
}
