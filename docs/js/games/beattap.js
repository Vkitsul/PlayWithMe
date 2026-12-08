// Beat Tap: little drummers drop down three lanes in time with the beat. Tap a lane as one lands on the line: right
// on time is a Perfect. Every ten in a row raises the bonus, up to four times. Five drummers missed and the show is over.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, circle, label } from '../draw.js'
import { Solo } from '../solo.js'

const LANES = ['#FF7FA8', '#FFC93D', '#4FB4FF'], HEARTS = 5, PERFECT = 0.06, GOOD = 0.13

/** The notes of one beat: which lanes, and whether a half-beat note follows. Busier as the show goes on. */
export function bar(level, random = Math.random) {
  const lane = Math.floor(random() * 3), out = [{ lane, at: 0 }]
  if (level > 0.3 && random() < 0.25) out.push({ lane: (lane + 1 + Math.floor(random() * 2)) % 3, at: 0 })
  if (level > 0.15 && random() < 0.3) out.push({ lane: Math.floor(random() * 3), at: 0.5 })
  return out
}

export class BeatTap extends Solo {
  get countdown() { return true }
  get hint() { return 'Tap a lane as a drummer lands on the line' }

  build() {
    const a = this.area
    this.lineY = a.y + a.h - 120
    this.topY = a.y + 10
    this.laneW = Math.min(110, (a.w - 20) / 3)
    this.notes = []
    this.score = 0
    this.combo = 0
    this.hearts = HEARTS
    this.next = null
    this.flash = [-9, -9, -9]
    this.dead = false
  }

  get bpm() { return Math.min(150, 92 + this.elapsed * 0.9) }
  get speed() { return 330 + Math.min(170, this.elapsed * 2) }

  /** Every ten in a row adds one to the multiplier, up to four. */
  get bonus() { return Math.min(4, 1 + Math.floor(this.combo / 10)) }

  laneX(l) { return this.w / 2 + (l - 1) * this.laneW }

  drawStatic(ctx) {
    this.backdrop(ctx, 'stage')
    const lw = this.laneW, bottom = this.area.y + this.area.h - 10
    box(ctx, this.w / 2 - 1.5 * lw - 6, this.topY - 6, 3 * lw + 12, bottom - this.topY + 6, 'rgba(20,16,60,0.55)', { stroke: C.ink, line: 4, r: 24 })
    for (let l = 0; l < 3; l++) {
      box(ctx, this.laneX(l) - lw / 2 + 5, this.topY, lw - 10, bottom - this.topY - 6, 'rgba(255,255,255,0.06)', { r: 18 })
      circle(ctx, this.laneX(l), this.lineY, 30)
      ctx.lineWidth = 5
      ctx.strokeStyle = LANES[l]
      ctx.stroke()
    }
  }

  touchDown(id, x) {
    if (!this.live || this.dead) return
    const l = Math.round((x - this.w / 2) / this.laneW) + 1
    if (l < 0 || l > 2) return
    this.flash[l] = this.time
    let best = null
    for (const n of this.notes) if (n.lane === l && !n.done && (!best || Math.abs(n.t - this.time) < Math.abs(best.t - this.time))) best = n
    const off = best ? Math.abs(best.t - this.time) : Infinity
    if (off > GOOD) {
      this.combo = 0
      return sfx('tick')
    }
    best.done = 'hit'
    this.combo++
    const perfect = off < PERFECT, gain = (perfect ? 3 : 1) * this.bonus
    this.score += gain
    this.bumpHud()
    sfx(`drum${l}`)
    buzz(6)
    this.say(perfect ? 'Perfect!' : 'Good', this.laneX(l), this.lineY - 60, { size: perfect ? 24 : 20, color: perfect ? C.yellow : C.white, hold: 0.1 })
    if (this.combo % 10 === 0) this.confetti(this.w / 2, this.lineY, [C.yellow, ...LANES], 20)
  }

  tick() {
    if (this.dead) return
    const t = this.time, lead = (this.lineY - this.topY) / this.speed
    this.next ??= t + lead
    // Notes are scheduled to land on the line one travel time ahead.
    while (this.next < t + lead) {
      const beat = 60 / this.bpm
      for (const n of bar(Math.min(1, this.elapsed / 90))) this.notes.push({ lane: n.lane, t: this.next + n.at * beat, done: false, beat: n.at === 0 })
      this.next += beat
    }
    for (const n of this.notes) {
      if (!n.ticked && n.beat && t >= n.t) {
        n.ticked = true
        sfx('beat')
      }
      if (!n.done && t - n.t > GOOD) {
        n.done = 'miss'
        this.combo = 0
        this.hearts--
        this.shake(3)
        sfx('splat')
        buzz(20)
        if (this.hearts <= 0) {
          this.dead = true
          this.stopped = t
          this.say('Show over', this.w / 2, this.h / 2, { size: 38, hold: 0.6 })
          this.after(1.4, () => this.finish(this.score))
        }
      }
    }
    this.notes = this.notes.filter(n => t - n.t < 0.6)
  }

  draw(ctx) {
    const t = this.time
    for (let l = 0; l < 3; l++) {
      const glow = Math.max(0, 1 - (t - this.flash[l]) * 5)
      if (glow) {
        circle(ctx, this.laneX(l), this.lineY, 30 + glow * 8)
        ctx.fillStyle = `rgba(255,255,255,${glow * 0.5})`
        ctx.fill()
      }
    }
    for (const n of this.notes) {
      const y = this.lineY - (n.t - t) * this.speed, x = this.laneX(n.lane)
      if (y < this.topY - 30) continue
      if (n.done === 'hit') {
        const k = Math.min(1, (t - n.t + GOOD) * 4)
        ctx.save()
        ctx.globalAlpha = 1 - k
        blob(ctx, x, this.lineY - k * 30, 22 * (1 + k * 0.4), LANES[n.lane], { mood: 'happy' })
        ctx.restore()
        continue
      }
      blob(ctx, x, y, 22, n.done === 'miss' ? '#9C93AE' : LANES[n.lane], { mood: n.done === 'miss' ? 'sad' : 'happy', blink: (t + n.t) % 1.2 > 1.1 })
    }
    const pads = this.lineY + 70
    for (let l = 0; l < 3; l++) {
      const down = t - this.flash[l] < 0.1
      box(ctx, this.laneX(l) - this.laneW / 2 + 10, pads - 26 + 5, this.laneW - 20, 52, C.ink, { r: 18 })
      box(ctx, this.laneX(l) - this.laneW / 2 + 10, pads - 26 + (down ? 5 : 0), this.laneW - 20, 52, LANES[l], { stroke: C.ink, line: 3, r: 18 })
    }
    for (let k = 0; k < HEARTS; k++) label(ctx, '♥', this.w / 2 + (k - 2) * 26, this.topY + 22, 22, { fill: k < this.hearts ? '#FF5A6B' : 'rgba(255,255,255,0.25)', outline: k < this.hearts ? C.ink : null })
    this.drawHud(ctx, this.score, { extra: ['COMBO', this.bonus > 1 ? `${this.combo} ×${this.bonus}` : `${this.combo}`] })
  }
}
