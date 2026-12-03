// Gomoku (rules in rules/gomoku.js): five in a line on the crossings. Touch to see where the stone would go,
// slide to adjust, lift to place it.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle, disc } from '../draw.js'
import { THREE, View3D, Pieces, toon, outline } from '../three-kit.js'
import { N, empty, line, full } from '../rules/gomoku.js'

export class Gomoku extends Scene {
  get countdown() { return false }
  get hint() { return 'Five in a line wins · slide to aim, lift to place' }

  build() {
    this.size = Math.min(this.W - 4, this.field.h * 0.56)
    this.cell = this.size / (N + 0.4)
    this.board = empty()
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.aim = null
    this.last = null
    this.won5 = null
  }

  at(i) { return { x: this.w / 2 + (i % N - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, '#5C6B4A')
    const s = this.size, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x, y + 8, s, s, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, x, y, s, s, '#EBBE7C', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 1; i < 7; i++) seg(ctx, x + 10, y + (s * i) / 7, x + s - 10, y + (s * i) / 7 + (i % 2 ? 4 : -4), 'rgba(150,90,30,0.13)', 5)
    for (let k = 0; k < N; k++) {
      const a = this.at(k), b = this.at((N - 1) * N + k), c = this.at(k * N), d = this.at(k * N + N - 1)
      seg(ctx, a.x, a.y, b.x, b.y, '#8A5A2B', 2)
      seg(ctx, c.x, c.y, d.x, d.y, '#8A5A2B', 2)
    }
    for (const i of [2 * N + 2, 2 * N + 8, 5 * N + 5, 8 * N + 2, 8 * N + 8]) disc(ctx, this.at(i).x, this.at(i).y, 4, '#8A5A2B', 0, false)
  }

  draw(ctx) {
    const t = this.time, r = this.cell * 0.42
    this.v3 ??= new View3D(this, { floor: false })
    this.pool3 ??= new Pieces(this.v3, pl => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 22, 14), toon(PLAYER_COLOR[pl])), [1.1, 1.14, 1.1])
      m.scale.y = 0.5
      m.position.y = r * 0.5
      m.castShadow = true
      const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 }))
      shine.scale.set(1.3, 0.3, 0.8)
      shine.position.set(-r * 0.35, r * 0.9, -r * 0.4)
      const g = new THREE.Group()
      g.add(m, shine)
      return g
    })
    if (this.aim !== null) {
      // Crosshair lines, so the crossing can be seen around the finger.
      const p = this.at(this.aim), s = this.size / 2 - 6
      seg(ctx, this.w / 2 - s, p.y, this.w / 2 + s, p.y, PLAYER_COLOR[this.turn], 4)
      seg(ctx, p.x, this.midY - s, p.x, this.midY + s, PLAYER_COLOR[this.turn], 4)
    }
    this.pool3.begin()
    this.board.forEach((pl, i) => {
      if (pl === -1) return
      const p = this.at(i), k = this.last?.i === i ? Math.min(1, (t - this.last.t0) / 0.22) : 1
      const win = this.won5?.includes(i) ? Math.abs(Math.sin(t * 6 + i)) * 14 : 0
      this.pool3.put(pl, p, (1 - k) * 60 + win)
    })
    if (this.aim !== null) this.pool3.put(this.turn, this.at(this.aim), 16 + Math.sin(t * 8) * 3)
    this.v3.draw(ctx)
    if (this.last && !this.over) {
      const p = this.at(this.last.i)
      circle(ctx, p.x, p.y - 3, 3.5)
      ctx.fillStyle = C.white
      ctx.fill()
    }
    this.drawTurnBar(ctx, this.turn)
    this.drawTurnText(ctx, this.turn, (this.H - this.size / 2) / 2 + 10)
  }

  /** The free crossing nearest to a point, or null off the board. */
  near(x, y) {
    const c = Math.round((x - this.w / 2) / this.cell + (N - 1) / 2), r = Math.round((y - this.midY) / this.cell + (N - 1) / 2)
    if (c < 0 || r < 0 || c >= N || r >= N) return null
    return this.board[r * N + c] === -1 ? r * N + c : null
  }

  touchDown(id, x, y) {
    if (this.over || this.finger !== undefined) return
    const i = this.near(x, y)
    if (i === null) return
    this.finger = id
    this.aim = i
    buzz(6)
  }

  touchMove(id, x, y) {
    if (this.finger !== id) return
    this.aim = this.near(x, y)
  }

  touchUp(id) {
    if (this.finger !== id) return
    this.finger = undefined
    const i = this.aim, pl = this.turn
    this.aim = null
    if (i === null) return
    this.board[i] = pl
    this.last = { i, t0: this.time }
    buzz(14)
    this.won5 = line(this.board, i)
    if (this.won5) {
      for (const k of this.won5) this.confetti(this.at(k).x, this.at(k).y, [PLAYER_COLOR[pl], C.white, C.yellow], 8)
      this.pop('Five!', { players: [pl], size: 54, color: C.yellow, hold: 1 })
      return this.finish(pl)
    }
    if (full(this.board)) return this.finish(null)
    this.turn = other(pl)
  }
}
