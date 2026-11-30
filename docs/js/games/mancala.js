// Mancala (Kalah rules, see rules/mancala.js). Blue's pits are the row nearest Blue, Red's the row
// nearest Red; each store is on its owner's right. Tap one of your pits to sow its seeds.

import { Scene, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, circle } from '../draw.js'
import { View3D, Pieces, ball } from '../three-kit.js'
import { initial, legal, sow, store } from '../rules/mancala.js'

const SEED_COLORS = ['#FF8F3A', '#16A085', '#FFC93D', '#A86BF0', '#3FB8C9', '#FF9EB8']
const STEP = 0.13

export class Mancala extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap one of your pits to sow · last seed in your store: go again' }

  build() {
    this.storeW = 46
    this.step = (this.W - this.storeW * 2 - 8) / 6
    this.pitR = Math.min(this.step / 2 - 3, 30)
    this.rowGap = this.pitR * 2 + 16
    this.state = initial()
    this.state.turn = Math.random() < 0.5 ? 0 : 1
    this.anim = null
  }

  /** Screen center of a pit or store. */
  at(i) {
    const left = this.field.x + 4 + this.storeW
    if (i === 6) return { x: this.field.x + this.W - 4 - this.storeW / 2, y: this.midY }
    if (i === 13) return { x: this.field.x + 4 + this.storeW / 2, y: this.midY }
    if (i < 6) return { x: left + (i + 0.5) * this.step, y: this.midY + this.rowGap / 2 }
    return { x: left + (12 - i + 0.5) * this.step, y: this.midY - this.rowGap / 2 }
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
    ctx.fillStyle = '#2B2D4F'
    ctx.fillRect(0, 0, this.w, this.h)
    const h = this.rowGap * 2 + 20
    box(ctx, this.field.x, this.midY - h / 2, this.W, h, '#B97A4A', { stroke: C.ink, line: 4, r: h / 2.4 })
    for (let i = 0; i < 14; i++) {
      const p = this.at(i)
      if (i === 6 || i === 13) box(ctx, p.x - this.storeW / 2 + 4, this.midY - this.rowGap + 6, this.storeW - 8, this.rowGap * 2 - 12, '#7A4B2A', { stroke: C.ink, line: 3, r: this.storeW / 2 - 4 })
      else {
        circle(ctx, p.x, p.y, this.pitR)
        ctx.fillStyle = '#7A4B2A'
        ctx.fill()
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
  }

  draw(ctx) {
    const b = this.shown(), turn = this.state.turn
    this.v3 ??= new View3D(this, { floor: false })
    this.seeds3 ??= new Pieces(this.v3, c => ball(SEED_COLORS[c], 4.4))
    this.seeds3.begin()
    for (let i = 0; i < 14; i++) {
      const p = this.at(i), n = b[i], isStore = i === 6 || i === 13
      // Seeds in a little spiral so every count looks different; crowded pits pile up a bit.
      for (let k = 0; k < Math.min(n, isStore ? 40 : 14); k++) {
        const a = k * 2.4, r = Math.sqrt(k) * (isStore ? 5 : 5.5)
        const sx = p.x + Math.cos(a) * Math.min(r, isStore ? this.storeW / 2 - 12 : this.pitR - 7)
        const sy = p.y + Math.sin(a) * Math.min(r * (isStore ? 2.2 : 1), isStore ? this.rowGap - 18 : this.pitR - 7)
        this.seeds3.put((k + i) % SEED_COLORS.length, { x: sx, y: sy }, k > 9 ? 5 : 0)
      }
    }
    this.v3.draw(ctx)
    for (let i = 0; i < 14; i++) {
      const p = this.at(i), n = b[i], isStore = i === 6 || i === 13
      // Counts face the owner of the pit, on the outside of the board.
      const owner = i <= 6 ? 0 : 1
      const off = isStore ? 0 : (owner === 0 ? 1 : -1) * (this.pitR + 16)
      const ly = isStore ? p.y + (owner === 0 ? 1 : -1) * (this.rowGap + 20) : p.y + off
      label(ctx, String(n), p.x, ly, isStore ? 22 : 15, { angle: this.angle(owner), fill: isStore ? PLAYER_COLOR[owner] : C.white })
      if (!this.anim && !this.over && legal(this.state, i)) {
        circle(ctx, p.x, p.y, this.pitR + 3)
        ctx.strokeStyle = `rgba(255,201,61,${0.55 + 0.45 * Math.sin(this.time * 6)})`
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
    this.drawTurnBar(ctx, this.anim ? -1 : turn)
    const infoY = (this.H - this.rowGap - 30) / 2
    this.drawTurnText(ctx, this.anim ? -1 : turn, infoY + 16)
    this.drawScore(ctx, [b[store(0)], b[store(1)]], infoY - 24, 28)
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
