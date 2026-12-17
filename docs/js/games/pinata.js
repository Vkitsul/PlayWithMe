// Piñata: it swings back and forth across the middle. Tap it while it is over your side to whack it; candy spills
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
  }

  /** The piñata's screen position: a slow figure of eight over the middle. */
  pos(t = this.time) {
    return { x: this.w / 2 + Math.sin(t * 1.1) * this.W * 0.33, y: this.midY + Math.sin(t * 0.83 + 1) * this.H * 0.55 }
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
      seg(ctx, this.w / 2, this.midY, p.x, p.y, 'rgba(255,255,255,0.35)', 2)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(wob)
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
