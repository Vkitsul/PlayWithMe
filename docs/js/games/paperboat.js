// Paper Boat: the stream carries your paper boat along; drag to steer it round the rocks. Bumping a rock spins the
// boat and stops it for a moment. Both streams have the same rocks. First boat to the end wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const LENGTH = 3200, FLOW = 150, STEER = 280, STALL = 0.8, BOAT_Y = 110, BANK = 40, HULL = 14

/** The rocks of the whole stream: where along it, how far across, and how big. Never a wall with no way through. */
export function rocks(W, random = Math.random) {
  const list = []
  for (let d = 400; d < LENGTH - 150; d += 120 + random() * 110) {
    const r = 18 + random() * 16
    list.push({ d, x: BANK + r + random() * (W - 2 * BANK - 2 * r), r })
  }
  return list
}

/** Does the boat at (x, d) touch the rock? */
export const bumps = (x, d, rock) => Math.abs(rock.d - d) < rock.r + HULL && Math.abs(rock.x - x) < rock.r + HULL

export class PaperBoat extends Scene {
  get hint() { return 'Drag to steer your boat round the rocks · first to the end wins' }

  build() {
    this.rocks = rocks(this.W)
    this.p = PLAYERS.map(() => ({ x: this.W / 2, to: this.W / 2, d: 0, stall: 0, spin: 0, hit: new Set() }))
  }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }

  touchMove(id, x, y, pl) {
    if (!this.live || this.over) return
    this.p[pl].to = Math.max(BANK, Math.min(this.W - BANK, this.lp(x, y, pl).x))
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if (this.time < me.stall) {
        me.spin += dt * 9
        continue
      }
      const dx = me.to - me.x
      me.x += Math.sign(dx) * Math.min(Math.abs(dx), STEER * dt)
      me.d += FLOW * dt
      const rock = this.rocks.find(r => !me.hit.has(r) && bumps(me.x, me.d, r))
      if (rock) {
        me.hit.add(rock)
        me.stall = this.time + STALL
        me.x += me.x < rock.x ? -12 : 12
        sfx('thud')
        buzz(25)
      }
      if (me.d >= LENGTH) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      const l = this.sp(BANK - 14, 0, pl), r = this.sp(this.W - BANK + 14, this.H, pl)
      ctx.fillStyle = 'rgba(80,170,255,0.6)'
      ctx.fillRect(Math.min(l.x, r.x), Math.min(l.y, r.y), Math.abs(r.x - l.x), Math.abs(r.y - l.y))
      // Ripples drift by with the stream.
      for (let k = 0; k < 8; k++) {
        const y = (((k * 97 - me.d) % this.H) + this.H) % this.H, p = this.sp(BANK + ((k * 131) % (this.W - 2 * BANK)), y, pl)
        disc(ctx, p.x, p.y, 3, 'rgba(255,255,255,0.7)', 0, false)
      }
      for (const rock of this.rocks) {
        const y = BOAT_Y + rock.d - me.d
        if (y < -40 || y > this.H + 40) continue
        const p = this.sp(rock.x, y, pl)
        disc(ctx, p.x, p.y, rock.r, '#8C8C9E', 4)
      }
      const end = BOAT_Y + LENGTH - me.d
      if (end < this.H) {
        const e1 = this.sp(BANK, end, pl), e2 = this.sp(this.W - BANK, end, pl)
        ctx.strokeStyle = C.white
        ctx.lineWidth = 6
        ctx.setLineDash([12, 10])
        ctx.beginPath()
        ctx.moveTo(e1.x, e1.y)
        ctx.lineTo(e2.x, e2.y)
        ctx.stroke()
        ctx.setLineDash([])
      }
      this.boat(ctx, pl, me)
      const t = this.sp(this.W / 2, 22, pl), mine = Math.round((100 * me.d) / LENGTH), theirs = Math.round((100 * this.p[1 - pl].d) / LENGTH)
      label(ctx, `You ${Math.min(100, mine)}% · them ${Math.min(100, theirs)}%`, t.x, t.y, 17, { angle: a })
    }
  }

  /** A folded paper boat, pointing up the stream; it spins after a bump. */
  boat(ctx, pl, me) {
    const p = this.sp(me.x, BOAT_Y, pl)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl) + (this.time < me.stall ? me.spin : 0))
    ctx.beginPath()
    ctx.moveTo(-HULL * 1.4, 4)
    ctx.lineTo(HULL * 1.4, 4)
    ctx.lineTo(HULL * 0.9, 16)
    ctx.lineTo(-HULL * 0.9, 16)
    ctx.closePath()
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-HULL, 4)
    ctx.lineTo(0, -HULL * 1.6)
    ctx.lineTo(HULL, 4)
    ctx.closePath()
    ctx.fillStyle = PLAYER_COLOR[pl]
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}
