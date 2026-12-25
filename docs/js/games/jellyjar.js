// Jelly Jar: a jar of jelly beans, the same jar for both. Slide to set your guess and tap Lock; a locked guess is
// hidden. When both have locked, the closer guess wins the round. Five rounds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const ROUNDS = 5, MAX = 200, BEAN = ['#E0364F', '#FFC93D', '#5FA35A', '#3F7FE0', '#B98CFF', '#FF8A3D']

/** A jar's beans in local coordinates around (0, 0), packed loosely inside a 200×190 jar. */
export function fill(n, random = Math.random) {
  // They lie at the bottom: the more there are, the higher the heap.
  const beans = [], high = Math.min(174, 42 + n * 0.92)
  for (let tries = 0; beans.length < n && tries < 20000; tries++) {
    const b = { x: (random() - 0.5) * 180, y: 87 - random() * high, c: Math.floor(random() * BEAN.length), t: random() * Math.PI }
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
    this.filledAt = this.time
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
      // A glass jar with a lid and a paper label; new beans drop in and settle.
      ctx.beginPath()
      ctx.ellipse(0, 104, 104, 11, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(120,40,90,0.25)'
      ctx.fill()
      box(ctx, -110, -102, 220, 206, 'rgba(240,250,255,0.72)', { stroke: C.ink, line: 5, r: 34 })
      box(ctx, -103, -95, 206, 192, 'rgba(0,0,0,0)', { stroke: 'rgba(255,255,255,0.9)', line: 4, r: 28 })
      const age = this.time - (this.filledAt ?? 0)
      for (const b of this.beans) {
        ctx.save()
        const u = Math.min(1, Math.max(0, age * 2.6 - (100 - b.y) / 260)), hop = u < 1 ? (1 - u * u) * -(b.y + 100) : Math.sin(age * 22 + b.x) * Math.exp(-age * 5) * 3
        ctx.translate(b.x, b.y + hop)
        ctx.rotate(b.t + (1 - u) * 4)
        ctx.beginPath()
        ctx.ellipse(0, 0, 7.6, 5.2, 0, 0, Math.PI * 2)
        ctx.fillStyle = BEAN[b.c]
        ctx.fill()
        ctx.lineWidth = 1.8
        ctx.strokeStyle = C.ink
        ctx.stroke()
        seg(ctx, -3, -1.8, 1.5, -2.2, 'rgba(255,255,255,0.75)', 1.8)
        ctx.restore()
      }
      // Light down the glass, and the screw lid.
      seg(ctx, -91, -58, -91, 46, 'rgba(255,255,255,0.75)', 9)
      seg(ctx, -91, 62, -91, 68, 'rgba(255,255,255,0.75)', 9)
      box(ctx, -84, -114, 168, 20, '#FF6FA3', { stroke: C.ink, line: 4.5, r: 8 })
      for (let x = -72; x < 80; x += 12) seg(ctx, x, -109, x, -99, 'rgba(120,20,70,0.35)', 2.5)
      ctx.restore()
      // The slider and the lock button.
      const g = this.guess[pl], s0 = this.sp(40, 105, pl), s1 = this.sp(this.W - 40, 105, pl), k = this.sp(40 + ((this.W - 80) * g) / MAX, 105, pl)
      ctx.beginPath()
      ctx.moveTo(s0.x, s0.y)
      ctx.lineTo(s1.x, s1.y)
      ctx.lineCap = 'round'
      ctx.lineWidth = 15
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.lineWidth = 9
      ctx.strokeStyle = C.white
      ctx.stroke()
      if (!this.locked[pl] || this.reveal) seg(ctx, s0.x, s0.y, k.x, k.y, PLAYER_COLOR[pl], 9)
      // A locked guess hides until the reveal, so the other can't just pick one more or one less.
      const v = this.sp(this.W / 2, 150, pl), shown = !this.locked[pl] || this.reveal
      if (shown) (disc(ctx, k.x, k.y, 19, PLAYER_COLOR[pl], 4), disc(ctx, k.x, k.y, 7, C.white, 0, false))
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
