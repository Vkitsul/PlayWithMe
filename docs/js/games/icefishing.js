// Ice Fishing: watch your bobber. Little nibbles only wiggle it; a real bite pulls it right under. Tap during a bite
// to land the fish, but tap on a nibble or still water and you scare the fish off for a while. Both holes get the same
// fish; first to six wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, runner, seg } from '../draw.js'

export const GOAL = 6, BITE = 0.55, NIBBLE = 0.45, SCARED = 2.5

/** The fish: each tug has a start time and whether it is a real bite. Same list for both holes. */
export function school(random = Math.random) {
  const out = []
  for (let t = 1.5; t < 120; t += 1.1 + random() * 1.6) out.push({ t, bite: random() < 0.35 })
  return out
}

/** The tug at time `now`, if any. */
export const tugAt = (list, now) => list.find(e => now >= e.t && now < e.t + (e.bite ? BITE : NIBBLE))

export class IceFishing extends Scene {
  get hint() { return 'Tap only when the bobber is pulled right under · a nibble just wiggles it · wrong taps scare the fish · first to six' }

  build() {
    this.fish = school()
    this.p = PLAYERS.map(() => ({ caught: 0, scared: -9, used: new Set() }))
    this.clock = null
  }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  get now() { return this.clock === null ? 0 : this.time - this.clock }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const e = this.now - me.scared < SCARED ? null : tugAt(this.fish, this.now)
    if (e?.bite && !me.used.has(e)) {
      me.used.add(e)
      me.caught++
      sfx('splash')
      buzz(15)
      const p = this.sp(this.W / 2, 220, pl)
      this.puff(p.x, p.y, '#BFE6FF', 10, 5)
      this.pop('Got one!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (me.caught >= GOAL) {
        sfx('cheer')
        this.finish(pl)
      }
      return
    }
    me.scared = this.now
    sfx('splat')
    buzz(30)
    this.pop('Scared them off!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.3 })
  }

  tick() { this.clock ??= this.time }

  draw(ctx) {
    const now = this.now
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), c = this.sp(this.W / 2, 220, pl)
      disc(ctx, c.x, c.y, 70, '#BFE6FF', 4, false)
      disc(ctx, c.x, c.y, 58, '#2F7FB8', 3, false)
      // Shadows of fish going round under the ice hole, and cracks round it.
      for (let k = 0; k < 8; k++) { const u = k * 0.785 + 0.3; seg(ctx, c.x + Math.cos(u) * 74, c.y + Math.sin(u) * 74, c.x + Math.cos(u + 0.08) * (88 + (k % 3) * 8), c.y + Math.sin(u + 0.08) * (88 + (k % 3) * 8), 'rgba(90,150,200,0.7)', 3) }
      for (let k = 0; k < 3; k++) {
        const u = now * (0.5 + k * 0.15) + k * 2.2, r = 24 + k * 10
        ctx.save()
        ctx.translate(c.x + Math.cos(u) * r, c.y + Math.sin(u) * r)
        ctx.rotate(u + Math.PI / 2)
        ctx.fillStyle = now - me.scared < SCARED ? 'rgba(16,40,80,0)' : 'rgba(16,40,80,0.35)'
        ctx.beginPath()
        ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2)
        ctx.moveTo(-9, 0)
        ctx.lineTo(-18, -6)
        ctx.lineTo(-18, 6)
        ctx.fill()
        ctx.restore()
      }
      const scared = now - me.scared < SCARED, e = scared ? null : tugAt(this.fish, now)
      let dip = 0, wob = 0
      if (e && !me.used.has(e)) {
        const f = (now - e.t) / (e.bite ? BITE : NIBBLE)
        if (e.bite) dip = Math.sin(Math.min(1, f * 3) * Math.PI / 2)
        else wob = Math.sin(f * Math.PI * 6) * 0.5
      }
      // The bobber: red top, white bottom; a bite pulls it down into the water.
      const b = this.sp(this.W / 2 + wob * 8, 220, pl), r = 14 * (1 - dip * 0.75)
      // The angler on a stool, with the rod and line to the bobber and rings where it moves.
      const tip = this.sp(this.W / 2 + 78, 158 - dip * 14, pl), hand = this.sp(this.W / 2 + 106, 112, pl)
      for (let k = 0; k < 2; k++) if (e && !scared) { const u = (now * 2.5 + k / 2) % 1; circle(ctx, b.x, b.y, 14 + u * 28); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - u)})`; ctx.stroke() }
      seg(ctx, tip.x, tip.y, b.x, b.y, 'rgba(255,255,255,0.9)', 2)
      for (const [w, col] of [[8, C.ink], [4, '#C98A4A']]) seg(ctx, hand.x, hand.y, tip.x, tip.y, col, w)
      this.facing(ctx, this.W / 2 + 124, 98, pl, () => runner(ctx, 0, 0, 19, PLAYER_COLOR[pl], { stride: 0.5, look: { x: -124, y: -122 }, mood: scared ? 'sad' : dip > 0 ? 'wow' : 'happy' }))
      disc(ctx, b.x, b.y, r, '#E0364F', 2.5)
      if (dip < 0.5) disc(ctx, b.x, b.y, r * 0.5, C.white, 0, false)
      if (scared) {
        const s = this.sp(this.W / 2, 120, pl)
        label(ctx, `Fish scared · ${Math.ceil(SCARED - (now - me.scared))}`, s.x, s.y, 18, { angle: a, fill: '#FFB3BB' })
      }
      for (let k = 0; k < GOAL; k++) {
        this.facing(ctx, this.W / 2 + (k - (GOAL - 1) / 2) * 34, 330, pl, () => {
          ctx.beginPath()
          ctx.ellipse(2, 0, 11, 7, 0, 0, Math.PI * 2)
          ctx.moveTo(-7, 0)
          ctx.lineTo(-15, -7)
          ctx.lineTo(-15, 7)
          ctx.closePath()
          ctx.fillStyle = k < me.caught ? '#FF9A3D' : 'rgba(36,33,59,0.2)'
          ctx.fill()
          if (k >= me.caught) return
          ctx.lineWidth = 2.5
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          disc(ctx, 7, -2, 1.8, C.ink, 0, false)
        })
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, `${me.caught} of ${GOAL} · them ${this.p[1 - pl].caught}`, t.x, t.y, 18, { angle: a })
    }
  }
}
