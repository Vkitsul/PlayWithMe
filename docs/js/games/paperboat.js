// Paper Boat: the stream carries your paper boat along; drag to steer it round the rocks. Bumping a rock spins the
// boat and stops it for a moment. Both streams have the same rocks. First boat to the end wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ x: this.W / 2, to: this.W / 2, d: 0, stall: 0, spin: 0, v: 0, wake: [], hit: new Set() }))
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
      me.wake = me.wake.filter(w => this.time - w.t < 1.1)
      if (this.time < me.stall) {
        // It twirls once, slower and slower, and drifts off the rock.
        me.spin = 2 * Math.PI * (1 - ((me.stall - this.time) / STALL) ** 2)
        me.v *= Math.exp(-4 * dt)
        me.x = Math.max(BANK, Math.min(this.W - BANK, me.x + me.v * dt))
        continue
      }
      // A light boat on water: it takes a moment to answer, and leans into the turn.
      me.v += (Math.max(-STEER, Math.min(STEER, (me.to - me.x) * 9)) - me.v) * Math.min(1, dt * 9)
      me.x += me.v * dt
      if (this.time - (me.wake.at(-1)?.t ?? -9) > 0.09) me.wake.push({ x: me.x, d: me.d, t: this.time })
      me.d += FLOW * dt
      const rock = this.rocks.find(r => !me.hit.has(r) && bumps(me.x, me.d, r))
      if (rock) {
        me.hit.add(rock)
        me.stall = this.time + STALL
        me.v = me.x < rock.x ? -95 : 95
        const s = this.sp((me.x + rock.x) / 2, BOAT_Y + (rock.d - me.d) / 2, pl)
        this.puff(s.x, s.y, '#DDF4FF', 14, 8)
        sfx('splash')
        buzz(25)
      }
      if (me.d >= LENGTH) return this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), t = this.time
      this.facing(ctx, 0, 0, pl, () => {
        // Banks that wind a little, wet sand along the water, and the stream itself.
        const edge = (y, s) => (s < 0 ? BANK - 16 : this.W - BANK + 16) + Math.sin((y + me.d) * 0.021 + s) * 5 + Math.sin((y + me.d) * 0.05) * 2
        for (const [out, col] of [[10, C.ink], [6, '#E8CE92'], [0, '#58B6EE']]) {
          ctx.beginPath()
          for (let y = -10; y <= this.H + 10; y += 10) ctx.lineTo(edge(y, -1) - out, -y)
          for (let y = this.H + 10; y >= -10; y -= 10) ctx.lineTo(edge(y, 1) + out, -y)
          ctx.closePath()
          ctx.fillStyle = col
          ctx.fill()
        }
        // Streaks of current, quicker in the middle; lily pads by the banks.
        for (let k = 0; k < 16; k++) {
          const u = 0.08 + ((k * 0.377) % 0.84), fast = 1.15 + Math.sin(u * Math.PI) * 0.35, y = (((k * 97 - me.d * fast) % (this.H + 60)) + this.H + 60) % (this.H + 60) - 30, x = BANK + u * (this.W - 2 * BANK)
          seg(ctx, x, -y, x + Math.sin(k) * 2, -y - 14 - fast * 8, `rgba(255,255,255,${0.25 + (k % 3) * 0.12})`, 3)
        }
        for (let k = 0; k < 6; k++) {
          const y = (((k * 173 - me.d) % (this.H + 80)) + this.H + 80) % (this.H + 80) - 40, s = k % 2 ? 1 : -1, x = edge(y, s) - s * 13
          ctx.beginPath()
          ctx.moveTo(x, -y)
          ctx.arc(x, -y, 11, 0.4 + k, 0.4 + k + 5.6)
          ctx.closePath()
          ctx.fillStyle = '#6CC26A'
          ctx.fill()
          ctx.lineWidth = 3
          ctx.strokeStyle = C.ink
          ctx.stroke()
          if (k % 3 === 0) disc(ctx, x, -y, 4.5, '#FFB3D1', 2, false)
        }
        for (const w of me.wake) { const u = (t - w.t) / 1.1, y = BOAT_Y - 10 - (me.d - w.d); for (const s of [-1, 1]) disc(ctx, w.x + s * (7 + u * 20), -y, 3.5 * (1 - u) + 0.5, `rgba(255,255,255,${0.8 * (1 - u)})`, 0, false) }
      })
      for (const rock of this.rocks) {
        const y = BOAT_Y + rock.d - me.d
        if (y < -40 || y > this.H + 30) continue
        this.facing(ctx, rock.x, y, pl, () => {
          // Foam piles up where the stream meets the rock and trails off behind it.
          for (let k = 0; k < 7; k++) { const q = Math.PI * (1.1 + k * 0.133); disc(ctx, Math.cos(q) * (rock.r + 3), Math.sin(q) * (rock.r + 3), 6 + Math.sin(t * 6 + k * 2) * 1.6, 'rgba(255,255,255,0.9)', 0, false) }
          for (const s of [-1, 1]) seg(ctx, s * rock.r, 4, s * (rock.r - 5 + Math.sin(t * 5 + s) * 3), rock.r + 24, 'rgba(255,255,255,0.6)', 4)
          disc(ctx, 0, 0, rock.r, '#8C8C9E', 4, false)
          ctx.beginPath()
          ctx.arc(0, 0, rock.r * 0.68, Math.PI * 1.05, Math.PI * 1.55)
          ctx.lineWidth = rock.r * 0.26
          ctx.lineCap = 'round'
          ctx.strokeStyle = '#B9B9CA'
          ctx.stroke()
          if (rock.r > 25) for (const [x, y] of [[0.3, 0.35], [0.05, 0.5], [0.5, 0.05]]) disc(ctx, x * rock.r, y * rock.r, rock.r * 0.2, '#7FB35A', 0, false)
        })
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
      const c = this.sp(this.W / 2, 22, pl), mine = Math.round((100 * me.d) / LENGTH), theirs = Math.round((100 * this.p[1 - pl].d) / LENGTH)
      label(ctx, `You ${Math.min(100, mine)}% · them ${Math.min(100, theirs)}%`, c.x, c.y, 17, { angle: a })
    }
  }

  /** A folded paper boat, pointing up the stream; it spins after a bump. */
  boat(ctx, pl, me) {
    const p = this.sp(me.x, BOAT_Y, pl)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl) + (this.time < me.stall ? me.spin : 0) + me.v * 0.0014 + Math.sin(this.time * 3.4 + pl) * 0.05)
    ctx.scale(1.35, 1.35)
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
    // The folds of the paper.
    seg(ctx, 0, -HULL * 1.4, 0, 3, 'rgba(36,33,59,0.35)', 2)
    seg(ctx, 0, 4, -HULL * 0.5, 15, 'rgba(36,33,59,0.25)', 2)
    ctx.restore()
  }
}
