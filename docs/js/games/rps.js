// Rock Paper Scissors: everyone picks on "Shoot!". Pick too early and you can still change; too late and you lose the
// round. First to 5, and the beat speeds up.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, outline, toon } from '../three-kit.js'

const WIN = 5, WORDS = ['Rock…', 'Paper…', 'Scissors…'], NAMES = ['Rock', 'Paper', 'Scissors'], LATE = 0.34
/** Each hand as thick lines: [x1, y1, x2, y2, radius], fingers up. Drawn in order. */
const CUFF = [0, 26, 0, 40, 14]
const HANDS = [
  [[-8, 4, 8, 4, 19], [-15, -10, -15, -4, 7.5], [-5, -13, -5, -5, 7.5], [5, -13, 5, -5, 7.5], [15, -10, 15, -4, 7.5], [-15, 8, 5, 10, 7]],
  [[-16, -4, -22, -27, 6.5], [-6, -8, -8, -39, 6.5], [6, -8, 7, -40, 6.5], [16, -4, 20, -32, 6.5], [-12, 14, -33, 2, 6.5], [-7, 6, 7, 6, 19]],
  [[-6, -6, -17, -39, 7], [5, -6, 14, -40, 7], [-7, 6, 7, 6, 18], [14, -2, 12, 6, 7], [-14, 10, 8, 8, 6.5]],
]

export class RockPaperScissors extends Scene {
  get hint() { return 'Pick on the beat: choose as it says Shoot!' }

  build() {
    this.score = [0, 0]
    this.pick = [null, null]
    this.shown = [null, null]
    this.round = 0
    this.state = 'wait'
    this.t0 = 0
    this.beat = -1
  }

  begin() { this.next() }

  next() {
    this.state = 'beat'
    this.t0 = this.time + 0.15
    this.gap = Math.max(0.34, 0.6 - this.round * 0.028)
    this.round++
    this.beat = -1
    this.pick = [null, null]
    this.shown = [null, null]
  }

  get crowd() { return [[44, this.W]] }

  buttonAt(k) { return { x: this.W * (0.18 + k * 0.32), y: 64 } }

  drawStatic(ctx) {
    this.ground(ctx, 'festival')
    circle(ctx, this.w / 2, this.midY, Math.min(this.W * 0.46, this.H * 0.5))
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fill()
    ctx.lineWidth = 10
    ctx.strokeStyle = '#FFFDF7'
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(120,70,20,0.35)'
    ctx.stroke()
  }

  /** A hand from above in 2D, `s` times its size. */
  hand(ctx, kind, s, color) {
    ctx.lineCap = 'round'
    const line = ([a, b, c, d, r], w, fill) => {
      ctx.beginPath()
      ctx.moveTo(a * s, b * s)
      ctx.lineTo(c * s + 0.01, d * s)
      ctx.lineWidth = (r * 2 + w) * s
      ctx.strokeStyle = fill
      ctx.stroke()
    }
    for (const part of [CUFF, ...HANDS[kind]]) {
      line(part, 5.5, C.ink)
      line(part, 0, part === CUFF ? color : '#FFE0B8')
    }
  }

  hand3(kind, color) {
    const g = new THREE.Group()
    for (const part of [CUFF, ...HANDS[kind]]) {
      const [a, b, c, d, r] = part, len = Math.hypot(c - a, d - b)
      const m = outline(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 18), toon(part === CUFF ? color : '#FFE0B8')), [1 + 2.6 / r, 1 + 5 / (len + r * 2), 1 + 2.6 / r])
      m.position.set((a + c) / 2, part === CUFF ? 14 : 20 - Math.min(8, Math.abs(19 - r) * 0.1), (b + d) / 2)
      m.rotation.order = 'YXZ'
      m.rotation.set(Math.PI / 2, Math.atan2(c - a, d - b), 0)
      m.castShadow = true
      g.add(m)
    }
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.hands3 = PLAYERS.map(pl => HANDS.map((_, k) => v.add(this.hand3(k, PLAYER_COLOR[pl]))))
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 30, this.angle(pl))))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    const since = t - this.t0, inBeat = this.state === 'beat' && since > 0
    const shake = inBeat && since < this.gap * 3 ? Math.abs(Math.sin((since / this.gap) * Math.PI)) : 0
    const size = Math.min(1.5, this.H / 300)
    for (const pl of PLAYERS) {
      const show = this.shown[pl], won = this.state === 'show' && this.by === pl, lost = this.state === 'show' && this.by === other(pl)
      const k = t - this.showAt
      const ly = this.H - 62 * size + (won && k < 0.5 ? Math.sin((k / 0.5) * Math.PI) * 34 : 0) - (lost ? Math.min(1, k * 5) * 16 : 0) - shake * 16
      const p = this.sp(this.W / 2, ly, pl)
      this.hands3[pl].forEach((m, i) => {
        m.visible = i === (show ?? 0)
        v.at(m, p, 4 + shake * 46 + (won ? 10 : 0))
        m.rotation.y = this.angle(pl) + (lost && k < 0.8 ? Math.sin(k * 30) * 0.25 : 0)
        m.scale.setScalar(size * (won ? 1.12 : lost ? 0.86 : 1))
      })
      const b = this.sp(this.W / 2, Math.max(148, this.H * 0.4), pl)
      v.at(this.blobs3[pl], { ...b, vx: 0, vy: 0 }, shake * 5)
      this.blobs3[pl].look(0, pl ? 1 : -1)
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const lit = this.state === 'beat' ? this.pick[pl] : this.state === 'show' ? this.shown[pl] : null
      for (let k = 0; k < 3; k++) {
        const b = this.buttonAt(k), p = this.sp(b.x, b.y, pl), on = lit === k
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(this.angle(pl))
        box(ctx, -50, -40, 100, 88, C.ink, { r: 26 })
        ctx.translate(0, on ? 3 : -3)
        box(ctx, -50, -43, 100, 86, on ? '#FFE08A' : ['#FFB0A0', '#A8D8FF', '#B8EBB0'][k], { stroke: C.ink, line: 4, r: 26 })
        ctx.translate(0, 1)
        this.hand(ctx, k, 0.78, PLAYER_COLOR[pl])
        ctx.restore()
      }
      const q = this.sp(this.W * 0.79, this.H - 92, pl)
      if (this.state === 'beat' && since > 0) {
        const n = Math.floor(since / this.gap)
        label(ctx, n < 3 ? WORDS[n] : 'Shoot!', q.x, q.y, n < 3 ? 26 : 38, { angle: this.angle(pl), fill: n < 3 ? C.white : C.yellow, scale: 1 + 0.25 * Math.max(0, 1 - (since - n * this.gap) / 0.15) })
      }
    }
    this.drawScore(ctx, this.score, 138, 24, 52)
  }

  touchDown(id, x, y, pl) {
    if (this.state !== 'beat') return
    const l = this.lp(x, y, pl)
    for (let k = 0; k < 3; k++) {
      const b = this.buttonAt(k)
      if (Math.abs(l.x - b.x) > 60 || Math.abs(l.y - b.y) > 62) continue
      this.pick[pl] = k
      sfx('tick')
    }
  }

  tick() {
    if (this.state !== 'beat') return
    const since = this.time - this.t0, n = Math.floor(since / this.gap)
    if (n > this.beat && n <= 3) {
      this.beat = n
      sfx(n < 3 ? 'drum1' : 'go')
      // What was picked before the last word does not count: it would give the hand away.
      if (n === 2) this.pick = [null, null]
    }
    if (since >= this.gap * 3 + LATE) this.reveal()
  }

  reveal() {
    const [a, b] = this.shown = [...this.pick]
    this.state = 'show'
    this.showAt = this.time
    this.by = a === b ? null : a === null ? 1 : b === null ? 0 : (a - b + 3) % 3 === 1 ? 0 : 1
    for (const pl of PLAYERS) if (this.shown[pl] === null) this.pop('Too late!', { players: [pl], size: 34, color: C.red })
    if (this.by === null) {
      this.pop(a === null ? 'Nobody?' : 'Same!', { size: 46 })
      if (a === null) this.pop('Pick as it says Shoot!', { at: { x: this.W / 2, y: this.H * 0.4 }, size: 22 })
      buzz(15)
    } else {
      const pl = this.by, p = this.sp(this.W / 2, this.H - 60, pl)
      this.score[pl]++
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 26)
      if (this.shown[pl] !== null && this.shown[other(pl)] !== null) this.pop(`${NAMES[this.shown[pl]]} wins!`, { players: [pl], at: { x: this.W / 2, y: this.H * 0.4 + 60 }, size: 32, color: C.yellow })
      this.spark(this.w / 2, this.midY, 1.2, C.yellow)
      this.shake(6)
      buzz(35)
      if (this.score[pl] >= WIN) return this.after(0.9, () => this.finish(pl))
    }
    this.after(1.5, () => this.next())
  }
}
