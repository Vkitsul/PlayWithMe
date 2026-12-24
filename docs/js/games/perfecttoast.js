// Perfect Toast: the plate shows how brown it should be. Your slice gets darker and darker; tap when it has that shade. Who comes closer
// gets the point. The same toaster for both; first to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, END = 1.15

/** A slice: the shade to reach, 0 white to 1 black, the seconds it takes to burn and how it speeds up on the way. */
export const slice = (random = Math.random) => ({ want: 0.2 + random() * 0.65, slow: 3 + random() * 3.5, bend: 0.8 + random() * 0.9 })
export const shade = (g, t) => Math.max(0, t / g.slow) ** g.bend
/** Who was closer; null when both were the same or both burnt theirs. */
export const closer = (g, taps) => { const off = taps.map(u => (u === null ? 9 : Math.abs(u - g.want))); return Math.abs(off[0] - off[1]) < 0.003 ? null : off[0] < off[1] ? 0 : 1 }

const STOPS = [[0, 250, 236, 200], [0.3, 240, 196, 120], [0.55, 205, 133, 63], [0.8, 124, 72, 36], [1, 44, 30, 28], [9, 44, 30, 28]]
export function colour(u) {
  const k = STOPS.findIndex(s => u < s[0]), a = STOPS[Math.max(0, k - 1)], b = STOPS[k], f = k ? (u - a[0]) / (b[0] - a[0]) : 0
  return `rgb(${[1, 2, 3].map(i => Math.round(a[i] + (b[i] - a[i]) * f))})`
}

export class PerfectToast extends Scene {
  get hint() { return 'Tap when your toast is as brown as the slice on the plate · the closer one gets the point · first to five' }

  build() {
    this.score = [0, 0]
    this.round()
  }

  round() {
    this.g = slice()
    this.t = -0.9
    this.taps = [null, null]
    this.up = [null, null]
    this.told = false
  }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.t <= 0 || this.told || this.taps[pl] !== null) return
    this.taps[pl] = shade(this.g, this.t)
    this.up[pl] = this.time
    sfx('tap')
    buzz(10)
  }

  tick(dt) {
    if (this.told) return
    this.t += dt
    if (shade(this.g, this.t) < END && this.taps.includes(null)) return
    this.told = true
    const won = closer(this.g, this.taps)
    if (won !== null) this.score[won]++
    sfx(won === null ? 'splat' : 'pop')
    for (const pl of PLAYERS) this.pop(this.taps[pl] === null ? 'Burnt!' : won === pl ? 'Closer!' : 'Theirs is closer', { players: [pl], size: 28, color: won === pl ? C.yellow : C.white, hold: 0.9, at: { x: this.W / 2, y: 350 } })
    this.after(2.1, () => {
      if (this.over) return
      const w = this.score.findIndex(n => n >= GOAL)
      if (w >= 0) return this.finish(w)
      this.round()
    })
  }

  toast(ctx, x, y, s, u) {
    box(ctx, x - s * 0.44, y - s * 0.3, s * 0.88, s * 0.8, C.ink, { r: 10 })
    box(ctx, x - s * 0.52, y - s * 0.52, s * 1.04, s * 0.5, C.ink, { r: s * 0.24 })
    const k = s - 10
    box(ctx, x - k * 0.44, y - k * 0.3, k * 0.88, k * 0.8, '#B9793F', { r: 8 })
    box(ctx, x - k * 0.52, y - k * 0.52, k * 1.04, k * 0.5, '#B9793F', { r: k * 0.24 })
    const c = s - 26
    box(ctx, x - c * 0.44, y - c * 0.3, c * 0.88, c * 0.8, colour(u), { r: 6 })
    box(ctx, x - c * 0.52, y - c * 0.52, c * 1.04, c * 0.5, colour(u), { r: c * 0.24 })
  }

  /** A glass toaster round the slice at the origin: the wires behind it glow, and out it jumps when it is done. */
  toaster(ctx, pl) {
    const up = this.up[pl], since = up === null ? 0 : this.time - up, hot = up === null && this.t > 0, u = this.taps[pl] ?? shade(this.g, this.t)
    // Thrown up by the spring, it drops back and rocks to rest a little higher.
    const lift = up === null ? 0 : since < 0.42 ? Math.sin((since / 0.42) * 2.2) * 58 : 47 - Math.abs(Math.sin((since - 0.42) * 11)) * 9 * Math.exp(-(since - 0.42) * 6)
    box(ctx, -80, -62, 160, 146, '#8A93A8', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, -69, -52, 138, 116, hot ? '#5A2A24' : '#3B3654', { r: 16 })
    for (let y = -40; y < 62; y += 14) seg(ctx, -64, y, 64, y, hot ? `rgba(255,${110 + Math.round(Math.sin(this.time * 9 + y) * 30)},60,0.95)` : '#6B6784', 4)
    ctx.save()
    ctx.translate(0, 4 - lift)
    ctx.rotate(up === null ? 0 : Math.sin(since * 13) * 0.09 * Math.exp(-since * 3))
    this.toast(ctx, 0, 0, 122, u)
    ctx.restore()
    if (u > 0.72) for (let k = 0; k < 4; k++) { const f = (this.time * 0.7 + k / 4) % 1; disc(ctx, (k - 1.5) * 22 + Math.sin(f * 7 + k) * 7, -58 - lift - f * 40, 5 + f * 9, `rgba(90,86,104,${(1 - f) * Math.min(0.7, (u - 0.72) * 3)})`, 0, false) }
    box(ctx, -80, 48, 160, 38, '#A9B1C4', { stroke: C.ink, line: 5, r: 14 })
    box(ctx, -70, 53, 90, 6, 'rgba(255,255,255,0.6)', { r: 3 })
    disc(ctx, 48, 67, 9, hot ? '#FF7A4A' : '#7BD88F', 3, false)
    // The lever comes up with the toast.
    box(ctx, 78, (up === null ? 26 : -26), 20, 13, PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 5 })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const a = this.angle(pl), m = this.sp(108, 195, pl), p = this.sp(282, 195, pl), t = this.sp(this.W / 2, 30, pl), tap = this.taps[pl]
      const put = (text, x, y, size, o) => { const q = this.sp(x, y, pl); label(ctx, text, q.x, q.y, size, { angle: a, ...o }) }
      if (this.live || this.over) {
        ctx.save()
        ctx.translate(m.x, m.y)
        ctx.rotate(a)
        this.toaster(ctx, pl)
        ctx.restore()
        disc(ctx, p.x, p.y, 76, '#FFFDF7', 5)
        ctx.beginPath()
        ctx.arc(p.x, p.y, 63, 0, Math.PI * 2)
        ctx.lineWidth = 4
        ctx.strokeStyle = '#BFE0F5'
        ctx.stroke()
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        this.toast(ctx, 0, 0, 104, this.g.want)
        ctx.restore()
        put(this.t <= 0 ? 'Ready…' : tap === null ? 'Tap!' : this.told ? `${Math.round(Math.abs(tap - this.g.want) * 100)} % off` : 'Out!', 112, 88, 22, { fill: C.yellow })
        put('Like this', 282, 92, 18)
      }
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 17, { angle: a, fill: PLAYER_COLOR[pl], outline: C.white })
    }
  }
}
