// Maze Race: both run the same maze, each in their own half. Reach the star first; best of five.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box } from '../draw.js'
import { THREE, View3D, blob, block, toon, outline, disposeScene } from '../three-kit.js'
import { clampSpeed } from '../physics.js'
import { Sticks } from '../stick.js'
import * as rules from '../rules/maze.js'

const WIN = 3, COLS = 7, SPEED = 185, THICK = 8

export class MazeRace extends Scene {
  get hint() { return 'Drag to run · reach the star first' }

  build() {
    this.sticks = new Sticks()
    this.score = [0, 0]
    this.cell = this.W / COLS
    this.rows = Math.max(4, Math.floor((this.H - 26) / this.cell))
    this.r = this.cell * 0.25
    this.blobs = PLAYERS.map(() => this.world.body({ r: this.r, m: 1, e: 0.05, damping: 7 }))
    this.locked = true
    this.makeMaze()
  }

  begin() { this.locked = false }

  /** Local center of a cell; row 0 is at the player's own edge. */
  at(i) { return { x: (i % COLS + 0.5) * this.cell, y: (Math.floor(i / COLS) + 0.5) * this.cell } }

  makeMaze() {
    const { rows, cell } = this, start = Math.floor(COLS / 2)
    const open = rules.maze(COLS, rows), d = rules.distances(open, start)
    // The star goes to the far row's cell that takes longest to reach.
    const top = Array.from({ length: COLS }, (_, c) => (rows - 1) * COLS + c)
    this.goal = top.sort((a, b) => d[b] - d[a])[0]
    // Walls as local segments: the frame, then every closed side.
    this.walls = [[0, 0, COLS, 0], [0, 0, 0, rows], [COLS, 0, COLS, rows], [0, rows, COLS, rows]]
    open.forEach((o, i) => {
      const c = i % COLS, r = Math.floor(i / COLS)
      if (c < COLS - 1 && !o.has(i + 1)) this.walls.push([c + 1, r, c + 1, r + 1])
      if (r < rows - 1 && !o.has(i + COLS)) this.walls.push([c, r + 1, c + 1, r + 1])
    })
    this.walls = this.walls.map(w => w.map(v => v * cell))
    this.world.segs.length = 0
    for (const pl of PLAYERS) {
      for (const w of this.walls) this.wall(...w, pl)
      Object.assign(this.blobs[pl], this.sp(this.at(start).x, this.at(start).y, pl), { vx: 0, vy: 0 })
    }
    this.stale = true
  }

  drawStatic(ctx) {
    this.ground(ctx, 'jungle')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      box(ctx, 0, 0, this.W, this.rows * this.cell, '#F0DCA8', { stroke: C.ink, line: 4 })
      for (let i = 0; i < COLS * this.rows; i++) if ((i + Math.floor(i / COLS) * (COLS % 2 ? 0 : 1)) % 2) {
        const p = this.at(i)
        box(ctx, p.x - this.cell / 2, p.y - this.cell / 2, this.cell, this.cell, 'rgba(160,110,40,0.08)')
      }
      // Grass tufts between the two mazes.
      for (let x = 8; x < this.W; x += 22) box(ctx, x, this.rows * this.cell + 8, 5, 10, 'rgba(255,255,255,0.16)', { r: 2 })
    })
  }

  build3D() {
    const v = new View3D(this)
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], this.r, this.angle(pl))))
    const shape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.cos(i * Math.PI / 5 + Math.PI / 2), Math.sin(i * Math.PI / 5 + Math.PI / 2)).multiplyScalar(this.r * (i % 2 ? 0.55 : 1.15))))
    this.stars3 = PLAYERS.map(() => {
      const star = outline(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 6, bevelEnabled: false }), toon(C.yellow)), [1.2, 1.2, 1.3])
      star.rotation.x = -Math.PI / 2
      star.castShadow = true
      const g = new THREE.Group()
      g.add(star)
      return v.add(g)
    })
    return v
  }

  /** Hedges for the current maze. */
  hedges(v) {
    if (this.hedge3) {
      v.scene.remove(this.hedge3)
      disposeScene(this.hedge3)
    }
    this.hedge3 = new THREE.Group()
    const leaves = [], buds = [], at = new THREE.Matrix4()
    for (const pl of PLAYERS) for (const [ax, ay, bx, by] of this.walls) {
      const a = this.sp(ax, ay, pl), b = this.sp(bx, by, pl), across = Math.abs(a.x - b.x) > 1
      const long = across ? Math.abs(a.x - b.x) : Math.abs(a.y - b.y), g = v.at(block('#3F8F4A', across ? long + THICK : THICK, 14, across ? THICK : long + THICK), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
      // Round leafy tops, and a flower here and there.
      const n = Math.max(1, Math.round(long / 13))
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = a.x + (b.x - a.x) * u - this.w / 2, z = a.y + (b.y - a.y) * u - this.h / 2
        leaves.push([x, z, 0.85 + ((i * 7 + Math.round(a.x)) % 5) * 0.07])
        if ((i * 5 + Math.round(a.x + a.y)) % 11 === 0) buds.push([x, z])
      }
      this.hedge3.add(g)
    }
    const many = (list, geo, color, set) => {
      const m = new THREE.InstancedMesh(geo, toon(color), Math.max(1, list.length))
      list.forEach((q, i) => m.setMatrixAt(i, set(q)))
      m.count = list.length
      m.frustumCulled = false
      this.hedge3.add(m)
      return m
    }
    many(leaves, new THREE.SphereGeometry(6.2, 10, 8), '#62BC5C', ([x, z, k]) => at.makeScale(k, k * 0.75, k).setPosition(x, 14, z)).castShadow = true
    many(buds, new THREE.SphereGeometry(2.6, 8, 6), '#FFB7C9', ([x, z]) => at.makeScale(1, 1, 1).setPosition(x, 19, z))
    v.add(this.hedge3)
    this.stale = false
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D())
    if (this.stale) this.hedges(v)
    for (const pl of PLAYERS) {
      const g = this.at(this.goal), p = this.sp(g.x, g.y, pl), b = this.blobs[pl]
      v.at(this.stars3[pl], p, 6 + Math.sin(this.time * 4) * 4)
      this.stars3[pl].rotation.y = this.angle(pl) + Math.sin(this.time * 2) * 0.5
      v.at(this.blobs3[pl], b)
      this.blobs3[pl].look(p.x - b.x, p.y - b.y)
    }
    v.draw(ctx)
    this.sticks.draw(ctx)
    this.drawScore(ctx, this.score, this.notch ? this.H - 16 : -this.field.y / 2 + 2, 22, this.W - 44)
  }

  touchDown(id, x, y, pl) { this.sticks.down(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.sticks.move(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.sticks.up(id, pl) }

  tick(dt) {
    if (this.locked) return
    for (const pl of PLAYERS) {
      const b = this.blobs[pl], s = this.sticks.vec(pl)
      b.vx += s.x * SPEED * 9 * dt
      b.vy += s.y * SPEED * 9 * dt
      clampSpeed(b, SPEED)
    }
    const g = this.at(this.goal)
    const there = PLAYERS.filter(pl => {
      const p = this.sp(g.x, g.y, pl)
      return Math.hypot(p.x - this.blobs[pl].x, p.y - this.blobs[pl].y) < this.r * 1.3
    })
    if (!there.length) return
    this.locked = true
    for (const b of this.blobs) b.vx = b.vy = 0
    for (const pl of there) {
      this.score[pl]++
      this.confetti(this.blobs[pl].x, this.blobs[pl].y, [PLAYER_COLOR[pl], C.yellow, C.white], 34)
    }
    buzz(40)
    if (there.length === 1) {
      this.pop('Got it!', { players: there, size: 46, color: C.yellow })
      this.pop('Too late!', { players: [other(there[0])], size: 36 })
    } else this.pop('Together!', { size: 40, color: C.yellow })
    if (Math.max(...this.score) >= WIN) return this.finish(this.score[0] === this.score[1] ? null : this.score[0] > this.score[1] ? 0 : 1)
    this.after(1.4, () => {
      this.makeMaze()
      this.pop('New maze!', { size: 36, color: C.yellow, hold: 0.4 })
      this.after(0.7, () => (this.locked = false))
    })
  }
}
