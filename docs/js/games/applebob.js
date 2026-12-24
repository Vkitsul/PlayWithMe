// Apple Bob: apples bob up and down in your tub. Tap one while it is up at the top to grab it; tap one that is low
// in the water and you get a face full of water and a moment's pause. Both tubs bob the same way. First to ten.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg, shine } from '../draw.js'

export const APPLES = 5, GOAL = 10, HIGH = 0.72, SPLASH = 0.8

/** How high an apple is, 0 to 1, at time t. */
export const height = (ap, t) => 0.5 + 0.5 * Math.sin(t * ap.speed + ap.phase)

const fresh = (random = Math.random) => ({ speed: 1.6 + random() * 2.4, phase: random() * Math.PI * 2 })

export class AppleBob extends Scene {
  get hint() { return 'Tap an apple when it bobs right up to the top · a low one is a splash · first to ten' }

  build() {
    this.apples = Array.from({ length: APPLES }, () => fresh())
    this.p = PLAYERS.map(() => ({ got: 0, wet: -9, gone: new Set() }))
  }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  spot(k) { return { x: this.W / 2 + ((k % 3) - 1) * 105 + (k > 2 ? 52 : 0), y: k > 2 ? 270 : 170 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.wet < SPLASH) return
    const l = this.lp(x, y, pl), k = this.apples.findIndex((_, j) => !me.gone.has(j) && Math.hypot(this.spot(j).x - l.x, this.spot(j).y - l.y) < 46)
    if (k < 0) return
    if (height(this.apples[k], this.time) < HIGH) {
      me.wet = this.time
      sfx('splash')
      buzz(30)
      return this.pop('Splash!', { players: [pl], size: 28, color: '#BFE6FF', hold: 0.3 })
    }
    me.got++
    me.gone.add(k)
    sfx('pop')
    buzz(8)
    // A new apple drops into that spot a moment later.
    this.after(0.6, () => me.gone.delete(k))
    if (me.got >= GOAL) this.finish(pl)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), tub = this.sp(this.W / 2, 220, pl)
      // A wooden tub from above: staves, an iron hoop, and water that laps at the rim.
      disc(ctx, tub.x, tub.y + 7, 168, 'rgba(24,60,30,0.3)', 0, false)
      disc(ctx, tub.x, tub.y, 166, '#B9794A', 5, false)
      for (let k = 0; k < 28; k++) { const t = (k / 28) * Math.PI * 2; seg(ctx, tub.x + Math.cos(t) * 150, tub.y + Math.sin(t) * 150, tub.x + Math.cos(t) * 163, tub.y + Math.sin(t) * 163, 'rgba(60,30,14,0.55)', 2.5) }
      disc(ctx, tub.x, tub.y, 150, '#2F86C9', 4, false)
      disc(ctx, tub.x, tub.y + 4, 143, '#4FB4FF', 0, false)
      for (let k = 0; k < 9; k++) { const r = 30 + ((k * 47) % 105), t = k * 2.1 + Math.sin(this.time * 0.6 + k) * 0.25; ctx.beginPath(); ctx.arc(tub.x, tub.y, r, t, t + 0.5); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke() }
      this.apples.forEach((ap, k) => {
        if (me.gone.has(k)) return
        const h = height(ap, this.time), p = this.sp(this.spot(k).x, this.spot(k).y, pl)
        const r = 18 + h * 14, ripe = h >= HIGH, turn = a + Math.sin(this.time * ap.speed * 0.7 + ap.phase) * 0.4
        // Rings run out as it breaks the surface.
        for (const q of [0, 0.5]) { const u = (this.time * 0.7 + ap.phase + q) % 1; ctx.beginPath(); ctx.arc(p.x, p.y, r + 4 + u * 15, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${(1 - u) * 0.5 * (0.3 + h)})`; ctx.stroke() }
        if (ripe) disc(ctx, p.x + 2, p.y + 9, r, 'rgba(10,50,100,0.35)', 0, false)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(turn)
        ctx.scale(r / 32, r / 32)
        ctx.beginPath()
        ctx.moveTo(0, -20)
        ctx.bezierCurveTo(14, -34, 36, -22, 32, 4)
        ctx.bezierCurveTo(29, 28, 12, 36, 0, 29)
        ctx.bezierCurveTo(-12, 36, -29, 28, -32, 4)
        ctx.bezierCurveTo(-36, -22, -14, -34, 0, -20)
        ctx.fillStyle = ripe ? '#E8364F' : '#B0303F'
        ctx.fill()
        ctx.lineWidth = 4
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
        disc(ctx, 11, 9, 13, ripe ? 'rgba(255,200,90,0.3)' : 'rgba(255,200,90,0.12)', 0, false)
        seg(ctx, 0, -19, 4, -34, C.ink, 7)
        seg(ctx, 0, -19, 4, -33, '#8A5A34', 3)
        ctx.beginPath()
        ctx.ellipse(14, -31, 10, 5, -0.4, 0, Math.PI * 2)
        ctx.fillStyle = '#7BD05F'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.stroke()
        if (ripe) shine(ctx, 0, 2, 30)
        ctx.restore()
        if (h < HIGH) { ctx.beginPath(); ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2); ctx.fillStyle = `rgba(79,180,255,${0.15 + (HIGH - h) * 0.75})`; ctx.fill() }
      })
      const l = this.sp(this.W / 2, 22, pl)
      label(ctx, `${me.got} of ${GOAL} · them ${this.p[1 - pl].got}${this.time - me.wet < SPLASH ? ' · wiping your face…' : ''}`, l.x, l.y, 15, { angle: a, fill: PLAYER_COLOR[pl] })
    }
  }
}
