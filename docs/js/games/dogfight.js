// Sky Duel: two little planes over the clouds. Hold the left or right of your side to turn; they shoot by themselves.
// Flying off an edge comes back on the opposite one. First to 7 hits.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { THREE, View3D, Pieces, ball, blob, block, outline, toon } from '../three-kit.js'

const WIN = 7, SPEED = 150, TURN = 2.9, RELOAD = 0.5, SHELL = 330, RANGE = 1.15, SAFE = 1.8, HIT = 24, UP = 34
const mod = (v, n) => ((v % n) + n) % n

export class SkyDuel extends Scene {
  get hint() { return 'Hold left or right to turn · the plane shoots by itself' }

  build() {
    this.score = [0, 0]
    this.p = PLAYERS.map(pl => ({ ...this.sp(this.W / 2, this.H * 0.35, pl), a: pl ? Math.PI / 2 : -Math.PI / 2, fingers: new Map(), turn: 0, load: 0.8, safe: -9, spin: -9, power: -9, smoke: 0 }))
    this.shells = []
    this.clouds = [0, 1, 2].map(i => ({ x: this.w * (0.15 + i * 0.33), y: this.midY + (i - 1) * this.H * 0.55, v: 9 + i * 4, s: 0.9 + i * 0.14 }))
    this.gift = null
    this.nextGift = 5
    this.running = false
    // The whole screen is sky: planes wrap just past its edges.
    this.x0 = -18
    this.y0 = -18
    this.wide = this.w + 36
    this.tall = this.h + 36
  }

  begin() { this.running = true }

  drawStatic(ctx) {
    this.ground(ctx, 'sky')
    ctx.setLineDash([16, 14])
    ctx.beginPath()
    ctx.moveTo(0, this.midY)
    ctx.lineTo(this.w, this.midY)
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'
    ctx.stroke()
    ctx.setLineDash([])
  }

  plane3(pl) {
    const g = new THREE.Group(), inner = new THREE.Group(), color = PLAYER_COLOR[pl], pale = pl ? '#FFD9DC' : '#D5E9FF'
    const put = (m, x, y, z) => {
      m.position.set(x, y, z)
      inner.add(m)
      return m
    }
    const body = outline(new THREE.Mesh(new THREE.SphereGeometry(11, 20, 14), toon(color)), [1.14, 1.14, 1.06])
    body.scale.set(0.9, 0.9, 2.2)
    body.castShadow = true
    put(body, 0, 0, 2)
    for (const [y, w] of [[-7, 68], [11, 62]]) put(block(y > 0 ? color : pale, w, 4, 17), 0, y, -5)
    for (const k of [-1, 1]) {
      // A pale ring on each wing tip.
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.6, 18), toon('#FFFDF7'))
      put(dot, k * 21, 15.4, -5)
      const core = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.8, 14), toon('#FFC93D'))
      put(core, k * 21, 15.6, -5)
    }
    put(block(pale, 30, 4, 11), 0, 1, 23)
    put(block(color, 4, 13, 11), 0, 3, 25)
    const nose = outline(new THREE.Mesh(new THREE.SphereGeometry(6, 14, 10), toon('#FFC93D')), [1.2, 1.2, 1.2])
    put(nose, 0, 0, -23)
    inner.prop = put(new THREE.Mesh(new THREE.BoxGeometry(30, 4, 2), new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.75 })), 0, 0, -28)
    const pilot = blob(color, 9, 0)
    pilot.look(0, -1)
    put(pilot, 0, 10, 9)
    g.add(inner)
    g.inner = inner
    g.tick = pilot.tick
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.planes3 = PLAYERS.map(pl => v.add(this.plane3(pl)))
    this.trails3 = PLAYERS.map(pl => v.trail('#FFFFFF', 7, 14))
    this.shells3 = new Pieces(v, kind => kind === 'gift' ? this.gift3() : ball(kind === 'b' ? '#8FD0FF' : '#FFA1A8', 6))
    this.clouds3 = this.clouds.map(() => {
      const g = new THREE.Group(), mat = toon('#FFFFFF', { transparent: true, opacity: 0.93 })
      for (const [x, z, r] of [[-34, 2, 24], [0, -8, 33], [32, 4, 25], [10, 14, 26], [-14, 14, 22]]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), mat)
        m.position.set(x, 0, z)
        m.scale.y = 0.6
        m.castShadow = true
        g.add(m)
      }
      return v.add(g)
    })
    return v
  }

  gift3() {
    const g = new THREE.Group()
    const b = outline(new THREE.Mesh(new THREE.SphereGeometry(17, 22, 16), toon('#A86BF0')), [1.12, 1.12, 1.12])
    b.position.y = 22
    b.castShadow = true
    const star = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 5 : 11
      star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    const s = new THREE.Mesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ color: '#FFC93D', side: THREE.DoubleSide }))
    s.rotation.x = -Math.PI / 2
    s.position.y = 40
    g.add(b, s)
    return g
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], m = this.planes3[pl], spin = t - p.spin
      v.at(m, { x: p.x, y: p.y }, UP + Math.sin(t * 3 + pl * 2) * 2)
      m.rotation.y = -p.a - Math.PI / 2 + (spin < 0.8 ? (1 - spin / 0.8) ** 2 * Math.PI * 4 : 0)
      m.inner.scale.setScalar(1.18)
      m.inner.rotation.z += (-p.turn * 0.5 - m.inner.rotation.z) * 0.2
      m.inner.prop.rotation.z = t * 34
      m.visible = t - p.safe > SAFE || Math.floor(t * 12) % 2 === 0
      this.trails3[pl]({ x: p.x - Math.cos(p.a) * 26, y: p.y - Math.sin(p.a) * 26 }, UP - 12, this.running)
    }
    this.shells3.begin()
    for (const s of this.shells) this.shells3.put(s.pl ? 'r' : 'b', s, UP - 6)
    if (this.gift) {
      const g = this.shells3.put('gift', this.gift, 8 + Math.sin(t * 3) * 4, Math.min(1, (t - this.gift.t) * 4))
      g.rotation.y = Math.sin(t * 2) * 0.4
    }
    this.clouds.forEach((c, i) => {
      v.at(this.clouds3[i], c, 78)
      this.clouds3[i].scale.setScalar(c.s)
    })
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      for (const k of [-1, 1]) {
        const q = this.sp(this.W / 2 + k * (this.W / 2 - 34), 40, pl), on = this.steer(pl) === k
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        box(ctx, -27, -25, 54, 50, on ? 'rgba(255,224,138,0.95)' : 'rgba(255,255,255,0.5)', { stroke: C.ink, line: 4, r: 18 })
        label(ctx, k < 0 ? '↺' : '↻', 0, 1, 32, { fill: on ? C.white : PLAYER_COLOR[pl] })
        ctx.restore()
      }
      if (t - p.power < 6) {
        const q = this.sp(this.W / 2, 72, pl)
        box(ctx, q.x - 42, q.y - 6, 84, 12, 'rgba(36,33,59,0.6)', { r: 6 })
        const k = 1 - (t - p.power) / 6
        box(ctx, pl ? q.x + 40 - 80 * k : q.x - 40, q.y - 4, 80 * k, 8, '#C79BFF', { r: 4 })
      }
    }
    this.drawScore(ctx, this.score, 40, 26)
  }

  steer(pl) {
    let last = 0
    for (const k of this.p[pl].fingers.values()) last = k
    return last
  }

  touchDown(id, x, y, pl) { this.p[pl].fingers.set(id, this.lp(x, y, pl).x < this.W / 2 ? -1 : 1) }
  touchMove(id, x, y, pl) { this.touchDown(id, x, y, pl) }
  touchUp(id, x, y, pl) { this.p[pl].fingers.delete(id) }

  /** The shortest way from `a` to `b` in a sky that wraps. */
  gap(a, b) {
    const dx = mod(b.x - a.x + this.wide / 2, this.wide) - this.wide / 2, dy = mod(b.y - a.y + this.tall / 2, this.tall) - this.tall / 2
    return { dx, dy, d: Math.hypot(dx, dy) }
  }

  wrap(p) {
    p.x = mod(p.x - this.x0, this.wide) + this.x0
    p.y = mod(p.y - this.y0, this.tall) + this.y0
  }

  tick(dt) {
    for (const c of this.clouds) {
      c.x += c.v * dt
      if (c.x > this.w + 90) {
        c.x = -90
        c.y = this.midY + (Math.random() - 0.5) * this.H * 1.3
      }
    }
    if (!this.running || this.over) return
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl]
      p.turn += (this.steer(pl) - p.turn) * Math.min(1, dt * 14)
      p.a += p.turn * TURN * dt
      p.x += Math.cos(p.a) * SPEED * dt
      p.y += Math.sin(p.a) * SPEED * dt
      this.wrap(p)
      p.load -= dt
      if (p.load <= 0 && t - p.safe > SAFE - 0.4) {
        p.load = RELOAD
        for (const k of t - p.power < 6 ? [-0.2, 0, 0.2] : [0]) this.shells.push({ pl, x: p.x + Math.cos(p.a) * 28, y: p.y + Math.sin(p.a) * 28, vx: Math.cos(p.a + k) * SHELL, vy: Math.sin(p.a + k) * SHELL, left: RANGE })
        sfx('tick')
      }
      if (this.gift && this.gap(p, this.gift).d < 40) {
        p.power = t
        this.spark(this.gift.x, this.gift.y, 1, '#C79BFF')
        this.pop('Triple shot!', { players: [pl], size: 34, color: '#E2C8FF' })
        sfx('go')
        this.gift = null
        this.nextGift = t + 9
      }
    }
    if (!this.gift && t > this.nextGift) this.gift = { x: this.w * (0.2 + Math.random() * 0.6), y: this.midY + (Math.random() - 0.5) * 60, t }
    const hits = []
    this.shells = this.shells.filter(s => {
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.left -= dt
      this.wrap(s)
      const foe = this.p[other(s.pl)]
      if (t - foe.safe > SAFE && this.gap(s, foe).d < HIT) {
        hits.push(s)
        return false
      }
      return s.left > 0
    })
    for (const s of hits) this.hit(other(s.pl))
    // Bumping into each other only sends them apart.
    const [a, b] = this.p, g = this.gap(a, b)
    if (g.d < 40) {
      const away = Math.atan2(g.dy, g.dx)
      a.a = away + Math.PI
      b.a = away
      this.spark(a.x + g.dx / 2, a.y + g.dy / 2, 1, C.yellow)
      for (const p of this.p) if (t - p.spin > 0.8) p.spin = t
      a.x -= Math.cos(away) * 8
      a.y -= Math.sin(away) * 8
      b.x += Math.cos(away) * 8
      b.y += Math.sin(away) * 8
      buzz(20)
    }
    const top = this.score
    if (top[0] >= WIN || top[1] >= WIN) this.finish(top[0] === top[1] ? null : top[0] > top[1] ? 0 : 1)
  }

  hit(pl) {
    const p = this.p[pl], by = other(pl), t = this.time
    if (t - p.safe <= SAFE) return
    p.safe = p.spin = t
    this.score[by]++
    this.confetti(p.x, p.y, [PLAYER_COLOR[by], C.white, C.yellow], 18)
    this.puff(p.x, p.y, '#5B5670', 14, 8)
    this.shake(5)
    this.pop('Hit!', { players: [by], size: 44, color: C.yellow, hold: 0.3 })
    buzz(35)
  }
}
