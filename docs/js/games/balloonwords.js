// Balloon Words: guess the hidden word one letter at a time. Each wrong letter pops one of the balloons holding the
// blob up; a solved word brings one back. The run ends when the last balloon goes.

import { buzz, sfx } from '../engine.js'
import { C, blob, box, circle, label, seg } from '../draw.js'
import { Solo, shuffle } from '../solo.js'
import { THEMES } from './words.js'

const START = 6, MAX = 7, KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A', '#FF9EC4']

export class BalloonWords extends Solo {
  get hint() { return 'Tap letters to guess the word · a wrong letter pops a balloon' }

  build() {
    const a = this.area
    this.score = 0
    this.balloons = Array.from({ length: START }, (_, i) => ({ color: COLORS[i], born: -9 }))
    this.bag = shuffle(Object.entries(THEMES).flatMap(([theme, words]) => words.split(' ').map(word => ({ theme, word }))))
    this.key = Math.min(36, Math.floor((a.w - 9 * 4 - 8) / 10))
    this.keyY = a.y + a.h - 3 * (this.key * 1.25 + 6) - 6
    this.blobY = a.y + (this.keyY - a.y) * 0.4
    this.fall = null
    this.solved = 0
    this.next()
  }

  next() {
    const pick = this.bag.pop() ?? { theme: 'Animals', word: 'CAT' }
    this.theme = pick.theme
    this.word = pick.word
    this.tried = new Set()
    this.locked = false
  }

  /** Where key `ch` sits on the keyboard. */
  keyAt(ch) {
    const r = KEYS.findIndex(row => row.includes(ch)), row = KEYS[r], i = row.indexOf(ch), k = this.key
    return { x: this.w / 2 + (i - (row.length - 1) / 2) * (k + 4) - k / 2, y: this.keyY + r * (k * 1.25 + 6), w: k, h: k * 1.25 }
  }

  drawStatic(ctx) { this.backdrop(ctx, 'sky') }

  touchDown(id, x, y) {
    if (this.locked || this.fall) return
    for (const ch of KEYS.join('')) {
      const k = this.keyAt(ch)
      if (x >= k.x - 2 && x <= k.x + k.w + 2 && y >= k.y - 3 && y <= k.y + k.h + 3) return this.guess(ch)
    }
  }

  guess(ch) {
    if (this.tried.has(ch)) return buzz(4)
    this.tried.add(ch)
    const hits = [...this.word].filter(c => c === ch).length
    if (hits) {
      this.score += 10 * hits
      this.bumpHud()
      sfx('tick')
      buzz(6)
      if ([...this.word].every(c => this.tried.has(c))) return this.solve()
      return
    }
    const b = this.balloons.pop()
    const p = this.balloonAt(this.balloons.length, this.balloons.length + 1)
    this.puff(p.x, p.y, b.color, 10, 6)
    sfx('pop')
    buzz(16)
    this.shake(3)
    if (this.balloons.length) return
    this.locked = true
    this.fall = this.time
    this.say(this.word, this.w / 2, this.keyY - 40, { size: 32, color: C.yellow, hold: 0.8 })
    this.after(1.6, () => this.finish(this.score))
  }

  solve() {
    this.locked = true
    this.solved++
    const bonus = 30 + 5 * this.word.length
    this.score += bonus
    this.bumpHud()
    this.confetti(this.w / 2, this.blobY + 80, [C.yellow, C.white, C.blue], 24)
    this.say(`+${bonus}`, this.w / 2, this.blobY + 40, { size: 34, color: C.yellow, hold: 0.3 })
    if (this.balloons.length < MAX) this.after(0.4, () => this.balloons.push({ color: COLORS[this.balloons.length % COLORS.length], born: this.time }))
    this.after(1.1, () => this.next())
  }

  /** Balloon i of n, fanned out above the blob. */
  balloonAt(i, n) {
    const a = n > 1 ? (i / (n - 1) - 0.5) * 1.6 : 0, t = this.time
    return { x: this.w / 2 + Math.sin(a) * 78 + Math.sin(t * 1.3 + i) * 3, y: this.blobY - 70 - Math.cos(a) * 56 + Math.sin(t * 1.7 + i * 2) * 3 }
  }

  draw(ctx) {
    const t = this.time, n = this.balloons.length
    const drop = this.fall === null ? 0 : 600 * (t - this.fall) ** 2, by = this.blobY + drop + Math.sin(t * 1.5) * 4
    this.balloons.forEach((b, i) => {
      const p = this.balloonAt(i, n), r = 24 * Math.min(1, (t - b.born) / 0.25)
      seg(ctx, p.x, p.y + r, this.w / 2, by - 18, 'rgba(36,33,59,0.6)', 2)
      ctx.beginPath()
      ctx.ellipse(p.x, p.y, r * 0.86, r, 0, 0, Math.PI * 2)
      ctx.fillStyle = b.color
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, p.x - r * 0.3, p.y - r * 0.4, r * 0.18)
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fill()
    })
    blob(ctx, this.w / 2, by, 26, C.blue, { mood: this.fall !== null ? 'sad' : n <= 2 ? 'wow' : 'happy', blink: t % 3.4 > 3.28 })
    // The word, with the theme above it.
    const wy = (this.blobY + this.keyY) / 2, k = Math.min(42, (this.area.w - 20) / this.word.length - 6)
    label(ctx, this.theme.toUpperCase(), this.w / 2, wy, 15, { fill: C.yellow })
    ;[...this.word].forEach((c, i) => {
      const x = this.w / 2 + (i - (this.word.length - 1) / 2) * (k + 6), y = wy + 22
      box(ctx, x - k / 2, y, k, k * 1.2, 'rgba(255,255,255,0.9)', { stroke: C.ink, line: 3, r: 8 })
      if (this.tried.has(c) || this.fall !== null) label(ctx, c, x, y + k * 0.62, k * 0.7, { fill: this.tried.has(c) ? C.ink : '#E8303F', outline: null })
    })
    for (const ch of KEYS.join('')) {
      const key = this.keyAt(ch), used = this.tried.has(ch), good = used && this.word.includes(ch)
      box(ctx, key.x, key.y + 3, key.w, key.h, C.ink, { r: 8 })
      box(ctx, key.x, key.y + (used ? 2 : 0), key.w, key.h, used ? (good ? '#6CCB5F' : '#9A95B0') : C.cream, { stroke: C.ink, line: 2.5, r: 8 })
      label(ctx, ch, key.x + key.w / 2, key.y + key.h / 2 + (used ? 3 : 1), key.w * 0.55, { fill: used ? C.white : C.ink, outline: null })
    }
    this.drawHud(ctx, this.score, { extra: ['WORDS', `${this.solved}`] })
  }
}
