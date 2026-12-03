// Frog Hop: both cross the same road and river, each from their own end, to the pond in the middle. Tap to hop ahead,
// swipe to hop sideways or back. Every fly is a point, first to 5.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle } from '../draw.js'
import { THREE, View3D, Pieces, block, toon, outline } from '../three-kit.js'

const WIN = 5, ROWS = 8, HOP = 0.13, SWIPE = 22
/** Rows from the player's end: speed, length and distance between what passes by. */
const LANES = [
  null,
  { kind: 'car', v: 62, len: 46, gap: 168, color: '#FFC93D' },
  { kind: 'car', v: -96, len: 46, gap: 190, color: '#FF8F3A' },
  { kind: 'truck', v: 78, len: 78, gap: 236, color: '#A86BF0' },
  null,
  { kind: 'log', v: -46, len: 104, gap: 178 },
  { kind: 'log', v: 64, len: 84, gap: 168 },
  null,
]

export class FrogHop extends Scene {
  get hint() { return 'Tap to hop ahead · swipe to hop sideways or back' }

  build() {
    this.score = [0, 0]
    this.row = this.H / ROWS
    this.clock = 0
    this.phase = LANES.map(() => Math.random() * 400)
    this.frogs = PLAYERS.map(() => ({ x: this.W / 2, row: 0, hop: null, out: 0, face: 0, how: null }))
    this.touches = new Map()
    this.r = Math.min(15, this.row * 0.4)
    this.running = false
  }

  begin() { this.running = true }

  rowY(r) { return (r + 0.5) * this.row }

  /** Where the things in lane `r` are now (their middles, local). */
  things(r) {
    const l = LANES[r], n = Math.ceil((this.W + l.len * 2) / l.gap) + 1, span = n * l.gap
    return Array.from({ length: n }, (_, k) => ((((this.phase[r] + l.v * this.clock + k * l.gap) % span) + span) % span) - l.len)
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#7CCB6A'
    ctx.fillRect(0, 0, this.w, this.h)
    const { W, row } = this, m = this.field.x
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const strip = (r, n, fill) => {
        ctx.fillStyle = fill
        ctx.fillRect(-m, r * row, W + 2 * m, n * row)
      }
      strip(1, 3, '#5B5F78')
      for (const r of [2, 3]) for (let x = -m; x < W + m; x += 34) box(ctx, x, r * row - 1.5, 18, 3, 'rgba(255,255,255,0.75)', { r: 1.5 })
      strip(5, 3, '#4FB6E0')
      for (let i = 0; i < 14; i++) seg(ctx, (i * 61) % W, row * (5.2 + ((i * 0.37) % 2.7)), ((i * 61) % W) + 18, row * (5.2 + ((i * 0.37) % 2.7)), 'rgba(255,255,255,0.35)', 3)
      for (const [r, fill] of [[1, '#F4F0E4'], [4, '#F4F0E4'], [5, '#3F8A4A']]) box(ctx, -m, r * row - 3, W + 2 * m, 6, fill, { stroke: C.ink, line: 2.5 })
      // Lily pads along the middle.
      for (let k = 0; k < 6; k++) {
        const x = ((k + 0.5) / 6) * W, y = row * 7.5
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.arc(x, y, row * 0.42, 0.35, Math.PI * 2 - 0.35)
        ctx.closePath()
        ctx.fillStyle = '#3FAE5A'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
        circle(ctx, x - row * 0.1, y, row * 0.13)
        ctx.fillStyle = '#FFB7D0'
        ctx.fill()
      }
      for (let i = 0; i < 20; i++) {
        const x = (i * 83) % W, y = (i % 2 ? 0.2 : 4.2) * row + ((i * 13) % (row * 0.6))
        seg(ctx, x, y, x, y + 6, 'rgba(36,110,50,0.5)', 2.4)
        seg(ctx, x + 4, y, x + 6, y + 5, 'rgba(36,110,50,0.5)', 2.4)
      }
      box(ctx, W / 2 - 34, -this.field.y, 68, this.field.y + row * 0.92, ['#CFE2FF', '#FFD3D8'][pl], { stroke: PLAYER_COLOR[pl], line: 5, r: 12 })
    })
  }

  frog3(pl) {
    const r = this.r, g = new THREE.Group(), color = PLAYER_COLOR[pl]
    const part = (k, x, y, z, fill = color, grow = 1.14) => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r * k, 16, 12), toon(fill)), [grow, grow, grow])
      m.position.set(x * r, y * r, z * r)
      m.castShadow = true
      g.add(m)
      return m
    }
    for (const k of [-1, 1]) {
      part(0.42, k * 0.85, 0.35, 0.65).scale.set(0.8, 0.6, 1.4)
      part(0.28, k * 0.85, 0.25, -0.6).scale.set(0.8, 0.6, 1.3)
    }
    part(1, 0, 0.75, 0.1).scale.set(0.95, 0.7, 1.1)
    part(0.72, 0, 0.95, -0.2, pl ? '#FF8A96' : '#7DB3FF', 1.02).scale.set(0.8, 0.8, 0.9)
    for (const k of [-1, 1]) {
      part(0.38, k * 0.46, 1.4, -0.72)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.27, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }))
      const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 10, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
      eye.position.set(k * r * 0.46, r * 1.6, -r * 0.82)
      dot.position.set(k * r * 0.46, r * 1.8, -r * 0.9)
      g.add(eye, dot)
    }
    const inner = new THREE.Group()
    inner.add(...g.children)
    g.add(inner)
    g.inner = inner
    return g
  }

  thing3(kind) {
    const l = LANES[+kind], deep = this.row * 0.58, g = new THREE.Group()
    if (l.kind === 'log') {
      const log = outline(new THREE.Mesh(new THREE.CapsuleGeometry(deep * 0.5, l.len - deep, 6, 14), toon('#B07A45')), [1.1, 1.03, 1.1])
      log.rotation.z = Math.PI / 2
      log.castShadow = true
      g.add(log)
      for (const k of [-0.28, 0.05, 0.3]) {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(3, 2, deep * 0.7), toon('#8A5A2E'))
        ring.position.set(k * l.len, deep * 0.46, 0)
        g.add(ring)
      }
      return g
    }
    const body = block(l.color, l.len, 12, deep), cabin = block(l.kind === 'truck' ? '#FFFDF7' : l.color, l.kind === 'truck' ? l.len * 0.56 : l.len * 0.5, 11, deep * 0.84)
    cabin.position.set(l.kind === 'truck' ? -l.len * 0.17 : -l.len * 0.06, 11, 0)
    const glass = block('#BFE9FF', l.len * 0.13, 6, deep * 0.7)
    glass.position.set(l.kind === 'truck' ? l.len * 0.2 : l.len * 0.2, 11, 0)
    g.add(body, cabin, glass)
    for (const k of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), toon('#FFF6C0'))
      lamp.position.set(l.len / 2, 8, k * deep * 0.3)
      g.add(lamp)
    }
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.frogs3 = PLAYERS.map(pl => v.add(this.frog3(pl)))
    this.pool3 = new Pieces(v, kind => this.thing3(kind))
    this.flies3 = PLAYERS.map(() => {
      const g = new THREE.Group(), body = outline(new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), toon('#3B3F5C')), [1.2, 1.2, 1.2])
      g.wings = [-1, 1].map(k => {
        const w = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8 }))
        w.scale.set(1.1, 0.2, 0.6)
        w.position.set(k * 7, 4, 0)
        g.add(w)
        return w
      })
      g.add(body)
      return v.add(g)
    })
    return v
  }

  /** Where a frog is drawn: local point and height. */
  place(f) {
    if (!f.hop) return { x: f.x, y: this.rowY(f.row), z: 0 }
    const k = Math.min(1, (this.time - f.hop.t0) / HOP)
    return { x: f.hop.x + (f.x - f.hop.x) * k, y: f.hop.y + (this.rowY(f.row) - f.hop.y) * k, z: Math.sin(k * Math.PI) * 26 }
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.pool3.begin()
    for (const pl of PLAYERS) {
      LANES.forEach((l, r) => {
        if (!l) return
        for (const x of this.things(r)) {
          if (x < -l.len || x > this.W + l.len) continue
          this.pool3.put(r, this.sp(x, this.rowY(r), pl), l.kind === 'log' ? -2 + Math.sin(t * 2 + x * 0.02) : 0).rotation.y = this.angle(pl) + (l.v < 0 ? Math.PI : 0)
        }
      })
      const f = this.frogs[pl], m = this.frogs3[pl], p = this.place(f)
      const squashed = f.out && f.how === 'car', sunk = f.out && f.how === 'water'
      v.at(m, this.sp(p.x, p.y, pl), p.z + (LANES[f.row]?.kind === 'log' && !f.hop ? 6 : 0))
      m.rotation.y = this.angle(pl) + f.face
      m.inner.scale.set(squashed ? 1.35 : 1, squashed ? 0.18 : 1 + Math.sin(t * 4 + pl) * 0.04, squashed ? 1.35 : 1)
      m.visible = !sunk
      const fly = this.flies3[pl], q = this.sp(this.W / 2 + Math.sin(t * 1.3 + pl) * this.W * 0.3, this.rowY(7) + Math.sin(t * 2.7) * 6, pl)
      v.at(fly, q, 24 + Math.sin(t * 5) * 4)
      fly.wings.forEach((w, i) => (w.rotation.z = Math.sin(t * 60) * 0.6 * (i ? 1 : -1)))
    }
    v.draw(ctx)
    this.drawScore(ctx, this.score, this.notch ? 16 : -this.field.y / 2 + 4, 22, this.W - 46)
  }

  touchDown(id, x, y, pl) { this.touches.set(id, { x, y, pl, used: false }) }

  touchMove(id, x, y) {
    const s = this.touches.get(id)
    if (!s || s.used) return
    const dx = (s.pl ? -1 : 1) * (x - s.x), dy = (s.pl ? 1 : -1) * (y - s.y)
    if (Math.hypot(dx, dy) < SWIPE) return
    s.used = true
    if (Math.abs(dx) > Math.abs(dy)) this.hop(s.pl, Math.sign(dx), 0)
    else this.hop(s.pl, 0, Math.sign(dy))
  }

  touchUp(id) {
    const s = this.touches.get(id)
    this.touches.delete(id)
    if (s && !s.used) this.hop(s.pl, 0, 1)
  }

  hop(pl, dx, dr) {
    const f = this.frogs[pl]
    if (!this.running || f.out || f.hop || f.row === 7) return
    const row = f.row + dr
    if (row < 0) return
    const now = this.place(f)
    f.hop = { x: now.x, y: now.y, t0: this.time }
    f.x = Math.max(12, Math.min(this.W - 12, f.x + dx * Math.max(34, this.row)))
    f.row = row
    f.face = dx > 0 ? -Math.PI / 2 : dx < 0 ? Math.PI / 2 : dr < 0 ? Math.PI : 0
    buzz(7)
    sfx('pop')
  }

  tick(dt) {
    if (!this.running) return
    this.clock += dt
    for (const pl of PLAYERS) {
      const f = this.frogs[pl]
      if (f.out) continue
      const l = LANES[f.row]
      if (f.hop) {
        if (this.time - f.hop.t0 < HOP) {
          // A log carries on under the frog that is about to land on it.
          if (l?.kind === 'log') f.x += l.v * dt
          continue
        }
        f.hop = null
        if (f.row === 7) {
          this.caught(pl)
          if (this.over) return
          continue
        }
      }
      if (!l) continue
      const on = this.things(f.row).some(x => Math.abs(x - f.x) < l.len / 2 + (l.kind === 'log' ? 4 : this.r * 0.6))
      if (l.kind === 'log') {
        if (on) f.x += l.v * dt
        if (!on || f.x < -4 || f.x > this.W + 4) this.lose(pl, 'water')
      } else if (on) this.lose(pl, 'car')
    }
  }

  caught(pl) {
    const f = this.frogs[pl], p = this.sp(f.x, this.rowY(7), pl)
    this.score[pl]++
    f.out = 1
    f.how = 'fly'
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 22)
    this.pop('Yum!', { players: [pl], size: 46, color: C.yellow, hold: 0.3 })
    buzz(25)
    if (this.score[pl] >= WIN) return this.finish(pl)
    this.after(0.55, () => this.home(pl))
  }

  lose(pl, how) {
    const f = this.frogs[pl], p = this.sp(f.x, this.rowY(f.row), pl)
    f.out = 1
    f.how = how
    if (how === 'water') {
      sfx('splash')
      this.puff(p.x, p.y, '#CDEFFF', 13, 7)
    } else {
      sfx('splat')
      this.spark(p.x, p.y, 0.8)
    }
    this.pop(how === 'water' ? 'Splash!' : 'Ouch!', { players: [pl], size: 38, color: C.red, hold: 0.3 })
    buzz(35)
    this.after(0.8, () => this.home(pl))
  }

  home(pl) {
    Object.assign(this.frogs[pl], { x: this.W / 2, row: 0, hop: null, out: 0, how: null, face: 0 })
  }
}
