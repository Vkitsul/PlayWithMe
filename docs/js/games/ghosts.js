// Ghost Light: your half of the house is dark and your finger is the flashlight. Keep the light on a ghost to catch it;
// a black cat knocks the lamp over. The same ghosts for both. First to 12.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, label, seg } from '../draw.js'

const WIN = 12, BEAM = 62, CATCH = 0.5, SCARE = 0.4, OFF = 1.5, GHOSTS = 3, CATS = 2

export class GhostLight extends Scene {
  get hint() { return 'Your finger is the light · hold it on the ghosts, not on the cats' }

  build() {
    this.score = [0, 0]
    this.deck = []
    this.p = PLAYERS.map(() => ({ id: null, x: this.W / 2, y: this.H / 2, on: 0, off: -9, next: 0, things: [] }))
    for (const p of this.p) for (let i = 0; i < GHOSTS + CATS; i++) this.spawn(p, i < GHOSTS ? 'ghost' : 'cat')
    this.running = false
  }

  begin() { this.running = true }

  /** The n-th hiding place, the same for both players. */
  spec(n) {
    while (this.deck.length <= n) {
      const r = Math.random
      this.deck.push({ ax: 0.35 + r() * 0.5, ay: 0.4 + r() * 0.55, px: r() * 6.3, py: r() * 6.3, cx: 0.3 + r() * 0.4, cy: 0.25 + r() * 0.5 })
    }
    return this.deck[n]
  }

  spawn(p, kind) { p.things.push({ kind, ...this.spec(p.next++), t0: this.time, lit: 0, x: this.W / 2, y: this.H * 0.8 }) }

  drawStatic(ctx) { this.ground(ctx, 'haunted') }

  ghost(ctx, g, t, r) {
    const s = g.lit / CATCH, shake = g.lit > 0 ? Math.sin(t * 45) * 3 * s : 0
    ctx.save()
    ctx.translate(shake, Math.sin(t * 3 + g.px) * 4)
    ctx.scale(1 - s * 0.25, 1 + s * 0.15)
    ctx.beginPath()
    ctx.moveTo(-r, r * 0.9)
    ctx.bezierCurveTo(-r * 1.15, -r * 1.5, r * 1.15, -r * 1.5, r, r * 0.9)
    for (let i = 0; i < 4; i++) {
      const x = r - (i * r) / 2
      ctx.quadraticCurveTo(x - r * 0.12, r * (1.25 + Math.sin(t * 5 + i) * 0.12), x - r / 4, r * 0.9)
      ctx.quadraticCurveTo(x - r * 0.38, r * 0.62, x - r / 2, r * 0.9)
    }
    ctx.closePath()
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const k of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(k * r * 0.34, -r * 0.18, r * 0.15, r * (0.2 + s * 0.1), 0, 0, Math.PI * 2)
      ctx.fillStyle = C.ink
      ctx.fill()
      circle(ctx, k * r * 0.34 - r * 0.04, -r * 0.26, r * 0.055)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(k * r * 0.62, r * 0.12, r * 0.14, r * 0.08, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#FFB3C7'
      ctx.fill()
    }
    ctx.beginPath()
    ctx.ellipse(0, r * 0.2, r * (0.1 + s * 0.08), r * (0.08 + s * 0.14), 0, 0, Math.PI * 2)
    ctx.fillStyle = C.ink
    ctx.fill()
    ctx.restore()
  }

  cat(ctx, g, t, r) {
    const s = g.lit / SCARE
    ctx.save()
    ctx.translate(0, -s * 5)
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#8B7BC9'
    ctx.fillStyle = '#2B2745'
    ctx.beginPath()
    ctx.moveTo(r * 0.7, r * 0.5)
    ctx.quadraticCurveTo(r * 1.7, r * 0.4, r * (1.35 + Math.sin(t * 4) * 0.2), -r * 0.7)
    ctx.lineWidth = 11
    ctx.stroke()
    ctx.lineWidth = 6
    ctx.strokeStyle = '#2B2745'
    ctx.stroke()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#8B7BC9'
    ctx.beginPath()
    ctx.ellipse(0, r * 0.45, r * 0.95, r * 0.6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-r * 0.75, -r * 0.2)
    ctx.lineTo(-r * 0.7, -r * 1.05)
    ctx.lineTo(-r * 0.25, -r * 0.7)
    ctx.lineTo(r * 0.25, -r * 0.7)
    ctx.lineTo(r * 0.7, -r * 1.05)
    ctx.lineTo(r * 0.75, -r * 0.2)
    ctx.quadraticCurveTo(r * 0.7, r * 0.45, 0, r * 0.45)
    ctx.quadraticCurveTo(-r * 0.7, r * 0.45, -r * 0.75, -r * 0.2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    this.eyes(ctx, 'cat', r, 1)
    ctx.beginPath()
    ctx.moveTo(-r * 0.1, r * 0.1)
    ctx.lineTo(r * 0.1, r * 0.1)
    ctx.lineTo(0, r * 0.22)
    ctx.closePath()
    ctx.fillStyle = '#FF9EB8'
    ctx.fill()
    for (const k of [-1, 1]) for (const d of [0, 0.14]) seg(ctx, k * r * 0.25, r * (0.2 + d), k * r * 0.85, r * (0.12 + d * 1.6), 'rgba(255,255,255,0.6)', 1.6)
    ctx.restore()
  }

  /** Just the eyes, as seen in the dark. */
  eyes(ctx, kind, r, alpha) {
    ctx.save()
    ctx.globalAlpha *= alpha
    for (const k of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(k * r * 0.34, -r * 0.18, r * 0.17, r * (kind === 'cat' ? 0.2 : 0.24), 0, 0, Math.PI * 2)
      ctx.fillStyle = kind === 'cat' ? '#FFE14D' : '#CFEFFF'
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(k * r * 0.34, -r * 0.18, kind === 'cat' ? r * 0.05 : r * 0.09, r * 0.15, 0, 0, Math.PI * 2)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
    ctx.restore()
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], lamp = this.sp(p.x, p.y, pl), r = BEAM * p.on
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, pl ? 0 : this.midY, this.w, this.h / 2)
      ctx.clip()
      if (p.on > 0.05) {
        const glow = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, r * 1.25)
        glow.addColorStop(0, 'rgba(255,240,170,0.75)')
        glow.addColorStop(0.75, 'rgba(255,225,120,0.45)')
        glow.addColorStop(1, 'rgba(255,220,110,0)')
        ctx.fillStyle = glow
        ctx.fillRect(lamp.x - r * 1.3, lamp.y - r * 1.3, r * 2.6, r * 2.6)
      }
      const seen = g => g.gone || Math.hypot(g.x - p.x, g.y - p.y) < BEAM + 40
      for (const g of p.things) {
        if (!seen(g)) continue
        const q = this.sp(g.x, g.y, pl), k = g.gone ? (t - g.gone) / 0.6 : 0
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        if (g.gone) {
          ctx.globalAlpha = Math.max(0, 1 - k)
          ctx.translate(0, -k * 70)
          ctx.rotate(Math.sin(k * 12) * 0.3)
          ctx.scale(1 - k * 0.5, 1 + k * 0.4)
        }
        g.kind === 'cat' ? this.cat(ctx, g, t, 22) : this.ghost(ctx, g, t, 25)
        ctx.restore()
      }
      // The dark, with a soft hole where the light falls.
      for (const [grow, alpha] of [[1, 0.5], [1.1, 0.42], [1.2, 0.55]]) {
        ctx.beginPath()
        ctx.rect(-5, pl ? -5 : this.midY, this.w + 10, this.h / 2 + 5)
        if (p.on > 0.02) ctx.arc(lamp.x, lamp.y, Math.max(0.1, r * grow), 0, Math.PI * 2, true)
        ctx.fillStyle = `rgba(12,8,34,${alpha})`
        ctx.fill()
      }
      for (const g of p.things) {
        if (g.gone) continue
        // Eyes blink in the dark now and then.
        const blink = (t * 0.55 + g.px) % 1, a = blink < 0.4 && blink > 0.04 ? 0.9 : 0
        const far = Math.hypot(g.x - p.x, g.y - p.y) > r + 12
        if (!a || !far) continue
        const q = this.sp(g.x, g.y, pl)
        ctx.save()
        ctx.translate(q.x, q.y)
        ctx.rotate(this.angle(pl))
        this.eyes(ctx, g.kind, g.kind === 'cat' ? 22 : 25, a * Math.min(1, Math.sin(((blink - 0.04) / 0.36) * Math.PI) * 2))
        ctx.restore()
      }
      for (const g of p.things) if (g.lit > 0 && !g.gone) {
        const q = this.sp(g.x, g.y, pl)
        ctx.beginPath()
        ctx.arc(q.x, q.y, 38, -Math.PI / 2, -Math.PI / 2 + Math.min(1, g.lit / (g.kind === 'cat' ? SCARE : CATCH)) * Math.PI * 2)
        ctx.lineWidth = 7
        ctx.lineCap = 'round'
        ctx.strokeStyle = g.kind === 'cat' ? '#FF5A6B' : '#8CFFC1'
        ctx.stroke()
      }
      if (p.on > 0.05) {
        circle(ctx, lamp.x, lamp.y, r)
        ctx.lineWidth = 4
        ctx.strokeStyle = PLAYER_COLOR[pl]
        ctx.globalAlpha = 0.8
        ctx.stroke()
        ctx.globalAlpha = 1
      }
      if (t - p.off < OFF) {
        const c = this.sp(this.W / 2, this.H / 2 - 40, pl)
        label(ctx, 'Lights out!', c.x, c.y, 26, { angle: this.angle(pl), fill: '#FFC93D', alpha: 0.6 + 0.4 * Math.sin(t * 14) })
      }
      ctx.restore()
    }
    seg(ctx, 0, this.midY, this.w, this.midY, '#8B7BC9', 5)
    this.drawScore(ctx, this.score, this.H - 28, 22, 42)
  }

  touchDown(id, x, y, pl) {
    const p = this.p[pl]
    if (p.id !== null) return
    p.id = id
    Object.assign(p, this.aim(x, y, pl))
    sfx('tick')
  }

  touchMove(id, x, y, pl) { if (this.p[pl].id === id) Object.assign(this.p[pl], this.aim(x, y, pl)) }
  touchUp(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].id = null }

  /** The light shines a little ahead of the finger, so that the hand does not cover it. */
  aim(x, y, pl) {
    const l = this.lp(x, y, pl)
    return { x: Math.max(0, Math.min(this.W, l.x)), y: Math.max(0, Math.min(this.H - 8, l.y + 34)) }
  }

  tick(dt) {
    const t = this.time
    for (const pl of PLAYERS) {
      const p = this.p[pl], out = t - p.off < OFF
      p.on += ((p.id !== null && !out ? 1 : 0) - p.on) * Math.min(1, dt * 14)
      for (const g of p.things) {
        if (g.gone) continue
        const k = Math.min(1, (t - g.t0) / 0.8), slow = g.lit > 0 ? 0.35 : 1
        g.age = (g.age ?? 0) + dt * slow
        const x = this.W * (g.cx + 0.3 * Math.sin(g.age * g.ax + g.px)), y = this.H * (g.cy + 0.22 * Math.sin(g.age * g.ay + g.py)) + 16
        g.x = Math.max(28, Math.min(this.W - 28, x))
        g.y = Math.max(34, Math.min(this.H - 34, y))
        const lit = this.running && !this.over && k >= 1 && p.on > 0.7 && Math.hypot(g.x - p.x, g.y - p.y) < BEAM - 6
        g.lit = lit ? g.lit + dt : Math.max(0, g.lit - dt * 2)
        if (g.kind === 'ghost' && g.lit > CATCH) this.catch(pl, g)
        else if (g.kind === 'cat' && g.lit > SCARE) this.scared(pl, g)
      }
      const before = p.things.length
      p.things = p.things.filter(g => !g.gone || t - g.gone < 0.6)
      if (p.things.length < before) while (p.things.filter(g => !g.gone).length < GHOSTS + CATS) this.spawn(p, p.things.filter(g => !g.gone && g.kind === 'ghost').length < GHOSTS ? 'ghost' : 'cat')
    }
    const s = this.score
    if (this.running && (s[0] >= WIN || s[1] >= WIN)) this.finish(s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1)
  }

  catch(pl, g) {
    const q = this.sp(g.x, g.y, pl)
    g.gone = this.time
    this.score[pl]++
    this.confetti(q.x, q.y, [PLAYER_COLOR[pl], '#FFFFFF', '#8CFFC1'], 16)
    this.pop('Boo!', { players: [pl], at: { x: g.x, y: Math.min(this.H - 30, g.y + 44) }, size: 28, color: C.yellow, hold: 0.1 })
    buzz(18)
  }

  scared(pl, g) {
    g.gone = this.time
    this.p[pl].off = this.time
    this.pop('Meow!', { players: [pl], size: 40, color: '#FFE14D', hold: 0.3 })
    this.shake(5)
    sfx('big')
    buzz(35)
  }
}
