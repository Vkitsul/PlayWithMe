// Clock Time: a clock shows a time and four digital times sit under it. Tap the one it shows; tricky wrong ones swap
// the hands or are five minutes out. First right answer scores, a wrong tap freezes you for a while, so that
// guessing does not pay. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 7, FREEZE = 2.5

const fmt = ({ h, m }) => `${h}:${String(m).padStart(2, '0')}`

/** A time on the five-minute marks and four choices, one right. */
export function question(random = Math.random) {
  const h = 1 + Math.floor(random() * 12), m = 5 * Math.floor(random() * 12), right = { h, m }
  const swap = { h: m / 5 || 12, m: (h % 12) * 5 }
  const wrong = [swap, { h, m: (m + 5) % 60 }, { h, m: (m + 55) % 60 }, { h: (h % 12) + 1, m }, { h: ((h + 10) % 12) + 1, m }, { h, m: (m + 30) % 60 }]
  const pool = []
  for (const w of wrong.sort(() => random() - 0.5)) if (fmt(w) !== fmt(right) && !pool.some(p => fmt(p) === fmt(w)) && pool.length < 3) pool.push(w)
  const answer = Math.floor(random() * 4), choices = [...pool]
  choices.splice(answer, 0, right)
  return { time: right, choices: choices.map(fmt), answer }
}

export class ClockTime extends Scene {
  get hint() { return 'Read the clock and tap the matching time · the short hand is the hour · first to seven' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.q = this.ask()
  }

  /** The next question: { choices, answer } plus whatever `prompt` draws. */
  ask() { return question() }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  slot(k) { return { x: this.W / 2 + (k % 2 ? 80 : -80), y: k < 2 ? 130 : 75 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl), k = [0, 1, 2, 3].find(k => Math.abs(this.slot(k).x - l.x) < 70 && Math.abs(this.slot(k).y - l.y) < 24)
    if (k === undefined) return
    if (k !== this.q.answer) {
      this.frozen[pl] = this.time
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    sfx('pop')
    this.pop(this.q.choices[k], { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = true
    this.after(0.9, () => {
      this.wait = false
      this.frozen = [-9, -9]
      this.q = this.ask()
    })
  }

  /** The clock, in the player's half. */
  prompt(ctx, pl, a) { this.clock(ctx, pl, a, this.q.time, this.W / 2, 270, 78) }

  /** A clock face showing h:m at local (x, ly) with radius r, twelve towards the middle. */
  clock(ctx, pl, a, { h, m }, x, ly, r) {
    const c = this.sp(x, ly, pl)
    disc(ctx, c.x, c.y, r, '#FFFDF7', 4)
    for (let k = 0; k < 12; k++) {
      // Hour marks, rotated with the player so twelve is at the top of their view.
      const ang = a - Math.PI / 2 + (k / 12) * Math.PI * 2
      const p0 = { x: c.x + Math.cos(ang) * (r - 6), y: c.y + Math.sin(ang) * (r - 6) }, p1 = { x: c.x + Math.cos(ang) * (r - (k % 3 ? 12 : 18)), y: c.y + Math.sin(ang) * (r - (k % 3 ? 12 : 18)) }
      seg(ctx, p0.x, p0.y, p1.x, p1.y, C.ink, k % 3 ? 2 : 4)
    }
    const hourAng = a - Math.PI / 2 + (((h % 12) + m / 60) / 12) * Math.PI * 2, minAng = a - Math.PI / 2 + (m / 60) * Math.PI * 2
    seg(ctx, c.x, c.y, c.x + Math.cos(hourAng) * r * 0.5, c.y + Math.sin(hourAng) * r * 0.5, C.ink, 7)
    seg(ctx, c.x, c.y, c.x + Math.cos(minAng) * r * 0.8, c.y + Math.sin(minAng) * r * 0.8, PLAYER_COLOR[pl], 4)
    disc(ctx, c.x, c.y, 6, C.ink, 0, false)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      this.prompt(ctx, pl, a)
      const frozen = this.time - this.frozen[pl] < FREEZE
      this.q.choices.forEach((txt, k) => this.button(ctx, txt, this.slot(k), pl, this.wait && k === this.q.answer ? '#9BD37E' : frozen ? '#E8B0B8' : '#FFFDF7', 130))
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 15, { angle: a })
    }
  }
}
