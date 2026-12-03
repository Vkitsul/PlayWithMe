// Mancala (Kalah rules, see rules/mancala.js). Blue's pits are the row nearest Blue, Red's the row
// nearest Red; each store is on its owner's right. Tap one of your pits to sow its seeds.

import { Scene, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, label, circle } from '../draw.js'
import { View3D, Pieces, ball } from '../three-kit.js'
import { initial, legal, sow, store } from '../rules/mancala.js'

const SEED_COLORS = ['#FF8F3A', '#16A085', '#FFC93D', '#A86BF0', '#3FB8C9', '#FF9EB8']
const STEP = 0.13

export class Mancala extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap one of your pits to sow · last seed in your store: go again' }

  build() {
    // The board stands upright: each player's pits are on their left and their store is at their end.
    this.storeH = Math.max(44, Math.min(62, this.field.h * 0.075))
    this.step = Math.min(84, (this.field.h - 214 - this.storeH * 2) / 6)
    this.pitR = Math.min(this.step / 2 - 4, 37)
    this.gap = this.pitR * 2 + 34
    this.wide = this.gap / 2 + this.pitR + 14
    this.state = initial()
    this.state.turn = Math.random() < 0.5 ? 0 : 1
    this.anim = null
  }

  /** Screen center of a pit or store. */
  at(i) {
    const cx = this.w / 2, half = this.step * 3
    if (i === 6) return { x: cx, y: this.midY + half + this.storeH / 2 + 2 }
    if (i === 13) return { x: cx, y: this.midY - half - this.storeH / 2 - 2 }
    if (i < 6) return { x: cx - this.gap / 2, y: this.midY - half + (i + 0.5) * this.step }
    return { x: cx + this.gap / 2, y: this.midY + half - (i - 6.5) * this.step }
  }

  /** The board as it should look now: during sowing, seeds land one by one. */
  shown() {
    const a = this.anim
    if (!a) return this.state.board
    const b = a.from.slice()
    b[a.pit] = 0
    const landed = Math.min(a.path.length, Math.floor((this.time - a.t0) / STEP) + 1)
    for (let k = 0; k < landed; k++) b[a.path[k]]++
    return b
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'beach')
    const { wide: x, pitR } = this, cx = this.w / 2, h = this.step * 6 + this.storeH * 2 + 24, y = this.midY - h / 2
    box(ctx, cx - x + 2, y + 10, x * 2, h, 'rgba(36,33,59,0.35)', { r: 44 })
    box(ctx, cx - x, y, x * 2, h, '#B97A4A', { stroke: C.ink, line: 5, r: 44 })
    box(ctx, cx - x + 7, y + 7, x * 2 - 14, h - 14, '#D9995F', { r: 38 })
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(cx - x + 7, y + 7, x * 2 - 14, h - 14, 38)
    ctx.clip()
    for (let i = 0; i < 9; i++) {
      ctx.beginPath()
      ctx.ellipse(cx - x + (x * 2 * (i + 0.5)) / 9, this.midY, 5 + (i % 3) * 4, h * 0.5, 0, Math.PI / 2, Math.PI * 1.5)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(120,66,24,0.2)'
      ctx.stroke()
    }
    ctx.restore()
    for (let i = 0; i < 14; i++) {
      const p = this.at(i), owner = i <= 6 ? 0 : 1, store = i === 6 || i === 13, r = store ? this.storeH / 2 - 4 : pitR, half = store ? this.gap / 2 + pitR - 6 : pitR
      box(ctx, p.x - half - 3, p.y - r - 3, half * 2 + 6, r * 2 + 6, PLAYER_COLOR[owner], { r: r + 3 })
      box(ctx, p.x - half, p.y - r, half * 2, r * 2, '#7A4B2A', { stroke: C.ink, line: 3.5, r })
      box(ctx, p.x - half + 4, p.y - r + 8, half * 2 - 8, r * 2 - 11, '#935C35', { r: r - 5 })
    }
  }

  draw(ctx) {
    const b = this.shown(), turn = this.state.turn, small = this.pitR * 0.17
    this.v3 ??= new View3D(this, { floor: false })
    this.seeds3 ??= new Pieces(this.v3, c => ball(SEED_COLORS[c], small))
    this.seeds3.begin()
    for (let i = 0; i < 14; i++) {
      const p = this.at(i), n = b[i], isStore = i === 6 || i === 13
      // Seeds in a little spiral so every count looks different; crowded pits pile up a bit.
      for (let k = 0; k < Math.min(n, isStore ? 48 : 16); k++) {
        const a = k * 2.4, r = Math.sqrt(k)
        const at = isStore
          ? { x: p.x - this.gap / 2 - this.pitR + 30 + Math.floor(k / 3) * small * 1.75 + Math.sin(k * 5) * 1.5, y: p.y + ((k % 3) - 1) * small * 2.1 + Math.cos(k * 3) * 1.5 }
          : { x: p.x + Math.cos(a) * Math.min(r * small * 1.25, this.pitR - small - 6), y: p.y + 2 + Math.sin(a) * Math.min(r * small * 1.25, this.pitR - small - 6) }
        this.seeds3.put((k + i) % SEED_COLORS.length, at, k > 9 && !isStore ? 5 : 0)
      }
    }
    this.v3.draw(ctx)
    for (let i = 0; i < 14; i++) {
      const p = this.at(i), n = b[i], isStore = i === 6 || i === 13
      // Counts face the owner of the pit, on the outside of the board.
      const owner = i <= 6 ? 0 : 1, out = owner === 0 ? -1 : 1
      if (isStore) label(ctx, String(n), p.x - out * (this.gap / 2 + this.pitR - 30), p.y, 24, { angle: this.angle(owner), fill: C.white })
      else label(ctx, String(n), this.w / 2 + out * (this.wide + 20), p.y, 18, { angle: this.angle(owner) })
      if (!this.anim && !this.over && legal(this.state, i)) {
        circle(ctx, p.x, p.y, this.pitR + 3)
        ctx.strokeStyle = `rgba(255,225,77,${0.55 + 0.45 * Math.sin(this.time * 6)})`
        ctx.lineWidth = 5
        ctx.stroke()
      }
    }
    this.drawTurnBar(ctx, this.anim ? -1 : turn)
    this.drawTurnText(ctx, this.anim ? -1 : turn, Math.max(36, (this.H - this.step * 3 - this.storeH) / 2 - 2))
  }

  touchDown(id, x, y) {
    if (this.over || this.anim) return
    const s = this.state
    const pit = [...Array(14).keys()].find(i => legal(s, i) && Math.hypot(this.at(i).x - x, this.at(i).y - y) < this.pitR + 8)
    if (pit === undefined) return
    const next = sow(s, pit)
    this.anim = { from: s.board, pit, path: next.path, t0: this.time }
    buzz(10)
    this.after(STEP * next.path.length + 0.15, () => {
      this.anim = null
      const mover = s.turn
      this.state = { board: next.board, turn: next.turn }
      if (next.capture) {
        const c = this.at(next.capture.opposite)
        this.confetti(c.x, c.y, [PLAYER_COLOR[mover], C.white, C.yellow], 24)
        this.pop(`Capture +${next.capture.count}`, { players: [mover], size: 32, color: C.yellow })
        buzz(30)
      } else if (next.turn === mover && !next.over) this.pop('Again!', { players: [mover], size: 34, color: C.yellow, hold: 0.3 })
      if (next.over) {
        const a = next.board[store(0)], b = next.board[store(1)]
        this.finish(a === b ? null : a > b ? 0 : 1)
      }
    })
  }
}
