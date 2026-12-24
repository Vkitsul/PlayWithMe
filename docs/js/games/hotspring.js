// Hot Spring: pour in hot or cold water to keep the bath just right. Every jug takes a moment to mix in, the bath cools down by
// itself, and what is just right keeps changing. Only the time in the green counts. The same wishes for both. First to 20 s.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const GOAL = 20, WIDE = 2, COLD = 20, HOT = 50
export const JUG = 3.2

/** The middle of the green after t seconds; `s` is where this game's waves begin. */
export const wish = (t, s) => 35 + 6 * Math.sin(t * 0.27 + s) + 3 * Math.sin(t * 0.6 + s * 2)

/** The bath after dt: what was poured mixes in, the rest cools. */
export function mix(b, dt) {
  const flow = b.flow * (1 - Math.exp(-1.2 * dt))
  b.flow -= flow
  b.t = Math.max(COLD, Math.min(HOT, b.t + flow - 0.9 * dt))
}

export class HotSpring extends Scene {
  get hint() { return 'Hot or cold, a jug at a time · it takes a moment to mix in · stay in the green, first to twenty seconds' }

  build() {
    this.s = Math.random() * 6.28
    this.t = 0
    this.p = PLAYERS.map(() => ({ t: 26, flow: 0, time: 0, jug: -9, hot: true }))
  }

  good(me) { return Math.abs(me.t - wish(this.t, this.s)) < WIDE }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || l.y > 132 || l.y < 44) return
    me.hot = l.x < this.W / 2
    me.jug = this.time
    me.flow += me.hot ? JUG : -JUG
    sfx('splash')
    buzz(6)
  }

  tick(dt) {
    this.t += dt
    for (const me of this.p) {
      mix(me, dt)
      if (this.good(me)) me.time += dt
    }
    const [a, b] = this.p.map(me => me.time)
    if (Math.max(a, b) >= GOAL) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), good = this.good(me), bar = v => this.W / 2 - 150 + ((v - COLD) / (HOT - COLD)) * 300, put = (text, x, y, size, o) => { const p = this.sp(x, y, pl); label(ctx, text, p.x, p.y, size, { angle: a, ...o }) }
      const pool = this.sp(this.W / 2, 216, pl), b = this.sp(this.W / 2, 222 + Math.sin(this.time * 3 + pl) * 3, pl), up = pl ? 1 : -1
      box(ctx, pool.x - 118, pool.y - 56, 236, 112, '#8E8A9C', { stroke: C.ink, line: 6, r: 52 })
      box(ctx, pool.x - 102, pool.y - 41, 204, 82, good ? '#7BE0D0' : me.t > wish(this.t, this.s) ? '#FF9E86' : '#8FC4FF', { stroke: C.ink, line: 4, r: 40 })
      const hotter = me.t > wish(this.t, this.s), since = this.time - me.jug
      this.facing(ctx, this.W / 2, 216, pl, () => {
        // Stones round the pool with snow on them, and rings on the water.
        for (let k = 0; k < 14; k++) {
          const u = (k * Math.PI) / 7, c = Math.cos(u), s = Math.sin(u), x = Math.sign(c) * Math.abs(c) ** 0.6 * 110, y = Math.sign(s) * Math.abs(s) ** 0.6 * 49
          disc(ctx, x, y, 13 + (k % 3) * 2, k % 2 ? '#A9A5B8' : '#8E8A9C', 3.5, false)
          ctx.beginPath()
          ctx.ellipse(x, y - 6, 9 + (k % 3), 4.5, 0, 0, Math.PI * 2)
          ctx.fillStyle = '#FFFFFF'
          ctx.fill()
        }
        for (const u of [0, 0.5]) { const r = (this.time * 0.5 + u) % 1; ctx.beginPath(); ctx.ellipse(0, 6, 30 + r * 48, 14 + r * 18, 0, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - r)})`; ctx.stroke() }
        // A jug tips over the rim; its colour spreads until it has mixed in.
        const side = me.hot ? -1 : 1, spread = Math.min(1, Math.abs(me.flow) / JUG)
        if (spread > 0.05) { ctx.beginPath(); ctx.ellipse(side * 52, 4, 20 + (1 - spread) * 34, 12 + (1 - spread) * 14, 0, 0, Math.PI * 2); ctx.fillStyle = me.flow > 0 ? `rgba(255,96,60,${0.5 * spread})` : `rgba(60,130,255,${0.5 * spread})`; ctx.fill() }
        if (since < 0.6) {
          const tip = Math.sin(Math.min(1, since / 0.2) * Math.PI / 2) * (since > 0.45 ? (0.6 - since) / 0.15 : 1), col = me.hot ? '#FF7A5C' : '#5FA8FF'
          if (tip > 0.6) { ctx.beginPath(); ctx.moveTo(side * 74, -38); ctx.quadraticCurveTo(side * 56, -34, side * 54, 2); for (const [w, c] of [[13, C.ink], [8, col]]) (ctx.lineWidth = w), (ctx.lineCap = 'round'), (ctx.strokeStyle = c), ctx.stroke() }
          ctx.save()
          ctx.translate(side * 92, -44)
          ctx.rotate(-side * tip * 1.3)
          box(ctx, -15, -20, 30, 36, col, { stroke: C.ink, line: 3.5, r: 8 })
          box(ctx, -18, -25, 36, 9, '#F4EFE4', { stroke: C.ink, line: 3, r: 4 })
          ctx.restore()
        }
        // Snow keeps falling.
        for (let k = 0; k < 12; k++) { const u = (this.time * (0.07 + (k % 4) * 0.02) + k * 0.31) % 1; disc(ctx, -170 + ((k * 97) % 340) + Math.sin(this.time + k) * 9, -170 + u * 330, 2.5 + (k % 3), 'rgba(255,255,255,0.85)', 0, false) }
      })
      // Shivering when it is cold.
      if (!good && !hotter) b.x += Math.sin(this.time * 60) * 2
      blob(ctx, b.x, b.y, 28, PLAYER_COLOR[pl], { angle: a, mood: good ? 'happy' : hotter ? 'wow' : 'sad' })
      if (hotter && !good) this.facing(ctx, this.W / 2, 250, pl, () => { for (const s of [-1, 1]) { const u = (this.time * 1.3 + s * 0.25 + 1) % 1; disc(ctx, s * (20 + u * 16), -u * 14 + u * u * 26, 4, '#BFE6FF', 2, false) } })
      // More steam, the hotter the bath.
      for (const k of [-1, 0, 1]) { const f = (this.time * 0.5 + k * 0.3 + 1) % 1; disc(ctx, pool.x + k * 64, pool.y + up * (f * 46 - 10), 8 + f * 6 + (me.t - COLD) * 0.25, `rgba(255,255,255,${0.55 * (1 - f)})`, 0, false) }
      const mid = this.sp(this.W / 2, 316, pl), g = this.sp(bar(wish(this.t, this.s)), 316, pl), w = (WIDE / (HOT - COLD)) * 600, n = this.sp(bar(me.t), 316, pl)
      box(ctx, mid.x - 156, mid.y - 17, 312, 34, '#EDE7F5', { stroke: C.ink, line: 5, r: 16 })
      box(ctx, g.x - w / 2, g.y - 13, w, 26, '#5CCB6F', { r: 9 })
      seg(ctx, n.x, n.y - 23, n.x, n.y + 23, C.ink, 11)
      seg(ctx, n.x, n.y - 22, n.x, n.y + 22, good ? C.yellow : '#FF5A5A', 6)
      for (const [x, text, col, hot] of [[-84, 'Hot', '#FF8A6B', true], [84, 'Cold', '#7DB8FF', false]]) this.button(ctx, text, { x: this.W / 2 + x, y: 88 }, pl, this.time - me.jug < 0.15 && me.hot === hot ? C.yellow : col, 150)
      put(`You ${me.time.toFixed(1)} s · them ${this.p[1 - pl].time.toFixed(1)} · first to ${GOAL}`, this.W / 2, 28, 17)
      put(good ? 'Just right!' : me.t > wish(this.t, this.s) ? 'Too hot!' : 'Too cold!', this.W / 2, 356, 22, { fill: C.yellow })
    }
  }
}
