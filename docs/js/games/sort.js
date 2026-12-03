// Candy Sort: candies come down the belt, the same ones for both. Tap left or right to send the first one into the jar
// that shows it. Every now and then the jars change. First to 30.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { THREE, View3D, Pieces, outline, toon } from '../three-kit.js'

const WIN = 30, OOPS = 0.8, EACH = 8, KINDS = ['ball', 'drop', 'ring', 'heart'], TINT = { ball: '#3FC7E8', drop: '#FFC93D', ring: '#FF8FC0', heart: '#8A5CE0' }, JAR_Y = 70, SHOW = 6

export class CandySort extends Scene {
  get hint() { return 'Tap left or right · every candy into its jar' }

  build() {
    this.score = [0, 0]
    this.deck = []
    this.rules = []
    this.p = PLAYERS.map(() => ({ n: 0, oops: -9, moved: -9, flying: [], jump: [-9, -9] }))
    this.running = false
    this.line = this.H - 34
  }

  begin() { this.running = true }

  candy(n) {
    while (this.deck.length <= n) {
      const k = KINDS[Math.floor(Math.random() * 4)], l = this.deck.length
      // Never the same one three times in a row.
      if (l > 1 && this.deck[l - 1] === k && this.deck[l - 2] === k) continue
      this.deck.push(k)
    }
    return this.deck[n]
  }

  /** Which two candies go left for the n-th one; the jars change every EACH candies. */
  jars(n) {
    const r = Math.floor(n / EACH)
    while (this.rules.length <= r) {
      const two = [...KINDS].sort(() => Math.random() - 0.5).slice(0, 2), last = this.rules[this.rules.length - 1]
      if (last && last.every(k => two.includes(k))) continue
      this.rules.push(two)
    }
    const left = this.rules[r]
    return [left, KINDS.filter(k => !left.includes(k))]
  }

  drawStatic(ctx) {
    this.ground(ctx, 'candy')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const w = 92, x = this.W / 2 - w / 2, y = 112
      ctx.beginPath()
      ctx.rect(0, 0, this.W, this.H)
      ctx.clip()
      box(ctx, x - 6, y - 8, w + 12, this.H - y + 20, 'rgba(36,33,59,0.25)', { r: 18 })
      box(ctx, x - 6, y, w + 12, this.H - y + 20, '#FF6F9F', { stroke: C.ink, line: 5, r: 18 })
      box(ctx, x + 4, y + 6, w - 8, this.H - y + 20, '#FFF6FA', { stroke: C.ink, line: 3, r: 12 })
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  /** A flat picture of a candy, for the jar labels. */
  icon(ctx, kind, r) {
    ctx.save()
    ctx.fillStyle = TINT[kind]
    ctx.strokeStyle = C.ink
    ctx.lineWidth = Math.max(2.5, r * 0.2)
    ctx.lineJoin = 'round'
    ctx.beginPath()
    if (kind === 'ball') ctx.arc(0, 0, r, 0, Math.PI * 2)
    else if (kind === 'ring') {
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.moveTo(r * 0.36, 0)
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2, true)
    } else if (kind === 'heart') {
      ctx.moveTo(0, r)
      ctx.bezierCurveTo(-r * 1.7, -r * 0.2, -r * 0.8, -r * 1.4, 0, -r * 0.45)
      ctx.bezierCurveTo(r * 0.8, -r * 1.4, r * 1.7, -r * 0.2, 0, r)
    } else {
      ctx.moveTo(0, -r * 1.15)
      ctx.bezierCurveTo(r * 1.3, r * 0.2, r * 0.7, r, 0, r)
      ctx.bezierCurveTo(-r * 0.7, r, -r * 1.3, r * 0.2, 0, -r * 1.15)
    }
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(-r * 0.4, -r * 0.4, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    ctx.fill()
    ctx.restore()
  }

  candy3(kind) {
    const g = new THREE.Group(), color = TINT[kind], put = (geo, x, y, z, c = color, grow = [1.1, 1.1, 1.1]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.set(x, y, z)
      m.castShadow = true
      g.add(m)
      return m
    }
    const extrude = s => new THREE.ExtrudeGeometry(s, { depth: 9, bevelThickness: 3, bevelSize: 3, bevelSegments: 3 })
    if (kind === 'ball') {
      put(new THREE.SphereGeometry(18, 24, 18), 0, 16, 0)
      for (const k of [-1, 1]) {
        const c = put(new THREE.ConeGeometry(11, 16, 14), k * 25, 14, 0)
        c.rotation.z = k * Math.PI / 2
        c.scale.z = 0.6
      }
      put(new THREE.TorusGeometry(17.4, 2, 8, 30), 0, 16, 0, '#FFFDF7', [1, 1, 1]).rotation.y = 0.5
    } else if (kind === 'ring') {
      put(new THREE.TorusGeometry(14, 8.5, 14, 30), 0, 10, 0, color, [1.06, 1.06, 1.16]).rotation.x = Math.PI / 2
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698, m = new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, 2), new THREE.MeshBasicMaterial({ color: ['#FFFDF7', '#FFE14D', '#7FE0FF'][i % 3] }))
        m.position.set(Math.cos(a) * 14, 18.6, Math.sin(a) * 14)
        m.rotation.y = i
        g.add(m)
      }
    } else if (kind === 'heart') {
      const s = new THREE.Shape()
      s.moveTo(0, 16)
      s.bezierCurveTo(-28, -3, -13, -23, 0, -8)
      s.bezierCurveTo(13, -23, 28, -3, 0, 16)
      const m = put(extrude(s), 0, 14, 0, color, [1.09, 1.09, 1.3])
      m.rotation.x = Math.PI / 2
    } else {
      const m = put(new THREE.SphereGeometry(15, 22, 16), 0, 13, 5)
      m.scale.y = 0.85
      const c = put(new THREE.ConeGeometry(13.4, 24, 22), 0, 13, -11)
      c.rotation.x = -Math.PI / 2
      c.scale.z = 0.85
    }
    const shine = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.75 }))
    shine.scale.set(1.3, 0.4, 0.8)
    shine.position.set(-6, kind === 'ring' ? 18 : kind === 'ball' ? 32 : 24, -5)
    g.add(shine)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.candies3 = new Pieces(v, k => this.candy3(k))
    return v
  }

  jarX(side) { return this.W / 2 + (side ? 1 : -1) * (this.W / 2 - 62) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], jars = this.jars(p.n)
      // Arrows running along the belt.
      for (let i = 0; i < 6; i++) {
        const y = this.line - ((i * 52 + (t * 26) % 52) % Math.max(52, this.line - 120)), q = this.sp(this.W / 2, y, pl)
        label(ctx, '▼', q.x, q.y, 16, { angle: this.angle(pl), fill: '#FFB9D3', outline: null })
      }
      jars.forEach((two, side) => {
        const q = this.sp(this.jarX(side), JAR_Y, pl), j = t - p.jump[side], sq = j < 0.3 ? Math.sin((j / 0.3) * Math.PI) * 0.1 : 0, fresh = Math.min(1, (t - (p.swap ?? -9)) / 0.35)
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        ctx.scale(1 + sq, 1 - sq)
        const tint = side ? '#8FE3C4' : '#FFB3CE'
        ctx.beginPath()
        ctx.ellipse(0, 48, 52, 10, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(36,33,59,0.22)'
        ctx.fill()
        box(ctx, -50, -44, 100, 94, 'rgba(255,255,255,0.75)', { stroke: C.ink, line: 5, r: 26 })
        // Candies piling up inside.
        const n = Math.min(10, p.jarN?.[side] ?? 0)
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(-47, -41, 94, 88, 24)
        ctx.clip()
        ctx.globalAlpha = 0.75
        for (let i = 0; i < n; i++) {
          ctx.save()
          ctx.translate(-34 + (i % 4) * 23 + (i > 3 ? 8 : 0), 38 - Math.floor(i / 4) * 20)
          this.icon(ctx, two[i % 2], 9)
          ctx.restore()
        }
        ctx.restore()
        box(ctx, -44, -60, 88, 22, tint, { stroke: C.ink, line: 5, r: 9 })
        ctx.scale(1, Math.abs(Math.cos(fresh * Math.PI)) * 0.9 + 0.1)
        box(ctx, -46, -32, 92, 48, '#FFFDF7', { stroke: C.ink, line: 4, r: 12 })
        two.forEach((k, i) => {
          ctx.save()
          ctx.translate(i ? 22 : -22, -8)
          this.icon(ctx, k, 14)
          ctx.restore()
        })
        ctx.restore()
        const a = this.sp(this.W / 2 + (side ? 64 : -64), 152, pl)
        label(ctx, side ? '▶' : '◀', a.x, a.y + Math.sin(t * 6) * 1.5, 26, { angle: this.angle(pl), fill: PLAYER_COLOR[pl], alpha: t - p.oops < OOPS ? 0.3 : 1 })
      })
    }
    this.candies3.begin()
    for (const pl of PLAYERS) {
      const p = this.p[pl], gap = (this.line - 150) / (SHOW - 1), slide = Math.max(0, 1 - (t - p.moved) / 0.14), cold = t - p.oops < OOPS
      for (let i = 0; i < SHOW; i++) {
        const y = 152 + (i + slide) * gap
        if (y > this.H - 14) continue
        const q = this.sp(this.W / 2 + (cold && !i ? Math.sin(t * 50) * 4 : 0), y, pl)
        const m = this.candies3.put(this.candy(p.n + i), q, i ? 4 : 8 + Math.sin(t * 6) * 3, i ? 0.82 : 1.2)
        m.rotation.y = this.angle(pl) + Math.sin(t * 3 + i) * 0.15
      }
      for (const f of p.flying) {
        const k = (t - f.t0) / 0.32, x = this.W / 2 + (this.jarX(f.side) - this.W / 2) * k, q = this.sp(x, 152 + (JAR_Y + 20 - 152) * k, pl)
        const m = this.candies3.put(f.kind, q, 10 + Math.sin(k * Math.PI) * 70, Math.max(0.01, 1.2 - k * 0.6))
        m.rotation.y = k * 8
      }
      p.flying = p.flying.filter(f => t - f.t0 < 0.32)
    }
    v.draw(ctx)
    this.drawScore(ctx, this.score, this.H - 34, 22, 46)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl], t = this.time
    if (!this.running || this.over || t - p.oops < OOPS || t - p.moved < 0.07) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1, kind = this.candy(p.n)
    if (!this.jars(p.n)[side].includes(kind)) {
      p.oops = t
      this.pop('Oops!', { players: [pl], at: { x: this.W / 2, y: 200 }, size: 34, color: C.red, hold: 0.15 })
      sfx('splat')
      return buzz(28)
    }
    p.flying.push({ kind, side, t0: t })
    p.jump[side] = t + 0.28
    ;(p.jarN ??= [0, 0])[side]++
    p.n++
    p.moved = t
    this.score[pl]++
    if (p.n % EACH === 0) {
      p.swap = t
      p.jarN = [0, 0]
      this.pop('New jars!', { players: [pl], at: { x: this.W / 2, y: 206 }, size: 34, color: C.yellow, hold: 0.4 })
      sfx('go')
    } else sfx('pop')
    buzz(9)
    if (this.score[pl] >= WIN) {
      const q = this.sp(this.W / 2, 150, pl)
      this.confetti(q.x, q.y, [PLAYER_COLOR[pl], C.white, C.yellow], 40)
      this.finish(pl)
    }
  }
}
