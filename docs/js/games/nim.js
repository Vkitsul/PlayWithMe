// Matchsticks (rules in rules/nim.js): take as many as you like from one row. Whoever is left with the last one loses.
// First to 2 rounds.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { THREE, View3D, Pieces, outline, toon } from '../three-kit.js'
import * as rules from '../rules/nim.js'

const WIN = 2, DEALS = [[1, 3, 5, 7], [2, 3, 4, 5], [3, 4, 5, 6], [2, 4, 5, 7]], FLY = 0.6

export class Matchsticks extends Scene {
  get countdown() { return false }
  get hint() { return 'Take any number from one row · the last one loses' }

  build() {
    this.score = [0, 0]
    this.first = Math.random() < 0.5 ? 0 : 1
    this.deals = [...DEALS].sort(() => Math.random() - 0.5)
    this.fly = []
    this.busy = false
    this.rowH = Math.min(112, (this.field.h - 270) / 4)
    this.gap = Math.min(46, (this.W - 40) / 7)
    this.long = Math.min(this.rowH - 30, 78)
    this.deal()
  }

  deal() {
    this.s = rules.create(this.deals[(this.score[0] + this.score[1]) % this.deals.length])
    this.s.turn = this.first
    this.row = null
    this.picks = []
    this.dealt = this.time
  }

  at(r, i) {
    const n = this.s.rows[r].length
    return { x: this.w / 2 + (i - (n - 1) / 2) * this.gap, y: this.midY + (r - 1.5) * this.rowH }
  }

  get takeAt() { return { x: this.W / 2, y: 58 } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const h = this.rowH * 4 + 30, w = this.W - 8, x = this.w / 2 - w / 2, y = this.midY - h / 2
    box(ctx, x, y + 9, w, h, 'rgba(36,33,59,0.4)', { r: 26 })
    box(ctx, x, y, w, h, '#2F7D6B', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, x + 8, y + 8, w - 16, h - 16, '#3FA287', { r: 20 })
    for (let r = 0; r < 4; r++) box(ctx, x + 18, this.midY + (r - 1.5) * this.rowH - this.rowH / 2 + 7, w - 36, this.rowH - 14, 'rgba(20,70,60,0.22)', { r: 16 })
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.sticks3 = new Pieces(v, () => {
      const g = new THREE.Group(), L = this.long, put = (geo, c, z, grow) => {
        const m = outline(new THREE.Mesh(geo, toon(c)), grow)
        m.position.set(0, 7, z)
        m.castShadow = true
        g.add(m)
        return m
      }
      put(new THREE.BoxGeometry(11, 10, L), '#F2CF94', 4, [1.28, 1.2, 1.04])
      const head = put(new THREE.SphereGeometry(11, 20, 16), '#FF5C6C', -L / 2, [1.16, 1.16, 1.16])
      head.scale.z = 1.25
      const gleam = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.75 }))
      gleam.position.set(-4, 16, -L / 2 - 4)
      g.add(gleam)
      for (const k of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 8), new THREE.MeshBasicMaterial({ color: C.ink }))
        eye.position.set(k * 4, 17, -L / 2 + 2)
        g.add(eye)
      }
      return g
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s
    // The rows still to choose from.
    if (!this.busy && !this.over) s.rows.forEach((row, r) => {
      if (!rules.left(s, r)) return
      const on = this.row === r, y = this.midY + (r - 1.5) * this.rowH
      ctx.globalAlpha = on ? 1 : 0.35
      box(ctx, this.w / 2 - this.W / 2 + 22, y - this.rowH / 2 + 7, this.W - 44, this.rowH - 14, on ? PLAYER_COLOR[s.turn] + '66' : 'rgba(0,0,0,0)', { stroke: on ? C.yellow : 'rgba(255,255,255,0.4)', line: 3, r: 16 })
      ctx.globalAlpha = 1
    })
    this.sticks3.begin()
    s.rows.forEach((row, r) => row.forEach((there, i) => {
      if (!there) return
      const p = this.at(r, i), up = this.row === r && this.picks.includes(i), k = Math.min(1, Math.max(0, (t - this.dealt - (r * 3 + i) * 0.03) / 0.25))
      if (!k) return
      const m = this.sticks3.put('s', p, (1 - k) * 90 + (up ? 26 + Math.sin(t * 8 + i) * 3 : 0))
      m.rotation.y = (r < 2 ? 0 : Math.PI) + (up ? Math.sin(t * 12 + i) * 0.08 : 0)
    }))
    this.fly = this.fly.filter(f => t - f.t0 < FLY)
    for (const f of this.fly) {
      const k = Math.max(0, (t - f.t0) / FLY), e = k * k
      const m = this.sticks3.put('s', { x: f.from.x + (f.to.x - f.from.x) * e, y: f.from.y + (f.to.y - f.from.y) * e }, 26 + Math.sin(k * Math.PI) * 90, 1 - k * 0.3)
      m.rotation.y = f.a + k * 6
    }
    v.draw(ctx)
    this.drawTurnBar(ctx, s.turn)
    const n = this.picks.length
    for (const pl of PLAYERS) {
      const mine = pl === s.turn && !this.over && !this.busy, p = this.sp(this.W / 2, 98, pl)
      if (mine && n) this.button(ctx, `Take ${n}`, this.takeAt, pl, C.yellow, 140)
      label(ctx, mine ? (n ? 'Same row only' : 'Pick sticks from one row') : 'Waiting…', p.x, p.y, 19, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
    }
    this.drawScore(ctx, this.score, 34, 20, 42)
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (this.over || this.busy) return
    const l = this.lp(x, y, pl), b = this.takeAt
    if (pl === s.turn && this.picks.length && Math.abs(l.x - b.x) < 84 && Math.abs(l.y - b.y) < 34) return this.take()
    const r = Math.floor((y - this.midY) / this.rowH + 2)
    if (r < 0 || r > 3) return
    const n = s.rows[r].length, i = Math.round((x - this.w / 2) / this.gap + (n - 1) / 2)
    if (!s.rows[r][i]) return
    if (this.row !== r) {
      this.row = r
      this.picks = []
    }
    const was = this.picks.indexOf(i)
    if (was < 0) this.picks.push(i)
    else this.picks.splice(was, 1)
    if (!this.picks.length) this.row = null
    sfx('note' + (this.picks.length % 4))
    buzz(7)
  }

  take() {
    const s = this.s, pl = s.turn, r = this.row, picks = this.picks
    picks.forEach((i, k) => {
      const p = this.at(r, i)
      this.fly.push({ from: p, to: this.sp(this.W * 0.2 + k * 14, -60, pl), t0: this.time + k * 0.04, a: r < 2 ? 0 : Math.PI })
      this.spark(p.x, p.y, 0.5, C.yellow)
    })
    rules.take(s, r, picks)
    this.row = null
    this.picks = []
    sfx('shoot')
    buzz(14)
    if (!s.over) {
      if (s.rows.flat().filter(Boolean).length === 1) this.pop('Only one left!', { players: [s.turn], size: 32, color: C.red, hold: 0.6 })
      return
    }
    this.busy = true
    const w = s.won, q = this.sp(this.W / 2, 150, other(w))
    this.score[w]++
    this.after(0.4, () => {
      this.puff(q.x, q.y, '#8A8A9A', 18, 12)
      this.pop('The last one!', { players: [other(w)], size: 36, color: C.red })
      this.pop('You win the round!', { players: [w], size: 34, color: C.yellow })
      this.confetti(this.w / 2, this.sp(0, this.H * 0.5, w).y, [PLAYER_COLOR[w], C.yellow, C.white], 40)
      sfx('boom')
      buzz(34)
      if (this.score[w] >= WIN) return this.after(0.8, () => this.finish(w))
      this.after(1.9, () => {
        this.first = other(this.first)
        this.busy = false
        this.deal()
        this.pop('You go first', { players: [this.first], size: 30, hold: 0.4 })
      })
    })
  }
}
