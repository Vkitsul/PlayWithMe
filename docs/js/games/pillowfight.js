// Pillow Fight: tap Swing to wind up and bonk them; tap Block to hold your pillow up for a moment. A swing that lands
// on a block leaves you dizzy for a while. You can see their wind-up coming, and they can see yours. First to five
// bonks wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label } from '../draw.js'

export const GOAL = 5, WINDUP = 0.55, GUARD = 0.45, REST = 0.5, DIZZY = 1.4, AFTER = 0.4

/** What a swing landing at time t does against a block raised at `up` (or never): 'bonk' or 'blocked'. */
export const land = (t, up) => (up !== null && t >= up && t <= up + GUARD ? 'blocked' : 'bonk')

export class PillowFight extends Scene {
  get hint() { return 'Swing to bonk them, Block to stop their swing · watch their wind-up · first to five' }

  build() { this.p = PLAYERS.map(() => ({ score: 0, swing: null, up: null, busy: 0, dizzy: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.time < me.busy || me.swing !== null || l.y > 140) return
    if (l.x > this.W / 2) {
      me.swing = this.time
      sfx('tick')
    } else {
      me.up = this.time
      me.busy = this.time + GUARD + REST
      sfx('tap')
    }
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], them = this.p[1 - pl]
      if (me.swing === null || this.time - me.swing < WINDUP) continue
      me.swing = null
      if (land(this.time, them.up) === 'blocked') {
        me.busy = me.dizzy = this.time + DIZZY
        sfx('thud')
        this.pop('Blocked!', { players: PLAYERS, size: 28, color: PLAYER_COLOR[1 - pl], hold: 0.3 })
        continue
      }
      me.busy = this.time + AFTER
      me.score++
      sfx('boom')
      buzz(30)
      this.pop('Bonk!', { players: PLAYERS, size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (me.score >= GOAL) return this.finish(pl)
    }
  }

  /** A blob with its pillow: raised while winding up, held in front while blocking. */
  fighter(ctx, pl, view, ly, r) {
    const me = this.p[pl], a = this.angle(view), t = this.time
    const winding = me.swing !== null, guarding = me.up !== null && t - me.up <= GUARD
    // In the viewer's half, "towards the middle" is +ly.
    const near = pl === view, toward = near ? 1 : -1, b = this.sp(this.W / 2, ly, view)
    blob(ctx, b.x, b.y, r, PLAYER_COLOR[pl], { angle: this.angle(pl), mood: me.dizzy > t ? 'sad' : undefined })
    const f = winding ? Math.min(1, (t - me.swing) / WINDUP) : 0
    const px = guarding ? 0 : r * (1.1 - f * 0.4), py = guarding ? r * 1.1 * toward : r * (0.2 + f * 1.4) * toward
    const p = this.sp(this.W / 2 + px, ly + py, view)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(a)
    box(ctx, -r * 0.8, -r * 0.45, r * 1.6, r * 0.9, winding ? '#FFE48A' : '#FFFDF7', { stroke: C.ink, line: 3, r: r * 0.35 })
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), me = this.p[pl]
      this.fighter(ctx, 1 - pl, pl, 330, 30)
      this.fighter(ctx, pl, pl, 190, 38)
      const ready = this.time >= me.busy && me.swing === null
      this.button(ctx, 'Block', { x: this.W / 2 - 95, y: 70 }, pl, ready ? '#BFE6FF' : '#D9D9E3', 150)
      this.button(ctx, 'Swing', { x: this.W / 2 + 95, y: 70 }, pl, ready ? '#FFC93D' : '#D9D9E3', 150)
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Bonks ${me.score} – ${this.p[1 - pl].score} · first to ${GOAL}`, t.x, t.y, 15, { angle: a })
    }
  }
}
