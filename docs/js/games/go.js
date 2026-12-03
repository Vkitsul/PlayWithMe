// Go (rules in rules/go.js): surround the bigger area. Slide to aim, lift to place; Pass twice in a row to count.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle, disc, label } from '../draw.js'
import { THREE, View3D, Pieces, toon, outline } from '../three-kit.js'
import * as rules from '../rules/go.js'

const { N } = rules

export class Go extends Scene {
  get countdown() { return false }
  get hint() { return 'Surround points and stones · slide to aim, lift to place · pass when done' }

  build() {
    this.size = Math.min(this.W - 4, this.field.h * 0.56)
    this.cell = this.size / (N + 0.3)
    this.state = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.aim = null
    this.last = null
    this.gone = []
    this.counted = null
  }

  at(i) { return { x: this.w / 2 + (i % N - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const s = this.size, x = this.w / 2 - s / 2, y = this.midY - s / 2
    box(ctx, x, y + 8, s, s, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, x, y, s, s, '#F3CF8C', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 1; i < 7; i++) seg(ctx, x + 10, y + (s * i) / 7, x + s - 10, y + (s * i) / 7 + (i % 2 ? 4 : -4), 'rgba(150,90,30,0.12)', 5)
    for (let k = 0; k < N; k++) {
      const a = this.at(k), b = this.at((N - 1) * N + k), c = this.at(k * N), d = this.at(k * N + N - 1)
      seg(ctx, a.x, a.y, b.x, b.y, '#8A5A2B', 2.4)
      seg(ctx, c.x, c.y, d.x, d.y, '#8A5A2B', 2.4)
    }
    for (const [c, r] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) disc(ctx, this.at(r * N + c).x, this.at(r * N + c).y, 4.5, '#8A5A2B', 0, false)
  }

  draw(ctx) {
    const t = this.time, r = this.cell * 0.44, s = this.state
    this.v3 ??= new View3D(this, { floor: false })
    this.pool3 ??= new Pieces(this.v3, pl => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 14), toon(PLAYER_COLOR[pl])), [1.09, 1.14, 1.09])
      m.scale.y = 0.46
      m.position.y = r * 0.46
      m.castShadow = true
      const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 }))
      shine.scale.set(1.3, 0.3, 0.8)
      shine.position.set(-r * 0.35, r * 0.82, -r * 0.4)
      const g = new THREE.Group()
      g.add(m, shine)
      return g
    })
    if (this.aim !== null) {
      const p = this.at(this.aim), far = this.size / 2 - 6
      seg(ctx, this.w / 2 - far, p.y, this.w / 2 + far, p.y, PLAYER_COLOR[s.turn], 4)
      seg(ctx, p.x, this.midY - far, p.x, this.midY + far, PLAYER_COLOR[s.turn], 4)
    }
    this.pool3.begin()
    s.board.forEach((pl, i) => {
      if (pl === -1) return
      const k = this.last?.i === i ? Math.min(1, (t - this.last.t0) / 0.2) : 1
      // A group down to its last breath trembles.
      const p = this.at(i), scared = this.alarm?.has(i) && !this.over ? Math.sin(t * 26 + i) * 1.1 : 0
      this.pool3.put(pl, { x: p.x + scared, y: p.y }, (1 - k) * 60)
    })
    this.gone = this.gone.filter(g => t - g.t0 < 0.6)
    for (const g of this.gone) {
      const k = (t - g.t0) / 0.6, p = this.at(g.i)
      this.pool3.put(g.pl, { x: p.x + g.dx * k, y: p.y + g.dy * k }, Math.sin(Math.min(1, k + 0.2) * Math.PI) * 90, 1 - k * 0.7)
    }
    if (this.aim !== null) this.pool3.put(s.turn, this.at(this.aim), 16 + Math.sin(t * 8) * 3)
    this.v3.draw(ctx)
    if (this.last && !this.over) {
      const p = this.at(this.last.i)
      circle(ctx, p.x, p.y - 2, 4)
      ctx.fillStyle = C.white
      ctx.fill()
    }
    if (this.counted) {
      // Everybody's points light up one after the other.
      this.counted.areas.forEach((pl, i) => {
        const k = Math.max(0, Math.min(1, (t - this.counted.t0 - i * 0.012) / 0.2))
        if (pl === -1 || !k || s.board[i] !== -1) return
        const p = this.at(i), d = this.cell * 0.22 * k
        box(ctx, p.x - d, p.y - d, d * 2, d * 2, PLAYER_COLOR[pl], { stroke: C.ink, line: 2.5, r: 4 })
      })
    }
    this.drawTurnBar(ctx, s.turn)
    const y = (this.H - this.size / 2) / 2 + 12
    for (const pl of PLAYERS) {
      const a = this.sp(this.W / 2, y + 44, pl), angle = this.angle(pl)
      const [me, them] = this.counted ? [this.counted.score[pl], this.counted.score[1 - pl]] : [s.taken[pl], s.taken[1 - pl]]
      if (this.H - this.size / 2 > 130) label(ctx, this.counted ? `${me} : ${them}` : `Taken ${me} : ${them}`, a.x, a.y, 19, { angle })
      if (this.counted) continue
      if (pl === s.turn) this.button(ctx, s.passes ? 'Pass & count' : 'Pass', this.buttonAt(), pl, C.white, 150)
      else {
        const p = this.sp(this.W / 2, y, pl)
        label(ctx, s.passes ? 'You passed' : pl === s.first ? 'Waiting…' : 'Waiting… (+6.5)', p.x, p.y, 20, { angle, alpha: 0.7 })
      }
    }
  }

  buttonAt() { return { x: this.W / 2, y: (this.H - this.size / 2) / 2 + 12 } }

  near(x, y) {
    const c = Math.round((x - this.w / 2) / this.cell + (N - 1) / 2), r = Math.round((y - this.midY) / this.cell + (N - 1) / 2)
    if (c < 0 || r < 0 || c >= N || r >= N) return null
    return this.state.board[r * N + c] === -1 ? r * N + c : null
  }

  touchDown(id, x, y) {
    if (this.over || this.counted || this.finger !== undefined) return
    const b = this.sp(this.buttonAt().x, this.buttonAt().y, this.state.turn)
    if (Math.abs(x - b.x) < 80 && Math.abs(y - b.y) < 30) return this.pass()
    const i = this.near(x, y)
    if (i === null) return
    this.finger = id
    this.aim = i
    buzz(6)
  }

  touchMove(id, x, y) { if (this.finger === id) this.aim = this.near(x, y) }

  touchUp(id) {
    if (this.finger !== id) return
    this.finger = undefined
    const i = this.aim, pl = this.state.turn
    this.aim = null
    if (i === null) return
    const res = rules.play(this.state, i)
    if (res.error) {
      this.pop(res.error, { players: [pl], size: 30, color: C.red, hold: 0.5 })
      buzz(30)
      return
    }
    this.state = res.state
    this.last = { i, t0: this.time }
    buzz(14)
    for (const k of res.taken) {
      const a = Math.random() * Math.PI * 2
      this.gone.push({ i: k, pl: 1 - pl, t0: this.time, dx: Math.cos(a) * 60, dy: Math.sin(a) * 60 })
    }
    if (res.taken.length) {
      this.pop(res.taken.length > 1 ? `${res.taken.length} taken!` : 'Taken!', { players: [pl], size: 38, color: C.yellow, hold: 0.4 })
      this.joy = { pl, t: this.time }
      this.shake(4 + res.taken.length)
      sfx('cheer')
    }
    this.alarm = new Set()
    const done = new Set()
    this.state.board.forEach((v, k) => {
      if (v === -1 || done.has(k)) return
      const g = rules.group(this.state.board, k), free = g.edge.filter(n => this.state.board[n] === -1).length
      for (const q of g.stones) {
        done.add(q)
        if (free === 1) this.alarm.add(q)
      }
    })
  }

  pass() {
    const pl = this.state.turn
    this.state = rules.pass(this.state)
    this.last = null
    sfx('pop')
    if (!rules.ended(this.state)) {
      this.pop('Pass', { players: [1 - pl], size: 40, hold: 0.4 })
      return
    }
    const score = rules.score(this.state)
    this.counted = { t0: this.time, areas: rules.areas(this.state.board), score }
    this.after(2.6, () => {
      const w = leader(score)
      const p = this.sp(this.W / 2, this.H * 0.3, w)
      this.confetti(p.x, p.y, [PLAYER_COLOR[w], C.white, C.yellow], 40)
      this.finish(w)
    })
  }
}
