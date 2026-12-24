// Lantern Hunt: it is dark, and twelve things lie about. Slide your lantern over the ground and let go when the thing you
// are asked for is in its middle. They never move, so remember what you passed. The same for both. First to find eight.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'

export const GOAL = 8, LIGHT = 50, NEAR = 26, ABOVE = 34
const SHAPES = ['ball', 'box', 'star', 'cone'], COLORS = [['red', '#F0465A'], ['blue', '#4E8DFF'], ['yellow', '#FFD23F']]

/** Twelve places, one for each shape in each colour, none too close together. */
export function places(W, H, random = Math.random) {
  for (;;) {
    const list = []
    for (let k = 0; k < 500 && list.length < 12; k++) {
      const p = { x: 30 + random() * (W - 60), y: 100 + random() * (H - 130) }
      if (list.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 62)) list.push(p)
    }
    if (list.length === 12) return list
  }
}

/** Draws one of the twelve things. */
export function thing(ctx, i, x, y, r, a) {
  const shape = SHAPES[i % 4], n = { box: 4, star: 10, cone: 3 }[shape]
  if (!n) return disc(ctx, x, y, r, COLORS[Math.floor(i / 4)][1], 4, false)
  ctx.beginPath()
  for (let k = 0; k < n; k++) {
    const t = a - Math.PI / 2 + (k / n) * Math.PI * 2 + (shape === 'box' ? Math.PI / 4 : 0), q = shape === 'star' ? (k % 2 ? r * 0.55 : r * 1.25) : r * 1.2
    ctx.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q)
  }
  ctx.closePath()
  ctx.fillStyle = COLORS[Math.floor(i / 4)][1]
  ctx.fill()
  ctx.lineWidth = 4
  ctx.lineJoin = 'round'
  ctx.strokeStyle = C.ink
  ctx.stroke()
}

export class LanternHunt extends Scene {
  get hint() { return 'Slide the lantern about, let go on the thing you need · first to find eight' }

  build() {
    this.things = places(this.W, this.H)
    this.wanted = [...Array(12).keys()].sort(() => Math.random() - 0.5).slice(0, GOAL)
    this.p = PLAYERS.map(() => ({ n: 0, id: null, x: 0, y: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'forest')
    ctx.fillStyle = 'rgba(18,16,40,0.88)'
    ctx.fillRect(0, 0, this.w, this.h)
  }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id === id) Object.assign(me, { x: l.x, y: l.y + ABOVE })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    const i = this.things.findIndex(t => Math.hypot(t.x - me.x, t.y - me.y) < NEAR)
    if (this.over || i < 0) return
    if (i !== this.wanted[me.n]) return sfx('thud')
    const p = this.sp(me.x, me.y, pl)
    this.spark(p.x, p.y, 0.7, C.yellow)
    sfx('cheer')
    buzz(10)
    if (me.n === GOAL - 1) return this.finish(pl)
    me.n++
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), i = this.wanted[me.n]
      if (me.id !== null) {
        const p = this.sp(me.x, me.y, pl)
        ctx.save()
        ctx.beginPath()
        ctx.arc(p.x, p.y, LIGHT, 0, Math.PI * 2)
        ctx.fillStyle = '#A8B45C'
        ctx.fill()
        ctx.clip()
        // The forest floor: tufts, leaves and pebbles, the same wherever the light passes twice.
        for (let k = 0; k < 60; k++) {
          const gx = (k * 97 + 31) % this.W, gy = 60 + ((k * 61 + 17) % (this.H - 60))
          if (Math.hypot(gx - me.x, gy - me.y) > LIGHT + 14) continue
          this.facing(ctx, gx, gy, pl, () => {
            if (k % 3 === 0) for (const s of [-1, 0, 1]) seg(ctx, s * 2, 3, s * 6, -8 + Math.abs(s) * 3, '#6E8A3C', 3)
            else if (k % 3 === 1) { ctx.rotate(k); ctx.beginPath(); ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2); ctx.fillStyle = k % 2 ? '#D08A3E' : '#B9A04A'; ctx.fill(); seg(ctx, -7, 0, 7, 0, 'rgba(80,50,20,0.5)', 1.5) }
            else disc(ctx, 0, 0, 4, '#8D9488', 0, false)
          })
        }
        this.things.forEach((t, j) => { const q = this.sp(t.x, t.y, pl); disc(ctx, q.x + 3, q.y + 5, 15, 'rgba(30,30,20,0.3)', 0, false); thing(ctx, j, q.x, q.y, 14, a) })
        // Warm in the middle and fading at the rim, with a flicker.
        const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, LIGHT)
        g.addColorStop(0, `rgba(255,226,130,${0.34 + Math.sin(this.time * 13) * 0.05})`)
        g.addColorStop(0.65, 'rgba(255,200,90,0.12)')
        g.addColorStop(1, 'rgba(18,16,40,0.92)')
        ctx.fillStyle = g
        ctx.fillRect(p.x - LIGHT, p.y - LIGHT, LIGHT * 2, LIGHT * 2)
        ctx.restore()
        disc(ctx, p.x, p.y, 3, C.white, 0, false)
        // The lantern itself hangs above the finger and swings.
        this.facing(ctx, me.x, me.y - LIGHT - 4, pl, () => {
          ctx.rotate(Math.sin(this.time * 3.2) * 0.12)
          box(ctx, -8, -2, 16, 6, '#8A5A34', { stroke: C.ink, line: 2.5, r: 3 })
          box(ctx, -7, 3, 14, 17, '#FFE27A', { stroke: C.ink, line: 2.5, r: 4 })
          box(ctx, -9, 18, 18, 6, '#8A5A34', { stroke: C.ink, line: 2.5, r: 3 })
        })
      }
      // Pairs of eyes blink in the dark, and fireflies drift by; neither knows where anything lies.
      this.facing(ctx, 0, 0, pl, () => {
        for (let k = 0; k < 4; k++) {
          const beat = this.time * 0.23 + k * 0.27, n = Math.floor(beat), f = beat - n, x = 34 + ((n * 137 + k * 91) % (this.W - 68)), y = 96 + ((n * 83 + k * 71) % (this.H - 130))
          if (f > 0.55 || (me.id !== null && Math.hypot(x - me.x, y - me.y) < LIGHT + 16)) continue
          const open = Math.min(1, f * 14, (0.55 - f) * 14) * (Math.abs(f - 0.3) < 0.02 ? 0.1 : 1)
          for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * 7, -y, 4.5, 5.5 * open, 0, 0, Math.PI * 2); ctx.fillStyle = '#E8F2A0'; ctx.fill(); disc(ctx, x + s * 7 + 1, -y, 2 * open, '#1C1830', 0, false) }
        }
        for (let k = 0; k < 6; k++) { const x = this.W * (0.5 + 0.45 * Math.sin(this.time * 0.21 * (1 + k * 0.13) + k * 2)), y = 90 + (this.H - 120) * (0.5 + 0.5 * Math.sin(this.time * 0.27 + k * 1.7)), b = Math.max(0, Math.sin(this.time * 2.3 + k * 1.3)); disc(ctx, x, -y, 7, `rgba(230,255,120,${b * 0.2})`, 0, false); disc(ctx, x, -y, 2, `rgba(240,255,160,${b})`, 0, false) }
      })
      const t = this.sp(this.W / 2, 26, pl), q = this.sp(this.W / 2 + 92, 62, pl), s = this.sp(this.W / 2 - 20, 62, pl)
      label(ctx, `Found ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}`, t.x, t.y, 16, { angle: a })
      if (!this.live && !this.over) continue
      label(ctx, `Find the ${COLORS[Math.floor(i / 4)][0]} ${SHAPES[i % 4]}`, s.x, s.y, 21, { angle: a, fill: C.yellow })
      thing(ctx, i, q.x, q.y, 12, a)
    }
  }
}
