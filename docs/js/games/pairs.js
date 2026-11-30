// Pairs: turn over two cards; a match keeps them and you go again. Most pairs wins.

import { Scene, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, disc } from '../draw.js'

const COLS = 4, ROWS = 5
const ICON_COLORS = ['#FF8F3A', '#16A085', '#37B26C', '#FFC93D', '#FF5A6B', '#3FB8C9', '#A86BF0', '#3E8BFF', '#FF9EB8', '#F2A93B']

/** Ten simple shapes, centered on (0, 0) with size s. */
function icon(ctx, k, s) {
  ctx.fillStyle = ICON_COLORS[k]
  ctx.strokeStyle = C.ink
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.beginPath()
  switch (k) {
    case 0: ctx.arc(0, 0, s, 0, Math.PI * 2); break
    case 1: ctx.roundRect(-s, -s, s * 2, s * 2, 4); break
    case 2: ctx.moveTo(0, -s); ctx.lineTo(s, s * 0.8); ctx.lineTo(-s, s * 0.8); ctx.closePath(); break
    case 3:
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? s * 0.45 : s * 1.1
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      ctx.closePath()
      break
    case 4:
      ctx.moveTo(0, s * 0.9)
      ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.6, -s * 1.2, 0, -s * 0.45)
      ctx.bezierCurveTo(s * 0.6, -s * 1.2, s * 1.4, -s * 0.1, 0, s * 0.9)
      break
    case 5: ctx.moveTo(0, -s * 1.1); ctx.lineTo(s * 0.8, 0); ctx.lineTo(0, s * 1.1); ctx.lineTo(-s * 0.8, 0); ctx.closePath(); break
    case 6: ctx.arc(0, 0, s, Math.PI * 0.35, Math.PI * 1.65); ctx.arc(s * 0.45, 0, s * 0.8, Math.PI * 1.55, Math.PI * 0.45, true); break
    case 7: ctx.moveTo(0, -s * 1.1); ctx.bezierCurveTo(s * 1.2, s * 0.2, s * 0.7, s, 0, s); ctx.bezierCurveTo(-s * 0.7, s, -s * 1.2, s * 0.2, 0, -s * 1.1); break
    case 8:
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5
        ctx.moveTo(Math.cos(a) * s * 0.55 + s * 0.42, Math.sin(a) * s * 0.55)
        ctx.arc(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.42, 0, Math.PI * 2)
      }
      break
    default: ctx.moveTo(s * 0.2, -s * 1.1); ctx.lineTo(-s * 0.7, s * 0.15); ctx.lineTo(0, s * 0.15); ctx.lineTo(-s * 0.2, s * 1.1); ctx.lineTo(s * 0.7, -s * 0.15); ctx.lineTo(0, -s * 0.15); ctx.closePath()
  }
  ctx.fill()
  ctx.stroke()
  if (k === 8) disc(ctx, 0, 0, s * 0.32, C.yellow, 2, false)
}

export class Pairs extends Scene {
  get countdown() { return false }
  get hint() { return 'Turn two cards · a pair is yours and you go again' }

  build() {
    this.cw = Math.min((this.W - 40) / COLS, (this.field.h * 0.62) / ROWS)
    this.bx = this.field.x + (this.W - this.cw * COLS) / 2
    this.by = this.midY - (this.cw * ROWS) / 2
    const deck = [...Array(10).keys()].flatMap(k => [k, k])
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    this.cards = deck.map(k => ({ k, up: 0, owner: -1 }))
    this.picked = []
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.score = [0, 0]
    this.locked = false
  }

  center(i) { return { x: this.bx + ((i % COLS) + 0.5) * this.cw, y: this.by + (Math.floor(i / COLS) + 0.5) * this.cw } }

  drawStatic(ctx) {
    ctx.fillStyle = '#3B3F7A'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  draw(ctx) {
    const s = this.cw * 0.86
    this.cards.forEach((card, i) => {
      const c = this.center(i)
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.scale(Math.abs(Math.cos(card.up * Math.PI)) || 0.04, 1)
      const face = card.up > 0.5
      box(ctx, -s / 2 + 1.5, -s / 2 + 3, s, s, 'rgba(36,33,59,0.35)', { r: 12 })
      if (face) {
        box(ctx, -s / 2, -s / 2, s, s, C.cream, { stroke: card.owner >= 0 ? PLAYER_COLOR[card.owner] : C.ink, line: card.owner >= 0 ? 5 : 3, r: 12 })
        icon(ctx, card.k, s * 0.26)
      } else {
        box(ctx, -s / 2, -s / 2, s, s, C.ink, { stroke: C.ink, line: 3, r: 12 })
        box(ctx, -s / 2 + 5, -s / 2 + 5, s - 10, s - 10, null, { stroke: C.cream, line: 2, r: 8 })
        disc(ctx, 0, 0, s * 0.18, C.yellow, 2.5, false)
        for (const side of [-1, 1]) disc(ctx, side * s * 0.06, -s * 0.03, s * 0.03, C.ink, 0, false)
      }
      ctx.restore()
    })
    this.drawTurnBar(ctx, this.turn)
    const infoY = (this.H - (this.cw * ROWS) / 2) / 2
    this.drawTurnText(ctx, this.turn, infoY + 18)
    this.drawScore(ctx, this.score, infoY - 22, 28)
  }

  touchDown(id, x, y) {
    if (this.over || this.locked) return
    const c = Math.floor((x - this.bx) / this.cw), r = Math.floor((y - this.by) / this.cw)
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return
    const i = r * COLS + c, card = this.cards[i]
    if (card.up > 0 || this.picked.includes(i)) return
    this.picked.push(i)
    this.tween(card, 'up', 1, 0.25)
    buzz(8)
    if (this.picked.length < 2) return
    this.locked = true
    const [a, b] = this.picked.map(j => this.cards[j])
    this.picked = []
    if (a.k === b.k) {
      this.after(0.35, () => {
        a.owner = b.owner = this.turn
        this.score[this.turn]++
        this.pop('Pair!', { players: [this.turn], size: 40, color: C.yellow, hold: 0.3 })
        buzz(25)
        this.locked = false
        if (this.cards.every(k => k.owner >= 0)) this.finish(this.score[0] === this.score[1] ? null : this.score[0] > this.score[1] ? 0 : 1)
      })
    } else {
      this.after(1.0, () => {
        this.tween(a, 'up', 0, 0.25)
        this.tween(b, 'up', 0, 0.25)
        this.turn = other(this.turn)
        this.locked = false
      })
    }
  }
}
