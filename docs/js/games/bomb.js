// Hot Bomb: swipe the bomb over to the other half. Nobody knows when it goes off; whoever has it in their half then
// loses the round. A springy post in each half throws it back at you if you aim badly. First to 3.

import { Scene, PLAYERS, Flick, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg } from '../draw.js'
import { THREE, View3D, ball, blob, puck, toon, topSticker, outline, rolling } from '../three-kit.js'
import { clampSpeed, speed } from '../physics.js'

const WIN = 3, R = 24, REACH = 30, MAX = 900, POST = 26

export class HotBomb extends Scene {
  get hint() { return 'Swipe the bomb away · don’t have it when it blows' }
  get crowd() { return [[44, this.W]] }

  build() {
    const f = this.field
    this.score = [0, 0]
    this.bomb = this.world.body({ r: R, m: 1, e: 0.85, damping: 0.75 })
    for (const [a, b, c, d] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) this.world.seg(f.x + a * f.w, f.y + b * f.h, f.x + c * f.w, f.y + d * f.h)
    this.posts = PLAYERS.map(pl => Object.assign(this.world.body({ ...this.sp(this.W * 0.24, this.H * 0.66, pl), r: POST, m: Infinity, e: 1.3 }), { hitAt: -9 }))
    this.swipes = new Map()
    this.arm(Math.random() < 0.5 ? 0 : 1)
    this.armed = false
  }

  /** A fresh bomb rolling from the middle towards `pl`. */
  arm(pl) {
    const v = this.sv((Math.random() - 0.5) * 120, -200, pl)
    Object.assign(this.bomb, { x: this.field.x + this.W / 2, y: this.midY, vx: v.x, vy: v.y, on: true })
    this.fuse = this.total = 7 + Math.random() * 7
    this.nextTick = 0
    this.touched = -1
    this.armed = true
  }

  begin() { this.arm(Math.random() < 0.5 ? 0 : 1) }

  holder() { return this.bomb.y > this.midY ? 0 : 1 }

  drawStatic(ctx) {
    const f = this.field
    this.ground(ctx, 'city')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, 0, 0, this.W, this.H, pl === 0 ? '#A9CCFF' : '#FFC2C8')
      for (let y = 0, i = 0; y < this.H; y += 46, i++) for (let x = 0, j = 0; x < this.W; x += 46, j++) {
        const w = Math.min(42, this.W - x - 4), h = Math.min(42, this.H - y - 4)
        if (w < 8 || h < 8) continue
        box(ctx, x + 2, y + 2, w, h, (i + j) % 2 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.34)', { r: 9 })
      }
      // A big faint target on each floor.
      for (const [r, a] of [[88, 0.1], [58, 0.12], [28, 0.16]]) {
        ctx.beginPath()
        ctx.arc(this.W / 2, this.H / 2, r, 0, Math.PI * 2)
        ctx.lineWidth = 12
        ctx.strokeStyle = pl === 0 ? `rgba(40,90,220,${a})` : `rgba(220,50,80,${a})`
        ctx.stroke()
      }
    })
    box(ctx, f.x, f.y, f.w, f.h, null, { stroke: C.ink, line: 6, r: 8 })
    // Warning tape along the border between the halves.
    seg(ctx, f.x, this.midY, f.x + f.w, this.midY, C.ink, 22)
    ctx.save()
    ctx.beginPath()
    ctx.rect(f.x, this.midY - 8, f.w, 16)
    ctx.clip()
    for (let x = f.x - 20; x < f.x + f.w + 20; x += 32) seg(ctx, x, this.midY + 14, x + 22, this.midY - 14, C.yellow, 12)
    ctx.restore()
  }

  build3D() {
    const v = new View3D(this)
    this.bomb3 = v.add(ball('#3B3F5C', R))
    this.roll3 = rolling(this.bomb3, R)
    this.trail3 = v.trail('#FFB45C', R * 0.8)
    const fuse = outline(new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 18, 10), toon('#E2B873')), [1.5, 1.05, 1.5])
    fuse.position.set(8, R * 2 + 4, -6)
    fuse.rotation.set(-0.4, 0, -0.5)
    this.spark3 = ball(C.yellow, 6)
    this.spark3.position.set(13, R * 2 + 8, -10)
    this.bomb3.add(fuse, this.spark3)
    this.posts3 = this.posts.map(p => {
      const g = puck('#FFFDF7', POST, 18), cap = puck(C.orange, POST * 0.74, 10, topSticker(C.orange, '★'))
      cap.position.y = 17
      g.add(cap)
      return v.add(v.at(g, p))
    })
    this.blobs3 = PLAYERS.map(pl => v.add(v.at(blob(PLAYER_COLOR[pl], 30, this.angle(pl)), this.sp(this.W / 2, 54, pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), b = this.bomb
    const heat = 1 - Math.max(0, this.fuse) / this.total
    this.bomb3.visible = b.on
    v.at(this.bomb3, b)
    this.roll3(b)
    this.trail3(b, 0, b.on)
    this.posts.forEach((p, i) => this.posts3[i].scale.setScalar(1 + 0.22 * Math.max(0, 1 - (this.time - p.hitAt) / 0.25)))
    this.bomb3.scale.setScalar(1 + Math.max(0, Math.sin(this.time * (6 + heat * 26))) * (0.04 + heat * 0.12))
    this.bomb3.body.material.color.set(Math.sin(this.time * (6 + heat * 26)) > 0.3 ? new THREE.Color('#3B3F5C').lerp(new THREE.Color('#FF5A6B'), heat) : '#3B3F5C')
    this.spark3.scale.setScalar(0.8 + Math.random() * 0.6)
    for (const pl of PLAYERS) {
      const m = this.blobs3[pl], at = this.sp(this.W / 2, 54, pl), scared = b.on && this.holder() === pl
      m.look(b.x - at.x, b.y - at.y)
      m.sad(scared)
      // Trembles when the bomb is on its side.
      v.at(m, { x: at.x + (scared ? Math.sin(this.time * 50) * (1 + heat * 2) : 0), y: at.y })
    }
    v.draw(ctx)
    this.drawScore(ctx, this.score, this.H - 34, 26)
  }

  touchDown(id, x, y, pl, t) {
    const flick = new Flick()
    flick.add({ x, y }, t)
    this.swipes.set(id, { flick, hitAt: -1 })
    // A simple tap on the bomb pushes it away too, just gently.
    if (this.mine(x, y, pl)) {
      const v = this.sv((Math.random() - 0.5) * 120, 280, pl)
      this.push(v.x, v.y, pl)
    }
  }

  touchMove(id, x, y, pl, t) {
    const s = this.swipes.get(id)
    if (!s) return
    s.flick.add({ x, y }, t)
    const v = s.flick.velocity, sp = Math.hypot(v.x, v.y)
    if (sp < 260 || this.time - s.hitAt < 0.15 || !this.mine(x, y, pl)) return
    s.hitAt = this.time
    const k = Math.max(340, Math.min(MAX, sp * 0.7)) / sp
    this.push(v.x * k, v.y * k, pl)
  }

  touchUp(id) { this.swipes.delete(id) }

  /** Can this player's finger at (x, y) hit the bomb? Only in their own half. */
  mine(x, y, pl) { return this.armed && this.holder() === pl && Math.hypot(x - this.bomb.x, y - this.bomb.y) < R + REACH }

  push(vx, vy, pl) {
    Object.assign(this.bomb, { vx, vy })
    this.touched = pl
    buzz(18)
  }

  tick(dt) {
    if (!this.armed) return
    clampSpeed(this.bomb, MAX)
    for (const p of this.posts) if (this.time - p.hitAt > 0.2 && Math.hypot(this.bomb.x - p.x, this.bomb.y - p.y) < R + POST + 3) {
      p.hitAt = this.time
      this.spark((this.bomb.x + p.x) / 2, (this.bomb.y + p.y) / 2, 0.5, C.yellow)
      sfx('pop')
    }
    this.fuse -= dt
    this.nextTick -= dt
    if (this.nextTick <= 0) {
      sfx('tick')
      this.nextTick = Math.max(0.1, 0.6 * (this.fuse / this.total))
    }
    // A bomb resting exactly on the tape would belong to nobody in practice: nudge it.
    if (speed(this.bomb) < 12 && Math.abs(this.bomb.y - this.midY) < R) this.bomb.vy = (Math.random() < 0.5 ? -1 : 1) * 140
    if (this.fuse <= 0) this.explode()
  }

  explode() {
    const loser = this.holder(), winner = other(loser), b = this.bomb
    this.armed = false
    b.on = false
    this.score[winner]++
    this.confetti(b.x, b.y, [C.orange, C.yellow, C.red, '#3B3F5C'], 60)
    this.shake(22)
    this.puff(b.x, b.y, '#FFB45C', 44, 9)
    this.puff(b.x, b.y, '#6E7192', 30, 6)
    sfx('boom')
    buzz(60)
    this.pop('BOOM!', { players: [loser], size: 60, color: C.orange })
    this.pop('Safe!', { players: [winner], size: 46, color: C.yellow })
    if (this.score[winner] >= WIN) return this.finish(winner)
    this.after(1.7, () => this.arm(winner))
  }
}
