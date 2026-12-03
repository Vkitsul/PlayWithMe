// Copycat: a tune lights up on both players' buttons at once; both repeat it. It grows by one note a round,
// and every mistake costs a heart.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, toon, outline } from '../three-kit.js'

const HEARTS = 3, LONGEST = 16, COLORS = ['#FF5A6B', '#FFC93D', '#37C77D', '#3E8BFF']

export class Copycat extends Scene {
  get hint() { return 'Watch the tune, then repeat it on your buttons' }

  build() {
    this.hearts = [HEARTS, HEARTS]
    this.seq = [0, 1].map(() => Math.floor(Math.random() * 4))
    this.phase = 'wait'
    this.lit = PLAYERS.map(() => [-9, -9, -9, -9])
    this.press = PLAYERS.map(() => [0, 1, 2, 3].map(() => ({ scale: 1 })))
    /** Per player: notes repeated so far, and how the round ended for them. */
    this.at = [0, 0]
    this.state = ['', '']
    this.s = Math.min(this.W * 0.27, (this.H - 190) / 2.2, 108)
  }

  begin() { this.playTune() }

  get beat() { return Math.max(0.26, 0.56 - this.seq.length * 0.025) }
  /** Local center of button `i`: two rows of two. */
  btn(i) { return { x: this.W / 2 + (i % 2 ? 1 : -1) * this.s * 0.56, y: 62 + this.s * (i < 2 ? 1.66 : 0.54) } }

  playTune() {
    this.seq.push(Math.floor(Math.random() * 4))
    this.phase = 'watch'
    this.at = [0, 0]
    this.state = ['', '']
    this.seq.forEach((n, i) => this.after(0.5 + i * this.beat, () => {
      for (const pl of PLAYERS) this.lit[pl][n] = this.time
      sfx(`note${n}`)
    }))
    this.after(0.6 + this.seq.length * this.beat, () => {
      this.phase = 'repeat'
      this.limit = this.seq.length * 0.95 + 2.2
      this.started = this.time
      this.pop('Your turn!', { size: 32, color: C.yellow, hold: 0.2, at: { x: this.W / 2, y: this.H - 60 } })
    })
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#3C2E73'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let i = 7; i > 0; i--) {
      circle(ctx, this.w / 2, this.midY, i * 78)
      ctx.fillStyle = i % 2 ? '#46377F' : '#3C2E73'
      ctx.fill()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const c = this.btn(0), d = this.btn(3), m = this.s * 0.62
      box(ctx, c.x - m, d.y - m, d.x - c.x + m * 2, c.y - d.y + m * 2, '#241C4D', { stroke: PLAYER_COLOR[pl], line: 6, r: 40 })
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  build3D() {
    const v = new View3D(this), s = this.s
    this.mats = PLAYERS.map(() => COLORS.map(c => toon(c)))
    this.buttons3 = PLAYERS.map(pl => COLORS.map((c, i) => {
      const m = outline(new THREE.Mesh(new THREE.SphereGeometry(s * 0.46, 30, 18), this.mats[pl][i]), [1.07, 1.12, 1.07])
      m.scale.y = 0.42
      m.castShadow = true
      const shine = new THREE.Mesh(new THREE.SphereGeometry(s * 0.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.65 }))
      shine.scale.set(1.7, 0.3, 0.8)
      shine.position.set(-s * 0.18, s * 0.17, -s * 0.2)
      shine.rotation.y = 0.5
      const g = new THREE.Group()
      g.add(m, shine)
      return v.add(v.at(g, this.sp(this.btn(i).x, this.btn(i).y, pl), s * 0.12))
    }))
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 24, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    for (const pl of PLAYERS) {
      for (let i = 0; i < 4; i++) {
        const k = t - this.lit[pl][i], on = k < this.beat * 0.62 ? 1 : 0
        this.mats[pl][i].color.set(COLORS[i]).lerp(new THREE.Color(on ? '#FFFFFF' : '#1B1538'), on ? 0.62 : this.phase === 'watch' ? 0.34 : this.state[pl] ? 0.5 : 0.08)
        const g = this.buttons3[pl][i], p = this.press[pl][i].scale
        g.scale.set(1 + on * 0.06, p * (1 + on * 0.25), 1 + on * 0.06)
      }
      const b = this.sp(46, this.H - 42, pl)
      v.at(this.blobs3[pl], b)
      const a = this.sp(this.W / 2, this.s + 60, pl)
      this.blobs3[pl].look(a.x - b.x, a.y - b.y)
      this.blobs3[pl].sad(this.state[pl] === 'bad')
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const angle = this.angle(pl)
      // Glow rings around lit buttons.
      for (let i = 0; i < 4; i++) {
        const k = (t - this.lit[pl][i]) / 0.5
        if (k > 1) continue
        const c = this.sp(this.btn(i).x, this.btn(i).y, pl)
        circle(ctx, c.x, c.y, this.s * (0.5 + k * 0.22))
        ctx.lineWidth = 7 * (1 - k)
        ctx.strokeStyle = COLORS[i]
        ctx.stroke()
      }
      for (let i = 0; i < HEARTS; i++) {
        const p = this.sp(96 + i * 30, this.H - 42, pl)
        label(ctx, '♥', p.x, p.y, 28, { angle, fill: i < this.hearts[pl] ? C.red : 'rgba(255,255,255,0.22)' })
      }
      const n = this.seq.length, gap = Math.min(16, (this.W - 60) / n)
      for (let i = 0; i < n; i++) {
        const p = this.sp(this.W / 2 + (i - (n - 1) / 2) * gap, 26, pl)
        circle(ctx, p.x, p.y, 5)
        ctx.fillStyle = i < this.at[pl] ? '#8FE0A8' : 'rgba(255,255,255,0.28)'
        ctx.fill()
      }
      const q = this.sp(this.W - 78, this.H - 42, pl)
      const left = this.phase === 'repeat' ? Math.max(0, this.limit - (t - this.started)) : 0
      const text = this.phase === 'watch' ? 'Watch!' : this.state[pl] === 'ok' ? 'Done!' : this.state[pl] === 'bad' ? 'Oh no!' : this.phase === 'repeat' ? `${Math.ceil(left)} s` : ''
      label(ctx, text, q.x, q.y, 24, { angle, fill: this.state[pl] === 'ok' ? '#8FE0A8' : C.white })
    }
  }

  touchDown(id, x, y, pl) {
    if (this.phase !== 'repeat' || this.state[pl]) return
    const l = this.lp(x, y, pl)
    const i = [0, 1, 2, 3].find(k => Math.hypot(this.btn(k).x - l.x, this.btn(k).y - l.y) < this.s * 0.54)
    if (i === undefined) return
    this.press[pl][i].scale = 0.5
    this.tween(this.press[pl][i], 'scale', 1, 0.2)
    this.lit[pl][i] = this.time
    sfx(`note${i}`)
    buzz(8)
    if (this.seq[this.at[pl]] !== i) return this.miss(pl)
    this.at[pl]++
    if (this.at[pl] === this.seq.length) {
      this.state[pl] = 'ok'
      const p = this.sp(this.W / 2, 60 + this.s * 1.1, pl)
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], ...COLORS], 18)
      this.check()
    }
  }

  miss(pl) {
    this.state[pl] = 'bad'
    this.hearts[pl]--
    this.shake(5)
    sfx('big')
    this.pop(`-1 ♥`, { players: [pl], size: 40, color: C.red, hold: 0.3 })
    this.check()
  }

  check() {
    if (this.state.some(s => !s)) return
    this.phase = 'wait'
    const dead = PLAYERS.filter(pl => this.hearts[pl] <= 0)
    if (dead.length || this.seq.length >= LONGEST) {
      const [a, b] = this.hearts
      return this.after(0.5, () => this.finish(a === b ? null : a > b ? 0 : 1))
    }
    this.after(1.1, () => this.playTune())
  }

  tick() {
    if (this.phase !== 'repeat' || this.time - this.started < this.limit) return
    for (const pl of PLAYERS) if (!this.state[pl]) this.miss(pl)
  }
}
