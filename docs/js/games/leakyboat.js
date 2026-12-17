// Leaky Boat: holes spring in your boat. Hold a finger on one until it is patched; the bigger the hole, the faster the
// water comes in, and the longer the patch takes. Two fingers patch two at once. The same holes for both, and they come
// faster and faster. The last boat afloat wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'

export const COLS = 4, ROWS = 4, FLOW = 0.011, PUMP = 0.012
const LEFT = 48, LOW = 66, HIGH = 366, HANDS = 2

/** Seconds of holding for a hole of this size, 1 to 3. */
export const patching = size => 0.3 + size * 0.3

/** Seconds until the next hole, after t seconds of play. */
export const pause = t => Math.max(0.32, 1.5 - t * 0.022)

export class LeakyBoat extends Scene {
  get hint() { return 'Hold a finger on a hole to patch it, big ones first · last boat afloat wins' }

  build() {
    this.nextHole = 0
    this.p = PLAYERS.map(() => ({ holes: new Map(), hands: new Map(), water: 0 }))
  }

  begin() { this.t0 = this.nextHole = this.time }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  at(i) { return { x: this.W / 2 + ((i % COLS) - (COLS - 1) / 2) * 72, y: LOW + 34 + Math.floor(i / COLS) * 76 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || me.hands.size >= HANDS) return
    const i = [...me.holes.keys()].find(i => Math.hypot(this.at(i).x - l.x, this.at(i).y - l.y) < 37)
    if (i === undefined || [...me.hands.values()].includes(i)) return
    me.hands.set(id, i)
    buzz(6)
  }

  touchUp(id, x, y, pl) { this.p[pl].hands.delete(id) }

  tick(dt) {
    if (this.time >= this.nextHole) {
      this.nextHole = this.time + pause(this.time - this.t0)
      const i = Math.floor(Math.random() * COLS * ROWS), size = 1 + Math.floor(Math.random() * 3)
      // Where there is a hole already, it tears wider.
      for (const me of this.p) me.holes.set(i, { size: Math.min(3, Math.max(size, (me.holes.get(i)?.size ?? 0) + 1)), held: me.holes.get(i)?.held ?? 0 })
      sfx('splash')
    }
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      for (const [id, i] of me.hands) {
        const h = me.holes.get(i)
        h.held += dt
        if (h.held < patching(h.size)) continue
        me.holes.delete(i)
        me.hands.delete(id)
        sfx('pop')
        buzz(10)
      }
      // A hand on the hole keeps the water out meanwhile.
      const open = [...me.holes].reduce((s, [i, h]) => s + ([...me.hands.values()].includes(i) ? 0 : h.size), 0)
      me.water = Math.max(0, me.water + (open * FLOW - PUMP) * dt)
    }
    const [a, b] = this.p.map(me => me.water)
    if (a < 1 && b < 1) return
    sfx('splat')
    this.finish(a === b ? null : a < b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      this.local(ctx, pl, () => {
        box(ctx, LEFT - 18, LOW - 12, this.W - 2 * LEFT + 36, HIGH - LOW + 24, '#B9794A', { stroke: C.ink, line: 5, r: 44 })
        for (let y = LOW + 38; y < HIGH; y += 38) box(ctx, LEFT - 14, y, this.W - 2 * LEFT + 28, 3, 'rgba(36,33,59,0.25)')
        // Ribs and a bench in each half of the hull.
        for (const x of [LEFT + 6, this.W - LEFT - 6]) for (let y = LOW + 20; y < HIGH; y += 38) disc(ctx, x, y, 3, '#6B4226', 0, false)
        if (me.water > 0.01) box(ctx, LEFT - 12, LOW - 6, this.W - 2 * LEFT + 24, (HIGH - LOW + 12) * Math.min(1, me.water), 'rgba(62,146,230,0.6)', { r: Math.min(38, (HIGH - LOW) * me.water * 0.5) })
      })
      for (const [i, h] of me.holes) {
        const p = this.sp(this.at(i).x, this.at(i).y, pl), r = 9 + h.size * 5, held = [...me.hands.values()].includes(i)
        // A splintered hole with water spurting out of it; a patch with nails grows over it.
        for (let k = 0; k < 7; k++) { const u = (this.time * 1.6 + k * 0.143) % 1, t = k * 0.9 + i; disc(ctx, p.x + Math.cos(t) * r * (0.6 + u * 1.7), p.y + Math.sin(t) * r * (0.6 + u * 1.7), 3.5 * (1 - u) + 1, '#BFE9FF', 1.5, false) }
        ctx.beginPath()
        for (let k = 0; k < 12; k++) ctx.lineTo(p.x + Math.cos(k * 0.5236 + i) * r * (k % 2 ? 0.85 : 1.25), p.y + Math.sin(k * 0.5236 + i) * r * (k % 2 ? 0.85 : 1.25))
        ctx.closePath()
        ctx.fillStyle = C.ink
        ctx.fill()
        disc(ctx, p.x, p.y, r * (0.55 + 0.15 * Math.sin(this.time * 12 + i)), '#7ED0F5', 0, false)
        if (h.held) disc(ctx, p.x, p.y, r * Math.min(1, h.held / patching(h.size)), held ? PLAYER_COLOR[pl] : '#E8BE8A', 3, false)
      }
      // Wet feet: the sailor bobs on the water as it rises.
      this.facing(ctx, LEFT - 24, LOW + (HIGH - LOW) * Math.min(1, me.water) + 12, pl, () => blob(ctx, 0, Math.sin(this.time * 3) * 2, 15, PLAYER_COLOR[pl], { mood: me.water > 0.6 ? 'sad' : me.holes.size > 3 ? 'wow' : 'happy' }))
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `Water ${Math.round(me.water * 100)}% · them ${Math.round(this.p[1 - pl].water * 100)}%`, t.x, t.y, 17, { angle: a })
    }
  }
}
