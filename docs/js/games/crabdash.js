// Crab Dash: gulls dive at the beach. Where a shadow grows, a beak comes down. Drag your crab out of the way; every other
// gull aims right at you. They come faster and faster. The last crab on the beach takes the round; first to three.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, circle, disc, label, seg } from '../draw.js'

export const GOAL = 3, REACH = 44, RUN = 290
const LOW = 70

/** Seconds from shadow to beak, and between two gulls, after t seconds. Too short to get away in the end. */
export const warning = t => Math.max(0.13, 1 - t * 0.02)
export const pause = t => Math.max(0.16, 0.85 - t * 0.02)

export class CrabDash extends Scene {
  get hint() { return 'Drag your crab away from the shadows · the last crab wins the round · first to three' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.t0 = this.gull = this.time }

  next() {
    this.t0 = this.gull = this.time
    this.turnNo = 0
    this.p = PLAYERS.map(() => ({ x: this.W / 2, y: 200, to: null, out: false, gulls: [], tracks: [], walked: 0 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  touchDown(id, x, y, pl) { this.touchMove(id, x, y, pl) }

  touchMove(id, x, y, pl) {
    const l = this.lp(x, y, pl)
    if (this.live && !this.over) this.p[pl].to = { x: Math.max(24, Math.min(this.W - 24, l.x)), y: Math.max(LOW, Math.min(this.H - 22, l.y)) }
  }

  tick(dt) {
    if (this.hold) return
    const t = this.time - this.t0
    if (this.time >= this.gull) {
      this.gull = this.time + pause(t)
      const spot = { x: 24 + Math.random() * (this.W - 48), y: LOW + Math.random() * (this.H - LOW - 22) }, aimed = ++this.turnNo % 2
      for (const me of this.p) me.gulls.push({ ...(aimed ? { x: me.x, y: me.y } : spot), from: this.time, at: this.time + warning(t) })
    }
    for (const pl of PLAYERS) {
      const me = this.p[pl], d = me.to ? Math.hypot(me.to.x - me.x, me.to.y - me.y) : 0, go = Math.min(1, (RUN * dt) / (d || 1))
      if (d) (me.x += (me.to.x - me.x) * go), (me.y += (me.to.y - me.y) * go)
      // Little prints stay behind in the sand for a while.
      me.walked += d ? d * go : 0
      if (me.walked > 15) { me.walked = 0; me.tracks.push({ x: me.x, y: me.y, t: this.time }) }
      me.tracks = me.tracks.filter(q => this.time - q.t < 2.5)
      for (const g of me.gulls) {
        if (g.hit || this.time < g.at) continue
        g.hit = true
        sfx('tick')
        const s = this.sp(g.x, g.y - 8, pl)
        this.puff(s.x, s.y, '#F6DFA6', 9, 7)
        if (Math.hypot(g.x - me.x, g.y - me.y) > REACH) continue
        me.out = g.got = true
        sfx('splat')
        buzz(30)
      }
      me.gulls = me.gulls.filter(g => this.time < g.at + 0.75)
    }
    if (!this.p.some(me => me.out)) return
    this.hold = true
    const won = this.p[0].out && this.p[1].out ? null : this.p[0].out ? 1 : 0
    if (won === null) this.pop('Both caught!', { size: 34, hold: 0.4 })
    else {
      this.score[won]++
      this.pop('Safe!', { players: [won], size: 36, color: PLAYER_COLOR[won], hold: 0.4 })
      if (this.score[won] >= GOAL) return this.after(0.8, () => this.finish(won))
    }
    this.after(1.6, () => {
      this.hold = false
      this.next()
    })
  }

  /** The gull itself: it drops in out of the sky, snaps, and climbs away again. */
  bird(ctx, g) {
    const u = (g.at - this.time) / 0.28, up = (this.time - g.at - 0.12) / 0.5
    if (u > 1 || up > 1.2) return
    const high = u > 0 ? u : Math.max(0, up) ** 2, k = 1 + high * 0.9, flap = u > 0 ? 0.75 : Math.sin(this.time * 26) * 0.8
    ctx.save()
    ctx.translate(g.x + (u > 0 ? -90 * u : high * 150), -g.y - 26 - high * 300)
    ctx.scale(k, k)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(s * 6, -4)
      ctx.quadraticCurveTo(s * 24, -20 - flap * 16, s * 46, -8 - flap * 26)
      ctx.quadraticCurveTo(s * 26, 2 - flap * 6, s * 6, 7)
      ctx.closePath()
      ctx.fillStyle = '#C9D3E6'
      ctx.fill()
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.ellipse(0, 0, 11, 17, 0, 0, Math.PI * 2)
    ctx.fillStyle = C.white
    ctx.fill()
    ctx.stroke()
    disc(ctx, 0, 14, 9.5, C.white, 3.5, false)
    for (const s of [-1, 1]) disc(ctx, s * 4, 13, 1.8, C.ink, 0, false)
    ctx.beginPath()
    ctx.moveTo(-4, 18)
    ctx.lineTo(4, 18)
    ctx.lineTo(0, 30)
    ctx.closePath()
    ctx.fillStyle = '#FF9F45'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], col = me.out ? '#8A8FA3' : PLAYER_COLOR[pl]
      for (const q of me.tracks) { ctx.globalAlpha = 0.35 * (1 - (this.time - q.t) / 2.5); for (const e of [-1, 1]) for (const d of [-4, 4]) disc(ctx, q.x + e * 22, -q.y + 10 + d, 2, '#9A7434', 0, false) }
      ctx.globalAlpha = 1
      for (const g of me.gulls) {
        if (this.time > g.at + 0.2) continue
        const k = Math.min(1, (this.time - g.from) / (g.at - g.from)), w = REACH * (0.35 + 0.65 * k), flap = Math.sin(this.time * 14) * 0.25 * (1 - k)
        circle(ctx, g.x, -g.y, REACH)
        ctx.lineWidth = 4
        ctx.strokeStyle = g.hit ? '#FF5A6B' : `rgba(36,33,59,${0.25 + 0.5 * k})`
        ctx.stroke()
        ctx.fillStyle = g.hit ? '#FF7A6B' : `rgba(36,33,59,${0.25 + 0.35 * k})`
        ctx.beginPath()
        ctx.moveTo(g.x - w, -g.y - w * flap)
        ctx.quadraticCurveTo(g.x - w * 0.45, -g.y - w * 0.62, g.x, -g.y - w * 0.25)
        ctx.quadraticCurveTo(g.x + w * 0.45, -g.y - w * 0.62, g.x + w, -g.y - w * flap)
        ctx.quadraticCurveTo(g.x + w * 0.4, -g.y, g.x + w * 0.16, -g.y + w * 0.3)
        ctx.lineTo(g.x, -g.y + w * 0.75)
        ctx.lineTo(g.x - w * 0.16, -g.y + w * 0.3)
        ctx.quadraticCurveTo(g.x - w * 0.4, -g.y, g.x - w, -g.y - w * flap)
        ctx.fill()
      }
      // A caught crab goes along with its gull.
      const taken = me.gulls.find(g => g.got), lift = taken ? Math.max(0, (this.time - taken.at - 0.12) / 0.5) ** 2 * 300 : 0
      const x = me.x + (taken ? lift * 0.5 : 0), y = -me.y - lift, go = me.to && Math.hypot(me.to.x - me.x, me.to.y - me.y) > 3 ? 1 : 0.15
      for (const e of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const s = Math.sin(this.time * 26 + i * 2 + e) * 4 * go
          seg(ctx, x + e * 14, y + i * 6 - 2, x + e * 28, y + i * 9 - 1 + s, C.ink, 5)
        }
        const snap = Math.sin(this.time * 7) * 0.25
        seg(ctx, x + e * 14, y - 8, x + e * 25, y - 18, C.ink, 6)
        ctx.beginPath()
        ctx.moveTo(x + e * 27, y - 22)
        ctx.arc(x + e * 27, y - 22, 10, -Math.PI / 2 + 0.5 + snap, -Math.PI / 2 - 0.5 - snap + Math.PI * 2)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = col
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      const near = me.gulls.find(g => !g.hit && this.time > g.at - 0.4)
      blob(ctx, x, y, 20, col, { mood: me.out ? 'sad' : near ? 'wow' : 'happy', look: near ? { x: near.x, y: -near.y - 200 } : null })
      for (const g of me.gulls) this.bird(ctx, g)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, this.W / 2, -30, 17)
    })
  }
}
