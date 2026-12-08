// Petal Words: guess the hidden word one letter at a time, with its theme as a clue. Every wrong letter blows a
// petal off the flower. Solve a word for points and two petals back; the run ends when the last petal falls.

import { buzz, sfx } from '../engine.js'
import { C, circle, label } from '../draw.js'
import { Solo, face, shuffle, tile } from '../solo.js'
import { THEMES } from './words.js'

export const PETALS = 7
const KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', PER_ROW = 7, PETAL_COLORS = ['#FF9EC4', '#FFC93D', '#FF9E5E', '#B98CFF', '#7FB2FF', '#6CCB5F', '#FF7A85']
export const WORDS = Object.entries(THEMES).flatMap(([theme, list]) => list.split(' ').filter(w => w.length >= 4).map(word => ({ word, theme })))

export class PetalWords extends Solo {
  get hint() { return 'Tap letters to guess the word · wrong letters cost a petal' }

  build() {
    const a = this.area
    this.score = 0
    this.solvedCount = 0
    this.petals = PETALS
    this.falling = []
    this.deck = shuffle([...WORDS])
    const kw = Math.min(48, (a.w - 16) / PER_ROW - 6), kh = 48
    this.keys = [...KEYS].map((ch, i) => {
      const row = Math.floor(i / PER_ROW), inRow = Math.min(PER_ROW, KEYS.length - row * PER_ROW), col = i % PER_ROW
      return { ch, x: this.w / 2 + (col - (inRow - 1) / 2) * (kw + 6) - kw / 2, y: a.y + a.h - (4 - row) * (kh + 8) - 4, w: kw, h: kh }
    })
    this.flower = { x: this.w / 2, y: a.y + Math.min(130, a.h * 0.24) }
    this.wordY = this.flower.y + 112
    this.deal()
  }

  deal() {
    this.target = this.deck.pop() ?? (this.deck = shuffle([...WORDS])).pop()
    this.tried = new Set()
    this.busy = false
  }

  drawStatic(ctx) { this.backdrop(ctx, 'garden') }

  touchDown(id, x, y) {
    if (this.busy || this.over) return
    const k = this.keys.find(k => x >= k.x - 3 && x <= k.x + k.w + 3 && y >= k.y - 3 && y <= k.y + k.h + 3)
    if (!k || this.tried.has(k.ch)) return
    this.tried.add(k.ch)
    const word = this.target.word
    if (word.includes(k.ch)) {
      sfx('pop')
      buzz(6)
      if ([...word].every(ch => this.tried.has(ch))) this.solve()
      return
    }
    // A wrong letter: the next petal round the flower blows away.
    this.petals--
    this.falling.push({ i: this.petals, t0: this.time, dir: Math.random() < 0.5 ? -1 : 1 })
    sfx('splat')
    buzz(20)
    if (this.petals > 0) return
    this.busy = true
    for (const ch of word) this.tried.add(ch)
    this.say(word, this.w / 2, this.wordY - 60, { size: 30, color: '#FF7A85', hold: 1 })
    this.after(1.8, () => this.finish(this.score))
  }

  solve() {
    const gain = 10 + this.petals
    this.score += gain
    this.solvedCount++
    this.petals = Math.min(PETALS, this.petals + 2)
    this.busy = true
    this.bumpHud()
    this.confetti(this.w / 2, this.wordY, [C.yellow, C.white, '#FF9EC4'], 30)
    this.say(`+${gain}`, this.w / 2, this.wordY - 56, { size: 34, color: C.yellow, hold: 0.5 })
    sfx('cheer')
    this.after(1.2, () => this.deal())
  }

  drawPetal(ctx, x, y, a, i, alpha = 1) {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.beginPath()
    ctx.ellipse(0, -34, 15, 26, 0, 0, Math.PI * 2)
    ctx.fillStyle = PETAL_COLORS[i % PETAL_COLORS.length]
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    const t = this.time, f = this.flower, sway = Math.sin(t * 1.6) * 0.05
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(f.x, f.y + 20)
    ctx.quadraticCurveTo(f.x - 18, f.y + 60, f.x - 4, this.wordY - 34)
    ctx.stroke()
    ctx.strokeStyle = '#4FA845'
    ctx.lineWidth = 5
    ctx.stroke()
    for (let i = 0; i < this.petals; i++) this.drawPetal(ctx, f.x, f.y, sway + (i / PETALS) * Math.PI * 2, i)
    this.falling = this.falling.filter(p => t - p.t0 < 1.4)
    for (const p of this.falling) {
      const e = t - p.t0
      this.drawPetal(ctx, f.x + p.dir * e * 90 + Math.sin(e * 6) * 14, f.y + e * e * 160, (p.i / PETALS) * Math.PI * 2 + p.dir * e * 3, p.i, 1 - e / 1.4)
    }
    circle(ctx, f.x, f.y, 24)
    ctx.fillStyle = C.yellow
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    face(ctx, f.x, f.y + 1, 26, { mood: this.petals <= 2 ? 'sad' : this.busy && this.petals ? 'wow' : 'happy', blink: t % 3.4 > 3.28 })
    label(ctx, this.target.theme, this.w / 2, this.wordY - 46, 18, { fill: C.white })
    const word = this.target.word, n = word.length, s = Math.min(42, (this.area.w - 20) / n - 6)
    ;[...word].forEach((ch, i) => {
      const x = this.w / 2 + (i - (n - 1) / 2) * (s + 6) - s / 2, shown = this.tried.has(ch)
      tile(ctx, x, this.wordY - s / 2, s, s, shown ? C.cream : 'rgba(255,255,255,0.55)', { r: 9, depth: 3 })
      if (shown) label(ctx, ch, x + s / 2, this.wordY - 2, s * 0.6, { fill: this.petals || !this.busy ? C.ink : '#E8303F', outline: null })
    })
    for (const k of this.keys) {
      const used = this.tried.has(k.ch), hit = used && word.includes(k.ch)
      tile(ctx, k.x, k.y, k.w, k.h - 4, used ? (hit ? '#8FD8A8' : '#B9B2C8') : C.cream, { r: 10, depth: used ? 2 : 4, light: used ? null : undefined })
      label(ctx, k.ch, k.x + k.w / 2, k.y + k.h / 2 - 3, 22, { fill: used ? 'rgba(36,33,59,0.5)' : C.ink, outline: null })
    }
    this.drawHud(ctx, this.score, { extra: ['WORDS', `${this.solvedCount}`] })
  }
}
