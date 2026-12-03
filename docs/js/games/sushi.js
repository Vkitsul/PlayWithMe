// Sushi Belt: one belt goes round and round, past one player and then past the other. Tap the plates your order asks
// for while they go by on your side.
// First to 5 orders.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, block, outline, puck, toon } from '../three-kit.js'

const WIN = 5, KINDS = ['salmon', 'egg', 'maki', 'onigiri', 'shrimp', 'dango'], PLATE = 35, BELT = 84, LANE = 62, OFF = 62, OOPS = 0.9, FLY = 0.4, TURN = 11
const RIM = { salmon: '#3E8BFF', egg: '#37B26C', maki: '#FFC93D', onigiri: '#B884DC', shrimp: '#FF8F3A', dango: '#FF9EB8' }

export class SushiBelt extends Scene {
  get hint() { return 'Tap the plates on your order · wrong plate, short break' }

  build() {
    this.score = [0, 0]
    this.orders = []
    this.p = PLAYERS.map(() => ({ n: 0, got: [false, false, false], oops: -9, done: -9 }))
    this.fly = []
    this.dir = Math.random() < 0.5 ? 1 : -1
    this.moved = 0
    // Plates ride at fixed places on the loop: along Blue's side, round the corner off the screen, back past Red.
    this.lane = this.w + 2 * OFF
    const n = Math.floor(this.lane / 92)
    this.slots = Array.from({ length: n * 2 }, (_, i) => ({ u: (i / (n * 2)) * this.lane * 2, kind: null, out: true, t0: 0, a: Math.random() * 6 }))
    this.age = 0
    this.turned = 0
    this.running = false
  }

  begin() {
    this.running = true
    for (const d of this.slots) this.fill(d)
  }

  order(n) {
    while (this.orders.length <= n) this.orders.push([...KINDS].sort(() => Math.random() - 0.5).slice(0, 3))
    return this.orders[n]
  }

  /** The upper belt is row 0; each runs the other way from its neighbour. */
  laneY(row) { return this.midY + (row ? LANE : -LANE) }
  way(row) { return row ? this.dir : -this.dir }

  place(d) {
    const u = (((d.u + this.moved) % (this.lane * 2)) + this.lane * 2) % (this.lane * 2), row = u < this.lane ? 1 : 0
    return { row, x: row ? u - OFF : this.lane * 2 - u - OFF }
  }

  fill(d) {
    // Some of the plates are something a player is waiting for.
    const want = PLAYERS.flatMap(pl => this.missing(pl))
    d.kind = Math.random() < 0.4 && want.length ? want[Math.floor(Math.random() * want.length)] : KINDS[Math.floor(Math.random() * 6)]
    d.t0 = this.time + Math.random() * 0.4
  }

  /** The plates on the screen now. */
  get plates() { return this.slots.filter(d => d.kind).map(d => ({ ...d, slot: d, ...this.place(d) })) }

  missing(pl) { return this.order(this.p[pl].n).filter((k, i) => !this.p[pl].got[i]) }

  drawStatic(ctx) {
    this.ground(ctx, 'festival')
    const all = LANE * 2 + BELT + 20, top = this.midY - all / 2
    box(ctx, -10, top, this.w + 20, all + 8, 'rgba(10,8,30,0.4)')
    box(ctx, -10, top, this.w + 20, all, '#C9475B', { stroke: C.ink, line: 5 })
    for (let x = 12; x < this.w; x += 34) for (const s of [-1, 1]) {
      circle(ctx, x, this.midY + s * (all / 2 - 5), 2.5)
      ctx.fillStyle = '#FFD9A0'
      ctx.fill()
    }
    for (const row of [0, 1]) box(ctx, -10, this.laneY(row) - BELT / 2, this.w + 20, BELT, '#4A4668', { stroke: C.ink, line: 4 })
    // A little river runs between the belts.
    box(ctx, -10, this.midY - LANE + BELT / 2 + 5, this.w + 20, LANE * 2 - BELT - 10, '#3FB4E0', { stroke: C.ink, line: 4 })
  }

  /** Flat pictures of the dishes, for the order cards. */
  icon(ctx, kind, s) {
    const rice = () => box(ctx, -s * 0.9, -s * 0.15, s * 1.8, s * 0.8, '#FFFDF7', { stroke: C.ink, line: 3, r: s * 0.36 })
    if (kind === 'salmon' || kind === 'shrimp' || kind === 'egg') {
      rice()
      const fill = { salmon: '#FF8A5C', shrimp: '#FFB39A', egg: '#FFD95C' }[kind]
      box(ctx, -s, -s * 0.62, s * 2, s * 0.75, fill, { stroke: C.ink, line: 3, r: kind === 'egg' ? s * 0.14 : s * 0.36 })
      ctx.lineWidth = 3
      ctx.strokeStyle = kind === 'salmon' ? '#FFD2BF' : '#F2663B'
      if (kind === 'egg') box(ctx, -s * 0.22, -s * 0.64, s * 0.44, s * 1.28, '#24533B', { stroke: C.ink, line: 2.5, r: 2 })
      else for (const k of [-0.5, 0, 0.5]) {
        ctx.beginPath()
        ctx.moveTo(k * s - s * 0.1, -s * 0.5)
        ctx.lineTo(k * s + s * 0.12, -s * 0.02)
        ctx.stroke()
      }
    } else if (kind === 'maki') {
      for (const [r, fill] of [[0.95, '#24533B'], [0.72, '#FFFDF7'], [0.36, '#FF7A5C']]) {
        circle(ctx, 0, 0, s * r)
        ctx.fillStyle = fill
        ctx.fill()
        if (r > 0.9) {
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
      }
    } else if (kind === 'onigiri') {
      ctx.beginPath()
      ctx.moveTo(0, -s)
      ctx.quadraticCurveTo(s * 0.4, -s * 1.02, s * 1.02, s * 0.5)
      ctx.quadraticCurveTo(s * 0.95, s * 0.85, 0, s * 0.82)
      ctx.quadraticCurveTo(-s * 0.95, s * 0.85, -s * 1.02, s * 0.5)
      ctx.quadraticCurveTo(-s * 0.4, -s * 1.02, 0, -s)
      ctx.fillStyle = '#FFFDF7'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      box(ctx, -s * 0.36, s * 0.12, s * 0.72, s * 0.7, '#24533B', { stroke: C.ink, line: 2.5, r: 3 })
    } else {
      ctx.beginPath()
      ctx.moveTo(-s * 1.15, 0)
      ctx.lineTo(s * 1.15, 0)
      ctx.lineWidth = 6
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ;['#FF9EB8', '#FFFDF7', '#8FD27A'].forEach((c, i) => {
        circle(ctx, (i - 1) * s * 0.66, 0, s * 0.4)
        ctx.fillStyle = c
        ctx.fill()
        ctx.lineWidth = 3
        ctx.stroke()
      })
    }
  }

  dish3(kind) {
    const g = new THREE.Group(), plate = puck(RIM[kind], PLATE, 6), inner = puck('#FFE9C9', PLATE * 0.76, 2)
    inner.position.y = 6
    g.add(plate, inner)
    const put = (geo, c, x, y, z, grow = [1.08, 1.12, 1.1]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const bar = (c, w, h, d, x, y, z) => {
      const b = block(c, w, h, d)
      b.position.set(x, y, z)
      g.add(b)
      return b
    }
    if (kind === 'salmon' || kind === 'shrimp' || kind === 'egg') {
      bar('#FFFDF7', 36, 12, 18, 0, 8, 0)
      bar({ salmon: '#FF8A5C', shrimp: '#FFB39A', egg: '#FFD95C' }[kind], 42, 8, 20, 0, 20, 0)
      if (kind === 'egg') bar('#24533B', 9, 11, 22, 0, 19, 0)
      else for (const k of [-1, 0, 1]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1, 17), new THREE.MeshBasicMaterial({ color: kind === 'salmon' ? '#FFD2BF' : '#F2663B' }))
        m.position.set(k * 11, 28.6, 0)
        m.rotation.y = 0.35
        g.add(m)
      }
      if (kind === 'shrimp') for (const k of [-1, 1]) put(new THREE.ConeGeometry(5, 13, 10), '#F2663B', 24, 23, k * 5).rotation.z = -Math.PI / 2
    } else if (kind === 'maki') {
      for (const [x, z] of [[-11, -8], [11, -8], [0, 10]]) {
        put(new THREE.CylinderGeometry(10.5, 10.5, 17, 20), '#24533B', x, 16, z)
        const rice = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 1, 20), new THREE.MeshBasicMaterial({ color: '#FFFDF7' })), fish = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 1, 16), new THREE.MeshBasicMaterial({ color: '#FF7A5C' }))
        rice.position.set(x, 25, z)
        fish.position.set(x, 26, z)
        g.add(rice, fish)
      }
    } else if (kind === 'onigiri') {
      const shape = new THREE.Shape()
      shape.moveTo(0, 21)
      shape.quadraticCurveTo(6, 20, 20, -10)
      shape.quadraticCurveTo(22, -17, 13, -17)
      shape.lineTo(-13, -17)
      shape.quadraticCurveTo(-22, -17, -20, -10)
      shape.quadraticCurveTo(-6, 20, 0, 21)
      put(new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: false, curveSegments: 10 }), '#FFFDF7', 0, 8, 0, [1.13, 1.13, 1.05]).rotation.x = -Math.PI / 2
      bar('#24533B', 15, 16, 13, 0, 8, 11)
    } else {
      put(new THREE.CylinderGeometry(2, 2, 58, 8), '#C98A4B', 0, 14, 0, [1.6, 1.02, 1.6]).rotation.z = Math.PI / 2
      ;['#FF9EB8', '#FFFDF7', '#8FD27A'].forEach((c, i) => put(new THREE.SphereGeometry(9.5, 18, 14), c, (i - 1) * 17, 17, 0))
    }
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.dishes3 = new Pieces(v, k => this.dish3(k))
    return v
  }

  cardAt(i) { return { x: this.W / 2 + (i - 1) * 92, y: 66 } }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    // The slats of the belts run along.
    for (const row of [0, 1]) {
      const y = this.laneY(row), moved = this.moved * (row ? 1 : -1), off = ((moved % 26) + 26) % 26
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, y - BELT / 2 + 3, this.w, BELT - 6)
      ctx.clip()
      for (let x = off - 26; x < this.w + 26; x += 26) box(ctx, x, y - BELT / 2 + 4, 4, BELT - 8, 'rgba(255,255,255,0.12)')
      ctx.restore()
      for (let i = 0; i < 4; i++) {
        const x = (((moved + (i * this.w) / 4) % this.w) + this.w) % this.w
        label(ctx, this.way(row) > 0 ? '▸' : '◂', x, y, 30, { fill: 'rgba(255,255,255,0.25)', outline: null })
      }
    }
    // Petals float down the little river.
    for (let i = 0; i < 5; i++) {
      const x = ((t * 34 + i * 97) % (this.w + 40)) - 20
      ctx.save()
      ctx.translate(x, this.midY + Math.sin(t * 2 + i * 2) * 5)
      ctx.rotate(t + i)
      ctx.beginPath()
      ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#FFC2D4'
      ctx.fill()
      ctx.restore()
    }
    for (const pl of PLAYERS) this.drawOrder(ctx, pl, t)
    this.dishes3.begin()
    for (const d of this.plates) {
      const m = this.dishes3.put(d.kind, { x: d.x, y: this.laneY(d.row) }, 2, Math.max(0.01, Math.min(1, (t - d.t0) / 0.2)))
      // Dishes turn slowly, so neither player sees them upside down for long.
      m.rotation.y = d.a + t * 0.9
    }
    for (const f of this.fly) {
      const k = Math.min(1, (t - f.t0) / FLY), e = k * k * (3 - 2 * k)
      const m = this.dishes3.put(f.kind, { x: f.from.x + (f.to.x - f.from.x) * e, y: f.from.y + (f.to.y - f.from.y) * e }, 4 + Math.sin(k * Math.PI) * 80, 1 - k * 0.35)
      m.rotation.y = this.angle(f.pl) + (1 - k) * 5
    }
    v.draw(ctx)
    for (const pl of PLAYERS) if (t - this.p[pl].oops < OOPS) {
      const q = this.sp(this.W / 2, this.H - LANE - BELT / 2 - 34, pl)
      label(ctx, 'Not yours!', q.x + Math.sin(t * 40) * 3, q.y, 28, { angle: this.angle(pl), fill: C.red })
    }
    this.drawScore(ctx, this.score, 138, 26)
  }

  drawOrder(ctx, pl, t) {
    const p = this.p[pl], order = this.order(p.n), pop = Math.min(1, (t - p.done) / 0.3), q = this.sp(this.W / 2, 66, pl)
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(this.angle(pl))
    ctx.scale(0.8 + 0.2 * pop, 0.8 + 0.2 * pop)
    box(ctx, -150, -42, 300, 92, 'rgba(10,8,30,0.4)', { r: 18 })
    box(ctx, -150, -46, 300, 92, '#8A5A33', { stroke: C.ink, line: 5, r: 18 })
    box(ctx, -143, -39, 286, 78, '#E8B878', { r: 13 })
    order.forEach((k, i) => {
      ctx.save()
      ctx.translate((i - 1) * 92, 0)
      box(ctx, -38, -32, 76, 64, p.got[i] ? '#BFEBC6' : '#FFFDF7', { stroke: C.ink, line: 4, r: 14 })
      ctx.save()
      ctx.globalAlpha = p.got[i] ? 0.35 : 1
      this.icon(ctx, k, 22)
      ctx.restore()
      if (p.got[i]) {
        ctx.beginPath()
        ctx.moveTo(-15, 2)
        ctx.lineTo(-4, 14)
        ctx.lineTo(18, -14)
        ctx.lineCap = ctx.lineJoin = 'round'
        for (const [w, c] of [[14, C.ink], [8, '#37B26C']]) {
          ctx.lineWidth = w
          ctx.strokeStyle = c
          ctx.stroke()
        }
      }
      ctx.restore()
    })
    ctx.restore()
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl], t = this.time
    if (!this.running || this.over || t - p.oops < OOPS) return
    const d = this.plates.filter(d => d.row === (pl ? 0 : 1) && Math.hypot(d.x - x, this.laneY(d.row) - y) < PLATE + 12).sort((a, b) => Math.hypot(a.x - x, this.laneY(a.row) - y) - Math.hypot(b.x - x, this.laneY(b.row) - y))[0]
    if (!d) return
    const i = this.order(p.n).findIndex((k, j) => k === d.kind && !p.got[j])
    if (i < 0) {
      p.oops = t
      sfx('splat')
      return buzz(26)
    }
    p.got[i] = true
    d.slot.kind = null
    this.fly.push({ kind: d.kind, pl, t0: t, from: { x: d.x, y: this.laneY(d.row) }, to: this.sp(this.cardAt(i).x, this.cardAt(i).y, pl) })
    this.spark(d.x, this.laneY(d.row), 0.6, PLAYER_COLOR[pl])
    sfx('pop')
    buzz(12)
    if (!p.got.every(Boolean)) return
    this.score[pl]++
    this.after(FLY, () => {
      const q = this.sp(this.W / 2, 66, pl)
      this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.yellow, C.white], 26)
      if (this.score[pl] >= WIN) return this.finish(pl)
      this.pop('Order up!', { players: [pl], at: { x: this.W / 2, y: 196 }, size: 36, color: C.yellow, hold: 0.4 })
      p.n++
      p.got = [false, false, false]
      p.done = this.time
    })
  }

  tick(dt) {
    const t = this.time
    this.fly = this.fly.filter(f => t - f.t0 < FLY)
    if (!this.running || this.over) return
    this.age += dt
    const v = (95 + Math.min(1, this.age / 60) * 75) * this.dir
    this.moved += v * dt
    for (const d of this.slots) {
      const { x } = this.place(d), out = x < -42 || x > this.w + 42
      // Off the screen empty plates are filled again, and some get a new dish.
      if (out && !d.out && (!d.kind || Math.random() < 0.4)) this.fill(d)
      d.out = out
    }
    if (this.age - this.turned > TURN) {
      this.turned = this.age
      this.dir *= -1
      this.pop('Other way!', { size: 30, color: C.white, hold: 0.3 })
      sfx('go')
    }
  }
}
