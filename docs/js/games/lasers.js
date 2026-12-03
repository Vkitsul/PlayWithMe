// Mirror Duel: two beams, one board of mirrors. Tap a mirror on your half to turn it, and lead your beam into the other
// crystal until it cracks. First to two.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, block, outline, toon } from '../three-kit.js'

const COLS = 7, MIRRORS = 8, WIN = 2, CRACK = 2.4, LOCK = 1.7, TURN = 0.18
// Directions: up, right, down, left. A mirror is 0 for '/' and 1 for '\'.
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]
const BOUNCE = [[1, 0, 3, 2], [3, 2, 1, 0]]

export class MirrorDuel extends Scene {
  get hint() { return 'Tap your mirrors · hit the other crystal' }

  build() {
    this.score = [0, 0]
    const room = this.field.h - 128
    this.cell = Math.min((this.W - 8) / COLS, room / 10)
    this.rows = 2 * Math.max(4, Math.min(6, Math.floor(room / this.cell / 2)))
    this.left = this.w / 2 - (this.cell * COLS) / 2
    this.top = this.midY - (this.cell * this.rows) / 2
    this.state = 'wait'
    this.fresh()
  }

  begin() { this.bout(true) }

  bout(first) {
    this.state = 'go'
    if (!first) this.pop('Aim!', { size: 44, color: C.yellow, hold: 0.2 })
  }

  mid(x, y) { return { x: this.left + (x + 0.5) * this.cell, y: this.top + (y + 0.5) * this.cell } }
  key(x, y) { return y * COLS + x }
  half(y) { return y >= this.rows / 2 ? 0 : 1 }
  flip(i) { return COLS * this.rows - 1 - i }

  /** A new board, the same from both ends, where no beam hits a crystal yet but every beam can. */
  fresh() {
    for (let n = 0; n < 4000; n++) {
      const lane = Math.floor(Math.random() * COLS), gem = Math.floor(Math.random() * COLS)
      if (gem === lane || Math.abs(gem - (COLS - 1 - lane)) < 2) continue
      // Blue's beam starts below the bottom row and Blue's crystal sits there too; Red's are the same turned round.
      this.lane = [lane, COLS - 1 - lane]
      this.gem = [gem, COLS - 1 - gem]
      this.mirrors = new Map()
      const free = []
      for (let y = this.rows / 2; y < this.rows; y++) for (let x = 0; x < COLS; x++) free.push(this.key(x, y))
      free.sort(() => Math.random() - 0.5).slice(0, MIRRORS).forEach(i => {
        const s = Math.random() < 0.5 ? 0 : 1
        this.mirrors.set(i, { s, a: s, lock: -9, spin: s })
        this.mirrors.set(this.flip(i), { s, a: s, lock: -9, spin: s })
      })
      const t = this.trace(0)
      if (t.hit === null && this.solve(false) && this.solve(true)) break
    }
    this.hurt = [0, 0]
    this.age = 0
    this.shuffleAt = 10
  }

  /** Whether Blue's beam can reach Red's crystal by turning Blue's own mirrors (`all`: anybody's). */
  solve(all) {
    const set = new Map()
    const go = (x, y, d, depth) => {
      for (;;) {
        x += DX[d]
        y += DY[d]
        if (y < 0) return x === this.gem[1]
        if (y >= this.rows || x < 0 || x >= COLS || depth > 40) return false
        const i = this.key(x, y), m = this.mirrors.get(i)
        if (!m) continue
        if (set.has(i)) d = BOUNCE[set.get(i)][d]
        else {
          const states = all || !this.half(y) ? [m.s, 1 - m.s] : [m.s]
          for (const s of states) {
            set.set(i, s)
            if (go(x, y, BOUNCE[s][d], depth + 1)) return true
          }
          set.delete(i)
          return false
        }
      }
    }
    return go(this.lane[0], this.rows, 0, 0)
  }

  /** The path of `pl`'s beam and whose crystal it ends in, if any. */
  trace(pl) {
    let x = this.lane[pl], y = pl ? -1 : this.rows, d = pl ? 2 : 0
    const pts = [this.mid(x, y)]
    for (let n = 0; n < 200; n++) {
      x += DX[d]
      y += DY[d]
      if (y < 0 || y >= this.rows) {
        const who = y < 0 ? 1 : 0, hit = x === this.gem[who] ? who : null
        pts.push(this.mid(x, y + (hit === null ? (who ? 0.5 : -0.5) : 0)))
        return { pts, hit }
      }
      if (x < 0 || x >= COLS) {
        pts.push(this.mid(x + (x < 0 ? 0.5 : -0.5), y))
        return { pts, hit: null }
      }
      const m = this.mirrors.get(this.key(x, y))
      if (!m) continue
      pts.push(this.mid(x, y))
      d = BOUNCE[m.s][d]
    }
    return { pts, hit: null }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'space')
    const w = this.cell * COLS, h = this.cell * this.rows
    box(ctx, this.left - 9, this.top - 9, w + 18, h + 18, 'rgba(16,14,52,0.92)', { stroke: '#8F86EA', line: 4, r: 16 })
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < COLS; x++) {
      const p = this.mid(x, y), mine = this.half(y)
      box(ctx, p.x - this.cell / 2 + 2, p.y - this.cell / 2 + 2, this.cell - 4, this.cell - 4, mine ? ((x + y) % 2 ? '#4A2148' : '#52264F') : (x + y) % 2 ? '#1F2F6B' : '#253776', { r: 8 })
    }
    ctx.setLineDash([9, 9])
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'
    ctx.beginPath()
    ctx.moveTo(this.left, this.midY)
    ctx.lineTo(this.left + w, this.midY)
    ctx.stroke()
    ctx.setLineDash([])
  }

  build3D() {
    const v = new View3D(this, { floor: false }), k = this.cell
    this.guns3 = PLAYERS.map(pl => {
      const g = block(PLAYER_COLOR[pl], k * 0.72, 18, k * 0.56), b = outline(new THREE.Mesh(new THREE.CylinderGeometry(k * 0.13, k * 0.17, k * 0.46, 18), toon('#DDE4F2')), [1.18, 1.06, 1.18])
      b.rotation.x = -Math.PI / 2
      b.position.set(0, 14, -k * 0.34)
      g.add(b)
      g.rotation.y = this.angle(pl)
      return v.add(g)
    })
    this.gems3 = PLAYERS.map(pl => {
      const m = outline(new THREE.Mesh(new THREE.OctahedronGeometry(k * 0.42), toon(pl ? '#FF8FA0' : '#7FC0FF', { emissive: pl ? '#7A1030' : '#103A8A', emissiveIntensity: 0.5 })), [1.14, 1.1, 1.14])
      m.castShadow = true
      m.scale.y = 1.2
      return v.add(m)
    })
    this.pool = []
    return v
  }

  mirror3(v) {
    const k = this.cell, g = new THREE.Group(), base = block('#59627E', k * 0.5, 6, k * 0.5), glass = block('#DFF2FF', k * 0.92, 22, 7, { emissive: '#4A78A8', emissiveIntensity: 0.35 })
    glass.position.y = 4
    g.add(base, glass)
    g.glass = glass
    g.frame = [-1, 1].map(s => {
      const c = block('#FFC93D', 8, 26, 12)
      c.position.set(s * k * 0.44, 4, 0)
      glass.add(c)
      return c
    })
    return v.add(g)
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, list = [...this.mirrors]
    while (this.pool.length < list.length) this.pool.push(this.mirror3(v))
    this.pool.forEach((m, i) => {
      m.visible = i < list.length
      if (!m.visible) return
      const [at, q] = list[i], p = this.mid(at % COLS, Math.floor(at / COLS))
      m.glass.rotation.y = q.spin * (Math.PI / 2) + Math.PI / 4
      v.at(m, p, 0)
    })
    PLAYERS.forEach(pl => {
      v.at(this.guns3[pl], this.mid(this.lane[pl], pl ? -1 : this.rows), 0)
      const gem = this.gems3[pl], h = this.hurt[pl] / CRACK, lit = this.lit?.[pl]
      gem.visible = !(this.state === 'cracked' && this.hurt[pl] >= CRACK)
      gem.rotation.y = t * 1.4
      gem.scale.set(1, 1.2, 1).multiplyScalar(1 + (lit ? Math.sin(t * 40) * 0.07 : 0) - h * 0.15)
      v.at(gem, this.mid(this.gem[pl], pl ? -1 : this.rows), this.cell * 0.42 + Math.sin(t * 2 + pl) * 3)
    })
    v.draw(ctx)
    if (this.state === 'go' || this.over) for (const pl of PLAYERS) this.drawBeam(ctx, pl, t)
    for (const pl of PLAYERS) {
      // How cracked each crystal is.
      const p = this.mid(this.gem[pl], pl ? -1 : this.rows), k = Math.min(1, this.hurt[pl] / CRACK)
      if (k > 0 && k < 1) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, this.cell * 0.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k))
        ctx.lineCap = 'round'
        for (const [w, c] of [[9, C.ink], [5, k > 0.6 ? C.red : C.yellow]]) {
          ctx.lineWidth = w
          ctx.strokeStyle = c
          ctx.stroke()
        }
      }
      // Mirrors just turned rest for a moment.
      for (const [at, m] of this.mirrors) if (this.half(Math.floor(at / COLS)) === pl && t - m.lock < LOCK) {
        const q = this.mid(at % COLS, Math.floor(at / COLS))
        ctx.beginPath()
        ctx.arc(q.x, q.y, this.cell * 0.36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - (t - m.lock) / LOCK))
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'
        ctx.stroke()
      }
    }
    this.drawScore(ctx, this.score, 20, 22, this.gem[0] > 3 ? 42 : this.W - 42)
  }

  drawBeam(ctx, pl, t) {
    const { pts, hit } = this.trace(pl)
    ctx.beginPath()
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const [w, c] of [[16, pl ? 'rgba(255,90,107,0.25)' : 'rgba(62,139,255,0.3)'], [8, PLAYER_COLOR[pl]], [3, '#FFFFFF']]) {
      ctx.lineWidth = w + Math.sin(t * 18 + pl) * 0.8
      ctx.strokeStyle = c
      ctx.stroke()
    }
    // Pulses running along it.
    let total = 0
    const seg = pts.slice(1).map((p, i) => {
      const l = Math.hypot(p.x - pts[i].x, p.y - pts[i].y)
      total += l
      return l
    })
    for (let n = 0; n < 4; n++) {
      let d = ((t * 0.5 + n / 4) % 1) * total
      for (let i = 0; i < seg.length; i++) {
        if (d <= seg[i]) {
          const u = seg[i] ? d / seg[i] : 0
          circle(ctx, pts[i].x + (pts[i + 1].x - pts[i].x) * u, pts[i].y + (pts[i + 1].y - pts[i].y) * u, 5)
          ctx.fillStyle = '#FFFFFF'
          ctx.fill()
          break
        }
        d -= seg[i]
      }
    }
    if (hit === null) return
    const e = pts[pts.length - 1]
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + t * 6, r = 12 + ((t * 60 + i * 9) % 18)
      circle(ctx, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 3.5)
      ctx.fillStyle = i % 2 ? C.yellow : '#FFFFFF'
      ctx.fill()
    }
  }

  touchDown(id, x, y, pl) {
    if (this.state !== 'go' || this.over) return
    let best = null
    for (const [at, m] of this.mirrors) {
      if (this.half(Math.floor(at / COLS)) !== pl) continue
      const p = this.mid(at % COLS, Math.floor(at / COLS)), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.75 && (!best || d < best.d)) best = { m, d, p }
    }
    if (!best || this.time - best.m.lock < LOCK) return
    const m = best.m
    m.s = 1 - m.s
    m.lock = this.time
    this.tween(m, 'spin', m.s, TURN)
    sfx('tick')
    buzz(8)
  }

  tick(dt) {
    if (this.state !== 'go' || this.over) return
    this.age += dt
    this.lit = [false, false]
    for (const pl of PLAYERS) {
      const { hit } = this.trace(pl)
      if (hit !== null) this.lit[hit] = true
    }
    // When nobody gets through, a pair of mirrors turns by itself now and then.
    if (this.age > this.shuffleAt) {
      this.shuffleAt = this.age + 2
      const all = [...this.mirrors.keys()], i = all[Math.floor(Math.random() * all.length)]
      for (const j of new Set([i, this.flip(i)])) {
        const m = this.mirrors.get(j), p = this.mid(j % COLS, Math.floor(j / COLS))
        m.s = 1 - m.s
        m.lock = this.time
        this.tween(m, 'spin', m.s, TURN)
        this.puff(p.x, p.y, '#C9B8FF', 9, 5)
      }
      sfx('tap')
    }
    // Long rounds burn faster.
    const rate = this.age > 20 ? 2 : 1
    for (const pl of PLAYERS) {
      if (!this.lit[pl]) continue
      const before = Math.floor(this.hurt[pl] * 3)
      this.hurt[pl] += dt * rate
      if (Math.floor(this.hurt[pl] * 3) === before) continue
      sfx('beat')
      const p = this.mid(this.gem[pl], pl ? -1 : this.rows)
      this.spark(p.x, p.y, 0.4, C.yellow)
    }
    const gone = PLAYERS.filter(pl => this.hurt[pl] >= CRACK)
    if (!gone.length) return
    this.state = 'cracked'
    for (const pl of gone) {
      const p = this.mid(this.gem[pl], pl ? -1 : this.rows)
      this.confetti(p.x, p.y, [pl ? '#FF8FA0' : '#7FC0FF', C.white, C.yellow], 44)
      this.pop('Cracked!', { players: [pl], size: 42, color: C.red })
      buzz(40)
    }
    this.shake(12)
    sfx('boom')
    if (gone.length === 1) {
      this.score[other(gone[0])]++
      this.pop('Direct hit!', { players: [other(gone[0])], size: 40, color: C.yellow })
    }
    const w = PLAYERS.find(pl => this.score[pl] >= WIN)
    if (w !== undefined) return this.after(0.8, () => this.finish(w))
    this.after(1.8, () => {
      this.fresh()
      this.bout()
    })
  }
}
