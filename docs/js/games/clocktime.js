// Clock Time: a clock shows a time and four digital times sit under it. Tap the one it shows; tricky wrong ones swap
// the hands or are five minutes out. First right answer scores, a wrong tap freezes you for a while, so that
// guessing does not pay. Every fifth question is golden and counts twice. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg, wrapLines } from '../draw.js'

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
    this.missed = [[], []]
    this.qn = 1
    this.q = this.ask()
  }

  get golden() { return this.qn % 5 === 0 }

  /** The next question: { choices, answer } plus whatever `prompt` draws. */
  ask() { return question() }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  slot(k) { return { x: this.W / 2 + (k % 2 ? 82 : -82), y: k < 2 ? 130 : 75 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl), k = [0, 1, 2, 3].find(k => Math.abs(this.slot(k).x - l.x) < 80 && Math.abs(this.slot(k).y - l.y) < 27)
    if (k === undefined || this.missed[pl].includes(k)) return
    if (k !== this.q.answer) {
      this.frozen[pl] = this.time
      this.missed[pl].push(k)
      sfx('splat')
      return buzz(30)
    }
    this.score[pl] += this.golden ? 2 : 1
    sfx('cheer')
    this.joy = { pl, t: this.time }
    const p = this.sp(this.slot(k).x, this.slot(k).y, pl), mine = this.sp(this.W / 2 - 60, 24, pl)
    this.spark(p.x, p.y, 1, C.yellow)
    this.starTrail(p, mine, this.golden ? 7 : 4)
    this.pop(this.golden ? '+2!' : ['Yes!', 'Right!', 'Got it!'][this.qn % 3], { players: [pl], size: 30, color: C.yellow, hold: 0.3, at: { x: this.W / 2, y: 182 } })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = true
    this.after(0.9, () => {
      this.wait = false
      this.frozen = [-9, -9]
      this.missed = [[], []]
      this.qn++
      this.q = this.ask()
    })
  }

  /** The clock, in the player's half. */
  prompt(ctx, pl, a) { this.clock(ctx, pl, a, this.q.time, this.W / 2, 270, 78) }

  /** A question written on a card, in as many lines as it takes. */
  card(ctx, pl, a, text) {
    const size = text.length > 44 ? 22 : 26, lines = wrapLines(ctx, text, size, this.W - 76)
    this.panel(ctx, pl, a, 114, () => lines.forEach((l, i) => label(ctx, l, 0, 6 + (i - (lines.length - 1) / 2) * size * 1.2, size, { fill: C.ink, outline: null })))
  }

  /** Seconds since this question came up. */
  get age() { return this.time - (this.askedAt ?? this.time) }

  /** The card a question stands on, h high; `paint` draws on it with the middle of the card at the origin. */
  panel(ctx, pl, a, h, paint) {
    const p = this.sp(this.W / 2, Math.min(264, this.H - h / 2 - 23), pl), w = this.W - 40, top = -h / 2 - 1
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    // The mascot peeks over the card: it reads along, sulks after a wrong tap and hops for a right one.
    const won = this.wait && this.joy?.pl === pl, cold = !this.wait && this.time - this.frozen[pl] < FREEZE
    blob(ctx, 42 - w / 2, top - 8 - (won ? Math.abs(Math.sin(this.time * 12)) * 5 : 0), 19, PLAYER_COLOR[pl], { mood: cold ? 'sad' : won ? 'happy' : 'wow', blink: (this.time + pl) % 3.7 > 3.58, look: { x: 0, y: this.wait ? -200 : 60 } })
    box(ctx, -w / 2, top + 6, w, h, C.ink, { r: 22 })
    box(ctx, -w / 2, top, w, h, this.golden ? '#FFE9A8' : C.cream, { stroke: C.ink, line: 4, r: 22 })
    box(ctx, -62, top - 16, 124, 28, this.golden ? C.yellow : PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 14 })
    label(ctx, this.golden ? '★ 2 points' : `Question ${this.qn}`, 0, top - 2, 15, this.golden ? { fill: C.ink, outline: null } : {})
    for (const d of [-12, 12]) box(ctx, 42 - w / 2 + d - 6, top - 7, 12, 14, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 6 })
    paint()
    ctx.restore()
  }

  /** An answer, as a toy block that goes down under a finger. */
  answer(ctx, text, slot, pl, a, fill, dim) {
    const p = this.sp(slot.x, slot.y, pl), down = [...this.presses.values()].some(f => Math.abs(f.x - p.x) < 78 && Math.abs(f.y - p.y) < 25) ? 4 : 0
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    if (dim) ctx.globalAlpha = 0.55
    box(ctx, -77, -19, 154, 45, C.ink, { r: 15 })
    box(ctx, -77, -24 + down, 154, 45, fill, { stroke: C.ink, line: 3.5, r: 15 })
    label(ctx, text, 0, -1 + down, text.length > 9 ? 20 : 23, { fill: C.ink, outline: null })
    ctx.restore()
  }

  /** Seven stars to fill in each half: mine on the left, theirs on the right. */
  stars(ctx, pl, a) {
    const c = this.sp(this.W / 2, 24, pl)
    box(ctx, c.x - 118, c.y - 13, 236, 26, 'rgba(36,33,59,0.62)', { r: 13 })
    for (const who of PLAYERS) for (let i = 0; i < GOAL; i++) {
      const side = who === pl ? -1 : 1, p = this.sp(this.W / 2 + side * (14 + i * 15), 24, pl), on = i < this.score[who]
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      ctx.beginPath()
      for (let s = 0; s < 10; s++) ctx.lineTo(Math.sin(s * Math.PI / 5) * (s % 2 ? 4 : 8.5), -Math.cos(s * Math.PI / 5) * (s % 2 ? 4 : 8.5))
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.fillStyle = on ? PLAYER_COLOR[who] : 'rgba(255,255,255,0.45)'
      ctx.fill()
      ctx.restore()
    }
  }

  /** False where the numbers would give the game away. */
  get numbered() { return true }

  /** A clock face showing h:m at local (x, ly) with radius r, twelve towards the middle. */
  clock(ctx, pl, a, { h, m }, x, ly, r) {
    const c = this.sp(x, ly, pl)
    // An alarm clock: two bells, feet, a colored rim, and the four numbers that matter.
    this.facing(ctx, x, ly, pl, () => {
      for (const e of [-1, 1]) {
        seg(ctx, e * r * 0.55, r * 0.85, e * r * 0.8, r * 1.14, C.ink, 7)
        ctx.save()
        ctx.rotate(e * 0.62)
        disc(ctx, 0, -r * 1.1, r * 0.26, '#FFC93D', 3.5, false)
        ctx.restore()
      }
      disc(ctx, 0, 0, r * 1.12, PLAYER_COLOR[pl], 4)
      disc(ctx, 0, 0, r * 0.98, '#FFFDF7', 3, false)
      if (this.numbered) for (const [n, u, v] of [['12', 0, -1], ['3', 1, 0], ['6', 0, 1], ['9', -1, 0]]) label(ctx, n, u * r * 0.68, v * r * 0.68, r * 0.24, { fill: C.ink, outline: null })
    })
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
    // The answers of a new question pop in one after the other; a wrong one shakes its head.
    if (this.asked !== this.qn) (this.asked = this.qn), (this.askedAt = this.time)
    for (const pl of PLAYERS) {
      const a = this.angle(pl)
      // The question swings in on a spring, and shakes its head at a wrong tap.
      const age = this.age, c = this.sp(this.W / 2, 250, pl), grow = 1 - Math.exp(-age * 8) * Math.cos(age * 17), hit = this.time - this.frozen[pl], no = hit < 0.5 ? Math.sin(hit * 40) * (0.5 - hit) : 0
      ctx.save()
      ctx.translate(c.x + no * 16, c.y)
      ctx.rotate(Math.exp(-age * 5) * Math.sin(age * 13) * 0.12 + no * 0.06)
      ctx.scale(grow, grow)
      ctx.translate(-c.x, -c.y)
      this.prompt(ctx, pl, a)
      ctx.restore()
      const cold = 1 - (this.time - this.frozen[pl]) / FREEZE, frozen = cold > 0 && !this.wait
      this.q.choices.forEach((text, k) => {
        const right = k === this.q.answer && (this.wait || this.over), out = this.missed[pl].includes(k)
        const p = this.sp(this.slot(k).x, this.slot(k).y, pl), born = Math.max(0, Math.min(1, (this.time - this.askedAt - k * 0.05) / 0.16)), ago = this.time - this.frozen[pl]
        const size = (0.6 + 0.4 * born) * (right && this.wait ? 1.05 : 1), shake = k === this.missed[pl].at(-1) && ago < 0.4 ? Math.sin(ago * 45) * (0.4 - ago) * 22 : 0
        ctx.save()
        ctx.translate(p.x + shake, p.y)
        ctx.scale(size, size)
        ctx.translate(-p.x, -p.y)
        this.answer(ctx, text, this.slot(k), pl, a, right ? '#9BE37E' : out ? '#FF9AA5' : frozen ? '#CFE6F5' : C.white, !right && (out || this.wait))
        ctx.restore()
      })
      // The time left until a wrong tap is forgiven.
      if (frozen) {
        const b = this.sp(this.W / 2, 166, pl)
        box(ctx, b.x - 80, b.y - 5, 160, 10, C.ink, { r: 5 })
        box(ctx, b.x - 78 * cold, b.y - 3, 156 * cold, 6, '#8FD8FF', { r: 3 })
      }
      this.stars(ctx, pl, a)
      this.drawMascot(ctx, pl, !frozen)
    }
  }
}
