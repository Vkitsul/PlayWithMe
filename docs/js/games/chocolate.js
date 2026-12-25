// Choco Bite (rules in rules/chocolate.js): bite a square off the bar, and everything beyond it goes too. Whoever is
// left with the sour square loses the round. First to 3.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, seg } from '../draw.js'
import { THREE, View3D, Pieces, block, toon, outline } from '../three-kit.js'
import * as rules from '../rules/chocolate.js'

const WIN = 3

export class ChocoBite extends Scene {
  get countdown() { return false }
  get hint() { return 'Bite a square and all beyond it · do not be left with the sour one' }

  build() {
    this.score = [0, 0]
    this.first = Math.random() < 0.5 ? 0 : 1
    this.newBar()
  }

  newBar() {
    this.bar = rules.bar()
    this.turn = this.first
    this.aim = null
    this.gone = []
    this.eaten = null
    this.born = this.time
    this.cell = Math.min((this.W - 30) / this.bar.cols, (this.field.h * 0.5) / this.bar.rows.length, 64)
    // Which way the sour corner lies is drawn by lot, so neither player always has it near.
    this.flip = [Math.random() < 0.5 ? 1 : -1, Math.random() < 0.5 ? 1 : -1]
  }

  at(c, r) {
    const { cols, rows } = this.bar
    return { x: this.w / 2 + this.flip[0] * (c - (cols - 1) / 2) * this.cell, y: this.midY + this.flip[1] * (r - (rows.length - 1) / 2) * this.cell }
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pool3 = new Pieces(v, key => {
      const [kind, size] = key.split('|'), s = +size
      const color = kind === 'sour' ? '#9BD34A' : kind === 'milk' ? '#8A5230' : '#6B3A20'
      const g = block(color, s - 2, 15, s - 2), top = block(kind === 'sour' ? '#B9E86B' : kind === 'milk' ? '#A0663E' : '#82492A', s * 0.66, 5, s * 0.66)
      top.position.y = 14
      g.add(top)
      if (kind === 'sour') {
        const ink = new THREE.MeshBasicMaterial({ color: C.ink }), white = new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
        const face = new THREE.Group()
        for (const k of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(s * 0.1, 12, 8), white), dot = new THREE.Mesh(new THREE.SphereGeometry(s * 0.055, 10, 8), ink)
          const brow = new THREE.Mesh(new THREE.BoxGeometry(s * 0.2, 2, s * 0.05), ink)
          eye.scale.y = 0.4
          eye.position.set(k * s * 0.15, 20, -s * 0.04)
          dot.position.set(k * s * 0.13, 23, -s * 0.02)
          brow.position.set(k * s * 0.15, 23, -s * 0.17)
          brow.rotation.y = -k * 0.5
          face.add(eye, dot, brow)
        }
        const mouth = new THREE.Mesh(new THREE.TorusGeometry(s * 0.09, s * 0.025, 6, 12, Math.PI), ink)
        mouth.rotation.x = -Math.PI / 2
        mouth.position.set(0, 21, s * 0.22)
        face.add(mouth)
        g.add(face)
        g.face = face
      }
      return g
    })
    const tray = outline(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), toon('#FF8FB5')), [1.02, 1.3, 1.02])
    tray.castShadow = true
    this.tray3 = v.add(tray)
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, b = this.bar, size = Math.round(this.cell)
    this.tray3.scale.set(b.cols * this.cell + 16, 5, b.rows.length * this.cell + 16)
    v.at(this.tray3, { x: this.w / 2, y: this.midY }, 2.5)
    // The bar lies on its silver foil, cut in zigzags at both ends.
    const fw = b.cols * this.cell / 2 + 26, fh = b.rows.length * this.cell / 2 + 22, foil = (dx, dy) => { ctx.beginPath(); for (const e of [-1, 1]) for (let k = 0; k <= 16; k++) ctx.lineTo(this.w / 2 + dx + e * (fw + (k % 2 ? 6 : 0)), this.midY + dy + e * (-fh + (k * fh) / 8)); ctx.closePath() }
    foil(2, 8)
    ctx.fillStyle = 'rgba(36,33,59,0.3)'
    ctx.fill()
    foil(0, 0)
    ctx.fillStyle = '#DCE2EE'
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.save()
    ctx.clip()
    for (let k = -8; k < 9; k++) seg(ctx, this.w / 2 + k * 41 - 60, this.midY - fh, this.w / 2 + k * 41 + 60, this.midY + fh, k % 2 ? 'rgba(255,255,255,0.7)' : 'rgba(120,130,160,0.2)', 7)
    ctx.restore()
    const aimed = this.aim ? new Set(rules.bitten(b, ...this.aim).map(q => q.join())) : new Set()
    this.pool3.begin()
    const put = (c, r, p, y) => {
      const sour = !c && !r
      const m = this.pool3.put(`${sour ? 'sour' : (c + r) % 2 ? 'milk' : 'dark'}|${size}`, p, y)
      if (m.face) m.face.rotation.y = this.angle(this.turn)
      return m
    }
    b.rows.forEach((n, r) => {
      for (let c = 0; c < n; c++) {
        const k = Math.max(0, Math.min(1, (t - this.born - (c + r) * 0.035) / 0.25)), up = aimed.has(`${c},${r}`)
        const last = rules.sour(b) && !c && !r ? Math.sin(t * 24) * 2 : 0
        const p = this.at(c, r), m = put(c, r, { x: p.x + last, y: p.y }, 5 + (1 - k) * 90 + (up ? 20 + Math.sin(t * 9 + c + r) * 3 : 0))
        m.scale.setScalar(Math.max(0.01, k))
      }
    })
    this.gone = this.gone.filter(g => t - g.t0 < 0.55)
    for (const g of this.gone) {
      const k = Math.max(0, (t - g.t0) / 0.55), to = this.sp(this.W / 2, 10, g.pl)
      const m = put(g.c, g.r, { x: g.p.x + (to.x - g.p.x) * k * k, y: g.p.y + (to.y - g.p.y) * k * k }, 25 + Math.sin(k * Math.PI) * 90)
      m.scale.setScalar(Math.max(0.01, 1 - k * 0.75))
      m.rotation.y = k * 5
    }
    v.draw(ctx)
    this.drawTurnBar(ctx, this.turn)
    const side = this.H - (b.rows.length * this.cell) / 2, y = side / 2 + 18
    this.drawScore(ctx, this.score, y, 26)
    this.drawTurnText(ctx, this.turn, y - 34, rules.sour(b) ? 'Oh no!' : 'Take a bite')
  }

  /** The square under a point, if it is still there and is not the sour one. */
  near(x, y) {
    const { cols, rows } = this.bar
    const c = Math.round((this.flip[0] * (x - this.w / 2)) / this.cell + (cols - 1) / 2), r = Math.round((this.flip[1] * (y - this.midY)) / this.cell + (rows.length - 1) / 2)
    return rules.has(this.bar, c, r) && (c || r) ? [c, r] : null
  }

  touchDown(id, x, y) {
    if (this.over || this.eaten || this.finger !== undefined || this.time - this.born < 0.6) return
    this.aim = this.near(x, y)
    if (!this.aim) return
    this.finger = id
    buzz(6)
  }

  touchMove(id, x, y) {
    if (this.finger !== id) return
    const was = this.aim?.join()
    this.aim = this.near(x, y)
    if (this.aim && this.aim.join() !== was) sfx('tick')
  }

  touchUp(id) {
    if (this.finger !== id) return
    this.finger = undefined
    const aim = this.aim, pl = this.turn
    this.aim = null
    if (!aim) return
    const took = rules.bitten(this.bar, ...aim)
    for (const [c, r] of took) this.gone.push({ c, r, pl, p: this.at(c, r), t0: this.time + (c - aim[0] + r - aim[1]) * 0.03 })
    const p = this.at(...aim)
    this.bar = rules.bite(this.bar, ...aim)
    this.puff(p.x, p.y, '#B9794A', 11, 6)
    buzz(Math.min(45, 16 + took.length * 2))
    sfx('splat')
    if (took.length > 5) this.pop('Nom nom!', { players: [pl], at: { x: this.W / 2, y: 70 }, size: 34, color: C.yellow, hold: 0.3 })
    this.turn = other(pl)
    if (rules.sour(this.bar)) this.lose(this.turn)
  }

  lose(pl) {
    this.eaten = pl
    const winner = other(pl)
    this.after(0.9, () => {
      const p = this.at(0, 0)
      this.gone.push({ c: 0, r: 0, pl, p, t0: this.time })
      this.bar = { ...this.bar, rows: this.bar.rows.map(() => 0) }
      this.score[winner]++
      this.pop('Sour!', { players: [pl], size: 52, color: '#B9E86B', hold: 0.7, burst: '#4A8A2A' })
      this.pop('Yummy!', { players: [winner], size: 48, color: C.yellow, hold: 0.7 })
      const q = this.sp(this.W / 2, this.H / 2, winner)
      this.confetti(q.x, q.y, [PLAYER_COLOR[winner], C.white, C.yellow], 30)
      if (this.score[winner] >= WIN) return this.finish(winner)
      this.after(1.5, () => {
        this.first = other(this.first)
        this.newBar()
      })
    })
  }
}
