// Quick Math: the same little sum for both, four answers. First right tap takes the point; a wrong one freezes you.
// First to 7.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'

const WIN = 7, FREEZE = 1.6
const FILLS = ['#FFB0A0', '#A8D8FF', '#B8EBB0', '#E2C8FF']
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A question of difficulty `n` (0 and up): the text, the right answer and four choices. */
export function question(n) {
  const kinds = ['add', 'sub', 'count', ...(n > 1 ? ['gap', 'big'] : []), ...(n > 3 ? ['mul', 'three'] : []), ...(n > 6 ? ['div', 'mix'] : [])]
  const kind = kinds[rnd(0, kinds.length - 1)], top = 9 + n * 2
  let text, answer, shown = null
  if (kind === 'add') {
    const a = rnd(2, top), b = rnd(2, top)
    ;[text, answer] = [`${a} + ${b}`, a + b]
  } else if (kind === 'sub') {
    const b = rnd(2, top), r = rnd(1, top)
    ;[text, answer] = [`${b + r} − ${b}`, r]
  } else if (kind === 'count') {
    answer = rnd(5, Math.min(14, 8 + n))
    text = ''
    shown = answer
  } else if (kind === 'gap') {
    const a = rnd(2, top), r = rnd(2, top)
    ;[text, answer] = [`${a} + ? = ${a + r}`, r]
  } else if (kind === 'mul') {
    const a = rnd(2, 9), b = rnd(2, 9)
    ;[text, answer] = [`${a} × ${b}`, a * b]
  } else if (kind === 'three') {
    const [a, b, c] = [rnd(2, 9), rnd(2, 9), rnd(2, 9)]
    ;[text, answer] = [`${a} + ${b} + ${c}`, a + b + c]
  } else if (kind === 'div') {
    const b = rnd(2, 9), r = rnd(2, 9)
    ;[text, answer] = [`${b * r} ÷ ${b}`, r]
  } else if (kind === 'mix') {
    const a = rnd(2, 6), b = rnd(2, 6), c = rnd(1, 9)
    ;[text, answer] = [`${a} × ${b} + ${c}`, a * b + c]
  } else {
    const four = new Set()
    while (four.size < 4) four.add(rnd(11, 99))
    const choices = shuffle([...four])
    return { text: 'Biggest?', answer: Math.max(...choices), choices, shown: null }
  }
  // Wrong answers stay near the right one.
  const set = new Set([answer])
  while (set.size < 4) {
    const w = answer + [-10, -3, -2, -1, 1, 2, 3, 10][rnd(0, 7)]
    if (w >= 0) set.add(w)
  }
  return { text, answer, choices: shuffle([...set]), shown }
}

export class QuickMath extends Scene {
  get hint() { return 'Tap the right answer first · a wrong one freezes you' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.frozen = [-9, -9]
    this.miss = [null, null]
    this.state = 'wait'
    this.deal()
  }

  deal() {
    this.q = question(Math.floor(this.round / 1.4))
    this.dots = this.q.shown ? this.scatter(this.q.shown) : []
    this.round++
    this.t0 = this.time
    this.frozen = [-9, -9]
    this.miss = [null, null]
  }

  /** Stars spread over the board, in units of its half size. */
  scatter(n) {
    const spots = shuffle(Array.from({ length: 21 }, (_, i) => [(i % 7 - 3) / 3.5, (Math.floor(i / 7) - 1) / 1.6])).slice(0, n)
    return spots.map(([x, y]) => [x + (Math.random() - 0.5) * 0.1, y + (Math.random() - 0.5) * 0.14])
  }

  begin() {
    this.deal()
    this.state = 'play'
  }

  get board() {
    const top = this.H - 22, h = Math.min(168, (this.H - 60) * 0.44)
    return { x: 22, y: top - h, w: this.W - 44, h }
  }

  cell(i) {
    const b = this.board, h = b.y - 26 - 62, w = this.W - 44
    return { x: 22 + w * (i % 2 ? 0.76 : 0.24), y: 58 + h * (i < 2 ? 0.77 : 0.23), w: w * 0.46, h: h * 0.44 }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'stage')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const b = this.board
      box(ctx, b.x - 8, b.y - 12, b.w + 16, b.h + 20, 'rgba(10,6,40,0.5)', { r: 20 })
      box(ctx, b.x - 8, b.y - 6, b.w + 16, b.h + 14, '#B4773F', { stroke: C.ink, line: 5, r: 20 })
      box(ctx, b.x + 2, b.y + 4, b.w - 4, b.h - 6, '#2E6B52', { stroke: C.ink, line: 3, r: 12 })
      for (let i = 0; i < 6; i++) box(ctx, b.x + 16 + i * (b.w / 6.3), b.y + 14 + ((i * 31) % (b.h - 36)), b.w * 0.14, 5, 'rgba(255,255,255,0.05)', { r: 3 })
      // Chalk on the tray.
      box(ctx, b.x + b.w * 0.62, b.y - 5, 30, 8, '#FFFDF7', { stroke: C.ink, line: 2, r: 4 })
      box(ctx, b.x + b.w * 0.75, b.y - 5, 22, 8, '#FFD56B', { stroke: C.ink, line: 2, r: 4 })
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  star(ctx, r) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.5 : r
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    }
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.fillStyle = C.yellow
    ctx.fill()
  }

  draw(ctx) {
    const t = this.time, b = this.board, q = this.q, age = t - this.t0, inn = Math.min(1, Math.max(0, age / 0.25))
    for (const pl of PLAYERS) {
      const cold = t - this.frozen[pl] < FREEZE, mid = this.sp(b.x + b.w / 2, b.y + b.h / 2, pl)
      ctx.save()
      ctx.translate(mid.x, mid.y)
      ctx.rotate(this.angle(pl))
      if (this.state !== 'wait') {
        const s = inn < 1 ? inn * (1.25 - 0.25 * inn) : 1
        ctx.scale(s, s)
        if (q.shown) {
          label(ctx, 'How many?', 0, -b.h / 2 + 24, 20, { fill: '#DFF5E8', outline: null })
          ctx.translate(0, 12)
          const r = Math.min(13, b.h * 0.085)
          for (const [x, y] of this.dots) {
            ctx.save()
            ctx.translate(x * (b.w / 2 - 28), y * (b.h / 2 - 34))
            ctx.rotate(Math.sin(t * 2 + x * 9) * 0.2)
            this.star(ctx, r)
            ctx.restore()
          }
        } else label(ctx, q.text, 0, 2, Math.min(58, (b.w - 40) / (q.text.length * 0.58)), { fill: '#FFFDF7', outline: null })
      }
      ctx.restore()
      if (this.state === 'wait') continue
      q.choices.forEach((n, i) => {
        const c = this.cell(i), p = this.sp(c.x, c.y, pl), right = n === q.answer, show = this.state === 'show'
        const k = Math.min(1, Math.max(0, (age - 0.08 - i * 0.05) / 0.2))
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(this.angle(pl))
        const s = k * (show && right ? 1.06 + Math.sin(t * 9) * 0.04 : 1)
        ctx.scale(s, s)
        ctx.globalAlpha = (show && !right) || cold ? 0.45 : 1
        box(ctx, -c.w / 2, -c.h / 2 + 5, c.w, c.h, C.ink, { r: 22 })
        box(ctx, -c.w / 2, -c.h / 2 - 2, c.w, c.h, show && right ? C.yellow : FILLS[i], { stroke: C.ink, line: 4, r: 22 })
        box(ctx, -c.w / 2 + 14, -c.h / 2 + 5, c.w * 0.3, 7, 'rgba(255,255,255,0.65)', { r: 4 })
        label(ctx, String(n), 0, 0, Math.min(40, c.h * 0.58), { fill: C.ink, outline: null })
        if (this.miss[pl] === i && cold) label(ctx, '✕', c.w * 0.32, 0, 34, { fill: C.red })
        ctx.restore()
        if (show && right && this.by === pl) {
          circle(ctx, p.x, p.y, c.h * 0.72 + Math.sin(t * 8) * 3)
          ctx.lineWidth = 5
          ctx.strokeStyle = C.yellow
          ctx.stroke()
        }
      })
    }
    this.drawScore(ctx, this.score, 28, 24)
  }

  touchDown(id, x, y, pl) {
    if (this.state !== 'play' || this.time - this.t0 < 0.4 || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl)
    this.q.choices.forEach((n, i) => {
      const c = this.cell(i)
      if (this.state !== 'play' || Math.abs(l.x - c.x) > c.w / 2 + 4 || Math.abs(l.y - c.y) > c.h / 2 + 5) return
      if (n === this.q.answer) this.award(pl, i)
      else {
        this.miss[pl] = i
        this.frozen[pl] = this.time
        this.pop('Frozen!', { players: [pl], size: 38, color: '#BFE8FF', hold: 0.4 })
        sfx('splat')
        buzz(30)
      }
    })
  }

  award(pl, i) {
    const c = this.cell(i), p = this.sp(c.x, c.y, pl)
    this.state = 'show'
    this.by = pl
    this.score[pl]++
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 26)
    this.pop('Right!', { players: [pl], size: 38, color: C.yellow })
    this.pop('Too slow!', { players: [other(pl)], size: 30 })
    buzz(20)
    this.after(1.2, () => {
      if (this.score[pl] >= WIN) return this.finish(pl)
      this.deal()
      this.state = 'play'
    })
  }
}
