// Butterfly: one wing is painted, the other is not. Pick a colour and dab the spots so that the two wings mirror each other.
// A wrong dab costs a moment. The same butterflies for both. First to finish four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'

export const GOAL = 4, FREEZE = 0.9
/** The spots of one wing, from the middle of the body outwards. */
export const SPOTS = [[34, 60], [80, 84], [122, 60], [82, 36], [40, -12], [90, -14], [64, -58], [112, -58]]
const PAINT = ['#F0465A', '#4E8DFF', '#FFD23F', '#4DBB5F'], MID = 250, R = 21

/** Colours for the spots: every paint at least once. */
export function wing(random = Math.random) {
  const w = SPOTS.map((_, i) => (i < 4 ? i : Math.floor(random() * 4)))
  return w.sort(() => random() - 0.5)
}

export class Butterfly extends Scene {
  get hint() { return 'Pick a colour, then dab the empty wing to mirror the other · first to finish four' }

  build() {
    this.wings = Array.from({ length: GOAL }, () => wing())
    this.p = PLAYERS.map(() => ({ k: 0, paint: 0, done: new Set(), frozen: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  x(i) { return this.W / 2 + (i - 1.5) * 80 }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time - me.frozen < FREEZE) return
    const pot = PAINT.findIndex((_, i) => Math.hypot(this.x(i) - l.x, 92 - l.y) < 40)
    if (pot >= 0) {
      me.paint = pot
      return sfx('tick')
    }
    const i = SPOTS.findIndex(([u, v]) => Math.hypot(this.W / 2 + u - l.x, MID + v - l.y) < 25)
    if (i < 0 || me.done.has(i)) return
    if (this.wings[me.k][i] !== me.paint) {
      me.frozen = this.time
      sfx('splat')
      return buzz(25)
    }
    me.done.add(i)
    sfx('pop')
    buzz(5)
    if (me.done.size < SPOTS.length) return
    if (me.k === GOAL - 1) return this.finish(pl)
    me.gone = { w: this.wings[me.k], t: this.time }
    me.k++
    me.done = new Set()
    sfx('cheer')
    this.pop('Off it flies!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  /** A butterfly on (0, 0), head up: wings with a dark rim and veins, painted spots, a furry body and feelers. */
  fly(ctx, w, done, fold = 1) {
    ctx.save()
    ctx.scale(fold, 1)
    for (const [grow, col] of [[6, C.ink], [0, '#B79BEA'], [-9, '#F6E7FF']]) for (const e of [-1, 1]) for (const [u, v, r] of [[80, -58, 74], [80, 36, 62]]) disc(ctx, e * u, v, r + grow, col, 0, false)
    for (const e of [-1, 1]) {
      for (const [x, y] of [[62, -118], [118, -92], [140, -40], [112, 8], [120, 60], [66, 84]]) { ctx.beginPath(); ctx.moveTo(e * 6, y < 0 ? -22 : 10); ctx.quadraticCurveTo(e * x * 0.5, y * 0.4 - 8, e * x, y); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(122,91,196,0.28)'; ctx.stroke() }
      for (let k = 0; k < 7; k++) { const t = -1.5 + k * 0.36; disc(ctx, e * (80 + Math.cos(t) * 69.5), -58 + Math.sin(t) * 69.5, 3, C.white, 0, false) }
    }
    SPOTS.forEach(([u, v], i) => {
      for (const right of [false, true]) {
        const on = !right || done.has(i)
        disc(ctx, right ? u : -u, -v, R, on ? PAINT[w[i]] : C.white, 4, false)
        if (on) shine(ctx, right ? u : -u, -v, R)
        else { ctx.beginPath(); ctx.arc(u, -v, R - 7, 0, Math.PI * 2); ctx.setLineDash([5, 5]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(36,33,59,0.3)'; ctx.stroke(); ctx.setLineDash([]) }
      }
    })
    ctx.restore()
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(e * 4, -92); ctx.quadraticCurveTo(e * 8, -118, e * 24, -120); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); disc(ctx, e * 24, -120, 4.5, C.yellow, 3, false) }
    seg(ctx, 0, -74, 0, 78, C.ink, 25)
    seg(ctx, 0, -74, 0, 78, '#7A5BC4', 16)
    for (let y = -46; y < 80; y += 17) seg(ctx, -6, y, 6, y, 'rgba(255,255,255,0.35)', 4)
    disc(ctx, 0, -86, 15, '#7A5BC4', 4)
    for (const e of [-1, 1]) { disc(ctx, e * 5.5, -88, 4.2, C.white, 2, false); disc(ctx, e * 5.5, -88, 1.9, C.ink, 0, false) }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), w = this.wings[me.k], wrong = this.time - me.frozen < FREEZE
      const born = this.time - (me.gone?.t ?? -9), grow = Math.min(1, 0.4 + born * 2)
      if (this.live || this.over) this.facing(ctx, this.W / 2, MID, pl, () => { ctx.scale(grow, grow); this.fly(ctx, w, me.done, 1 - 0.025 * (1 + Math.sin(this.time * 3))) })
      PAINT.forEach((col, i) => {
        const p = this.sp(this.x(i), 92, pl)
        if (i === me.paint) box(ctx, p.x - 36, p.y - 36, 72, 72, C.white, { stroke: C.ink, line: 4, r: 20 })
        // Pots of paint, seen from above.
        disc(ctx, p.x, p.y + 4, 28, 'rgba(24,60,30,0.3)', 0, false)
        disc(ctx, p.x, p.y, 28, '#DDE3EE', 4, false)
        disc(ctx, p.x, p.y, 21, wrong ? '#A7A3B8' : col, 3, false)
        ctx.beginPath()
        ctx.arc(p.x, p.y, 13, this.time * 0.8 + i, this.time * 0.8 + i + 3.6)
        ctx.lineWidth = 3.5
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'
        ctx.stroke()
      })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `Butterfly ${me.k + 1} of ${GOAL} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a })
    }
    // A finished one flutters off over everything.
    for (const pl of this.halves(ctx)) {
      const g = this.p[pl].gone, u = g ? (this.time - g.t) / 1.3 : 1
      if (u < 1) this.facing(ctx, this.W / 2 + Math.sin(u * 7) * 50, MID + u * u * 260, pl, () => { const s = 0.95 - u * 0.6; ctx.globalAlpha = Math.min(1, (1 - u) * 3); ctx.scale(s, s); ctx.rotate(Math.sin(u * 9) * 0.25); this.fly(ctx, g.w, new Set(SPOTS.keys()), 0.35 + 0.65 * Math.abs(Math.cos(u * 22))); ctx.globalAlpha = 1 })
    }
  }
}
