// Jelly Jar: a jar of jelly beans, the same jar for both. Slide to set your guess and tap Lock; a locked guess is
// hidden. When both have locked, the closer guess wins the round. Five rounds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const ROUNDS = 5, MAX = 200, BEAN = ['#E0364F', '#FFC93D', '#5FA35A', '#3F7FE0', '#B98CFF', '#FF8A3D']

/** A jar's beans in local coordinates around (0, 0), packed loosely inside a 200×190 jar. */
export function fill(n, random = Math.random) {
  const beans = []
  for (let tries = 0; beans.length < n && tries < 20000; tries++) {
    const b = { x: (random() - 0.5) * 180, y: (random() - 0.5) * 170, c: Math.floor(random() * BEAN.length), t: random() * Math.PI }
    if (beans.every(o => Math.hypot(o.x - b.x, o.y - b.y) > 11.5)) beans.push(b)
  }
  return beans
}

export class JellyJar extends Scene {
  get hint() { return 'Guess how many beans: slide to set it, tap Lock · closest wins the round · five rounds' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.newJar()
  }

  newJar() {
    this.beans = fill(25 + Math.floor(Math.random() * 120))
    this.guess = [MAX / 2, MAX / 2]
    this.locked = [false, false]
    this.reveal = false
  }

  drawStatic(ctx) { this.ground(ctx, 'candy') }

  slide(pl, lx) { this.guess[pl] = Math.round(Math.max(0, Math.min(MAX, ((lx - 40) / (this.W - 80)) * MAX))) }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.reveal || this.locked[pl]) return
    const l = this.lp(x, y, pl)
    if (l.y < 60 && Math.abs(l.x - this.W / 2) < 60) return this.lock(pl)
    if (l.y > 70 && l.y < 140) this.slide(pl, l.x)
  }

  touchMove(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    if (this.live && !this.reveal && !this.locked[pl] && l.y > 70 && l.y < 140) this.slide(pl, l.x)
  }

  lock(pl) {
    this.locked[pl] = true
    sfx('tap')
    buzz(6)
    if (!this.locked.every(Boolean)) return
    this.reveal = true
    const n = this.beans.length, [da, db] = this.guess.map(g => Math.abs(g - n)), w = da === db ? null : da < db ? 0 : 1
    if (w !== null) this.score[w]++
    sfx(w === null ? 'tick' : 'cheer')
    this.pop(`${n} beans!`, { players: PLAYERS, size: 32, color: C.yellow, hold: 1 })
    this.after(2.4, () => {
      if (++this.round >= ROUNDS) {
        const [a, b] = this.score
        return this.finish(a === b ? null : a > b ? 0 : 1)
      }
      this.newJar()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), c = this.sp(this.W / 2, 270, pl)
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(a)
      box(ctx, -108, -100, 216, 200, 'rgba(220,240,255,0.55)', { stroke: C.ink, line: 4, r: 26 })
      for (const b of this.beans) {
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.rotate(b.t)
        ctx.beginPath()
        ctx.ellipse(0, 0, 7, 4.6, 0, 0, Math.PI * 2)
        ctx.fillStyle = BEAN[b.c]
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.restore()
      }
      ctx.restore()
      // The slider and the lock button.
      const g = this.guess[pl], s0 = this.sp(40, 105, pl), s1 = this.sp(this.W - 40, 105, pl), k = this.sp(40 + ((this.W - 80) * g) / MAX, 105, pl)
      ctx.beginPath()
      ctx.moveTo(s0.x, s0.y)
      ctx.lineTo(s1.x, s1.y)
      ctx.lineWidth = 8
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.stroke()
      // A locked guess hides until the reveal, so the other can't just pick one more or one less.
      const v = this.sp(this.W / 2, 150, pl), shown = !this.locked[pl] || this.reveal
      if (shown) disc(ctx, k.x, k.y, 16, PLAYER_COLOR[pl], 3)
      label(ctx, shown ? `Your guess: ${g}` : 'Locked in', v.x, v.y, 20, { angle: a })
      if (this.reveal) {
        const o = this.sp(this.W / 2, 385, pl)
        label(ctx, `Them: ${this.guess[1 - pl]}`, o.x, o.y, 16, { angle: a, fill: PLAYER_COLOR[1 - pl] })
      }
      this.button(ctx, this.locked[pl] ? 'Locked' : 'Lock', { x: this.W / 2, y: 40 }, pl, this.locked[pl] ? '#9BD37E' : '#FFFDF7', 110)
      const t = this.sp(this.W - 60, 22, pl)
      label(ctx, `Round ${Math.min(this.round + 1, ROUNDS)} · ${this.score[pl]} – ${this.score[1 - pl]}`, t.x, t.y, 13, { angle: a })
    }
  }
}
