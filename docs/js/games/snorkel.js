// Snorkel: hold to dive, let go to float back up. Shells lie at four depths, deeper ones worth more; you pick up each
// one as you pass it and bank them when you surface. Your breath runs out under water and comes back at the top; run
// out and you drop what you carry. Most points in 45 seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

export const TIME = 45, DOWN = 80, UP = 120, BREATH = 7, REFILL = 2.5, OUT = 1.5
/** Depth (px below the surface) and points of the shell at each level. */
export const SHELLS = [[70, 1], [150, 2], [230, 3], [300, 5]]

/** Underwater time for a dive to `depth` and back: the breath check a player makes in their head. */
export const dive = depth => depth / DOWN + depth / UP

const SURFACE = 375

export class Snorkel extends Scene {
  get hint() { return 'Hold to dive, let go to come up · deeper shells score more · don’t run out of breath' }

  build() {
    this.end = Infinity
    this.p = PLAYERS.map(() => ({ score: 0, depth: 0, id: null, air: BREATH, carry: [], out: 0, v: 0, foam: [] }))
  }

  begin() { this.end = this.time + TIME }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null) return
    me.id = id
  }

  touchUp(id, x, y, pl) {
    if (this.p[pl].id === id) this.p[pl].id = null
  }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.foam = me.foam.filter(q => this.time - q.t < 1.5)
      if (this.time < me.out) { me.v = 0; continue }
      const diving = me.id !== null
      // Water is thick: it takes a moment to get going and to turn round.
      me.v += ((diving ? DOWN : -UP) - me.v) * Math.min(1, dt * 7)
      if (me.depth > 0 && this.time - (me.foam.at(-1)?.t ?? -9) > 0.22) me.foam.push({ x: 10 + Math.random() * 8, y: me.depth - 14, r: 2 + Math.random() * 3, t: this.time })
      me.depth = Math.max(0, Math.min(SHELLS[3][0] + 20, me.depth + me.v * dt))
      if (!me.depth && me.v < 0) me.v = 0
      if (me.depth > 0) me.air -= dt
      else {
        me.air = Math.min(BREATH, me.air + REFILL * dt)
        if (me.carry.length) {
          const got = me.carry.reduce((s, k) => s + SHELLS[k][1], 0)
          me.score += got
          me.carry = []
          sfx('cheer')
          this.pop(`+${got}`, { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.3 })
        }
      }
      SHELLS.forEach(([d], k) => {
        if (me.depth >= d && !me.carry.includes(k)) {
          me.carry.push(k)
          sfx('note' + k)
        }
      })
      if (me.air <= 0) {
        Object.assign(me, { depth: 0, carry: [], air: 0, out: this.time + OUT, id: null })
        sfx('splat')
        buzz(30)
        this.pop('Out of breath!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.4 })
      }
    }
    if (this.time >= this.end && !this.over) {
      const [a, b] = this.p.map(p => p.score)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  /** A shell to pick up: a cockle, a snail, a starfish and a pearl, the deeper the finer. */
  shell(ctx, k, r) {
    const col = ['#FFD6E0', '#FFC93D', '#FF8F3A', '#A86BF0'][k]
    ctx.lineJoin = 'round'
    if (k === 2) {
      ctx.beginPath()
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.55 : r * 1.25; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
      ctx.closePath()
      ctx.lineWidth = 8
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = ctx.fillStyle = col
      ctx.fill()
      ctx.stroke()
      for (const s of [-1, 1]) disc(ctx, s * 3.5, -1, 1.7, C.ink, 0, false)
      return
    }
    ctx.beginPath()
    ctx.arc(0, 0, r, Math.PI, 0)
    ctx.quadraticCurveTo(r * 0.8, r * 0.9, 0, r)
    ctx.quadraticCurveTo(-r * 0.8, r * 0.9, -r, 0)
    ctx.closePath()
    ctx.fillStyle = col
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const v of [-0.6, 0, 0.6]) seg(ctx, 0, r * 0.7, v * r, -r * 0.62, 'rgba(36,33,59,0.3)', 2)
    if (k === 3) disc(ctx, 0, -1, r * 0.42, C.white, 2.5, false)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), x = this.W / 2, t = this.time, swim = me.v ?? 0
      this.facing(ctx, x, SURFACE, pl, () => {
        const deep = SURFACE - 46
        // Sky, then water that gets darker, with light falling in from above.
        ctx.fillStyle = '#CDEFFF'
        ctx.fillRect(-300, -120, 600, 125)
        const g = ctx.createLinearGradient(0, 0, 0, deep)
        g.addColorStop(0, '#5FD0F0')
        g.addColorStop(1, '#1F5FA8')
        ctx.beginPath()
        ctx.moveTo(-300, deep + 90)
        for (let u = -300; u <= 300; u += 10) ctx.lineTo(u, Math.sin(u * 0.05 + t * 2) * 3)
        ctx.lineTo(300, deep + 90)
        ctx.fillStyle = g
        ctx.fill()
        for (let u = -300; u < 300; u += 10) seg(ctx, u, Math.sin(u * 0.05 + t * 2) * 3, u + 10, Math.sin((u + 10) * 0.05 + t * 2) * 3, C.white, 4)
        for (const [q, w] of [[-120, 34], [-20, 22], [85, 40]]) {
          const o = Math.sin(t * 0.5 + q) * 10
          ctx.beginPath()
          for (const [px, py] of [[q, 6], [q + w, 6], [q + w * 2 - 60 + o, deep], [q - 80 + o, deep]]) ctx.lineTo(px, py)
          ctx.fillStyle = 'rgba(255,255,255,0.08)'
          ctx.fill()
        }
        // Sand and swaying weed at the bottom.
        ctx.beginPath()
        ctx.ellipse(0, deep + 34, 330, 40, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#F2D58F'
        ctx.fill()
        for (const [q, h] of [[-150, 74], [-132, 50], [-88, 40], [150, 64], [166, 90]]) for (const [w, col] of [[11, C.ink], [6, '#3FAE6B']]) {
          ctx.beginPath()
          ctx.moveTo(q, deep + 6)
          ctx.bezierCurveTo(q - 10, deep - h * 0.3, q + 12, deep - h * 0.6, q + Math.sin(t * 1.4 + q) * 12, deep - h)
          ctx.lineWidth = w
          ctx.lineCap = 'round'
          ctx.strokeStyle = col
          ctx.stroke()
        }
        // Small fish that pass by.
        for (let k = 0; k < 4; k++) {
          const way = k % 2 ? 1 : -1, fx = way * (((t * (22 + k * 7) + k * 131) % 460) - 230), fy = 60 + k * 62 + Math.sin(t * 2 + k) * 5, col = ['#FFB84D', '#FF9EB8', '#9BE0A8', '#C9B2FF'][k]
          ctx.save()
          ctx.translate(fx, fy)
          ctx.scale(way, 1)
          ctx.beginPath()
          ctx.moveTo(-7, 0)
          ctx.lineTo(-16, -6 + Math.sin(t * 14 + k) * 2)
          ctx.lineTo(-16, 6 + Math.sin(t * 14 + k) * 2)
          ctx.closePath()
          ctx.fillStyle = col
          ctx.fill()
          ctx.lineWidth = 2.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
          ctx.beginPath()
          ctx.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          disc(ctx, 5, -1, 1.6, C.ink, 0, false)
          ctx.restore()
        }
        // The rope the shells hang on, and what each is worth.
        seg(ctx, 74, 0, 74, SHELLS[3][0] + 14, 'rgba(255,255,255,0.35)', 3)
        box(ctx, 58, -10, 32, 14, '#FF7A6B', { stroke: C.ink, line: 3, r: 7 })
        SHELLS.forEach(([d, pts], k) => {
          if (!me.carry.includes(k)) { ctx.save(); ctx.translate(74, d); ctx.rotate(Math.sin(t * 1.6 + k) * 0.12); this.shell(ctx, k, 11 + k * 1.5); ctx.restore() }
          label(ctx, `${pts}`, 112, d, 18)
        })
        for (const q of me.foam) { const u = t - q.t; ctx.globalAlpha = Math.max(0, 1 - u / 1.5); ctx.beginPath(); ctx.arc(q.x + Math.sin(u * 7 + q.r) * 4, Math.max(4, q.y - u * 85), q.r, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = C.white; ctx.stroke(); ctx.globalAlpha = 1 }
        // The diver turns the way it swims, flippers beating, the finds trailing in a net.
        const sad = this.time < me.out
        ctx.translate(0, me.depth + (me.depth ? 0 : Math.sin(t * 2) * 3))
        const lean = Math.max(-1, Math.min(1, swim / DOWN)) * 0.35, kick = Math.sin(t * 16) * (Math.abs(swim) > 20 ? 7 : 2)
        for (const s of [-1, 1]) {
          const back = swim > 20 ? -1 : 1
          seg(ctx, s * 8, back * 12, s * 11, back * (26 + s * kick * 0.4), C.ink, 9)
          seg(ctx, s * 8, back * 12, s * 11, back * (26 + s * kick * 0.4), PLAYER_COLOR[pl], 4.5)
          box(ctx, s * 11 - 7, back * (30 + s * kick * 0.4) - 7, 14, 14, '#FFD34D', { stroke: C.ink, line: 3, r: 5 })
        }
        me.carry.forEach((k, i) => { ctx.save(); ctx.translate(-26 - i * 13, Math.sin(t * 5 - i) * 3 - swim * 0.05 * (i + 1)); ctx.scale(0.62, 0.62); this.shell(ctx, k, 12); ctx.restore() })
        ctx.rotate(lean * 0.4)
        blob(ctx, 0, 0, 20, PLAYER_COLOR[pl], { mood: sad || (me.air < 2 && me.depth > 0) ? 'sad' : 'happy' })
        for (const [w, col] of [[7, C.ink], [3.5, '#FF9F45']]) { ctx.beginPath(); ctx.moveTo(14, 6); ctx.quadraticCurveTo(26, 2, 23, -26); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke() }
        ctx.beginPath()
        ctx.roundRect(-15, -11, 30, 16, 7)
        ctx.fillStyle = 'rgba(190,240,255,0.35)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
      })
      // The breath bar.
      const b = this.sp(40, 24, pl), w = 120, bx = pl === 0 ? b.x : b.x - w
      box(ctx, bx, b.y - 8, w, 16, '#FFFDF7', { stroke: C.ink, line: 3, r: 8 })
      if (me.air > 0) box(ctx, pl === 0 ? bx : bx + w - (w * me.air) / BREATH, b.y - 8, (w * me.air) / BREATH, 16, me.air < 2 ? C.red : '#5BC0EB', { r: 8 })
      const at = this.sp(this.W / 2 + 60, 24, pl), left = Math.max(0, Math.min(TIME, this.end - this.time))
      label(ctx, `${me.score} · them ${this.p[1 - pl].score} · ${Math.ceil(left)} s`, at.x, at.y, 16, { angle: a })
    }
  }
}
