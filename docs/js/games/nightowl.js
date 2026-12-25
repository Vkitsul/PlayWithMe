// Night Owl: an owl hides somewhere in the dark wood. Drag your torch about; when its light finds the owl you score
// and the owl flies off to hide again. Its eyes glint now and then, so watch for them. Both owls hide in the same
// places. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg, treetop } from '../draw.js'

export const GOAL = 7, BEAM = 70, FIND = 24, GLINT = 3

export const spots = (W, H, random = Math.random) => Array.from({ length: GOAL }, () => ({ x: 40 + random() * (W - 80), y: 80 + random() * (H - 130) }))

export class NightOwl extends Scene {
  get hint() { return 'Drag your torch to find the owl · watch for its eyes glinting · first to seven' }

  build() {
    this.spots = spots(this.W, this.H)
    this.p = PLAYERS.map(() => ({ got: 0, torch: null, id: null, since: 0 }))
  }

  drawStatic(ctx) {
    this.ground(ctx, 'forest')
    // The wood the torch lights up, the same from both ends.
    for (const pl of PLAYERS) for (let k = 0; k < 16; k++) { const p = this.sp(((k * 83) % 100) / 100 * this.W, 70 + ((k * 37) % 100) / 100 * (this.H - 90), pl); treetop(ctx, p.x, p.y, 17 + (k % 4) * 4) }
  }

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
      me.fled = { x: owl.x, y: owl.y, t: this.time }
      me.got++
      me.since = this.time
      sfx('note' + (me.got % 4))
      buzz(15)
      this.pop('Hoo!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (me.got >= GOAL) return this.finish(pl)
    }
  }

  /** An owl from the front, sitting (flap 0) or beating its wings. */
  owl(ctx, flap, look = { x: 0, y: 0 }) {
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.translate(s * 14, 0)
      ctx.rotate(s * (flap ? -1.2 + Math.sin(flap * 26) * 0.8 : 0.12))
      ctx.beginPath()
      ctx.ellipse(s * (flap ? 14 : 2), flap ? 0 : 5, flap ? 20 : 7, flap ? 9 : 15, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#7A5A3E'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.restore()
      ctx.beginPath()
      ctx.moveTo(s * 17, -8)
      ctx.lineTo(s * 16, -27)
      ctx.lineTo(s * 4, -17)
      ctx.closePath()
      ctx.fillStyle = '#9C7A5B'
      ctx.fill()
      ctx.lineJoin = 'round'
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.ellipse(0, 1, 18, 21, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#9C7A5B'
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, 9, 11, 11, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#E8CFA6'
    ctx.fill()
    for (const [x, y] of [[-5, 7], [2, 7], [-2, 12], [5, 12]]) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0.2, Math.PI - 0.2); ctx.lineWidth = 1.8; ctx.strokeStyle = '#A87F55'; ctx.stroke() }
    for (const s of [-1, 1]) { disc(ctx, s * 7.5, -6, 8.2, C.yellow, 3, false); disc(ctx, s * 7.5 + look.x * 2.5, -6 + look.y * 2.5, 4, C.ink, 0, false); disc(ctx, s * 7.5 - 1.5, -8, 1.5, C.white, 0, false) }
    ctx.beginPath()
    for (const [x, y] of [[-3.5, -1], [3.5, -1], [0, 5]]) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = '#FF9A3D'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = C.ink
    ctx.stroke()
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), owl = this.spots[me.got]
      // Darkness over your half, with a hole where the torch shines.
      ctx.save()
      ctx.beginPath()
      ctx.rect(-6, pl ? -6 : this.midY, this.w + 12, this.h - this.midY + 6)
      if (me.torch) {
        const t = this.sp(me.torch.x, me.torch.y, pl)
        ctx.moveTo(t.x + BEAM, t.y)
        ctx.arc(t.x, t.y, BEAM, 0, Math.PI * 2, true)
      }
      ctx.fillStyle = 'rgba(8,10,30,0.93)'
      ctx.fill('evenodd')
      if (me.torch) {
        // Warm light that fades toward the rim of the beam, and moths in it.
        const t = this.sp(me.torch.x, me.torch.y, pl), g = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, BEAM + 1)
        for (const [q, col] of [[0, 'rgba(255,240,170,0.4)'], [0.55, 'rgba(255,220,130,0.16)'], [0.8, 'rgba(20,18,40,0.3)'], [1, 'rgba(8,10,30,0.93)']]) g.addColorStop(q, col)
        ctx.beginPath()
        ctx.arc(t.x, t.y, BEAM + 1, 0, Math.PI * 2)
        ctx.fillStyle = g
        ctx.fill()
        for (let k = 0; k < 3; k++) { const q = this.time * (2 + k * 0.6) + k * 2, x = t.x + Math.cos(q) * (22 + k * 9), y = t.y + Math.sin(q * 1.4) * 24, w = 1.5 + 3.5 * Math.abs(Math.sin(this.time * 30 + k)); for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * w, y, w, 3.5, s * 0.4, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,248,215,0.85)'; ctx.fill() } }
      }
      ctx.restore()
      if (owl) {
        const o = this.sp(owl.x, owl.y, pl), lit = me.torch && Math.hypot(owl.x - me.torch.x, owl.y - me.torch.y) < BEAM + 18
        if (lit) this.facing(ctx, owl.x, owl.y, pl, () => {
          for (const [w, col] of [[13, C.ink], [7, '#6B4A33']]) seg(ctx, -34, 24, 34, 21, col, w)
          const dx = me.torch.x - owl.x, dy = owl.y - me.torch.y, d = Math.hypot(dx, dy) || 1
          this.owl(ctx, 0, { x: dx / d, y: dy / d })
        })
        else if ((this.time + me.got * 0.7) % GLINT < 0.18) {
          disc(ctx, o.x - 6, o.y, 3, C.yellow, 0, false)
          disc(ctx, o.x + 6, o.y, 3, C.yellow, 0, false)
        }
      }
      const e = me.fled ? this.time - me.fled.t : 9
      if (e < 1.1) this.facing(ctx, me.fled.x + (me.fled.x < this.W / 2 ? 1 : -1) * e * e * 130, me.fled.y + e * 160, pl, () => { ctx.globalAlpha = Math.min(1, (1.1 - e) * 3); this.owl(ctx, e + 0.05); ctx.globalAlpha = 1 })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Owls ${me.got} · them ${this.p[1 - pl].got} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
