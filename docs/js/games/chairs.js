// Musical Chairs: the music plays and one chair dances along the halfway line. When the music stops, tap the chair
// first. Tap while the music plays and you sit out the round; from the second round on it may slow down without
// stopping. First to three chairs wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, runner, seg } from '../draw.js'

export const GOAL = 3, CHAIR = 60, LULL = 0.9

export class MusicalChairs extends Scene {
  get hint() { return 'When the music stops, tap the chair first · tap too soon and you sit out' }

  build() {
    this.score = [0, 0]
    this.out = [false, false]
    this.stop = Infinity
    this.beat = 0
    this.taken = null
    this.turn = 0
    this.lull = Infinity
  }

  begin() { this.round() }

  round() {
    this.out = [false, false]
    this.taken = null
    this.stop = this.time + 2.5 + Math.random() * 5
    this.lull = this.score[0] + this.score[1] && Math.random() < 0.6 ? this.time + 0.8 + Math.random() * 1.5 : Infinity
    if (this.lull < Infinity) this.stop += LULL
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  get playing() { return this.time < this.stop }

  /** How fast the music goes: 1, or slow during a lull that only sounds like the end. */
  get tempo() { return !this.playing ? 0 : this.time > this.lull && this.time < this.lull + LULL ? 0.25 : 1 }

  get chairX() { return this.w / 2 + Math.sin(this.turn * 1.4) * (this.W / 2 - 80) }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.taken !== null || this.out[pl]) return
    if (Math.hypot(x - this.chairX, y - this.midY) > CHAIR + 20) return
    if (this.playing) {
      this.out[pl] = true
      sfx('splat')
      buzz(30)
      this.pop('Too soon!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.3, at: { x: this.W / 2, y: this.H * 0.5 } })
      if (this.out.every(Boolean)) this.after(1, () => this.round())
      return
    }
    this.taken = pl
    this.score[pl]++
    sfx('pop')
    buzz(15)
    this.pop('Got it!', { players: PLAYERS, size: 34, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.4, () => this.round())
  }

  tick(dt) {
    this.turn += dt * this.tempo
    if (!this.playing || this.time < this.beat) return
    this.beat = this.time + (this.tempo < 1 ? 0.8 : 0.42)
    sfx(Math.random() < 0.5 ? 'beat' : 'note')
  }

  draw(ctx) {
    const cx = this.chairX, cy = this.midY, hop = this.playing ? Math.abs(Math.sin(this.time * 7.5)) * 6 : 0
    // The chair, glowing once the music stops.
    if (!this.playing && this.taken === null) {
      box(ctx, cx - CHAIR - 8, cy - CHAIR - 8, CHAIR * 2 + 16, CHAIR * 2 + 16, 'rgba(255,201,61,0.35)', { r: 24 })
    }
    // A stool seen from above, so that it looks the same from both ends.
    for (const x of [-1, 1]) for (const y of [-1, 1]) box(ctx, cx + x * 40 - 9, cy + y * 40 - 9, 18, 18, '#8A5230', { stroke: C.ink, line: 4, r: 7 })
    box(ctx, cx - 42, cy - 42, 84, 84, '#C98B4F', { stroke: C.ink, line: 4, r: 16 })
    box(ctx, cx - 33, cy - 33, 66, 66, '#E86A8A', { stroke: C.ink, line: 3, r: 22 })
    for (const [x, y] of [[-14, -14], [14, -14], [-14, 14], [14, 14], [0, 0]]) disc(ctx, cx + x, cy + y, 3.5, '#FFD1DC', 2, false)
    // Notes float out of it while the music plays.
    if (this.playing) for (let k = 0; k < 8; k++) {
      const u = (this.time * 0.35 + k / 8) % 1, t = k * 0.785 + this.time * 0.5, x = cx + Math.cos(t) * (48 + u * 90), y = cy + Math.sin(t) * (48 + u * 60), side = y < cy ? -1 : 1
      ctx.globalAlpha = Math.sin(u * Math.PI) * (this.tempo < 1 ? 0.3 : 1)
      seg(ctx, x + 5 * side, y, x + 5 * side, y - 17 * side, C.white, 3)
      seg(ctx, x + 5 * side, y - 17 * side, x + 12 * side, y - 12 * side, C.white, 3)
      disc(ctx, x, y, 5.5, [C.yellow, '#8BE3A4', '#FF9EB8'][k % 3], 2, false)
      ctx.globalAlpha = 1
    }
    if (this.taken !== null) blob(ctx, cx, cy, 32, PLAYER_COLOR[this.taken], { angle: this.angle(this.taken), mood: 'happy' })
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.sp(this.W / 2 + Math.sin(this.time * 2 + pl * 3) * 70, 150 + hop, pl)
      if (this.taken !== pl) runner(ctx, me.x, me.y, 26, PLAYER_COLOR[pl], { angle: a, stride: this.playing ? this.time * 7.5 : 0.6, mood: this.out[pl] ? 'sad' : this.playing ? 'happy' : 'wow' })
      const t = this.sp(this.W / 2, 60, pl)
      label(ctx, this.out[pl] ? 'Sitting out' : this.playing ? (this.tempo < 1 ? '♪ …' : '♪ ♫ ♪') : 'GO!', t.x, t.y, 22, { angle: a, fill: C.white })
      const s = this.sp(this.W / 2, 96, pl)
      label(ctx, '🪑'.repeat(this.score[pl]) || '·', s.x, s.y, 20, { angle: a })
    }
  }
}
