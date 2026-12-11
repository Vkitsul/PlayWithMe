// Log Saw: drag back and forth across your half to saw through a log. Long strokes cut deep, but saw too fast and
// the blade sticks for a moment. Three logs; first through them all wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const LOGS = 3, MIN = 40, JAM = 1500, STICK = 0.6, TURN = 6

/** Depth (out of 100) a finished stroke of `len` px taking `dur` s cuts; -1 means the saw sticks. */
export const cut = (len, dur) => (len < MIN ? 0 : len / Math.max(dur, 0.01) > JAM ? -1 : len * 0.03)

export class LogSaw extends Scene {
  get hint() { return 'Drag back and forth to saw · long strokes cut deep · too fast and the saw sticks · three logs' }

  build() { this.p = PLAYERS.map(() => ({ logs: 0, depth: 0, x: null, dir: 0, start: 0, t0: 0, jam: 0, id: null })) }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== null) return
    const l = this.lp(x, y, pl)
    Object.assign(me, { id, x: l.x, far: l.x, start: l.x, dir: 0, t0: this.time })
  }

  /** A stroke ends when the finger comes back more than TURN px from the farthest point it reached. */
  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const lx = (me.x = this.lp(x, y, pl).x)
    if (!me.dir) {
      if (Math.abs(lx - me.start) > TURN) Object.assign(me, { dir: Math.sign(lx - me.start), far: lx })
    } else if ((lx - me.far) * me.dir > 0) me.far = lx
    else if ((me.far - lx) * me.dir > TURN) {
      this.stroke(pl, Math.abs(me.far - me.start), this.time - me.t0)
      Object.assign(me, { start: me.far, far: lx, dir: -me.dir, t0: this.time })
    }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    if (me.dir) this.stroke(pl, Math.abs(me.far - me.start), this.time - me.t0)
    me.id = null
    me.dir = 0
  }

  stroke(pl, len, dur) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time < me.jam) return
    const d = cut(len, dur)
    if (d < 0) {
      me.jam = this.time + STICK
      sfx('thud')
      return buzz(30)
    }
    if (!d) return
    me.depth += d
    sfx('tick')
    buzz(5)
    const p = this.sp(this.W / 2, 150, pl)
    this.puff(p.x, p.y, '#E9C78F', 6, 3)
    if (me.depth < 100) return
    me.logs++
    me.depth = 0
    sfx(me.logs >= LOGS ? 'cheer' : 'pop')
    if (me.logs >= LOGS) this.finish(pl)
    else this.pop('Timber!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.25 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), jam = this.time < me.jam, cy = 150, R = 70
      // The log end-on, cut down from the top as far as the depth.
      const c = this.sp(this.W / 2, cy, pl)
      disc(ctx, c.x, c.y, R, '#A8632F', 4)
      disc(ctx, c.x, c.y, R * 0.8, '#E9C78F', 0, false)
      for (const f of [0.55, 0.3]) disc(ctx, c.x, c.y, R * f, 'rgba(0,0,0,0)', 2, false)
      const depth = Math.min(1, me.depth / 100) * 2 * R, top = this.sp(this.W / 2, cy + R, pl), bot = this.sp(this.W / 2, cy + R - depth, pl)
      seg(ctx, top.x, top.y, bot.x, bot.y, '#3B2A1E', 6)
      // The saw follows the finger along the cut.
      const sx = me.x ?? this.W / 2, s1 = this.sp(sx - 90, cy + R - depth + 8, pl), s2 = this.sp(sx + 90, cy + R - depth + 8, pl)
      seg(ctx, s1.x, s1.y, s2.x, s2.y, jam ? '#E0364F' : '#C9CED6', 12)
      const h = this.sp(sx + 100, cy + R - depth + 8, pl)
      box(ctx, h.x - 14, h.y - 10, 28, 20, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 6 })
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, jam ? 'Stuck! Slower strokes' : `Log ${Math.min(LOGS, me.logs + 1)} of ${LOGS} · ${Math.floor(me.depth)}%`, t.x, t.y, 17, { angle: a, fill: jam ? '#FFB3BB' : C.white })
    }
  }
}
