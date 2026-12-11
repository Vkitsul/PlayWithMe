// Pour It: hold to pour juice into the glass and let go at the line. It keeps dripping a moment after you let go,
// and every glass pours at its own speed. Closer to the line scores more; overflow scores nothing. Five glasses
// each; the best total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const GLASSES = 5, DRIP = 0.25

/** Points for a glass filled to `level` with the line at `line` (both 0..1 of the glass). */
export const points = (level, line) => (level > 1 ? 0 : Math.max(0, Math.round(100 - Math.abs(level - line) * 400)))

export class PourIt extends Scene {
  get hint() { return 'Hold to pour, let go at the line · it drips on a moment · five glasses, best total wins' }

  build() {
    this.glasses = Array.from({ length: GLASSES }, () => ({ line: 0.55 + Math.random() * 0.3, flow: 0.35 + Math.random() * 0.4 }))
    this.p = PLAYERS.map(() => ({ k: 0, level: 0, id: null, off: null, score: 0, last: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.k >= GLASSES || me.id !== null || me.off !== null) return
    me.id = id
    sfx('splash')
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    me.off = this.time
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], g = this.glasses[me.k]
      if (!g) continue
      if (me.id !== null || (me.off !== null && this.time - me.off < DRIP)) me.level += g.flow * dt
      // Overflowing: the jug is pulled away, and this finger no longer pours.
      if (me.level > 1.08 && me.id !== null) Object.assign(me, { off: this.time - DRIP, id: null })
      if (me.off === null || this.time - me.off < DRIP + 0.5) continue
      const got = points(me.level, g.line)
      me.score += got
      me.last = got
      this.pop(me.level > 1 ? 'Spilled!' : `+${got}`, { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
      sfx(got > 80 ? 'cheer' : got ? 'pop' : 'splat')
      Object.assign(me, { k: me.k + 1, level: 0, off: null, id: null })
    }
    if (!this.over && this.p.every(me => me.k >= GLASSES)) {
      const [a, b] = this.p.map(me => me.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.glasses[Math.min(me.k, GLASSES - 1)], w = 110, h = 200
      const c = this.sp(this.W / 2, 90 + h / 2, pl), x0 = c.x - w / 2, y0 = c.y - h / 2
      const lvl = Math.min(1.08, me.k < GLASSES ? me.level : 0), up = pl ? 1 : -1
      box(ctx, x0, y0, w, h, 'rgba(255,255,255,0.35)', { stroke: C.ink, line: 4, r: 10 })
      // The juice rises from the player's side of the glass.
      const fill = Math.min(1, lvl) * (h - 8), base = pl ? y0 + 4 : y0 + h - 4
      box(ctx, x0 + 4, up < 0 ? base - fill : base, w - 8, fill, '#FF9F2E', { r: 6 })
      const ly = pl ? y0 + g.line * h : y0 + h - g.line * h
      box(ctx, x0 - 12, ly - 2, w + 24, 4, C.white, { r: 2 })
      if (me.id !== null || (me.off !== null && this.time - me.off < DRIP)) {
        const top = pl ? y0 + h + 30 : y0 - 30
        box(ctx, c.x - 4, Math.min(top, pl ? base + fill : base - fill), 8, Math.abs(top - (pl ? base + fill : base - fill)), '#FF9F2E', { r: 4 })
      }
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, me.k >= GLASSES ? `Done · ${me.score} points` : `Glass ${me.k + 1} of ${GLASSES} · ${me.score} points`, t.x, t.y, 17, { angle: a })
    }
  }
}
