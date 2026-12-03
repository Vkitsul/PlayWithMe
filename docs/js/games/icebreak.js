// Ice Break: two penguins on thin ice. Every tile you step on cracks and sinks for good. Stay on the ice longer than
// the other. First to 3.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { THREE, View3D, Pieces, block, outline, toon, canvasTexture } from '../three-kit.js'
import { clampSpeed } from '../physics.js'
import { Sticks } from '../stick.js'

const WIN = 3, R = 17, SPEED = 205, HOLD = 1.05, COLS = 7

export class IceBreak extends Scene {
  get hint() { return 'Drag to slide · the ice sinks behind you' }

  build() {
    const f = this.field
    this.score = [0, 0]
    this.sticks = new Sticks()
    this.cell = this.W / COLS
    this.rows = Math.floor((f.h - 24) / this.cell)
    this.x0 = f.x
    this.y0 = this.midY - (this.rows * this.cell) / 2
    this.birds = PLAYERS.map(() => this.world.body({ r: R, m: 1, e: 1.25, damping: 3 }))
    this.phase = 'wait'
    this.deal()
  }

  deal() {
    const mid = Math.floor(COLS / 2)
    this.tiles = Array.from({ length: COLS * this.rows }, () => ({ at: null, gone: -1 }))
    for (const pl of PLAYERS) {
      const b = this.birds[pl], p = this.center((pl ? 1 : this.rows - 2) * COLS + mid)
      Object.assign(b, { x: p.x, y: p.y, vx: 0, vy: 0, on: true, fell: -1, face: this.angle(pl) })
    }
    // A few holes to begin with, the same seen from both ends.
    const n = this.tiles.length
    for (let k = 0; k < 4; k++) {
      const i = Math.floor(Math.random() * n), r = Math.floor(i / COLS)
      if (r < 3 || r > this.rows - 4) continue
      this.tiles[i].gone = this.tiles[n - 1 - i].gone = this.time - 9
    }
    this.clock = 0
    this.nextLoose = 6
  }

  center(i) { return { x: this.x0 + (i % COLS + 0.5) * this.cell, y: this.y0 + (Math.floor(i / COLS) + 0.5) * this.cell } }

  tileAt(x, y) {
    const c = Math.floor((x - this.x0) / this.cell), r = Math.floor((y - this.y0) / this.cell)
    return c < 0 || r < 0 || c >= COLS || r >= this.rows ? null : r * COLS + c
  }

  begin() { this.phase = 'play' }

  drawStatic(ctx) {
    this.ground(ctx, 'sea')
    ctx.fillStyle = 'rgba(20,70,150,0.35)'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  penguin3(pl) {
    const g = new THREE.Group(), part = (geo, color, x, y, z, grow = [1.12, 1.1, 1.12]) => {
      const m = outline(new THREE.Mesh(geo, toon(color)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const body = part(new THREE.SphereGeometry(R, 22, 16), '#2F3A6B', 0, 17, 0)
    body.scale.set(1, 1.05, 1)
    const face = new THREE.Mesh(new THREE.SphereGeometry(R * 0.86, 20, 14), toon('#FFFFFF'))
    face.scale.set(0.98, 0.62, 0.8)
    face.position.set(0, 27, 5)
    g.add(face)
    for (const k of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(k * 6, 37.5, 2)
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), new THREE.MeshBasicMaterial({ color: '#FF9EB8' }))
      cheek.scale.y = 0.4
      cheek.position.set(k * 9, 34, 9)
      g.add(eye, cheek)
      const foot = part(new THREE.SphereGeometry(5, 12, 8), '#FFA53A', k * 8, 2, 12, [1.2, 1.2, 1.2])
      foot.scale.y = 0.5
    }
    g.wings = [-1, 1].map(k => {
      const w = part(new THREE.SphereGeometry(7, 14, 10), '#2F3A6B', k * R * 1.05, 18, 2, [1.18, 1.18, 1.18])
      w.scale.set(0.55, 1.1, 1.2)
      return w
    })
    const beak = part(new THREE.ConeGeometry(4, 8, 10), '#FFA53A', 0, 37, 10, [1.2, 1.1, 1.2])
    beak.rotation.x = 1.2
    // A scarf in the player's color, with a bobble hat to match.
    const scarf = part(new THREE.TorusGeometry(R * 0.86, 4, 10, 26), PLAYER_COLOR[pl], 0, 17, 1, [1.06, 1.06, 1.3])
    scarf.rotation.x = Math.PI / 2
    const hat = part(new THREE.SphereGeometry(9.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), PLAYER_COLOR[pl], 0, 29, -12, [1.12, 1.12, 1.12])
    hat.rotation.x = -0.8
    part(new THREE.SphereGeometry(4.6, 12, 10), '#FFFFFF', 0, 36, -20, [1.2, 1.2, 1.2])
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: true }), s = this.cell - 3
    const skin = (fill, cracks) => canvasTexture(96, 96, c => {
      c.fillStyle = fill
      c.fillRect(0, 0, 96, 96)
      c.fillStyle = 'rgba(255,255,255,0.75)'
      c.beginPath()
      c.ellipse(28, 26, 16, 7, -0.6, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#4E86B8'
      c.lineWidth = 5
      c.lineJoin = c.lineCap = 'round'
      const lines = [[[48, 50], [30, 70], [12, 76]], [[48, 50], [66, 30], [70, 10]], [[48, 50], [74, 62], [90, 60]], [[48, 50], [40, 24], [22, 12]], [[66, 30], [86, 24]], [[30, 70], [36, 90]]]
      for (const l of lines.slice(0, cracks)) {
        c.beginPath()
        for (const q of l) c.lineTo(...q)
        c.stroke()
      }
    })
    const tops = { ice: skin('#BFE4F8', 0), crack: skin('#A9D6F2', 3), worse: skin('#8FC2E6', 6) }
    this.pool3 = new Pieces(v, kind => {
      const g = block('#A9DDF5', s, 14, s)
      const cap = new THREE.Mesh(new THREE.PlaneGeometry(s - 4, s - 4), toon('#FFFFFF', { map: tops[kind] }))
      cap.rotation.x = -Math.PI / 2
      cap.position.y = 14.4
      cap.receiveShadow = true
      g.add(cap)
      g.userData.yaw = 0
      return g
    })
    this.birds3 = PLAYERS.map(pl => v.add(this.penguin3(pl)))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.pool3.begin()
    this.tiles.forEach((o, i) => {
      const age = t - o.gone
      if (o.gone >= 0 && age > 0.5) return
      const p = this.center(i), hot = o.at === null ? 0 : (t - o.at) / HOLD
      const jig = hot > 0.45 ? Math.sin(t * 55 + i) * 1.4 : 0
      const m = this.pool3.put(hot > 0.5 ? 'worse' : hot > 0 ? 'crack' : 'ice', { x: p.x + jig, y: p.y }, o.gone >= 0 ? -age * 60 : Math.sin(t * 1.6 + i * 1.3) * 1.2, o.gone >= 0 ? 1 - age * 1.6 : 1)
      if (o.gone >= 0) m.rotation.z = age * 0.8
    })
    for (const pl of PLAYERS) {
      const b = this.birds[pl], m = this.birds3[pl], run = Math.min(1, Math.hypot(b.vx, b.vy) / SPEED)
      if (run > 0.1) b.face = Math.atan2(b.vx, b.vy)
      const sunk = b.fell > 0 ? (t - b.fell) / 0.6 : 0
      m.visible = sunk < 1
      v.at(m, b, 14 - sunk * 50 + Math.abs(Math.sin(t * 11)) * 5 * run)
      m.scale.setScalar(Math.max(0.05, 1 - sunk * 0.9))
      // Waddling, always showing the face to its player while standing.
      m.rotation.set(0, b.face ?? this.angle(pl), Math.sin(t * 11) * 0.16 * run + sunk * 5)
      m.wings.forEach((w, k) => { w.rotation.z = (k ? -1 : 1) * (0.2 + Math.abs(Math.sin(t * 12)) * 0.7 * run) })
    }
    v.draw(ctx)
    this.sticks.draw(ctx)
    for (const pl of PLAYERS) {
      const b = this.birds[pl]
      if (b.fell > 0 && this.phase === 'fall' && t - b.fell < 1) label(ctx, 'Brrr!', b.x, b.y - (t - b.fell) * 20, 26, { angle: this.angle(pl), fill: '#BFE8FF' })
    }
    this.drawScore(ctx, this.score, -2, 20, this.W - 34)
  }

  touchDown(id, x, y, pl) { this.sticks.down(id, x, y, pl) }
  touchMove(id, x, y, pl) { this.sticks.move(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.sticks.up(id, pl) }

  tick(dt) {
    if (this.phase !== 'play') return
    this.clock += dt
    for (const pl of PLAYERS) {
      const b = this.birds[pl], s = this.sticks.vec(pl)
      b.vx += s.x * SPEED * 5.5 * dt
      b.vy += s.y * SPEED * 5.5 * dt
      clampSpeed(b, SPEED)
    }
    // From time to time a tile nobody touched comes loose, more and more often.
    if (this.clock > this.nextLoose) {
      this.nextLoose = this.clock + Math.max(0.5, 2.2 - this.clock * 0.05)
      const left = this.tiles.filter(o => o.at === null && o.gone < 0)
      if (left.length) left[Math.floor(Math.random() * left.length)].at = this.time
    }
    this.tiles.forEach((o, i) => {
      if (o.gone >= 0 || o.at === null || this.time - o.at < HOLD) return
      o.gone = this.time
      const p = this.center(i)
      this.puff(p.x, p.y, '#E4F7FF', 9, 4)
      sfx('splash')
    })
    const fell = []
    for (const pl of PLAYERS) {
      const b = this.birds[pl], i = this.tileAt(b.x, b.y), o = i === null ? null : this.tiles[i]
      if (o && o.gone < 0) {
        // A moment to get going before the ice starts to give.
        if (this.clock > 1) o.at ??= this.time
        continue
      }
      fell.push(pl)
    }
    if (fell.length) this.fall(fell)
  }

  fall(fell) {
    this.phase = 'fall'
    for (const pl of fell) {
      const b = this.birds[pl]
      b.fell = this.time
      b.vx = b.vy = 0
      b.on = false
      this.puff(b.x, b.y, '#E4F7FF', 20, 9)
      buzz(40)
    }
    sfx('splash')
    this.shake(8)
    if (fell.length === 2) this.pop('Both splash!', { size: 40 })
    else {
      const pl = other(fell[0]), b = this.birds[pl]
      this.score[pl]++
      this.confetti(b.x, b.y, [PLAYER_COLOR[pl], C.white, C.yellow], 28)
      this.pop('Point!', { players: [pl], size: 48, color: C.yellow })
      if (this.score[pl] >= WIN) return this.after(0.7, () => this.finish(pl))
    }
    this.after(1.6, () => {
      this.deal()
      this.pop('Go!', { size: 46, color: C.yellow, hold: 0.2 })
      this.phase = 'pause'
      this.after(0.5, () => { this.phase = 'play' })
    })
  }
}
