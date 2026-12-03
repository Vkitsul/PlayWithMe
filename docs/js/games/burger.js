// Burger Rush: the same order for both. Tap the ingredients from the bottom up; a wrong one falls off and costs a
// moment. First to 5 burgers.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle } from '../draw.js'

const WIN = 5, OOPS = 0.9, KINDS = ['patty', 'cheese', 'lettuce', 'tomato', 'onion', 'egg']
/** How thick each layer looks, as a share of the burger's width. */
const THICK = { base: 0.15, patty: 0.18, cheese: 0.095, lettuce: 0.125, tomato: 0.125, onion: 0.115, egg: 0.13, top: 0.3 }

export class BurgerRush extends Scene {
  get hint() { return 'Build the burger on the ticket, from the bottom up' }

  build() {
    this.score = [0, 0]
    this.round = 0
    this.state = 'wait'
    this.stacks = [[], []]
    this.oops = PLAYERS.map(() => ({ t: -9, kind: null }))
    this.order = []
  }

  begin() { this.deal() }

  deal() {
    const n = Math.min(8, 3 + this.round)
    this.order = []
    while (this.order.length < n) {
      const k = KINDS[Math.floor(Math.random() * KINDS.length)]
      if (k !== this.order[this.order.length - 1]) this.order.push(k)
    }
    // Buttons stay where they are: only the order changes.
    this.round++
    this.stacks = [[], []]
    this.t0 = this.time
    this.oops.forEach(o => { o.t = -9 })
    this.state = 'play'
    sfx('pop')
  }

  get buttonH() { return Math.min(66, this.H * 0.17) }
  button2(i) { return { x: this.W * (0.18 + (i % 3) * 0.32), y: 14 + this.buttonH * (i < 3 ? 1.58 : 0.5), w: this.W * 0.295, h: this.buttonH } }
  get floor() { return 14 + this.buttonH * 2.16 + 24 }

  drawStatic(ctx) {
    this.ground(ctx, 'kitchen')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const y = this.floor, w = this.W * 0.52, x = this.W * 0.33
      // The plate.
      ctx.beginPath()
      ctx.ellipse(x, y - 4, w * 0.62, 17, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.25)'
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(x, y + 2, w * 0.6, 16, 0, 0, Math.PI * 2)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(x, y + 4, w * 0.46, 10, 0, 0, Math.PI * 2)
      ctx.lineWidth = 3
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.stroke()
    })
    box(ctx, -10, this.midY - 4, this.w + 20, 8, C.ink)
  }

  /** One ingredient seen from the side, sitting on y = 0 (up is negative), `w` wide. */
  layer(ctx, kind, w) {
    const h = THICK[kind] * w, line = Math.max(2.5, w * 0.022), ink = (fill, lw = line) => {
      ctx.lineJoin = 'round'
      ctx.fillStyle = fill
      ctx.fill()
      ctx.lineWidth = lw
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    const bar = (fill, k = 1, r = 0.5) => {
      ctx.beginPath()
      ctx.roundRect(-w * k / 2, -h, w * k, h, h * r)
      ink(fill)
    }
    const gloss = (x, y, rx, ry) => {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.45)'
      ctx.fill()
    }
    if (kind === 'base') {
      ctx.beginPath()
      ctx.roundRect(-w * 0.48, -h, w * 0.96, h, [h * 0.25, h * 0.25, h * 0.8, h * 0.8])
      ink('#F2B25C')
      box(ctx, -w * 0.45, -h + line * 0.6, w * 0.9, h * 0.25, '#FFE3AE', { r: 3 })
    } else if (kind === 'top') {
      ctx.beginPath()
      ctx.moveTo(-w * 0.49, -h * 0.12)
      ctx.bezierCurveTo(-w * 0.52, -h * 1.22, w * 0.52, -h * 1.22, w * 0.49, -h * 0.12)
      ctx.quadraticCurveTo(w * 0.48, 0, w * 0.4, 0)
      ctx.lineTo(-w * 0.4, 0)
      ctx.quadraticCurveTo(-w * 0.48, 0, -w * 0.49, -h * 0.12)
      ctx.closePath()
      ink('#F2B25C')
      for (const [x, y, a] of [[-0.24, 0.5, 0.5], [-0.08, 0.72, -0.4], [0.12, 0.6, 0.3], [0.28, 0.42, -0.6], [0.02, 0.4, 0.8]]) {
        ctx.beginPath()
        ctx.ellipse(x * w, -h * y, w * 0.026, w * 0.014, a, 0, Math.PI * 2)
        ctx.fillStyle = '#FFF3D2'
        ctx.fill()
      }
      gloss(-w * 0.2, -h * 0.78, w * 0.11, h * 0.07)
    } else if (kind === 'patty') {
      bar('#8A4B2A', 0.98, 0.55)
      for (const x of [-0.3, -0.05, 0.22]) box(ctx, x * w, -h * 0.62, w * 0.12, h * 0.18, '#6B3519', { r: 2 })
      gloss(-w * 0.3, -h * 0.8, w * 0.1, h * 0.08)
    } else if (kind === 'cheese') {
      ctx.beginPath()
      ctx.moveTo(-w * 0.5, -h)
      ctx.lineTo(w * 0.5, -h)
      ctx.lineTo(w * 0.5, -h * 0.4)
      ctx.lineTo(w * 0.3, -h * 0.2)
      ctx.lineTo(w * 0.17, h * 1.15)
      ctx.lineTo(w * 0.04, -h * 0.1)
      ctx.lineTo(-w * 0.2, -h * 0.1)
      ctx.lineTo(-w * 0.31, h * 0.8)
      ctx.lineTo(-w * 0.42, -h * 0.2)
      ctx.lineTo(-w * 0.5, -h * 0.4)
      ctx.closePath()
      ink('#FFC93D')
    } else if (kind === 'lettuce') {
      ctx.beginPath()
      ctx.moveTo(-w * 0.53, -h * 0.5)
      for (let i = 0; i < 8; i++) {
        const x = -w * 0.53 + (i + 1) * (w * 1.06 / 8)
        ctx.quadraticCurveTo(x - w * 0.066, i % 2 ? -h * 1.5 : -h * 1.1, x, -h * 0.55)
      }
      for (let i = 8; i > 0; i--) {
        const x = -w * 0.53 + (i - 1) * (w * 1.06 / 8)
        ctx.quadraticCurveTo(x + w * 0.066, i % 2 ? h * 0.5 : h * 0.15, x, -h * 0.5)
      }
      ctx.closePath()
      ink('#6CCB5F')
    } else if (kind === 'tomato') {
      for (const x of [-0.25, 0.25]) {
        ctx.beginPath()
        ctx.roundRect(x * w - w * 0.235, -h, w * 0.47, h, h * 0.5)
        ink('#F2463C')
        gloss(x * w - w * 0.1, -h * 0.68, w * 0.07, h * 0.13)
      }
    } else if (kind === 'onion') {
      for (const x of [-0.32, 0, 0.32]) {
        ctx.beginPath()
        ctx.roundRect(x * w - w * 0.155, -h, w * 0.31, h, h * 0.5)
        ink('#E9D3F7')
        box(ctx, x * w - w * 0.1, -h * 0.62, w * 0.2, h * 0.26, '#B884DC', { r: 3 })
      }
    } else {
      ctx.beginPath()
      ctx.moveTo(-w * 0.5, -h * 0.35)
      ctx.quadraticCurveTo(-w * 0.45, -h * 0.9, -w * 0.15, -h * 0.75)
      ctx.quadraticCurveTo(w * 0.1, -h * 1.05, w * 0.45, -h * 0.7)
      ctx.quadraticCurveTo(w * 0.56, -h * 0.2, w * 0.36, 0)
      ctx.lineTo(-w * 0.38, 0)
      ctx.quadraticCurveTo(-w * 0.5, 0, -w * 0.5, -h * 0.35)
      ctx.closePath()
      ink('#FFFDF7')
      ctx.beginPath()
      ctx.ellipse(0, -h * 0.85, w * 0.15, h * 0.5, 0, 0, Math.PI * 2)
      ink('#FFB42E')
    }
  }

  /** A whole burger from the bottom; `drop(i)` is how high layer `i` still hangs. */
  burger(ctx, kinds, w, drop = () => 0) {
    let y = 0
    kinds.forEach((kind, i) => {
      ctx.save()
      ctx.translate(0, y - drop(i))
      this.layer(ctx, kind, w)
      ctx.restore()
      y -= THICK[kind] * w * 0.92
    })
    return -y
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const st = this.stacks[pl], o = this.oops[pl], cold = t - o.t < OOPS
      const room = this.H - this.floor - 22
      // The same burgers must fit on the small plate and on the ticket.
      const tall = [...this.order, 'base', 'top'].reduce((a, k) => a + THICK[k] * 0.92, 0)
      const bw = Math.min(this.W * 0.46, room / Math.max(0.9, tall)), p = this.sp(this.W * 0.33, this.floor, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl) + (cold ? Math.sin(t * 40) * 0.03 : 0))
      const done = this.state === 'show' && this.by === pl
      if (this.state !== 'wait') this.burger(ctx, ['base', ...st.map(s => s.kind), ...(done ? ['top'] : [])], bw, i => {
        const at = i === 0 ? this.t0 : i <= st.length ? st[i - 1].t : this.doneAt, k = Math.min(1, (t - at) / 0.16)
        return (1 - k * k) * 80 + (done ? Math.abs(Math.sin(t * 8)) * i * 1.5 : 0)
      })
      // A wrong ingredient tumbles off.
      if (cold && o.kind) {
        const k = (t - o.t) / OOPS
        ctx.globalAlpha = 1 - k
        ctx.translate(k * 150, -60 - Math.sin(k * 2.6) * 60 + k * 90)
        ctx.rotate(k * 5)
        this.layer(ctx, o.kind, bw * 0.8)
      }
      ctx.restore()
      // The ticket.
      const q = this.sp(this.W * 0.8, this.floor + room / 2 + 4, pl), tw = this.W * 0.35, th = room + 14
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -tw / 2 + 3, -th / 2 + 6, tw, th, 'rgba(36,33,59,0.3)', { r: 10 })
      box(ctx, -tw / 2, -th / 2, tw, th, '#FFFDF7', { stroke: C.ink, line: 4, r: 10 })
      box(ctx, -tw / 2 + 2, -th / 2 + 2, tw - 4, 16, PLAYER_COLOR[pl], { r: 8 })
      for (const k of [-1, 1]) {
        circle(ctx, k * tw * 0.28, -th / 2 + 2, 5)
        ctx.fillStyle = '#C9D2E0'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      if (this.state !== 'wait') {
        const ow = Math.min(tw * 0.8, (th - 44) / tall), inn = Math.min(1, (t - this.t0) / 0.2)
        ctx.translate(0, th / 2 - 12 - (th - 34 - ow * tall) / 2)
        ctx.scale(inn, inn)
        this.burger(ctx, ['base', ...this.order, 'top'], ow)
      }
      ctx.restore()
      KINDS.forEach((kind, i) => {
        const b = this.button2(i), c = this.sp(b.x, b.y, pl), hot = this.state === 'play' && st.length && st[st.length - 1].kind === kind && t - st[st.length - 1].t < 0.12
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.rotate(this.angle(pl))
        ctx.globalAlpha = cold ? 0.5 : 1
        box(ctx, -b.w / 2, -b.h / 2 + 5, b.w, b.h - 6, C.ink, { r: 18 })
        ctx.translate(0, hot ? 3 : -2)
        box(ctx, -b.w / 2, -b.h / 2, b.w, b.h - 6, hot ? '#FFE08A' : '#FFF6E4', { stroke: C.ink, line: 4, r: 18 })
        ctx.translate(0, THICK[kind] * b.w * 0.36 - 3)
        this.layer(ctx, kind, b.w * 0.72)
        ctx.restore()
      })
    }
    this.drawScore(ctx, this.score, this.H - 26, 18, 38)
  }

  touchDown(id, x, y, pl) {
    const t = this.time
    if (this.state !== 'play' || t - this.oops[pl].t < OOPS || t - this.t0 < 0.3) return
    const l = this.lp(x, y, pl), st = this.stacks[pl]
    const i = KINDS.findIndex((_, k) => {
      const b = this.button2(k)
      return Math.abs(l.x - b.x) < b.w / 2 + 3 && Math.abs(l.y - b.y) < b.h / 2 + 2
    })
    if (i < 0) return
    if (KINDS[i] !== this.order[st.length]) {
      this.oops[pl] = { t, kind: KINDS[i] }
      this.pop('Oops!', { players: [pl], at: { x: this.W * 0.33, y: this.H - 60 }, size: 34, color: C.red, hold: 0.2 })
      sfx('splat')
      return buzz(26)
    }
    st.push({ kind: KINDS[i], t })
    sfx('tap')
    buzz(10)
    if (st.length === this.order.length) this.serve(pl)
  }

  serve(pl) {
    const p = this.sp(this.W * 0.33, this.floor + 70, pl)
    this.state = 'show'
    this.by = pl
    this.doneAt = this.time
    this.score[pl]++
    this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.white, C.yellow], 28)
    this.pop('Order up!', { players: [pl], size: 40, color: C.yellow })
    this.pop('Too slow!', { players: [other(pl)], size: 32 })
    sfx('cheer')
    buzz(25)
    this.after(1.4, () => {
      if (this.score[pl] >= WIN) return this.finish(pl)
      this.deal()
    })
  }
}
