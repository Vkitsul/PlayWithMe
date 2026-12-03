// Each player bowls on their own lane at the same time. Touch to place the ball, flick towards the pins.
// Logic and physics are 2D (top view); the lanes are drawn in 3D, each seen from behind its bowler.

import { Scene, PLAYERS, Flick, leader, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { speed } from '../physics.js'
import { BowlingRules } from '../rules.js'
import { THREE, getRenderer, canvasTexture, renderHalves, pickFloor, toon, outline, disposeScene, shadowSize } from '../three-kit.js'

const WALL = 1, BALL = 2, PIN = 4
const BALL_R = 15, PIN_R = 8.5, GUTTER = 16, SPAWN_Y = 46
const PIN_H = PIN_R * 5.75
const ROWS = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3], COLS = [0, 0, 1, 0, 1, 2, 0, 1, 2, 3]

export class Bowling extends Scene {
  // Each lane has its own camera, so floor points are not screen points.
  get sparks() { return false }
  get hint() { return `Touch to aim · flick to bowl · ${BowlingRules.frames} frames` }

  /** Rows of 1, 2, 3, 4 pins with the head pin nearest the bowler (local coordinates). */
  pinHome(i) {
    const spacing = PIN_R * 2.9
    return { x: this.cx + (COLS[i] - ROWS[i] / 2) * spacing, y: this.H - 28 - (3 - ROWS[i]) * spacing * 0.87 }
  }

  build() {
    const { W, H } = this
    this.laneW = Math.min(W * 0.56, 230)
    this.cx = W / 2
    const left = this.cx - this.laneW / 2
    this.lanes = PLAYERS.map(pl => {
      const l = {
        pl, frame: 0, roll: 0, first: 0, total: 0, totalFx: { scale: 1 }, marks: Array(BowlingRules.frames).fill(''),
        standing: new Set([...Array(10).keys()]), flick: new Flick(), rollTime: 0, ballAlpha: 1, ballScale: 1,
        rolling: false, waiting: false, done: false, needsRack: false, inGutter: false, ballGone: false,
        // Tuned with a sweep of rolls: strikes need a straight roll near the head pin.
        ball: this.world.body({ r: BALL_R, m: 4, e: 0.2, damping: 0.12, cat: BALL, mask: WALL | PIN }),
        pins: [...Array(10).keys()].map(i => {
          const h = this.pinHome(i), p = this.sp(h.x, h.y, pl)
          return this.world.body({ ...p, r: PIN_R, m: 1, e: 0.55, damping: 5, cat: PIN, mask: WALL | BALL | PIN, alpha: 1, scale: 1, rot: 0 })
        }),
      }
      // Outer gutter walls keep pins and ball in the lane area.
      this.wall(left - GUTTER, -this.field.y, left - GUTTER, H, pl, WALL)
      this.wall(left + this.laneW + GUTTER, -this.field.y, left + this.laneW + GUTTER, H, pl, WALL)
      this.resetBall(l)
      return l
    })
    this.world.seg(this.field.x, this.midY, this.field.x + W, this.midY, WALL)
    this.build3D()
  }

  dispose() { disposeScene(this.scene3) }

  /** Scene pixels to 3D. */
  to3(p, y = 0) { return new THREE.Vector3(p.x - this.w / 2, y, p.y - this.h / 2) }

  build3D() {
    const { w, h, W, H, laneW, cx } = this
    this.gl = getRenderer(w, h, this.dpr)
    const scene = this.scene3 = new THREE.Scene()
    // Cartoon look: bright flat colors, three-step toon shading and ink outlines.
    scene.background = new THREE.Color('#6C63E0')
    scene.add(new THREE.HemisphereLight('#FFFFFF', '#9A92E8', 1.5))
    const sun = new THREE.DirectionalLight('#FFFFFF', 2.2)
    sun.position.set(90, 420, 120)
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(shadowSize())
    Object.assign(sun.shadow.camera, { left: -w / 2 - 60, right: w / 2 + 60, top: h / 2 + 60, bottom: -h / 2 - 60, near: 10, far: 900 })
    sun.shadow.bias = -0.0008
    scene.add(sun)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w * 4, h * 4), toon('#4E45B8'))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -10
    floor.receiveShadow = true
    scene.add(floor)

    // A chunky, toy-like pin (radius, height in units of its physics radius) with two red stripes and little eyes.
    const R = PIN_R
    const profile = [[0, 0], [0.65, 0], [0.95, 0.4], [1.1, 1.1], [1.05, 1.9], [0.75, 2.7], [0.5, 3.3], [0.48, 3.7], [0.66, 4.3], [0.7, 4.9], [0.55, 5.4], [0.25, 5.7], [0, 5.75]]
    const pinGeo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * R, y * R)), 24)
    const pinMat = toon('#FFFDF7')
    const stripeGeo = new THREE.TorusGeometry(R * 0.52, R * 0.09, 8, 24)
    const stripeMat = toon(C.red)
    const eyeGeo = new THREE.SphereGeometry(R * 0.2, 12, 8), pupilGeo = new THREE.SphereGeometry(R * 0.11, 10, 6)
    const white = new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), black = new THREE.MeshBasicMaterial({ color: C.ink })
    const ballGeo = new THREE.SphereGeometry(BALL_R, 32, 20)
    const holeGeo = new THREE.CircleGeometry(2.8, 12)

    const start = -this.field.y - 260, length = H - start
    for (const l of this.lanes) {
      const pl = l.pl, turn = pl === 0 ? 0 : Math.PI
      const lane = new THREE.Group()
      lane.position.copy(this.to3(this.sp(cx, start + length / 2, pl)))
      lane.rotation.y = turn
      scene.add(lane)
      const wood = toon('#FFFFFF', { map: this.laneTexture(pl, start, length) })
      const side = toon('#E8A866')
      const deck = new THREE.Mesh(new THREE.BoxGeometry(laneW, 6, length), [side, side, wood, side, side, side])
      deck.position.y = -3
      deck.receiveShadow = true
      lane.add(deck)
      for (const k of [-1, 1]) {
        const gutter = new THREE.Mesh(new THREE.BoxGeometry(GUTTER, 4, length), toon('#A8B0D8'))
        gutter.position.set(k * (laneW / 2 + GUTTER / 2), -7, 0)
        gutter.receiveShadow = true
        lane.add(gutter)
        const rail = outline(new THREE.Mesh(new THREE.BoxGeometry(8, 16, length), toon(PLAYER_COLOR[pl])), [1.35, 1.2, 1])
        rail.position.set(k * (laneW / 2 + GUTTER + 4), -1, 0)
        rail.castShadow = true
        lane.add(rail)
      }
      l.pinMeshes = l.pins.map(() => {
        const pin = new THREE.Group()
        // Inner group turns the face towards this lane's bowler; the outer one tips the pin over.
        const inner = new THREE.Group()
        inner.rotation.y = turn
        pin.add(inner)
        const body = outline(new THREE.Mesh(pinGeo, pinMat), [1.14, 1.04, 1.14])
        body.castShadow = true
        inner.add(body)
        for (const y of [3.45, 3.8]) {
          const stripe = new THREE.Mesh(stripeGeo, stripeMat)
          stripe.rotation.x = Math.PI / 2
          stripe.position.y = y * R
          inner.add(stripe)
        }
        for (const k of [-1, 1]) {
          const eye = new THREE.Mesh(eyeGeo, white)
          eye.position.set(k * R * 0.26, R * 4.75, R * 0.56)
          const pupil = new THREE.Mesh(pupilGeo, black)
          pupil.position.set(0, 0, R * 0.13)
          eye.add(pupil)
          inner.add(eye)
        }
        scene.add(pin)
        return pin
      })
      const ball = outline(new THREE.Mesh(ballGeo, toon(PLAYER_COLOR[pl])), [1.1, 1.1, 1.1])
      ball.castShadow = true
      for (const [ax, ay] of [[-0.3, 0.35], [0.3, 0.35], [0, -0.15]]) {
        const n = new THREE.Vector3(ax, ay, 1).normalize()
        const hole = new THREE.Mesh(holeGeo, black)
        hole.position.copy(n.clone().multiplyScalar(BALL_R + 0.05))
        hole.lookAt(n.clone().multiplyScalar(BALL_R * 2))
        ball.add(hole)
      }
      scene.add(ball)
      l.ballMesh = ball
      l.lastBall = { x: l.ball.x, y: l.ball.y }
    }
    // A wall behind both pin decks, so each bowler sees only their own lane. Each side wears its player's color.
    const wallFace = pl => toon('#FFFFFF', { map: canvasTexture(256, 256, (c, cw, ch) => {
      c.fillStyle = PLAYER_COLOR[pl]
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = 'rgba(255,255,255,0.22)'
      for (let y = 10, row = 0; y < ch; y += 26, row++) for (let x = row % 2 ? 13 : 0; x < cw; x += 26) {
        c.beginPath()
        c.arc(x, y, 6, 0, Math.PI * 2)
        c.fill()
      }
      c.fillStyle = C.ink
      c.fillRect(0, ch * 0.8, cw, ch * 0.2)
      c.fillStyle = C.yellow
      c.fillRect(0, ch * 0.76, cw, ch * 0.05)
      for (let k = 0; k < 9; k++) {
        c.fillStyle = k % 2 ? C.yellow : '#FFFFFF'
        c.beginPath()
        c.arc((cw * (k + 0.5)) / 9, ch * 0.9, 4, 0, Math.PI * 2)
        c.fill()
      }
    }) })
    const dark = toon(C.ink)
    // Taller than the cameras are high, so nothing beyond it ever shows.
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 360, 8), [dark, dark, dark, dark, wallFace(0), wallFace(1)])
    wall.position.set(0, 170, 0)
    scene.add(wall)
    // Each camera stands well behind its bowler, high, looking down the lane with a narrow lens.
    this.cameras = PLAYERS.map(pl => {
      const cam = new THREE.PerspectiveCamera(34, w / (h / 2), 5, 3000)
      cam.position.copy(this.to3(this.sp(cx, -this.field.y - 330, pl), 250))
      if (pl === 1) cam.up.set(0, -1, 0)
      cam.lookAt(this.to3(this.sp(cx, H * 0.8, pl)))
      return cam
    })
  }

  /** Wood planks, approach dots, foul line, arrows, pin deck and pit, painted from the bowler's end. */
  laneTexture(pl, start, length) {
    const px = 2, W = this.laneW * px, Hh = Math.round(length * px)
    // Canvas top is the far (pin) end of the lane.
    const yOf = local => (this.H - local) * px
    return canvasTexture(W, Hh, (c) => {
      // Bright cartoon planks with thick ink edges.
      for (let x = 0, k = 0; x < W; x += 22 * px, k++) {
        c.fillStyle = k % 2 ? '#FFC97E' : '#FFD99E'
        c.fillRect(x, 0, 22 * px, Hh)
      }
      c.fillStyle = '#FFF3DC'
      c.fillRect(0, yOf(this.H), W, 118 * px)
      c.fillStyle = C.ink
      c.fillRect(0, 0, W, 12 * px)
      c.fillRect(0, 0, 4 * px, Hh)
      c.fillRect(W - 4 * px, 0, 4 * px, Hh)
      c.fillRect(0, yOf(76) - 5 * px, W, 10 * px)
      c.fillStyle = PLAYER_COLOR[pl]
      c.fillRect(0, yOf(76) - 3 * px, W, 6 * px)
      c.lineWidth = 2.5 * px
      c.lineJoin = 'round'
      c.strokeStyle = C.ink
      for (let i = 0; i < 5; i++) {
        const ax = (W * (i + 1)) / 6, ay = yOf(130 + Math.abs(i - 2) * 10)
        c.beginPath()
        c.moveTo(ax, ay - 14 * px)
        c.lineTo(ax - 9 * px, ay + 8 * px)
        c.lineTo(ax + 9 * px, ay + 8 * px)
        c.closePath()
        c.fillStyle = PLAYER_COLOR[pl]
        c.fill()
        c.stroke()
      }
      for (const d of [20, 40]) for (let i = 1; i < 6; i++) {
        c.beginPath()
        c.arc((W * i) / 6, yOf(d), 3.5 * px, 0, Math.PI * 2)
        c.fillStyle = '#FFFFFF'
        c.fill()
        c.lineWidth = 1.5 * px
        c.stroke()
      }
    })
  }

  /** Copies the 2D game state onto the 3D objects. */
  sync3D() {
    const R = PIN_R
    for (const l of this.lanes) {
      l.pins.forEach((pin, i) => {
        const mesh = l.pinMeshes[i]
        const home = this.sp(this.pinHome(i).x, this.pinHome(i).y, l.pl)
        const dx = pin.x - home.x, dz = pin.y - home.y, d = Math.hypot(dx, dz)
        // The farther a pin was pushed, the more it leans over, towards where it went...
        let lean = Math.min(1.45, (d / (R * 1.5)) * 1.45)
        // ...but a pin falling backwards rests against the back wall instead of going through it.
        const local = this.lp(pin.x, pin.y, l.pl), back = d > 0.01 ? this.sv(dx / d, dz / d, l.pl).y : 0
        if (back > 0.05) lean = Math.min(lean, Math.asin(Math.max(0, Math.min(1, (this.H - 4 - local.y) / (PIN_H * back)))))
        // Pins pushed over the far edge drop into the pit.
        const pit = Math.max(0, local.y - (this.H - 16)) * 2
        mesh.position.copy(this.to3(pin, -(1 - pin.alpha) * 40 - pit))
        mesh.quaternion.setFromAxisAngle(d > 0.01 ? new THREE.Vector3(dz / d, 0, -dx / d) : new THREE.Vector3(1, 0, 0), d > 0.01 ? lean : 0)
        mesh.visible = pin.alpha > 0.02
      })
      const b = l.ball, mesh = l.ballMesh
      const mx = b.x - l.lastBall.x, mz = b.y - l.lastBall.y, moved = Math.hypot(mx, mz)
      if (moved > 0.01 && moved < 80) {
        const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(mz / moved, 0, -mx / moved), moved / BALL_R)
        mesh.quaternion.premultiply(roll)
      }
      l.lastBall = { x: b.x, y: b.y }
      mesh.position.copy(this.to3(b, l.inGutter ? BALL_R - 8 : BALL_R))
      mesh.visible = l.ballAlpha > 0.05
    }
  }

  drawStatic() {}

  draw(ctx) {
    this.sync3D()
    renderHalves(this.gl, this.scene3, this.cameras, this.w, this.h)
    ctx.drawImage(this.gl.domElement, 0, 0, this.w, this.h)
    // Score: the total, then one small box per frame, along each player's edge.
    for (const l of this.lanes) {
      const angle = this.angle(l.pl)
      const t = this.sp(34, 26, l.pl)
      label(ctx, String(l.total), t.x, t.y, 30, { fill: PLAYER_COLOR[l.pl], angle, scale: l.totalFx.scale })
      l.marks.forEach((m, i) => {
        const p = this.sp(this.W - 150 + i * 30, 26, l.pl)
        box(ctx, p.x - 13, p.y - 12, 26, 24, 'rgba(36,33,59,0.55)', { stroke: 'rgba(255,255,255,0.6)', line: 2, r: 6 })
        if (m) label(ctx, m, p.x, p.y, 15, { angle })
      })
    }
  }

  busy(l) { return l.rolling || l.waiting || l.done }

  touchDown(id, x, y, pl, t) {
    const l = this.lanes[pl]
    if (this.busy(l)) return
    const local = this.lp(x, y, pl)
    // In the 3D view the finger points at a spot on the lane; the ball goes to the same side of it.
    const floor = pickFloor(this.cameras[pl], pl, x, y, this.w, this.h)
    const aimX = floor ? this.lp(floor.x, floor.y, pl).x : local.x
    const half = this.laneW / 2 - BALL_R
    Object.assign(l.ball, this.sp(Math.max(this.cx - half, Math.min(this.cx + half, aimX)), SPAWN_Y, pl))
    l.flick.reset()
    l.flick.add(local, t)
  }

  touchMove(id, x, y, pl, t) { this.lanes[pl].flick.add(this.lp(x, y, pl), t) }

  touchUp(id, x, y, pl, t) {
    const l = this.lanes[pl]
    if (this.busy(l)) return
    l.flick.add(this.lp(x, y, pl), t)
    const v = l.flick.velocity
    if (v.y < 150) return
    let sx = Math.max(-v.y * 0.45, Math.min(v.y * 0.45, v.x)) * 0.75, sy = v.y * 0.75
    const s = Math.hypot(sx, sy), k = Math.min(1100, Math.max(450, s)) / s
    const vel = this.sv(sx * k, sy * k, pl)
    Object.assign(l.ball, { vx: vel.x, vy: vel.y })
    l.rolling = true
    l.rollTime = 0
    buzz(15)
  }

  knocked(l, i) {
    const p = this.lp(l.pins[i].x, l.pins[i].y, l.pl), h = this.pinHome(i)
    return Math.hypot(p.x - h.x, p.y - h.y) > PIN_R * 1.5
  }

  tick(dt) {
    for (const l of this.lanes) {
      if (!l.rolling) continue
      l.rollTime += dt
      const b = l.ball
      const p = this.lp(b.x, b.y, l.pl)
      if (!l.inGutter && Math.abs(p.x - this.cx) > this.laneW / 2) {
        l.inGutter = true
        b.mask = 0
        this.tween(l, 'ballScale', 0.85, 0.1)
      }
      if (l.inGutter) {
        const side = p.x < this.cx ? -1 : 1
        const forward = Math.max(Math.abs(b.vy), 300)
        Object.assign(b, this.sp(this.cx + side * (this.laneW / 2 + GUTTER / 2), p.y, l.pl))
        const v = this.sv(0, forward, l.pl)
        b.vx = v.x
        b.vy = v.y
      }
      if (!l.ballGone && p.y > this.H - 14 - BALL_R) {
        l.ballGone = true
        b.vx = b.vy = 0
        b.mask = 0
        this.tween(l, 'ballAlpha', 0, 0.15)
      }
      for (const i of l.standing) if (this.knocked(l, i)) l.pins[i].alpha = 0.75
      const ballStopped = l.ballGone || speed(b) < 20
      const pinsStill = [...l.standing].every(i => speed(l.pins[i]) < 8)
      if ((ballStopped && pinsStill && l.rollTime > 0.6) || l.rollTime > 5) this.settle(l)
    }
  }

  settle(l) {
    l.rolling = false
    l.waiting = true
    const down = [...l.standing].filter(i => this.knocked(l, i))
    for (const i of down) {
      const pin = l.pins[i]
      pin.on = false
      pin.vx = pin.vy = 0
      this.tween(pin, 'scale', 0.2, 0.3)
      this.tween(pin, 'alpha', 0, 0.3)
      this.tween(pin, 'rot', 2, 0.3)
      l.standing.delete(i)
    }
    for (const i of l.standing) {
      const h = this.pinHome(i)
      Object.assign(l.pins[i], this.sp(h.x, h.y, l.pl), { vx: 0, vy: 0, alpha: 1 })
    }
    const count = down.length
    if (l.roll === 0) {
      l.first = count
      if (count === 10) this.endFrame(l, 0)
      else {
        l.roll = 1
        this.pop(count === 0 ? 'Gutter!' : String(count), { players: [l.pl], size: 42 })
      }
    } else this.endFrame(l, count)
    this.after(l.needsRack ? 0.8 : 0.4, () => {
      if (l.needsRack) this.resetPins(l)
      this.resetBall(l)
    })
  }

  endFrame(l, second) {
    const pl = l.pl
    const points = BowlingRules.frameScore(l.first, second)
    const mark = BowlingRules.mark(l.first, second)
    l.total += points
    this.bump(l.totalFx)
    l.marks[l.frame] = mark
    const deck = this.sp(this.cx, this.H - 70, pl)
    if (mark === 'X') {
      this.pop('STRIKE!', { players: [pl], size: 50, color: C.yellow })
      this.confetti(deck.x, deck.y, [PLAYER_COLOR[pl], C.white, C.yellow], 44)
      buzz(50)
    } else if (mark === '/') {
      this.pop('SPARE!', { players: [pl], size: 46, color: C.yellow })
      this.confetti(deck.x, deck.y, [PLAYER_COLOR[pl], C.white])
      buzz(40)
    } else this.pop(`+${points}`, { players: [pl], size: 42 })
    l.frame++
    l.roll = 0
    if (l.frame === BowlingRules.frames) {
      l.done = true
      if (this.lanes.every(x => x.done)) this.finish(leader(this.lanes.map(x => x.total)))
      else this.pop('Done! Waiting…', { players: [pl], at: { x: this.W / 2, y: this.H * 0.3 }, size: 26, hold: 1.5 })
      return
    }
    l.needsRack = true
  }

  resetPins(l) {
    l.needsRack = false
    l.standing = new Set([...Array(10).keys()])
    l.pins.forEach((pin, i) => {
      const h = this.pinHome(i)
      Object.assign(pin, this.sp(h.x, h.y, l.pl), { vx: 0, vy: 0, on: true, scale: 1, rot: 0, alpha: 0 })
      this.tween(pin, 'alpha', 1, 0.2)
    })
  }

  resetBall(l) {
    if (l.done) return
    l.waiting = false
    l.inGutter = false
    l.ballGone = false
    Object.assign(l.ball, this.sp(this.cx, SPAWN_Y, l.pl), { vx: 0, vy: 0, mask: WALL | PIN })
    l.ballAlpha = 1
    l.ballScale = 1
  }
}
