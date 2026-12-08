// Head Count: a parade of critters hurries across the middle. Then a question: how many of this kind went by? Tap
// your answer; the first right answer scores 2, the second 1. The parades grow longer. First to ten.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { critter } from '../critters.js'
import { shuffle } from '../solo.js'

const GOAL = 10, R = 17, ANSWER_TIME = 6

export class HeadCount extends Scene {
  get hint() { return 'Count the critters going by · then tap how many' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.after(0.4, () => this.parade())
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  parade() {
    if (this.over) return
    this.round++
    const total = Math.min(24, 7 + this.round * 2), kinds = Math.min(4, 2 + Math.floor(this.round / 2)), speed = 120 + this.round * 12
    // Critters set off one after another from alternate sides, so they cannot all be counted at a glance.
    this.walkers = Array.from({ length: total }, (_, i) => {
      const dir = Math.random() < 0.5 ? 1 : -1
      return { kind: Math.floor(Math.random() * kinds), dir, y: this.midY + (Math.random() - 0.5) * this.H * 0.7, v: speed * (0.8 + Math.random() * 0.5), start: i * (3.6 / total) + Math.random() * 0.2, x: null }
    })
    const counts = [0, 1, 2, 3].map(k => this.walkers.filter(w => w.kind === k).length)
    const asked = shuffle([...Array(kinds).keys()]).find(k => counts[k] > 0)
    const answer = counts[asked]
    const near = shuffle([-2, -1, 1, 2, 3].map(d => answer + d).filter(n => n >= 0)).slice(0, 3)
    this.q = { kind: asked, answer, options: shuffle([answer, ...near]).sort((a, b) => a - b), picks: [null, null], at: null, done: false }
    this.phase = 'parade'
    this.t1 = this.time
    sfx('go')
  }

  ask() {
    this.phase = 'ask'
    this.t1 = this.time
    sfx('count')
  }

  /** Answer button k of player pl: its center in screen space. */
  choice(pl, k) {
    const n = this.q.options.length, w = Math.min(70, (this.W - 30) / n - 8)
    return { ...this.sp(this.W / 2 + (k - (n - 1) / 2) * (w + 8), 110, pl), w }
  }

  draw(ctx) {
    const t = this.time
    if (this.phase === 'parade') for (const w of this.walkers) {
      if (w.x === null) continue
      ctx.save()
      ctx.translate(w.x, w.y + Math.abs(Math.sin(t * 12 + w.start * 7)) * -4)
      // Walking sideways, so the critters read the same from both ends.
      ctx.rotate(w.dir * Math.PI / 2)
      critter(ctx, w.kind, '', R)
      ctx.restore()
    }
    if (!this.q) return
    for (const pl of PLAYERS) {
      const a = this.angle(pl), q = this.q
      if (this.phase === 'ask' || this.phase === 'show') {
        const p = this.sp(this.W / 2, this.H * 0.55, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        label(ctx, 'How many', -34, 0, 28)
        ctx.translate(70, 0)
        critter(ctx, q.kind, '', 22)
        ctx.restore()
        const lp = this.sp(this.W / 2 + 102, this.H * 0.55, pl)
        label(ctx, '?', lp.x, lp.y, 30, { angle: a })
        q.options.forEach((n, k) => {
          const b = this.choice(pl, k), mine = q.picks[pl] === n, right = this.phase === 'show' && n === q.answer
          box(ctx, b.x - b.w / 2, b.y - 28 + 4, b.w, 56, C.ink, { r: 16 })
          box(ctx, b.x - b.w / 2, b.y - 28, b.w, 56, right ? '#6CCB5F' : mine ? PLAYER_COLOR[pl] : C.cream, { stroke: C.ink, line: 3, r: 16 })
          label(ctx, `${n}`, b.x, b.y, 28, { fill: mine || right ? C.white : C.ink, outline: mine || right ? C.ink : null, angle: a })
        })
        if (this.phase === 'ask') {
          const left = Math.max(0, ANSWER_TIME - (t - this.t1))
          this.drawClock(ctx, left, ANSWER_TIME, 34, this.H - 130)
        }
      }
    }
    this.drawScore(ctx, this.score, this.H - 130, 22, this.W - 44)
  }

  touchDown(id, x, y, pl) {
    const q = this.q
    if (this.phase !== 'ask' || q.picks[pl] !== null) return
    for (let k = 0; k < q.options.length; k++) {
      const b = this.choice(pl, k)
      if (Math.abs(x - b.x) > b.w / 2 + 4 || Math.abs(y - b.y) > 32) continue
      q.picks[pl] = q.options[k]
      q.order = q.order ?? []
      q.order.push(pl)
      sfx('tap')
      buzz(8)
      if (q.picks.every(p => p !== null)) this.reveal()
      return
    }
  }

  reveal() {
    if (this.phase !== 'ask') return
    const q = this.q
    this.phase = 'show'
    let first = true
    for (const pl of q.order ?? []) {
      if (q.picks[pl] !== q.answer) {
        this.pop(`It was ${q.answer}`, { players: [pl], at: { x: this.W / 2, y: this.H * 0.82 }, size: 30, color: C.red, hold: 0.6 })
        continue
      }
      this.score[pl] += first ? 2 : 1
      this.pop(first ? 'Right first! +2' : 'Right! +1', { players: [pl], at: { x: this.W / 2, y: this.H * 0.82 }, size: 30, color: C.yellow, hold: 0.6 })
      const b = this.sp(this.W / 2, 110, pl)
      this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.yellow, C.white], first ? 18 : 10)
      first = false
    }
    for (const pl of PLAYERS) if (q.picks[pl] === null) this.pop(`It was ${q.answer}`, { players: [pl], at: { x: this.W / 2, y: this.H * 0.82 }, size: 30, hold: 0.6 })
    const best = this.score[0] === this.score[1] ? null : this.score[0] > this.score[1] ? 0 : 1
    if (best !== null && this.score[best] >= GOAL) return this.after(1.2, () => this.finish(best))
    this.after(2.2, () => this.parade())
  }

  tick(dt) {
    if (this.phase === 'parade') {
      const t = this.time - this.t1
      let moving = false
      for (const w of this.walkers) {
        if (t < w.start) {
          moving = true
          continue
        }
        if (w.x === null) w.x = w.dir > 0 ? this.field.x - R * 2 : this.field.x + this.W + R * 2
        w.x += w.dir * w.v * dt
        if (w.x > this.field.x - R * 3 && w.x < this.field.x + this.W + R * 3) moving = true
      }
      if (!moving) this.ask()
    } else if (this.phase === 'ask' && this.time - this.t1 > ANSWER_TIME) this.reveal()
  }
}
