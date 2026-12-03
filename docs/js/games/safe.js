// Safe Cracker: turn the dial with a finger and watch the lamps; they light up as you get close. Hold still on the
// spot to release a bolt. Three bolts open the safe, three safes win.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle } from '../draw.js'
import { THREE, View3D, outline, toon, canvasTexture } from '../three-kit.js'

const WIN = 3, BOLTS = 3, LAMPS = 9, NEAR = 5, HOLD = 0.55, TAU = Math.PI * 2, DEG = Math.PI / 180

export class SafeCracker extends Scene {
  get hint() { return 'Turn the dial · all lamps on, hold still' }

  build() {
    this.score = [0, 0]
    this.r = Math.min(this.W * 0.27, this.H * 0.25)
    this.center = { x: this.W / 2, y: this.H * 0.47 }
    this.p = PLAYERS.map(() => ({ a: 0, bolt: 0, finger: null, held: 0, open: null, click: 0, lamp: 0 }))
    this.running = false
    this.deal()
  }

  begin() { this.running = true }

  /** Each player has their own secret spots, but always the same turn away from the last one. */
  deal() {
    this.turns = Array.from({ length: BOLTS }, () => (70 + Math.random() * 100) * DEG)
    this.p.forEach(p => {
      Object.assign(p, { bolt: 0, held: 0, open: null })
      p.target = p.a + this.turns[0] * (Math.random() < 0.5 ? 1 : -1)
    })
  }

  away(p) { return Math.abs(Math.atan2(Math.sin(p.target - p.a), Math.cos(p.target - p.a))) / DEG }
  lamps(p) {
    const d = this.away(p)
    return d < NEAR ? LAMPS : Math.max(0, LAMPS - 1 - Math.floor((d - NEAR) / 15))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'vault')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const { x, y } = this.center, s = Math.min(this.W / 2 - 14, this.H * 0.44)
      box(ctx, x - s, y - s - 8, s * 2, s * 2, 'rgba(20,20,40,0.4)', { r: 30 })
      box(ctx, x - s, y - s, s * 2, s * 2, '#59627E', { stroke: C.ink, line: 6, r: 30 })
      box(ctx, x - s + 12, y - s + 12, s * 2 - 24, s * 2 - 24, '#8A95B4', { stroke: C.ink, line: 4, r: 22 })
      box(ctx, x - s + 20, y + s - 40, s * 2 - 40, 14, 'rgba(255,255,255,0.25)', { r: 7 })
      for (const i of [-1, 1]) for (const j of [-1, 1]) {
        circle(ctx, x + i * (s - 27), y + j * (s - 27), 7)
        ctx.fillStyle = '#C9D2E4'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      circle(ctx, x, y, this.r + 30)
      ctx.fillStyle = PLAYER_COLOR[pl]
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      circle(ctx, x, y, this.r + 6)
      ctx.fillStyle = '#3B3F5C'
      ctx.fill()
      ctx.stroke()
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  dial3(pl) {
    const g = new THREE.Group(), r = this.r, put = (geo, c, y, grow = [1.05, 1.1, 1.05]) => {
      const m = outline(new THREE.Mesh(geo, toon(c)), grow)
      m.position.y = y
      m.castShadow = true
      g.add(m)
      return m
    }
    put(new THREE.CylinderGeometry(r * 0.94, r, 12, 48), '#E6ECF6', 6)
    const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 48), new THREE.MeshBasicMaterial({
      map: canvasTexture(512, 512, (c, w) => {
        c.fillStyle = '#F4F7FD'
        c.fillRect(0, 0, w, w)
        c.translate(w / 2, w / 2)
        for (let i = 0; i < 60; i++) {
          c.save()
          c.rotate((i / 60) * TAU)
          c.fillStyle = C.ink
          c.fillRect(i % 5 ? -2 : -4, -w * 0.48, i % 5 ? 4 : 8, i % 5 ? 20 : 36)
          if (i % 5 === 0) {
            c.font = '900 40px ui-rounded, system-ui, sans-serif'
            c.textAlign = 'center'
            c.fillText(String(i), 0, -w * 0.33)
          }
          c.restore()
        }
      }),
    }))
    face.rotation.x = -Math.PI / 2
    face.position.y = 12.4
    g.add(face)
    put(new THREE.CylinderGeometry(r * 0.42, r * 0.46, 18, 32), PLAYER_COLOR[pl], 20)
    for (let i = 0; i < 3; i++) {
      const spoke = outline(new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, 12, r * 0.95), toon('#C9D2E4')), [1.2, 1.1, 1.04])
      spoke.position.y = 34
      spoke.rotation.y = (i * Math.PI) / 3
      spoke.castShadow = true
      g.add(spoke)
    }
    put(new THREE.SphereGeometry(r * 0.2, 22, 14), '#FFC93D', 40)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.dials3 = PLAYERS.map(pl => {
      const m = v.add(this.dial3(pl))
      v.at(m, this.sp(this.center.x, this.center.y, pl))
      return m
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], c = this.sp(this.center.x, this.center.y, pl), on = p.open ? LAMPS : this.lamps(p)
      // The lamps, in an arc over the dial.
      for (let i = 0; i < LAMPS; i++) {
        const a = -Math.PI / 2 + (i - (LAMPS - 1) / 2) * 0.29 + this.angle(pl), x = c.x + Math.cos(a) * (this.r + 18), y = c.y + Math.sin(a) * (this.r + 18), lit = i < on
        const color = i < 4 ? '#FFC93D' : i < 7 ? '#FF8F3A' : '#6CFF9E'
        if (lit) {
          circle(ctx, x, y, 12 + (on === LAMPS ? Math.sin(t * 24) * 2 : 0))
          ctx.fillStyle = color + '66'
          ctx.fill()
        }
        circle(ctx, x, y, 7.5)
        ctx.fillStyle = lit ? color : '#2B2E48'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      const m = this.dials3[pl], open = p.open ? Math.min(1, (t - p.open) / 0.6) : 0
      m.rotation.y = -p.a + this.angle(pl) + open * 4
      m.scale.setScalar(1 + (p.finger ? 0.03 : 0) + Math.sin(open * Math.PI) * 0.2)
      const shiver = !p.open && on === LAMPS ? Math.sin(t * 60) * 1.2 : 0
      v.at(m, { x: c.x + shiver, y: c.y })
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl], c = this.sp(this.center.x, this.center.y, pl), s = Math.min(this.W / 2 - 14, this.H * 0.44)
      // How long it has been held on the spot.
      if (p.held > 0 && !p.open) {
        ctx.beginPath()
        ctx.arc(c.x, c.y, this.r + 5, -Math.PI / 2 + this.angle(pl), -Math.PI / 2 + this.angle(pl) + (p.held / HOLD) * TAU)
        ctx.lineWidth = 9
        ctx.lineCap = 'round'
        ctx.strokeStyle = '#6CFF9E'
        ctx.stroke()
      }
      for (let i = 0; i < BOLTS; i++) {
        const q = this.sp(this.center.x + (i - 1) * 54, this.center.y - s + 32, pl), done = i < p.bolt || p.open
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        box(ctx, -20, -11, 40, 22, done ? '#6CCB86' : '#3B3F5C', { stroke: C.ink, line: 4, r: 11 })
        circle(ctx, done ? 9 : -9, 0, 8)
        ctx.fillStyle = '#FFFDF7'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.restore()
      }
    }
    this.drawScore(ctx, this.score, this.H - 24, 22)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl], l = this.lp(x, y, pl)
    if (p.finger || p.open) return
    p.finger = { id, a: Math.atan2(l.x - this.center.x, l.y - this.center.y) }
  }

  touchMove(id, x, y, pl) {
    const p = this.p[pl]
    if (p.finger?.id !== id || p.open || !this.running) return
    const l = this.lp(x, y, pl), dx = l.x - this.center.x, dy = l.y - this.center.y
    // Too close to the middle the angle means nothing.
    if (Math.hypot(dx, dy) < 18) return
    const a = Math.atan2(dx, dy), d = Math.atan2(Math.sin(a - p.finger.a), Math.cos(a - p.finger.a))
    p.finger.a = a
    p.a += d
    p.click += Math.abs(d)
    if (p.click > 6 * DEG) {
      p.click = 0
      sfx('tick')
      if (this.lamps(p) > 6) buzz(6)
    }
  }

  touchUp(id, x, y, pl) { if (this.p[pl].finger?.id === id) this.p[pl].finger = null }

  tick(dt) {
    if (!this.running || this.over) return
    const opened = []
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      if (p.open) continue
      p.held = this.away(p) < NEAR ? p.held + dt : 0
      if (p.held < HOLD) continue
      p.held = 0
      p.bolt++
      const q = this.sp(this.center.x, this.center.y, pl)
      this.spark(q.x, q.y, 1, C.yellow)
      this.shake(3)
      sfx('hit')
      buzz(24)
      if (p.bolt >= BOLTS) opened.push(pl)
      else {
        this.pop('Click!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.2 }, size: 34, color: C.yellow, hold: 0.3 })
        p.target = p.a + this.turns[p.bolt] * (Math.random() < 0.5 ? 1 : -1)
      }
    }
    if (!opened.length) return
    for (const pl of opened) {
      const p = this.p[pl], q = this.sp(this.center.x, this.center.y, pl)
      p.open = this.time
      this.score[pl]++
      this.confetti(q.x, q.y, ['#FFC93D', '#FFE08A', PLAYER_COLOR[pl]], 46)
      this.pop('Open!', { players: [pl], size: 48, color: C.yellow })
      sfx('cheer')
    }
    this.running = false
    const s = this.score
    if (Math.max(...s) >= WIN) return this.after(0.9, () => this.finish(s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1))
    this.after(1.8, () => {
      this.deal()
      this.running = true
      this.pop('Next safe', { size: 34, hold: 0.3 })
    })
  }
}
