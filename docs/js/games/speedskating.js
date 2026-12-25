// Speed Skating: push with taps on the left and right of your half, in turn. A push lands best when the last glide is
// just running out, so find the rhythm: too soon is a weak push, too late and you have slowed down. Same side twice
// wobbles. 500 metres; first over the line wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, chequers, circle, disc, fans, label, seg } from '../draw.js'

export const DIST = 500, BEST = 0.5, SPREAD = 0.22, KICK = 2.2, DRAG = 0.09, START = 0.4

/** How much of a push counts when it comes `gap` seconds after the last one: 1 in the sweet spot, less either side. */
export const push = gap => Math.max(0.15, Math.exp(-(((gap - BEST) / SPREAD) ** 2)))

export class SpeedSkating extends Scene {
  get hint() { return 'Tap left, right, left… to skate · push as each glide runs out, not faster · same side twice wobbles · 500 m' }

  build() { this.p = PLAYERS.map(() => ({ d: 0, v: 0, last: null, at: -9, q: 0 })) }

  drawStatic(ctx) { this.ground(ctx, 'snow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const side = this.lp(x, y, pl).x < this.W / 2 ? 0 : 1
    if (side === me.last) {
      me.v *= 0.8
      sfx('thud')
      return buzz(15)
    }
    // The first strides from a standstill always count a little.
    me.q = me.v < 2 ? START : push(this.time - me.at)
    me.v += KICK * me.q
    me.last = side
    me.at = this.time
    sfx('tick')
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.v = Math.max(0, me.v - DRAG * me.v * me.v * dt * 0.1 - 0.4 * dt)
      me.d += me.v * dt
      if (me.d >= DIST && !this.over) {
        sfx('cheer')
        buzz(20)
        this.finish(pl)
      }
    }
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], them = this.p[1 - pl], M = 15, foot = 150, up = d => -(foot + (d - me.d) * M), top = this.H + 20
      // The rink runs by: red and blue lines every five metres, a board with the distance every fifty.
      box(ctx, -122, -this.H - 20, 244, this.H + 40, '#FFFFFF', { stroke: C.ink, line: 4, r: 0 })
      box(ctx, -110, -this.H - 20, 220, this.H + 40, '#CFEBFB', {})
      // Supporters behind the boards go by with the ice.
      const seats = []
      for (let k = Math.floor((me.d - foot / M) / 3); up(k * 3) > -top; k++) seats.push([-143 - (k & 1) * 20, up(k * 3)], [143 + (k & 1) * 20, up(k * 3)])
      fans(ctx, seats, this.time, me.d > DIST - 60 ? 1 : 0.3, 11)
      for (let k = Math.floor((me.d - foot / M) / 5); up(k * 5) > -top; k++) {
        const y = up(k * 5)
        seg(ctx, -106, y, 106, y, k % 10 ? 'rgba(120,175,225,0.45)' : 'rgba(224,54,79,0.5)', k % 10 ? 2 : 5)
        for (const s of [-1, 1]) disc(ctx, s * 116, y, 4, k % 2 ? C.red : C.blue, 2, false)
        // Scratches of the skaters before.
        seg(ctx, ((k * 53) % 90) - 45, y - 30, ((k * 53) % 90) - 25, y - 62, 'rgba(255,255,255,0.8)', 2)
        if (k > 0 && k % 10 === 0 && k * 5 < DIST) label(ctx, `${k * 5} m`, 0, y - 14, 18, { fill: '#7FB2DA', outline: null })
      }
      for (let y = -8 - ((me.d * M) % 44); y > -top; y -= 44) seg(ctx, 0, y + ((me.d * M * 2) % 44), 0, y + ((me.d * M * 2) % 44) - 18, 'rgba(255,255,255,0.9)', 4)
      if (up(DIST) > -top) chequers(ctx, 0, up(DIST), 218)

      for (const [x, who, col] of [[54, them, 1 - pl], [-54, me, pl]]) {
        const y = up(who.d), r = 21
        if (y < -top - 30 || y > 30) {
          // Out of sight: an arrow says where the other one is.
          const ahead = y < -30
          label(ctx, `${ahead ? '▲' : '▼'} ${Math.abs(Math.round(who.d - me.d))} m`, x, ahead ? -this.H + 34 : -100, 17, { fill: PLAYER_COLOR[col] })
          continue
        }
        const side = who.last === null ? 0 : who.last ? 1 : -1, glide = Math.min(1, (this.time - who.at) / 0.5), sway = side * Math.sin(glide * Math.PI), sx = x + sway * 17
        // Each push carves a long curve and throws up ice.
        ctx.beginPath()
        for (let q = 0; q <= 1; q += 0.1) ctx.lineTo(x + sway * 17 * (1 - q) + 6 * Math.sin(q * 5 + who.d), y + r + q * Math.min(96, who.v * 9))
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'
        ctx.stroke()
        if (glide < 0.6 && who.v > 1) for (let i = 0; i < 5; i++) disc(ctx, sx - side * (18 + i * 5 * glide * 3), y + r + 4 + i * 6 * glide, 5 * (1 - glide), C.white, 0, false)
        ctx.save()
        ctx.translate(sx, y)
        ctx.rotate(sway * 0.32)
        // Blades, one stretched out behind.
        for (const s of [-1, 1]) {
          const out = s === -side ? Math.sin(glide * Math.PI) : 0, bx = s * (9 + out * 17), by = r * 0.7 + out * 13
          for (const [w, c] of [[7, C.ink], [3, '#DCE6F0']]) seg(ctx, bx - s * out * 5, by - 9, bx, by + 14, c, w)
          disc(ctx, bx, by, 8, PLAYER_COLOR[col], 3, false)
        }
        blob(ctx, 0, 0, r, PLAYER_COLOR[col], { mood: who.q > 0.7 ? 'happy' : undefined })
        ctx.beginPath()
        ctx.arc(0, 0, r - 1, Math.PI * 1.08, Math.PI * 1.92)
        ctx.closePath()
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.restore()
      }
      // When to push: the ring around the button closes on it as the glide runs out.
      const gap = this.time - me.at, ready = me.v < 2 ? 1 : push(gap)
      for (const s of [-1, 1]) {
        const next = me.last === null || (me.last ? 1 : -1) !== s, x = s * 140, y = -72
        if (next && me.v >= 2 && gap < BEST * 2) {
          circle(ctx, x, y, 29 + Math.max(0, BEST - gap) * 46)
          ctx.lineWidth = 5
          ctx.strokeStyle = ready > 0.7 ? '#4CD137' : 'rgba(36,33,59,0.5)'
          ctx.stroke()
        }
        disc(ctx, x, y, 27, !next ? '#CFC8BC' : ready > 0.7 ? '#9BE37E' : '#FFF3DE', 3.5)
        label(ctx, s < 0 ? 'L' : 'R', x, y + 1, 26, { fill: C.ink, outline: null, alpha: next ? 1 : 0.4 })
      }
      box(ctx, -70, -48, 140, 14, C.ink, { r: 7 })
      if (me.q > 0.06) box(ctx, -67, -45, 134 * me.q, 8, me.q > 0.7 ? '#9BE37E' : '#FFC93D', { r: 4 })
      label(ctx, `${Math.round(me.d)} m of ${DIST} · ${Math.round(me.v * 3.6)} km/h`, 0, -20, 15)
    })
  }
}
