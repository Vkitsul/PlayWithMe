// Pour It: hold to pour juice into the glass and let go at the line. It keeps dripping a moment after you let go,
// and every glass pours at its own speed. Closer to the line scores more; overflow scores nothing. Five glasses
// each; the best total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, label, seg } from '../draw.js'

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
    const w = 116, h = 196, foot = -88
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const me = this.p[pl], done = me.k >= GLASSES, g = this.glasses[Math.min(me.k, GLASSES - 1)], lvl = done ? 0 : Math.min(1, me.level)
      const pouring = me.id !== null || (me.off !== null && this.time - me.off < DRIP), surface = foot - 6 - lvl * (h - 8), wave = pouring ? Math.sin(this.time * 18) * 3 : 0
      ctx.beginPath()
      ctx.ellipse(0, foot + 2, 84, 12, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(36,33,59,0.22)'
      ctx.fill()
      box(ctx, -w / 2, foot - h, w, h, 'rgba(255,255,255,0.45)', { r: 14 })
      if (pouring) {
        seg(ctx, 0, foot - h - 40, 0, surface, C.ink, 14)
        seg(ctx, 0, foot - h - 40, 0, surface, '#FFB347', 8)
      }
      if (lvl > 0.01) {
        ctx.beginPath()
        ctx.moveTo(-w / 2 + 5, surface + wave)
        ctx.quadraticCurveTo(0, surface - wave, w / 2 - 5, surface + wave)
        ctx.lineTo(w / 2 - 5, foot - 12)
        ctx.quadraticCurveTo(w / 2 - 5, foot - 5, w / 2 - 14, foot - 5)
        ctx.lineTo(-w / 2 + 14, foot - 5)
        ctx.quadraticCurveTo(-w / 2 + 5, foot - 5, -w / 2 + 5, foot - 12)
        ctx.closePath()
        ctx.fillStyle = '#FF9F2E'
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.5)'
        for (let i = 0; i < 7; i++) {
          const y = foot - 12 - ((this.time * 34 + i * 37) % Math.max(14, lvl * h))
          if (y < surface + 6) continue
          circle(ctx, Math.sin(i * 2.3) * 38, y, 2.5 + (i % 3))
          ctx.fill()
        }
      }
      box(ctx, -w / 2, foot - h, w, h, null, { stroke: C.ink, line: 5, r: 14 })
      box(ctx, -w / 2 + 11, foot - h + 14, 9, h - 44, 'rgba(255,255,255,0.6)', { r: 5 })
      // The line to stop at, with a pointer on both sides.
      const y = foot - g.line * h
      for (let x = -w / 2 + 8; x < w / 2 - 8; x += 17) seg(ctx, x, y, x + 8, y, C.ink, 4)
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(side * (w / 2 + 6), y)
        ctx.lineTo(side * (w / 2 + 28), y - 12)
        ctx.lineTo(side * (w / 2 + 28), y + 12)
        ctx.closePath()
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.lineWidth = 3
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      // The jug leans over while it pours.
      ctx.save()
      ctx.translate(14, foot - h - 42)
      ctx.rotate(pouring ? -0.75 : -0.1)
      ctx.beginPath()
      ctx.arc(66, -14, 19, 0, Math.PI * 2)
      for (const [lw, col] of [[14, C.ink], [7, '#BFE6FF']]) {
        ctx.lineWidth = lw
        ctx.strokeStyle = col
        ctx.stroke()
      }
      box(ctx, -8, -44, 72, 62, '#BFE6FF', { stroke: C.ink, line: 4, r: 13 })
      box(ctx, -2, -22, 60, 34, '#FF9F2E', { r: 8 })
      ctx.restore()
      for (let i = 0; i < GLASSES; i++) box(ctx, -138, -110 - i * 27, 17, 21, i < me.k ? '#FF9F2E' : 'rgba(255,255,255,0.6)', { stroke: C.ink, line: 3, r: 5 })
      blob(ctx, 130, -104, 17, PLAYER_COLOR[pl], { mood: me.last === 0 ? 'sad' : 'happy', look: { x: 0, y: surface } })
      label(ctx, done ? `Done · ${me.score} points` : `Glass ${me.k + 1} of ${GLASSES} · ${me.score} points · them ${this.p[1 - pl].score}`, 0, -24, 15)
    })
  }
}
