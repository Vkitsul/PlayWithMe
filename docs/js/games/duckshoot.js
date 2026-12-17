// Duck Shoot: tin ducks ride a track across the middle. Tap your side to squirt water straight ahead from there;
// it takes a moment to arrive, so aim ahead of the duck. Ducks are 1 point, golden ducks 3, and hitting a skunk
// costs 2. Most points when the time runs out wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, duck, label, runner, seg } from '../draw.js'

export const TIME = 45, COOL = 0.35, FLY = 0.3, HIT = 24
const KINDS = [{ pts: 1, c: '#FFC93D' }, { pts: 1, c: '#FFC93D' }, { pts: 1, c: '#FFC93D' }, { pts: 3, c: '#FF8F3A' }, { pts: -2, c: '#555A6E' }]

/** The duck at screen x `x`, if one is close enough. */
export const target = (ducks, x) => ducks.filter(d => !d.down && Math.abs(d.x - x) < HIT).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null

export class DuckShoot extends Scene {
  get hint() { return 'Tap to squirt straight ahead · aim ahead of the duck · gold is 3, skunks cost 2' }

  build() {
    this.ducks = []
    this.jets = []
    this.score = [0, 0]
    this.ready = [0, 0]
    this.left = TIME
    this.next = 0
    this.dir = 1
    this.aim = [this.W / 2, this.W / 2]
    this.gun = [...this.aim]
  }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    box(ctx, this.field.x, this.midY - 34, this.w - this.field.x * 2, 68, '#2A6FB0', { stroke: C.ink, line: 4 })
    box(ctx, this.field.x, this.midY - 4, this.w - this.field.x * 2, 8, '#1F5487')
    // Waves along both sides of the canal.
    for (const e of [-1, 1]) for (let x = this.field.x + 14; x < this.w - this.field.x - 10; x += 26) disc(ctx, x, this.midY + e * 34, 9, '#7CC4F0', 3, false)
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time < this.ready[pl]) return
    this.ready[pl] = this.time + COOL
    this.jets.push({ pl, x, t0: this.time })
    this.aim[pl] = this.lp(x, y, pl).x
    sfx('splash')
    buzz(5)
  }

  tick(dt) {
    const speed = 110 + (TIME - this.left) * 2.5
    if (this.time > this.next) {
      // Ducks arrive from alternating ends now and then.
      if (Math.random() < 0.15) this.dir = -this.dir
      const k = KINDS[Math.floor(Math.random() * KINDS.length)]
      this.ducks.push({ x: this.dir > 0 ? -20 : this.w + 20, v: this.dir * speed, ...k, down: 0 })
      this.next = this.time + 0.55 + Math.random() * 0.5
    }
    for (const d of this.ducks) d.x += d.v * dt
    this.ducks = this.ducks.filter(d => d.x > -40 && d.x < this.w + 40 && (!d.down || this.time - d.down < 0.6))
    for (const j of this.jets.filter(j => this.time - j.t0 >= FLY)) {
      this.jets.splice(this.jets.indexOf(j), 1)
      const d = target(this.ducks, j.x)
      if (!d) continue
      d.down = this.time
      this.score[j.pl] += d.pts
      sfx(d.pts > 0 ? (d.pts > 1 ? 'big' : 'pop') : 'splat')
      buzz(d.pts > 0 ? 10 : 30)
      this.pop(d.pts > 0 ? `+${d.pts}` : `${d.pts}`, { players: [j.pl], size: 26, color: d.pts > 0 ? C.yellow : '#FFB3BB', hold: 0.1, at: { x: this.W / 2, y: this.H * 0.7 } })
    }
    this.left = Math.max(0, this.left - dt)
    if (this.left > 0 || this.over) return
    const [a, b] = this.score
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    const y = this.midY
    for (const d of this.ducks) {
      const fall = d.down ? Math.min(1, (this.time - d.down) / 0.3) : 0
      ctx.save()
      ctx.translate(d.x, y)
      ctx.scale(Math.sign(d.v) || 1, 1 - fall * 0.85)
      ctx.scale(0.8, 0.8)
      duck(ctx, d.c, { mood: d.down ? 'wow' : d.pts < 0 ? 'sad' : 'happy' })
      // The golden duck wears a crown, the bad one a cross.
      if (d.pts === 3) { ctx.beginPath(); for (const [x, y] of [[-3, -29], [-5, -42], [2, -36], [8, -45], [14, -36], [21, -42], [19, -29]]) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); ctx.lineWidth = 3; ctx.stroke() }
      if (d.pts < 0) for (const e of [-1, 1]) seg(ctx, -14, 10 - e * 6, -2, 10 + e * 6, C.red, 5)
      ctx.restore()
    }
    for (const j of this.jets) {
      const k = Math.min(1, (this.time - j.t0) / FLY), from = this.sp(this.W / 2, 0, j.pl)
      const y0 = from.y, y1 = y0 + (y - y0) * k
      for (const [w, col] of [[13, C.ink], [8, '#6FC4FF'], [3, C.white]]) seg(ctx, j.x, y0 + (y1 - y0) * 0.6, j.x, y1, col, w)
    }
    for (const pl of PLAYERS) {
      // The gunner slides to where it last fired.
      this.gun[pl] += (this.aim[pl] - this.gun[pl]) * 0.3
      this.facing(ctx, this.gun[pl], 86, pl, () => {
        const back = Math.max(0, this.ready[pl] - this.time) * 22
        box(ctx, -6, -44 + back, 12, 26, '#DCE3EA', { stroke: C.ink, line: 3, r: 4 })
        box(ctx, -13, -26 + back, 26, 20, '#6FC4FF', { stroke: C.ink, line: 3.5, r: 7 })
        runner(ctx, 0, 4, 19, PLAYER_COLOR[pl], { stride: this.gun[pl] * 0.1, look: { x: 0, y: -300 }, mood: back ? 'wow' : 'happy' })
      })
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `${this.score[pl]}`, t.x, t.y, 26, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
    this.drawClock(ctx, this.left, TIME, this.W - 34, 34)
  }
}
