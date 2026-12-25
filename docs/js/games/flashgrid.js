// Flash Grid: some squares light up on both grids for a moment, then go dark. Tap them all from memory; the first to
// get every one wins the round, and one wrong square knocks you out of it. More squares each round. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { shuffle } from '../solo.js'

const GOAL = 5, SHOW = 1.5, RECALL = 10

export class FlashGrid extends Scene {
  get hint() { return 'Remember the lit squares · then tap them all' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.round = 0
  }

  begin() { this.deal() }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  deal() {
    if (this.over) return
    this.round++
    const n = this.round < 4 ? 4 : 5, lit = Math.min(n * n - 6, 3 + Math.floor(this.round * 0.8))
    this.n = n
    this.k = Math.floor(Math.min((this.W - 40) / n, (this.H - 110) / n))
    this.q = { lit: new Set(shuffle([...Array(n * n).keys()]).slice(0, lit)), taps: [new Set(), new Set()], out: [false, false], phase: 'show', t0: this.time, winner: null }
    sfx('count')
  }

  /** Square i of player pl's grid, center on screen. */
  spot(pl, i) {
    const { n, k } = this
    return this.sp(this.W / 2 + (i % n - (n - 1) / 2) * k, 34 + (Math.floor(i / n) + 0.5) * k, pl)
  }

  draw(ctx) {
    const q = this.q, t = this.time
    if (q) for (const pl of PLAYERS) {
      const k = this.k
      for (let i = 0; i < this.n * this.n; i++) {
        const p = this.spot(pl, i), lit = q.lit.has(i), tapped = q.taps[pl].has(i)
        const show = q.phase === 'show' && lit, reveal = q.phase === 'done' && lit
        // Lamps in a panel: they light up with a glow, and a tapped one is pushed in for a moment.
        const age = tapped ? t - q.when[pl][i] : 9, down = age < 0.12 ? 3 : 0, on = show || reveal || (tapped && lit), col = show || (reveal && !tapped) ? C.yellow : tapped ? (lit ? PLAYER_COLOR[pl] : '#4A4066') : '#DCE3F4', s = k - 10, born = show ? Math.min(1, (t - q.t0) / 0.15 - (i % 5) * 0.2) : 1
        if (on) disc(ctx, p.x, p.y, k * 0.62, `${col}55`, 0, false)
        box(ctx, p.x - s / 2, p.y - s / 2 + 5, s, s, '#4A4668', { stroke: C.ink, line: 3, r: 13 })
        box(ctx, p.x - s / 2, p.y - s / 2 + down, s, s, born > 0 ? col : '#DCE3F4', { stroke: C.ink, line: 3, r: 13 })
        box(ctx, p.x - s / 2 + 8, p.y - s / 2 + 6 + down, s - 16, 5, on ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)', { r: 2.5 })
        disc(ctx, p.x, p.y + 2 + down, s * 0.23, on ? 'rgba(255,255,255,0.8)' : 'rgba(120,130,170,0.25)', 0, false)
        if (tapped && !lit) label(ctx, '✕', p.x, p.y, k * 0.4, { fill: '#FF7A85', angle: this.angle(pl) })
      }
      const m = this.sp(this.W / 2, this.H - 40, pl)
      const text = q.phase === 'show' ? 'Remember!' : q.phase === 'recall' ? (q.out[pl] ? 'Out this round' : `${q.lit.size - q.taps[pl].size} to go`) : q.winner === pl ? 'Round won!' : ''
      label(ctx, text, m.x, m.y, 22, { angle: this.angle(pl), fill: q.out[pl] ? '#FF7A85' : C.white })
      if (q.phase === 'recall') this.drawClock(ctx, Math.max(0, RECALL - (t - q.t0)), RECALL, 34, this.H - 40)
    }
    this.drawScore(ctx, this.score, this.H - 40, 22, this.W - 44)
  }

  touchDown(id, x, y, pl) {
    const q = this.q
    if (!q || q.phase !== 'recall' || q.out[pl]) return
    for (let i = 0; i < this.n * this.n; i++) {
      const p = this.spot(pl, i)
      if (Math.abs(x - p.x) > this.k / 2 || Math.abs(y - p.y) > this.k / 2 || q.taps[pl].has(i)) continue
      q.taps[pl].add(i)
      ;(q.when ??= [{}, {}])[pl][i] = this.time
      if (!q.lit.has(i)) {
        q.out[pl] = true
        sfx('splat')
        buzz(25)
        if (q.out.every(Boolean)) this.end(null)
        return
      }
      sfx('tap')
      buzz(6)
      if ([...q.lit].every(j => q.taps[pl].has(j))) this.end(pl)
      return
    }
  }

  end(pl) {
    const q = this.q
    q.phase = 'done'
    q.winner = pl
    if (pl !== null) {
      this.score[pl]++
      const p = this.sp(this.W / 2, this.H * 0.45, pl)
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 24)
      if (this.score[pl] >= GOAL) return this.after(1.4, () => this.finish(pl))
    } else sfx('tick')
    this.after(1.8, () => this.deal())
  }

  tick() {
    const q = this.q
    if (!q) return
    if (q.phase === 'show' && this.time - q.t0 > SHOW + Math.min(1, q.lit.size * 0.08)) {
      q.phase = 'recall'
      q.t0 = this.time
      sfx('go')
    } else if (q.phase === 'recall' && this.time - q.t0 > RECALL) this.end(null)
  }
}
