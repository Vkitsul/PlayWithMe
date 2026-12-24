// Photo Finish: three mice, one line, and hardly any time between them. Who was over it first? The first right tap gets the
// point, a wrong one gives it away. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, RUNNERS = ['#FFC93D', '#7BD88F', '#B48CFF'], WAIT = 4
const LANE = 44, AHEAD = 22

/** When each runner crosses and how fast they all go; the first is `gap` seconds in front of the next. */
export function race(gap, random = Math.random) {
  const first = 2 + random() * 0.6, late = [0, gap, gap + 0.05 + random() * 0.25].map(d => [random(), first + d]).sort((a, b) => a[0] - b[0]).map(v => v[1])
  return { due: late, first, speed: late.map(() => 125 + random() * 85), way: random() < 0.5 ? 1 : -1, winner: late.indexOf(first) }
}

export class PhotoFinish extends Scene {
  get hint() { return 'Whose nose was over the line first? · tap that runner, a wrong tap gives the point away · first to five' }

  build() {
    this.score = [0, 0]
    this.n = 0
    this.race()
  }

  race() {
    this.g = race(Math.max(0.05, 0.17 - this.n++ * 0.015))
    this.t = -0.5
    this.wrong = -1
    this.told = false
  }

  pad(i) { return { x: this.W / 2 + (i - 1) * 116, y: 92 } }

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    box(ctx, -10, this.midY - LANE * 1.5 - 8, this.w + 20, LANE * 3 + 16, '#E07A55', { stroke: C.ink, line: 5 })
    for (const k of [-0.5, 0.5]) seg(ctx, 0, this.midY + k * LANE, this.w, this.midY + k * LANE, 'rgba(255,255,255,0.6)', 3)
    // The line, in two rows of squares.
    for (let r = 0; r < 16; r++) for (const c of [0, 1]) box(ctx, this.w / 2 - 9 + c * 9, this.midY - LANE * 1.5 - 8 + r * 9.25, 9, 9.25, (r + c) % 2 ? C.ink : C.white)
  }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), i = [0, 1, 2].find(k => Math.abs(this.pad(k).x - l.x) < 54 && Math.abs(l.y - 92) < 44)
    if (!this.live || this.over || this.told || i === undefined || this.t < this.g.first) return
    const right = i === this.g.winner, w = right ? pl : 1 - pl
    if (!right) {
      this.wrong = pl
      sfx('splat')
      buzz(25)
    }
    this.score[w]++
    this.pop(right ? 'Good eye!' : 'Your point!', { players: [w], size: 34, color: PLAYER_COLOR[w], hold: 0.4 })
    this.tell(w)
  }

  tell(w) {
    this.told = true
    this.shot = this.time
    if (w >= 0 && this.wrong < 0) sfx('cheer')
    this.after(2, () => (w >= 0 && this.score[w] >= GOAL ? this.finish(w) : this.race()))
  }

  tick(dt) {
    this.t += dt
    if (!this.told && this.t > this.g.first + WAIT) this.tell(-1)
  }

  /** A mouse from above, running to the right; the tip of its nose is AHEAD of the origin. */
  mouse(ctx, col, run) {
    const step = Math.sin(run)
    ctx.lineCap = 'round'
    for (const [w, c] of [[7, C.ink], [3.5, '#FF9EB5']]) { ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-24, step * 9, -34, -step * 7); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke() }
    for (const [x, s, k] of [[7, -1, 1], [7, 1, -1], [-9, -1, -1], [-9, 1, 1]]) disc(ctx, x + step * k * 6, s * 12, 4.5, '#FFC2CF', 2.5, false)
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.moveTo(AHEAD - 1, 0)
    ctx.bezierCurveTo(12, -15, -18, -20, -18, 0)
    ctx.bezierCurveTo(-18, 20, 12, 15, AHEAD - 1, 0)
    ctx.fill()
    ctx.stroke()
    for (const s of [-1, 1]) { disc(ctx, 3, s * 11, 6.5, col, 3, false); disc(ctx, 3, s * 11, 3, '#FFC2CF', 0, false); disc(ctx, 11, s * 4.5, 2, C.ink, 0, false) }
    disc(ctx, AHEAD - 2.5, 0, 3, '#FF7A9A', 0, false)
  }

  draw(ctx) {
    const g = this.g, on = this.live || this.over, t = this.told ? g.first : this.t
    if (on) g.due.forEach((d, i) => {
      const x = this.w / 2 + g.way * ((t - d) * g.speed[i] - AHEAD), y = this.midY + (i - 1) * LANE
      if (!this.told) for (let k = 1; k < 4; k++) disc(ctx, x - g.way * (24 + k * 11 + ((this.t * 60) % 11)), y + (k % 2 ? 7 : -7), 5 - k, 'rgba(255,255,255,0.5)', 0, false)
      ctx.save()
      ctx.translate(x, y)
      if (g.way < 0) ctx.rotate(Math.PI)
      this.mouse(ctx, RUNNERS[i], this.told ? 0 : (t - d) * g.speed[i] * 0.16)
      ctx.restore()
      if (this.told && i === g.winner) for (const [w, col] of [[8, C.ink], [4, C.yellow]]) { ctx.beginPath(); ctx.arc(x, y, 31 + Math.sin(this.time * 9) * 2, 0, Math.PI * 2); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
    })
    // The camera flashes.
    const flash = this.told ? 1 - (this.time - this.shot) / 0.35 : 0
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.9})`; ctx.fillRect(0, this.midY - LANE * 1.5 - 8, this.w, LANE * 3 + 16) }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), s = this.sp(this.W / 2, 28, pl), m = this.sp(this.W / 2, 220, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, s.x, s.y, 18, { angle: a })
      RUNNERS.forEach((col, i) => {
        const q = this.pad(i), p = this.sp(q.x, q.y, pl), right = this.told && i === g.winner
        box(ctx, p.x - 50, p.y - 40, 100, 80, right ? C.yellow : C.white, { stroke: C.ink, line: right ? 7 : 4, r: 18 })
        this.facing(ctx, q.x, q.y + 4, pl, () => { ctx.rotate(-Math.PI / 2); ctx.scale(1.25, 1.25); this.mouse(ctx, col, on && !this.told && this.t > g.first ? this.time * 9 : 0) })
      })
      if (on && !this.over) label(ctx, this.told ? (this.wrong === pl ? 'Wrong one…' : 'The photo!') : this.t < g.first ? 'Watch the line' : 'Who was first?', m.x, m.y, 26, { angle: a, fill: C.yellow })
    }
  }
}
