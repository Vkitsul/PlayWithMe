// Pillow Fight: tap Swing to wind up and bonk them; tap Block to hold your pillow up for a moment. A swing that lands
// on a block leaves you dizzy for a while. You can see their wind-up coming, and they can see yours. First to five
// bonks wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, label, seg } from '../draw.js'

export const GOAL = 5, WINDUP = 0.55, GUARD = 0.45, REST = 0.5, DIZZY = 1.4, AFTER = 0.4

/** What a swing landing at time t does against a block raised at `up` (or never): 'bonk' or 'blocked'. */
export const land = (t, up) => (up !== null && t >= up && t <= up + GUARD ? 'blocked' : 'bonk')

export class PillowFight extends Scene {
  get hint() { return 'Swing to bonk them, Block to stop their swing · watch their wind-up · first to five' }

  build() { this.p = PLAYERS.map(() => ({ score: 0, swing: null, up: null, busy: 0, dizzy: 0 })); this.fluff = [] }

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

  tick(dt) {
    // Feathers see-saw down to the floor.
    for (const q of this.fluff) { q.vx *= 1 - 3 * dt; q.vy += (26 - q.vy) * 3 * dt; q.x += (q.vx + Math.cos((this.time - q.t) * 4 + q.a) * 32) * dt; q.y += q.vy * dt }
    this.fluff = this.fluff.filter(q => this.time - q.t < 2.4)
    for (const pl of PLAYERS) {
      const me = this.p[pl], them = this.p[1 - pl]
      if (me.swing === null || this.time - me.swing < WINDUP) continue
      me.swing = null
      me.landed = this.time
      if (land(this.time, them.up) === 'blocked') {
        me.busy = me.dizzy = this.time + DIZZY
        sfx('thud')
        this.pop('Blocked!', { players: PLAYERS, size: 28, color: PLAYER_COLOR[1 - pl], hold: 0.3 })
        continue
      }
      me.busy = this.time + AFTER
      me.score++
      them.hurt = this.time
      this.shake(4)
      for (const view of PLAYERS) for (let k = 0; k < 14; k++) this.fluff.push({ view, x: (Math.random() - 0.5) * 50, y: -(view === pl ? 330 : 190), vx: (Math.random() - 0.5) * 420, vy: (Math.random() - 0.7) * 300, a: Math.random() * 6, t: this.time })
      sfx('boom')
      buzz(30)
      this.pop('Bonk!', { players: PLAYERS, size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
      if (me.score >= GOAL) return this.finish(pl)
    }
  }

  /** A pillow at the origin, plump, with pinched corners. */
  pillow(ctx, r, col) {
    const w = r * 0.95, h = r * 0.6
    ctx.beginPath()
    ctx.moveTo(-w, -h)
    ctx.quadraticCurveTo(0, -h * 0.72, w, -h)
    ctx.quadraticCurveTo(w * 0.86, 0, w, h)
    ctx.quadraticCurveTo(0, h * 0.72, -w, h)
    ctx.quadraticCurveTo(-w * 0.86, 0, -w, -h)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.fillStyle = col
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const s of [-0.45, 0, 0.45]) seg(ctx, s * w, -h * 0.6, s * w, h * 0.6, 'rgba(79,140,220,0.35)', 4)
  }

  /** A blob with its pillow: swung back while winding up, brought round when it lands, held in front while blocking. */
  fighter(ctx, pl, view, ly, r) {
    const me = this.p[pl], t = this.time, guarding = me.up !== null && t - me.up <= GUARD, f = me.swing !== null ? Math.min(1, (t - me.swing) / WINDUP) : 0
    const hurt = t - (me.hurt ?? -9), landed = t - (me.landed ?? -9), knock = Math.exp(-hurt * 5), dizzy = me.dizzy > t
    this.facing(ctx, this.W / 2, ly, view, () => {
      // Whoever is seen from the other side stands turned round; ahead is always up from here on.
      if (pl !== view) ctx.rotate(Math.PI)
      ctx.beginPath()
      ctx.ellipse(0, r * 0.35, r * 1.15, r * 0.95, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(20,10,60,0.22)'
      ctx.fill()
      ctx.translate(Math.sin(hurt * 24) * 8 * knock + (dizzy ? Math.sin(t * 7) * 5 : 0), 30 * knock * Math.min(1, hurt * 12) + f * 6 - 16 * Math.exp(-landed * 7))
      ctx.save()
      ctx.scale(1 + knock * 0.28, 1 - knock * 0.24)
      blob(ctx, 0, 0, r, PLAYER_COLOR[pl], { mood: dizzy || hurt < 0.6 ? 'sad' : f || guarding ? 'wow' : 'happy' })
      ctx.restore()
      // From beside it, back over the shoulder, then right round to the front.
      const q = guarding ? 0 : f ? 1.25 + f * 1.25 : landed < 0.4 ? Math.max(-0.35, 2.5 - landed * 24) : 1.25, far = r * (guarding ? 1.2 : 1.45), x = Math.sin(q) * far, y = -Math.cos(q) * far
      for (const [w, col] of [[11, C.ink], [6, PLAYER_COLOR[pl]]]) seg(ctx, Math.sin(q) * r * 0.8, -Math.cos(q) * r * 0.8, x * 0.9, y * 0.9, col, w)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(guarding ? 0 : q + Math.PI / 2 + (f ? Math.sin(t * 40) * 0.05 * f : 0))
      this.pillow(ctx, r * (guarding ? 1.1 : 0.95), f ? '#FFE48A' : '#FFFDF7')
      ctx.restore()
      if (dizzy) for (let k = 0; k < 3; k++) { const v = t * 5 + k * 2.1; label(ctx, '★', Math.cos(v) * r * 0.95, -r * 0.85 + Math.sin(v) * r * 0.3, 17, { fill: C.yellow }) }
    })
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const a = this.angle(pl), me = this.p[pl]
      // They stand on a big bed.
      this.facing(ctx, this.W / 2, 0, pl, () => {
        box(ctx, -142, -this.H - 30, 284, this.H - 86, '#8A5A34', { stroke: C.ink, line: 5, r: 14 })
        box(ctx, -130, -this.H - 30, 260, this.H - 98, '#CDE6FF', { stroke: C.ink, line: 3.5, r: 12 })
        for (let x = -108; x < 130; x += 36) seg(ctx, x, -this.H, x, -136, 'rgba(79,140,220,0.22)', 9)
      })
      this.fighter(ctx, 1 - pl, pl, 330, 30)
      this.fighter(ctx, pl, pl, 190, 38)
      this.facing(ctx, this.W / 2, 0, pl, () => { for (const q of this.fluff) if (q.view === pl) {
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(Math.sin((this.time - q.t) * 4 + q.a) * 0.8 + 0.6)
        ctx.globalAlpha = Math.min(1, (2.4 - this.time + q.t) * 2)
        ctx.beginPath()
        ctx.ellipse(0, 0, 9, 3.6, 0, 0, Math.PI * 2)
        ctx.fillStyle = C.white
        ctx.fill()
        ctx.lineWidth = 1.8
        ctx.strokeStyle = C.ink
        ctx.stroke()
        seg(ctx, -10, 0, 6, 0, 'rgba(36,33,59,0.4)', 1.4)
        ctx.restore()
      } })
      const ready = this.time >= me.busy && me.swing === null
      this.button(ctx, 'Block', { x: this.W / 2 - 95, y: 70 }, pl, ready ? '#BFE6FF' : '#D9D9E3', 150)
      this.button(ctx, 'Swing', { x: this.W / 2 + 95, y: 70 }, pl, ready ? '#FFC93D' : '#D9D9E3', 150)
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Bonks ${me.score} – ${this.p[1 - pl].score} · first to ${GOAL}`, t.x, t.y, 15, { angle: a })
    }
  }
}
