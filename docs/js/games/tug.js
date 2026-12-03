// Tug of War: every tap in your half pulls the rope your way. Pull the red ribbon over your line.
// Use as many fingers as you like. First to 2 rounds.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle } from '../draw.js'
import { THREE, View3D, blob, block, toon, outline } from '../three-kit.js'

const WIN = 2, PULL = 0.032

export class TugOfWar extends Scene {
  get hint() { return 'Tap as fast as you can · pull the ribbon over your line' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.pos = 0 // -1 = Blue's line, 1 = Red's line
    this.reach = this.H * 0.55
    this.score = [0, 0]
    this.locked = true
    this.lean = [0, 0]
  }

  begin() { this.locked = false }

  /** Screen y of the ribbon: Blue pulls it down, Red pulls it up. */
  get knotY() { return this.midY - this.pos * this.reach }

  drawStatic(ctx) {
    ctx.fillStyle = '#5DBB63'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let y = 0; y < this.h; y += 40) box(ctx, 0, y, this.w, 20, 'rgba(255,255,255,0.06)')
    box(ctx, 0, this.midY - 26, this.w, 52, '#8A5A3B')
    ctx.fillStyle = '#6E4529'
    for (let x = 10; x < this.w; x += 26) {
      circle(ctx, x, this.midY + ((x * 7) % 18) - 9, 4)
      ctx.fill()
    }
    for (const pl of PLAYERS) {
      const a = this.sp(0, this.H - this.reach, pl), b = this.sp(this.W, this.H - this.reach, pl)
      ctx.save()
      ctx.setLineDash([10, 8])
      seg(ctx, a.x, a.y, b.x, b.y, PLAYER_COLOR[pl], 5)
      ctx.restore()
    }
  }

  build3D() {
    const v = new View3D(this)
    const length = this.field.h + 40
    this.rope3 = new THREE.Group()
    const rope = outline(new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, length, 12), toon('#E2B873')), [1.4, 1, 1.4])
    rope.rotation.x = Math.PI / 2
    rope.position.y = 10
    rope.castShadow = true
    this.rope3.add(rope)
    const ribbon = block(C.red, 32, 12, 14)
    ribbon.position.y = 6
    this.rope3.add(ribbon)
    v.add(this.rope3)
    this.teams3 = PLAYERS.map(pl => [0, 1, 2].map(() => v.add(blob(PLAYER_COLOR[pl], 20, this.angle(pl)))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), shift = -this.pos * this.reach
    v.at(this.rope3, { x: this.field.x + this.W / 2, y: this.midY + shift })
    for (const pl of PLAYERS) {
      this.teams3[pl].forEach((m, k) => {
        const p = this.sp(this.W / 2 + (k % 2 ? 26 : -26), 40 + k * 46 + this.lean[pl] * 6, pl)
        v.at(m, { x: p.x, y: p.y + shift })
        m.look(0, pl === 0 ? -1 : 1)
      })
    }
    v.draw(ctx)
    this.drawScore(ctx, this.score, this.H - 70, 26)
  }

  touchDown(id, x, y, pl) {
    if (this.locked) return
    this.pos += pl === 0 ? -PULL : PULL
    this.lean[pl] = 1
    this.tween(this.lean, pl, 0, 0.15)
    buzz(5)
    this.fx.push({ t0: this.time, dur: 0.3, draw: (ctx, t) => {
      circle(ctx, x, y, 14 + t * 60)
      ctx.strokeStyle = `rgba(255,255,255,${0.6 - t * 2})`
      ctx.lineWidth = 3
      ctx.stroke()
    } })
    if (Math.abs(this.pos) >= 1) this.roundOver(this.pos < 0 ? 0 : 1)
  }

  roundOver(winner) {
    this.locked = true
    this.score[winner]++
    this.pop('Pulled it!', { players: [winner], size: 40, color: C.yellow })
    this.pop('Whoa!', { players: [other(winner)], size: 40 })
    this.confetti(this.field.x + this.W / 2, this.knotY, [PLAYER_COLOR[winner], C.white, C.yellow], 40)
    buzz(50)
    if (this.score[winner] >= WIN) return this.finish(winner)
    this.after(1.5, () => {
      this.tween(this, 'pos', 0, 0.4)
      this.pop('Next round…', { size: 34, hold: 0.5 })
      this.after(1.3, () => (this.locked = false))
    })
  }
}
