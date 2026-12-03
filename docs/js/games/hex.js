// Hex (rules in rules/hex.js): take turns filling cells; join your two sides with an unbroken chain. The second
// player may take over the first stone instead of placing one.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, toon, outline } from '../three-kit.js'
import { N, empty, chain, swap } from '../rules/hex.js'

export class Hex extends Scene {
  get countdown() { return false }
  get hint() { return 'Join your two sides · slide to aim, lift to place' }

  build() {
    // The board stands on its corner: the top one is cell (0, 0).
    this.s = Math.min((this.W - 4) / ((N - 0.5) * Math.sqrt(3) + 1.5), (this.field.h - 70) / ((N - 1) * 3 + 2.6))
    this.board = empty()
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.moves = 0
    this.aim = null
    this.last = null
    this.path = null
  }

  at(i) {
    const q = i % N, r = Math.floor(i / N)
    return { x: this.w / 2 + (q - r) * this.s * Math.sqrt(3) / 2, y: this.midY + (q + r - (N - 1)) * this.s * 1.5 }
  }

  hexPath(ctx, x, y, r) {
    ctx.beginPath()
    for (let k = 0; k < 6; k++) ctx.lineTo(x + Math.sin(k * Math.PI / 3) * r, y - Math.cos(k * Math.PI / 3) * r)
    ctx.closePath()
  }

  drawStatic(ctx) {
    this.tabletop(ctx, '#B5761F')
    const { s } = this
    ctx.lineJoin = 'round'
    for (const [grow, dy, fill] of [[1.75, 9, 'rgba(36,33,59,0.3)'], [1.75, 0, C.ink], [1.58, 0, '#F6D27A']]) for (let i = 0; i < N * N; i++) {
      const p = this.at(i)
      this.hexPath(ctx, p.x, p.y + dy, s * grow)
      ctx.fillStyle = fill
      ctx.fill()
    }
    // Colored sides: a wide band under the outer cells.
    for (let k = 0; k < N; k++) for (const [i, pl] of [[k * N, 0], [k * N + N - 1, 0], [k, 1], [(N - 1) * N + k, 1]]) {
      const p = this.at(i), q = i % N, r = Math.floor(i / N)
      const [nx, ny] = pl === 0 ? (q === 0 ? [-0.866, -0.5] : [0.866, 0.5]) : r === 0 ? [0.866, -0.5] : [-0.866, 0.5]
      this.hexPath(ctx, p.x + nx * s * 0.62, p.y + ny * s * 0.62, s * 0.94)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
    }
    for (let i = 0; i < N * N; i++) {
      const p = this.at(i)
      this.hexPath(ctx, p.x, p.y, s * 0.985)
      ctx.fillStyle = (i % N + 2 * Math.floor(i / N)) % 3 ? '#FFF6E0' : '#FCE9BE'
      ctx.fill()
      ctx.lineWidth = 2.6
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  draw(ctx) {
    const t = this.time, r = this.s * 0.82
    this.v3 ??= new View3D(this, { floor: false })
    this.pool3 ??= new Pieces(this.v3, pl => {
      const m = outline(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, 13, 6), toon(PLAYER_COLOR[pl])), [1.1, 1.12, 1.1])
      m.position.y = 6.5
      m.castShadow = true
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 2, 6), toon(pl ? '#FF8A96' : '#7FB2FF'))
      dot.position.y = 13.4
      const g = new THREE.Group()
      g.add(m, dot)
      return g
    })
    this.pool3.begin()
    this.board.forEach((pl, i) => {
      if (pl === -1) return
      const k = this.last?.i === i ? Math.min(1, (t - this.last.t0) / 0.2) : 1
      const win = this.path?.includes(i) ? Math.abs(Math.sin(t * 6 - this.path.indexOf(i) * 0.5)) * 16 : 0
      this.pool3.put(pl, this.at(i), (1 - k) * 50 + win)
    })
    if (this.aim !== null) {
      const p = this.at(this.aim)
      this.hexPath(ctx, p.x, p.y, this.s * 1.5)
      ctx.fillStyle = PLAYER_COLOR[this.turn] + '77'
      ctx.fill()
      this.pool3.put(this.turn, p, 16 + Math.sin(t * 8) * 3)
    }
    this.v3.draw(ctx)
    if (this.last && !this.over) {
      const p = this.at(this.last.i)
      circle(ctx, p.x, p.y - 2, 3.5)
      ctx.fillStyle = C.white
      ctx.fill()
    }
    this.drawTurnBar(ctx, this.turn)
    if (!this.over) for (const pl of PLAYERS) {
      // The corners beside the board are free for text.
      const p = this.sp(64, 40, pl), mine = pl === this.turn
      label(ctx, mine ? 'Your turn' : 'Waiting…', p.x, p.y, 20, { angle: this.angle(pl), fill: mine ? C.white : 'rgba(255,255,255,0.5)', outline: mine ? C.ink : null })
    }
    if (this.canSwap()) this.button(ctx, 'Take it!', this.swapAt(), this.turn, C.yellow, 104)
  }

  canSwap() { return this.moves === 1 && !this.over }
  swapAt() { return { x: 62, y: 86 } }

  near(x, y) {
    let best = null
    for (let i = 0; i < N * N; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.s && this.board[i] === -1 && (best === null || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y, pl) {
    if (this.over || this.finger !== undefined) return
    if (this.canSwap() && pl === this.turn) {
      const l = this.lp(x, y, pl), b = this.swapAt()
      if (Math.abs(l.x - b.x) < 56 && Math.abs(l.y - b.y) < 27) return this.takeOver()
    }
    const i = this.near(x, y)
    if (i === null) return
    this.finger = id
    this.aim = i
    buzz(6)
  }

  touchMove(id, x, y) { if (this.finger === id) this.aim = this.near(x, y) }

  touchUp(id) {
    if (this.finger !== id) return
    this.finger = undefined
    const i = this.aim, pl = this.turn
    this.aim = null
    if (i === null) return
    this.board[i] = pl
    this.moves++
    this.last = { i, t0: this.time }
    buzz(14)
    this.path = chain(this.board, pl)
    if (this.path) {
      for (const k of this.path) this.confetti(this.at(k).x, this.at(k).y, [PLAYER_COLOR[pl], C.white, C.yellow], 5)
      this.pop('Joined!', { players: [pl], size: 50, color: C.yellow, hold: 1 })
      return this.finish(pl)
    }
    this.turn = other(pl)
  }

  takeOver() {
    this.board = swap(this.board)
    this.moves++
    this.last = { i: this.board.findIndex(v => v !== -1), t0: this.time }
    this.pop('Taken!', { players: [this.turn], size: 40, color: C.yellow, hold: 0.4 })
    sfx('pop')
    this.turn = other(this.turn)
  }
}
