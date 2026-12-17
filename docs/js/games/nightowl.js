// Night Owl: an owl hides somewhere in the dark wood. Drag your torch about; when its light finds the owl you score
// and the owl flies off to hide again. Its eyes glint now and then, so watch for them. Both owls hide in the same
// places. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, disc, label } from '../draw.js'

export const GOAL = 7, BEAM = 70, FIND = 24, GLINT = 3

export const spots = (W, H, random = Math.random) => Array.from({ length: GOAL }, () => ({ x: 40 + random() * (W - 80), y: 80 + random() * (H - 130) }))

export class NightOwl extends Scene {
  get hint() { return 'Drag your torch to find the owl · watch for its eyes glinting · first to seven' }

  build() {
    this.spots = spots(this.W, this.H)
    this.p = PLAYERS.map(() => ({ got: 0, torch: null, id: null, since: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== null) return
    me.id = id
    me.torch = this.lp(x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id === id) me.torch = this.lp(x, y, pl)
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    me.torch = null
  }

  tick() {
    for (const pl of PLAYERS) {
      const me = this.p[pl], owl = this.spots[me.got]
      if (!me.torch || !owl || Math.hypot(owl.x - me.torch.x, owl.y - me.torch.y) > FIND) continue
      me.got++
      me.since = this.time
      sfx('note' + (me.got % 4))
      buzz(15)
      this.pop('Hoo!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (me.got >= GOAL) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), owl = this.spots[me.got]
      // Darkness over your half, with a hole where the torch shines.
      const f = this.field, top = pl === 0 ? this.midY : f.y
      ctx.save()
      ctx.beginPath()
      ctx.rect(f.x, top, f.w, f.h / 2)
      if (me.torch) {
        const t = this.sp(me.torch.x, me.torch.y, pl)
        ctx.moveTo(t.x + BEAM, t.y)
        ctx.arc(t.x, t.y, BEAM, 0, Math.PI * 2, true)
      }
      ctx.fillStyle = 'rgba(8,10,30,0.93)'
      ctx.fill('evenodd')
      ctx.restore()
      if (owl) {
        const o = this.sp(owl.x, owl.y, pl), lit = me.torch && Math.hypot(owl.x - me.torch.x, owl.y - me.torch.y) < BEAM + 18
        if (lit) blob(ctx, o.x, o.y, 18, '#9C7A5B', { angle: a })
        else if ((this.time + me.got * 0.7) % GLINT < 0.18) {
          disc(ctx, o.x - 6, o.y, 3, C.yellow, 0, false)
          disc(ctx, o.x + 6, o.y, 3, C.yellow, 0, false)
        }
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Owls ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
