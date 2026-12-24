// Piñata: it swings on its rope across the middle, and every whack sends it flying the other way. Tap it while it is
// over your side to whack it; candy spills
// on your side, and you tap the candy to keep it. Thirty whacks burst it in a shower of candy. Most candy wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, runner, seg } from '../draw.js'

export const HP = 30
const COOL = 0.16, CANDY = ['#FF7FA8', '#FFC93D', '#6CCB5F', '#4FB4FF', '#B98CFF', '#FF8F3A']

export class Pinata extends Scene {
  get hint() { return 'Tap the piñata when it swings over your side · then tap the candy to keep it' }

  build() {
    this.hp = HP
    this.score = [0, 0]
    this.candy = []
    this.cool = [0, 0]
    this.hit = -9
    this.burst = false
    this.b = { x: this.w / 2 + this.W * 0.3, y: this.midY + this.H * 0.3, vx: -60, vy: 150, a: 0, w: 0 }
  }

  pos() { return { x: this.b.x, y: this.b.y } }

  /** Seen from above, the rope pulls it back to the middle; a motor keeps it swinging both ways. */
  tick(dt) {
    const b = this.b, dx = b.x - this.w / 2, dy = b.y - this.midY, want = this.H * 0.5
    b.vx += (-dx * 1.7 - b.vx * 0.12) * dt
    b.vy += (-dy * 1.1 - b.vy * 0.06) * dt
    if (Math.hypot(dy, b.vy / 1.05) < want) b.vy += (Math.sign(b.vy) || 1) * 60 * dt
    if (Math.hypot(dx, b.vx / 1.3) < this.W * 0.22) b.vx += (Math.sign(b.vx) || 1) * 40 * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    const side = this.W / 2 - 40, end = this.H - 120
    if (Math.abs(b.x - this.w / 2) > side) (b.x = this.w / 2 + Math.sign(dx) * side), (b.vx *= -0.7)
    if (Math.abs(b.y - this.midY) > end) (b.y = this.midY + Math.sign(dy) * end), (b.vy *= -0.7)
    b.w += (-b.a * 30 - b.w * 1.6 - b.vx * 0.012) * dt
    b.a += b.w * dt
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  spill(pl, n, from) {
    for (let k = 0; k < n; k++) {
      const to = { x: 30 + Math.random() * (this.W - 60), y: 90 + Math.random() * (this.H - 150) }
      this.candy.push({ pl, from, to: this.sp(to.x, to.y, pl), t0: this.time, c: CANDY[Math.floor(Math.random() * CANDY.length)] })
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    // Candy first: it sits on your side.
    const c = this.candy.find(k => k.pl === pl && this.time - k.t0 > 0.35 && Math.hypot(k.to.x - x, k.to.y - y) < 30)
    if (c) {
      this.candy.splice(this.candy.indexOf(c), 1)
      this.score[pl]++
      sfx('pop')
      buzz(5)
      if (this.burst && !this.candy.length) this.end()
      return
    }
    const p = this.pos(), mine = pl ? p.y < this.midY : p.y > this.midY
    if (this.burst || !mine || this.time < this.cool[pl] || Math.hypot(p.x - x, p.y - y) > 52) return
    this.cool[pl] = this.time + COOL
    this.hp--
    const b = this.b, away = pl ? 1 : -1
    b.vy = away * Math.min(430, Math.abs(b.vy) * 0.4 + 190)
    b.vx += (p.x - x) * 5 + (Math.random() - 0.5) * 90
    b.w += ((p.x - x) / 26 || 0.5) * 7
    this.hit = this.time
    sfx('hit')
    buzz(12)
    this.spark(p.x, p.y, 0.6)
    this.spill(pl, Math.random() < 0.5 ? 1 : 2, p)
    if (this.hp <= 0) {
      this.burst = true
      this.confetti(p.x, p.y, CANDY, 40)
      this.shake(8)
      sfx('boom')
      for (const side of PLAYERS) this.spill(side, 8, p)
      this.after(6, () => this.end())
    }
  }

  end() {
    if (this.over) return
    const [a, b] = this.score
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const c of this.candy) {
      const k = Math.min(1, (this.time - c.t0) / 0.35), x = c.from.x + (c.to.x - c.from.x) * k, y = c.from.y + (c.to.y - c.from.y) * k - Math.sin(k * Math.PI) * 40
      disc(ctx, x, y, 11, c.c, 2.5)
      seg(ctx, x - 16, y, x - 10, y, c.c, 5)
      seg(ctx, x + 10, y, x + 16, y, c.c, 5)
    }
    if (!this.burst) {
      const p = this.pos(), wob = Math.max(0, 1 - (this.time - this.hit) * 5) * Math.sin(this.time * 50) * 0.3
      seg(ctx, this.w / 2, this.midY, p.x, p.y, C.ink, 6)
      seg(ctx, this.w / 2, this.midY, p.x, p.y, '#F2D5A8', 3)
      disc(ctx, this.w / 2, this.midY, 7, C.yellow, 3, false)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(wob + this.b.a)
      ctx.scale(1.12, 1.12)
      // A paper donkey-ish star: five fringed points round a body.
      for (let k = 0; k < 5; k++) {
        ctx.save()
        ctx.rotate((k / 5) * Math.PI * 2)
        // A paper cone with bands and a tassel at its tip.
        for (const [x, l] of [[-5, 11], [0, 15], [5, 11]]) seg(ctx, 0, -60, x, -60 - l, CANDY[(k + 2) % 6], 4)
        ctx.beginPath()
        for (const [x, y] of [[-17, -22], [0, -64], [17, -22]]) ctx.lineTo(x, y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = CANDY[k]
        ctx.fill()
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        for (const [y, w] of [[-34, 9], [-46, 5]]) seg(ctx, -w, y, w, y, 'rgba(255,255,255,0.75)', 4)
        ctx.restore()
      }
      blob(ctx, 0, 0, 31, '#FF5A6B', { mood: this.time - this.hit < 0.35 ? 'wow' : this.hp < HP / 3 ? 'sad' : 'happy' })
      ctx.restore()
      // The health bar shrinks as it takes hits.
      for (const pl of PLAYERS) {
        const b = this.sp(this.W / 2, this.H - 24, pl)
        box(ctx, b.x - 80, b.y - 6, 160, 12, 'rgba(36,33,59,0.4)', { r: 6 })
        box(ctx, b.x - 80, b.y - 6, (160 * this.hp) / HP, 12, C.yellow, { r: 6 })
      }
    }
    for (const pl of PLAYERS) {
      // The mascot waits with a striped stick and swings it at each whack.
      const swing = Math.max(0, this.cool[pl] - this.time) / COOL
      this.facing(ctx, 70, 92, pl, () => {
        runner(ctx, 0, 0, 20, PLAYER_COLOR[pl], { stride: 0.5, look: { x: this.W / 2 - 70, y: -200 }, mood: swing ? 'wow' : 'happy' })
        ctx.translate(20, 2)
        ctx.rotate(0.35 + swing * 1.1)
        for (const [w, col] of [[12, C.ink], [7, C.white]]) seg(ctx, 0, 0, 0, -56, col, w)
        for (const y of [-10, -24, -38, -52]) seg(ctx, -1, y, 1, y - 5, C.red, 7)
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `🍬 ${this.score[pl]}`, t.x, t.y, 22, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
  }
}
