// Musical Chairs: the music plays and one chair waits in the middle. When the music stops, tap the chair first.
// Tap while the music plays and you sit out the round. First to three chairs wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const GOAL = 3, CHAIR = 60

export class MusicalChairs extends Scene {
  get hint() { return 'When the music stops, tap the chair first · tap too soon and you sit out' }

  build() {
    this.score = [0, 0]
    this.out = [false, false]
    this.stop = Infinity
    this.beat = 0
    this.taken = null
  }

  begin() { this.round() }

  round() {
    this.out = [false, false]
    this.taken = null
    this.stop = this.time + 2.5 + Math.random() * 5
  }

  drawStatic(ctx) { this.ground(ctx, 'festival') }

  get playing() { return this.time < this.stop }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.taken !== null || this.out[pl]) return
    if (Math.hypot(x - this.w / 2, y - this.midY) > CHAIR + 20) return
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

  tick() {
    if (!this.playing || this.time < this.beat) return
    this.beat = this.time + 0.42
    sfx(Math.random() < 0.5 ? 'beat' : 'note')
  }

  draw(ctx) {
    const cx = this.w / 2, cy = this.midY, hop = this.playing ? Math.abs(Math.sin(this.time * 7.5)) * 6 : 0
    // The chair, glowing once the music stops.
    if (!this.playing && this.taken === null) {
      box(ctx, cx - CHAIR - 8, cy - CHAIR - 8, CHAIR * 2 + 16, CHAIR * 2 + 16, 'rgba(255,201,61,0.35)', { r: 24 })
    }
    box(ctx, cx - 40, cy - 40, 80, 80, '#C98B4F', { stroke: C.ink, line: 4, r: 12 })
    box(ctx, cx - 30, cy - 30, 60, 60, '#E9B57A', { r: 8 })
    if (this.taken !== null) blob(ctx, cx, cy, 32, PLAYER_COLOR[this.taken], { angle: this.angle(this.taken), mood: 'happy' })
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.sp(this.W / 2 + Math.sin(this.time * 2 + pl * 3) * 70, 150 + hop, pl)
      if (this.taken !== pl) blob(ctx, me.x, me.y, 28, PLAYER_COLOR[pl], { angle: a, mood: this.out[pl] ? 'sad' : this.playing ? 'happy' : 'wow' })
      const t = this.sp(this.W / 2, 60, pl)
      label(ctx, this.out[pl] ? 'Sitting out' : this.playing ? '♪ ♫ ♪' : 'GO!', t.x, t.y, 22, { angle: a, fill: C.white })
      const s = this.sp(this.W / 2, 96, pl)
      label(ctx, '🪑'.repeat(this.score[pl]) || '·', s.x, s.y, 20, { angle: a })
    }
  }
}
