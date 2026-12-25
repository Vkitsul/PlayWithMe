// Snake Duel: two snakes leave a trail behind them. Tap the left or right side of your half to turn that way. Hit a
// wall or any trail and you lose the round. An apple on the halfway line wipes away your own trail. First to 3.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { THREE, View3D, blob, toon } from '../three-kit.js'

const WIN = 3, CELL = 12, APPLE = 70

export class SnakeDuel extends Scene {
  get hint() { return 'Tap the left or right of your half to turn · don’t crash · an apple clears your trail' }

  build() {
    this.cols = Math.floor(this.W / CELL)
    this.rows = Math.floor(this.field.h / CELL)
    this.gx = this.field.x + (this.W - this.cols * CELL) / 2
    this.gy = this.field.y + (this.field.h - this.rows * CELL) / 2
    this.score = [0, 0]
    this.reset()
  }

  reset() {
    this.grid = new Int8Array(this.cols * this.rows).fill(-1)
    /** The step at which each square was taken, for the stripes. */
    this.age = new Int16Array(this.cols * this.rows)
    // Mirrored starts on different columns, so going straight never means a head-on crash.
    const x = Math.floor(this.cols * 0.3), y = this.rows - 1 - Math.floor(this.rows * 0.12)
    this.snakes = [
      { x, y, dx: 0, dy: -1, queue: [], alive: true },
      { x: this.cols - 1 - x, y: this.rows - 1 - y, dx: 0, dy: 1, queue: [], alive: true },
    ]
    for (const s of this.snakes) this.grid[s.y * this.cols + s.x] = this.snakes.indexOf(s)
    this.acc = 0
    this.steps = 0
    this.apple = null
    this.ripe = APPLE
    this.running = false
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    this.ground(ctx, 'jungle')
    const w = this.cols * CELL, h = this.rows * CELL
    box(ctx, this.gx - 8, this.gy - 4, w + 16, h + 16, 'rgba(36,33,59,0.3)', { r: 16 })
    box(ctx, this.gx - 8, this.gy - 8, w + 16, h + 16, '#8A5A33', { stroke: C.ink, line: 4, r: 16 })
    box(ctx, this.gx - 2, this.gy - 2, w + 4, h + 4, '#F3DFA6', { stroke: C.ink, line: 3, r: 8 })
    // Wide sandy squares and a few tufts.
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(this.gx, this.gy, w, h, 6)
    ctx.clip()
    ctx.fillStyle = 'rgba(214,170,90,0.22)'
    for (let r = 0; r * CELL * 3 < h; r++) for (let c = r % 2; c * CELL * 3 < w; c += 2) ctx.fillRect(this.gx + c * CELL * 3, this.gy + r * CELL * 3, CELL * 3, CELL * 3)
    for (let i = 0; i < 26; i++) {
      const x = this.gx + ((i * 97 + 40) % w), y = this.gy + ((i * 211 + 60) % h)
      for (const k of [-1, 0, 1]) seg(ctx, x + k * 3, y, x + k * 6, y - 8 + Math.abs(k) * 2, 'rgba(122,160,60,0.5)', 2.5)
    }
    ctx.restore()
    // Turn hints in each half's bottom corners.
    for (const pl of PLAYERS) {
      for (const [lx, glyph] of [[this.W * 0.18, '↺'], [this.W * 0.82, '↻']]) {
        const p = this.sp(lx, 34, pl)
        label(ctx, glyph + '︎', p.x, p.y, 34, { fill: 'rgba(120,80,30,0.35)', outline: null, angle: this.angle(pl) })
      }
    }
  }

  build3D() {
    const v = new View3D(this)
    // Every trail cell is one round segment, striped in its owner's colors, with a dark shell behind it.
    this.trail3 = new THREE.InstancedMesh(new THREE.SphereGeometry(CELL * 0.62, 14, 10), toon('#FFFFFF'), this.cols * this.rows)
    this.trail3.castShadow = true
    this.shell3 = new THREE.InstancedMesh(new THREE.SphereGeometry(CELL * 0.62 + 2, 12, 8), new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide }), this.cols * this.rows)
    v.add(this.trail3)
    v.add(this.shell3)
    this.trail3.frustumCulled = this.shell3.frustumCulled = false
    this.heads3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], CELL * 1.15)))
    this.colors3 = [['#3E8BFF', '#A9CDFF'], ['#FF5A6B', '#FFC0C8']].map(two => two.map(c => new THREE.Color(c)))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), m = new THREE.Matrix4()
    let n = 0
    for (let i = 0; i < this.grid.length; i++) {
      const pl = this.grid[i]
      if (pl < 0) continue
      m.setPosition(this.gx + ((i % this.cols) + 0.5) * CELL - this.w / 2, 5, this.gy + (Math.floor(i / this.cols) + 0.5) * CELL - this.h / 2)
      this.trail3.setMatrixAt(n, m)
      this.shell3.setMatrixAt(n, m)
      this.trail3.setColorAt(n++, this.colors3[pl][this.age[i] % 6 < 4 ? 0 : 1])
    }
    this.trail3.count = this.shell3.count = n
    this.shell3.instanceMatrix.needsUpdate = true
    this.trail3.instanceMatrix.needsUpdate = true
    if (this.trail3.instanceColor) this.trail3.instanceColor.needsUpdate = true
    this.snakes.forEach((s, pl) => {
      const head = this.heads3[pl]
      v.at(head, { x: this.gx + (s.x + 0.5) * CELL, y: this.gy + (s.y + 0.5) * CELL }, 2)
      // The face looks the way the snake is going.
      head.face.rotation.y = Math.atan2(-s.dx, -s.dy)
      head.look(s.dx, s.dy)
    })
    v.draw(ctx)
    if (this.apple) {
      const x = this.gx + (this.apple.x + 0.5) * CELL, y = this.gy + (this.apple.y + 0.5) * CELL, r = 12 + Math.sin(this.time * 6)
      seg(ctx, x, y - 8, x + 3, y - 18, C.ink, 4)
      disc(ctx, x + 9, y - 16, 4, '#6BCB6B', 2.5)
      disc(ctx, x, y, r, '#FF5F57', 3.5)
      disc(ctx, x - 4, y - 4, 3, 'rgba(255,255,255,0.8)', 0, false)
    }
    this.drawScore(ctx, this.score, this.H - 26, 24)
  }

  touchDown(id, x, y, pl) {
    const s = this.snakes[pl]
    if (!this.running || !s.alive || s.queue.length > 1) return
    // Turning is relative to the snake, and a half-turn of the board keeps left and right the same.
    s.queue.push(this.lp(x, y, pl).x < this.W / 2 ? 'left' : 'right')
  }

  tick(dt) {
    if (!this.running) return
    const step = Math.max(0.05, 0.085 - this.steps * 0.0002)
    this.acc += dt
    while (this.acc >= step && this.running) {
      this.acc -= step
      this.advance()
    }
  }

  advance() {
    this.steps++
    const next = this.snakes.map(s => {
      const turn = s.queue.shift()
      if (turn === 'left') [s.dx, s.dy] = [s.dy, -s.dx]
      if (turn === 'right') [s.dx, s.dy] = [-s.dy, s.dx]
      return { x: s.x + s.dx, y: s.y + s.dy }
    })
    const crashed = next.map(n => n.x < 0 || n.y < 0 || n.x >= this.cols || n.y >= this.rows || this.grid[n.y * this.cols + n.x] !== -1)
    if (next[0].x === next[1].x && next[0].y === next[1].y) crashed[0] = crashed[1] = true
    this.snakes.forEach((s, pl) => {
      if (crashed[pl]) return
      Object.assign(s, next[pl])
      this.grid[s.y * this.cols + s.x] = pl
      this.age[s.y * this.cols + s.x] = this.steps
    })
    if (crashed.some(Boolean)) return this.endRound(crashed)
    this.fruit()
  }

  /** Grows an apple halfway between the players, and clears the trail of whoever gets within a square of it. */
  fruit() {
    if (!this.apple) {
      if (this.steps < this.ripe) return
      // Off to one side, clear of the score in the middle.
      const off = 2 + Math.floor(Math.random() * (this.cols * 0.32 - 2)), x = Math.random() < 0.5 ? off : this.cols - 1 - off, y = Math.floor(this.rows / 2)
      if (this.grid[y * this.cols + x] === -1) this.apple = { x, y }
      return
    }
    const a = this.apple, pl = this.snakes.findIndex(s => Math.abs(s.x - a.x) < 2 && Math.abs(s.y - a.y) < 2)
    if (pl < 0) return
    const me = this.snakes[pl], at = me.y * this.cols + me.x
    this.grid.forEach((who, i) => { if (who === pl && i !== at) this.grid[i] = -1 })
    this.spark(this.gx + (a.x + 0.5) * CELL, this.gy + (a.y + 0.5) * CELL, 0.8, '#FF6B6B')
    this.pop('Yum! All clear', { players: [pl], size: 28, color: C.yellow, hold: 0.2 })
    sfx('pop')
    buzz(15)
    this.apple = null
    this.ripe = this.steps + APPLE
  }

  endRound(crashed) {
    this.running = false
    crashed.forEach((c, pl) => {
      if (!c) return
      const s = this.snakes[pl]
      s.alive = false
      this.confetti(this.gx + (s.x + 0.5) * CELL, this.gy + (s.y + 0.5) * CELL, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
    })
    buzz(50)
    if (crashed[0] && crashed[1]) this.pop('Both crashed!', { size: 34 })
    else {
      const winner = crashed[0] ? 1 : 0
      this.score[winner]++
      this.pop('You win the round!', { players: [winner], size: 30, color: C.yellow })
      this.pop('Crash!', { players: [other(winner)], size: 40 })
      if (this.score[winner] >= WIN) return this.finish(winner)
    }
    this.after(1.6, () => {
      this.reset()
      this.pop('Ready…', { size: 36, hold: 0.5 })
      this.after(1.1, () => (this.running = true))
    })
  }
}
