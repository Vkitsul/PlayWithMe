// Animal Chess (rules in rules/animals.js): eight animals a side, rat to elephant. Bigger takes smaller, the rat
// takes the elephant, only the rat swims, the lion and tiger leap the lakes. Walk into the enemy den to win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'
import * as rules from '../rules/animals.js'

const { COLS, ROWS, SIZE, DEN, TRAPS } = rules, STEP = 0.2
const FACES = ['', '🐭', '🐱', '🐶', '🐺', '🐆', '🐯', '🦁', '🐘']

export class AnimalChess extends Scene {
  get countdown() { return false }
  get hint() { return 'Bigger takes smaller · the rat beats the elephant · reach the other den' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.cell = Math.floor(Math.min((this.W - 16) / COLS, (this.field.h - 190) / ROWS))
    this.pick = null
    this.walk = null
  }

  at(i) { return { x: this.w / 2 + (i % COLS - (COLS - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / COLS) - (ROWS - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const k = this.cell, sw = COLS * k, sh = ROWS * k, x = this.w / 2 - sw / 2, y = this.midY - sh / 2
    box(ctx, x - 10, y, sw + 20, sh + 20, 'rgba(20,20,50,0.35)', { r: 18 })
    box(ctx, x - 10, y - 10, sw + 20, sh + 20, '#7A5A36', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), water = rules.isWater(i), trap = TRAPS.some(t => t.includes(i)), den = DEN.includes(i)
      const fill = water ? '#5FB8F0' : den ? '#FFD86B' : trap ? '#C9A27A' : (i % COLS + Math.floor(i / COLS)) % 2 ? '#A9D98A' : '#BFE6A0'
      box(ctx, p.x - k / 2 + 1.5, p.y - k / 2 + 1.5, k - 3, k - 3, fill, { r: water ? 3 : 6 })
      if (water) for (let w = 0; w < 2; w++) {
        ctx.beginPath()
        ctx.arc(p.x - k * 0.15 + w * k * 0.3, p.y + (w ? 6 : -6), k * 0.12, Math.PI * 0.1, Math.PI * 0.9)
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'
        ctx.lineWidth = 2
        ctx.stroke()
      }
      if (trap) label(ctx, '✕', p.x, p.y, k * 0.42, { fill: 'rgba(90,50,20,0.45)', outline: null })
      if (den) label(ctx, '★', p.x, p.y, k * 0.6, { fill: PLAYER_COLOR[DEN.indexOf(i)], outline: C.ink })
    }
  }

  draw(ctx) {
    const t = this.time, k = this.cell, s = this.s, busy = this.walk || this.over
    if (!busy && this.pick !== null) for (const i of rules.moves(s, this.pick)) {
      const q = this.at(i), hit = !!s.board[i]
      circle(ctx, q.x, q.y, hit ? k * 0.46 : k * 0.14 + Math.sin(t * 6 + i) * 1.5)
      if (hit) {
        ctx.lineWidth = 4
        ctx.strokeStyle = C.red
        ctx.stroke()
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.fill()
      }
    }
    s.board.forEach((a, i) => {
      if (!a) return
      let p = this.at(i), lift = 0
      const w = this.walk
      if (w?.from === i) {
        const f = Math.min(1, (t - w.t0) / STEP), b = this.at(w.to)
        p = { x: p.x + (b.x - p.x) * f, y: p.y + (b.y - p.y) * f }
        lift = Math.sin(f * Math.PI) * 14
      } else if (this.pick === i) lift = 6 + Math.sin(t * 8) * 3
      else if (this.over && this.won === a.pl) lift = Math.abs(Math.sin(t * 7 + i)) * 10
      this.piece(ctx, p.x, p.y - lift, a)
    })
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 50, this.pick === null ? 'Pick an animal' : `Move your ${rules.NAMES[s.board[this.pick].rank].toLowerCase()}`)
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 82, pl), left = this.s.board.filter(a => a?.pl === pl).length
      label(ctx, `${left} animals · ${Math.max(0, rules.QUIET - (s.quiet ?? 0))} moves to take one`, p.x, p.y, 14, { angle: this.angle(pl), alpha: 0.8 })
    }
  }

  piece(ctx, x, y, a) {
    const r = this.cell * 0.42
    disc(ctx, x, y, r, PLAYER_COLOR[a.pl], 3)
    label(ctx, FACES[a.rank], x, y + 1, r * 1.15, { angle: this.angle(a.pl), outline: null })
    const b = { x: x + r * 0.72 * (a.pl ? -1 : 1), y: y + r * 0.72 * (a.pl ? -1 : 1) }
    disc(ctx, b.x, b.y, r * 0.36, C.cream, 2, false)
    label(ctx, `${a.rank}`, b.x, b.y + 0.5, r * 0.46, { fill: C.ink, outline: null, angle: this.angle(a.pl) })
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.62 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    if (this.over || this.walk) return
    const s = this.s
    if (this.pick !== null) {
      const to = this.near(x, y, j => rules.moves(s, this.pick).includes(j))
      if (to !== null) return this.move(this.pick, to)
    }
    const mine = this.near(x, y, j => s.board[j]?.pl === s.turn && rules.moves(s, j).length > 0)
    this.pick = mine === this.pick ? null : mine
    if (mine !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  move(from, to) {
    const pl = this.s.turn, prey = this.s.board[to]
    this.pick = null
    this.walk = { from, to, t0: this.time }
    sfx('tap')
    this.after(STEP, () => {
      this.walk = null
      this.s = rules.play(this.s, from, to)
      const p = this.at(to)
      if (prey) {
        this.puff(p.x, p.y, PLAYER_COLOR[prey.pl], 10, 5)
        this.pop(`${rules.NAMES[prey.rank]} taken!`, { players: [pl], size: 28, color: C.yellow, at: { x: this.W / 2, y: this.H * 0.72 }, hold: 0.3 })
        sfx('hit')
        buzz(14)
      }
      const won = rules.winner(this.s)
      if (won === null) return
      if (won < 0) {
        this.pop('A draw', { size: 36, hold: 1 })
        return this.finish(null)
      }
      this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 30)
      const den = this.s.board[DEN[1 - won]]?.pl === won
      this.pop(den ? 'Into the den!' : 'You win!', { players: [won], size: 36, color: C.yellow, hold: 1 })
      this.pop(den ? 'They got in!' : 'You lose', { players: [1 - won], size: 36, color: C.red, hold: 1 })
      this.finish(won)
    })
  }
}
