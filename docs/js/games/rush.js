// Seven Rush (rules in rules/rush.js): no turns. Tap a card of yours that makes seven with a pile, or
// that is the same critter and higher. A seven also sends a card from your stack to your opponent.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { View3D, Pieces, card3, paintTexture } from '../three-kit.js'
import { critter, CRITTER_COLORS } from '../critters.js'
import * as rules from '../rules/rush.js'

const STUCK_AFTER = 1.1, PENALTY = 1

export class SevenRush extends Scene {
  get hint() { return 'Make 7 with a pile, or go higher with the same critter' }

  build() {
    this.s = rules.deal()
    this.cw = Math.min(80, (this.W - 48) / 4)
    this.ch = this.cw * 1.4
    this.handY = Math.min(this.H * 0.4, 86 + this.ch * 0.6)
    this.locked = [[0, 0, 0, 0], [0, 0, 0, 0]]
    this.stuckFor = 0
    this.live3 = false
    // Every card glides towards where it belongs, so dealing, playing and giving all animate by themselves.
    this.s.stacks.forEach((st, pl) => st.forEach(c => this.park(c, this.stackAt(pl), pl)))
    this.s.hands.forEach((h, pl) => h.forEach(c => this.park(c, this.stackAt(pl), pl)))
    this.s.spare.forEach(c => this.park(c, { x: this.w / 2, y: this.midY }, 0))
    this.s.piles.forEach((p, k) => p.forEach(c => this.park(c, this.pileAt(k), 0)))
  }

  begin() { this.live3 = true }

  park(card, p, pl) { Object.assign(card, { x: p.x, y: p.y, a: this.angle(pl), lift: 0, size: 0.6 }) }

  slotAt(pl, k) { return this.sp(this.W / 2 + (k - 1.5) * (this.cw + 9), this.handY, pl) }
  stackAt(pl) { return this.sp(this.W / 2, 40, pl) }
  pileAt(k) { return { x: this.field.x + this.W / 2 + (k ? 1 : -1) * (this.cw * 0.75 + 8), y: this.midY } }

  drawStatic(ctx) {
    ctx.fillStyle = '#FFB45C'
    ctx.fillRect(0, 0, this.w, this.h)
    // Sunbeams from the middle.
    for (let i = 0; i < 24; i += 2) {
      ctx.beginPath()
      ctx.moveTo(this.w / 2, this.midY)
      ctx.arc(this.w / 2, this.midY, this.h, (i * Math.PI) / 12, ((i + 1) * Math.PI) / 12)
      ctx.fillStyle = 'rgba(255,255,255,0.13)'
      ctx.fill()
    }
    box(ctx, this.field.x + 8, this.midY - this.ch * 0.72, this.W - 16, this.ch * 1.44, '#7A5BD0', { stroke: C.ink, line: 5, r: 30 })
    for (const k of [0, 1]) {
      const p = this.pileAt(k)
      box(ctx, p.x - this.cw * 0.56, p.y - this.ch * 0.56, this.cw * 1.12, this.ch * 1.12, 'rgba(36,33,59,0.25)', { r: 14 })
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      for (let k = 0; k < 4; k++) box(ctx, this.W / 2 + (k - 1.5) * (this.cw + 9) - this.cw / 2, this.handY - this.ch / 2, this.cw, this.ch, 'rgba(36,33,59,0.12)', { stroke: 'rgba(36,33,59,0.3)', line: 2.5, r: 12 })
    })
  }

  paintCard(c, key) {
    const w = this.cw, h = this.ch
    // Ink right up to the corners of the model.
    c.fillStyle = C.ink
    c.fillRect(0, 0, w, h)
    if (key === 'back') {
      box(c, 1.5, 1.5, w - 3, h - 3, '#2FA89A', { stroke: C.ink, line: 3, r: 10 })
      c.fillStyle = 'rgba(255,255,255,0.25)'
      for (let y = 12, i = 0; y < h; y += 14, i++) for (let x = 12 + (i % 2) * 7; x < w; x += 14) c.fillRect(x - 2, y - 2, 4, 4)
      return
    }
    const kind = +key[0], n = +key[1]
    box(c, 1.5, 1.5, w - 3, h - 3, '#FFF8EA', { stroke: C.ink, line: 3, r: 10 })
    box(c, 3, h * 0.72, w - 6, h * 0.28 - 3, CRITTER_COLORS[kind], { r: 8 })
    c.save()
    c.translate(w / 2, h * 0.46)
    critter(c, kind, n, w * 0.34)
    c.restore()
    if (key[2] === 'x') box(c, 1.5, 1.5, w - 3, h - 3, 'rgba(36,33,59,0.5)', { r: 10 })
  }

  draw(ctx) {
    this.v3 ??= new View3D(this, { floor: false })
    this.pool3 ??= new Pieces(this.v3, key => card3(this.cw, this.ch, paintTexture(this.cw, this.ch, c => this.paintCard(c, key))))
    const t = this.time
    this.pool3.begin()
    const put = (card, key, lift, wobble = 0) => { this.pool3.put(key, { x: card.x + wobble, y: card.y }, lift + card.lift, card.size).rotation.y = -card.a }
    const face = c => `${c.kind}${c.n}`
    for (const pl of PLAYERS) {
      const st = this.s.stacks[pl], k0 = Math.max(0, st.length - 4)
      for (let k = k0; k < st.length; k++) put(st[k], 'back', (k - k0) * 3)
      // Cards being given away slide in underneath, so show those still on their way too.
      for (let k = 0; k < k0; k++) if (Math.hypot(st[k].x - this.stackAt(pl).x, st[k].y - this.stackAt(pl).y) > 6) put(st[k], 'back', 24)
      this.s.hands[pl].forEach((c, k) => {
        if (!c) return
        const bad = this.locked[pl][k] - t
        put(c, face(c) + (bad > 0 ? 'x' : ''), 1, bad > PENALTY - 0.35 ? Math.sin(t * 60) * 5 : 0)
      })
    }
    for (const p of this.s.piles) p.slice(-4).forEach((c, k) => put(c, face(c), k * 3))
    this.v3.draw(ctx)
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2 + this.cw * 0.3 + 30, 40, pl), n = rules.left(this.s, pl)
      label(ctx, String(n), p.x, p.y, 32, { angle: this.angle(pl), fill: n < 6 ? C.yellow : PLAYER_COLOR[pl] })
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live3 || this.over) return
    const l = this.lp(x, y, pl)
    if (Math.abs(l.y - this.handY) > this.ch / 2 + 12) return
    const k = Math.floor((l.x - this.W / 2) / (this.cw + 9) + 2)
    const card = this.s.hands[pl][k]
    if (!card || this.locked[pl][k] > this.time) return
    const r = rules.play(this.s, pl, k)
    if (!r) {
      this.locked[pl][k] = this.time + PENALTY
      buzz(35)
      return
    }
    card.lift = 60
    card.a += (Math.random() - 0.5) * 0.4
    this.stuckFor = 0
    buzz(14)
    if (r.how === 'seven') {
      const p = this.pileAt(r.pile)
      this.confetti(p.x, p.y, [CRITTER_COLORS[card.kind], C.yellow, C.white], 14)
      this.pop(r.gift ? 'Seven! -2' : 'Seven!', { players: [pl], at: { x: this.W / 2, y: this.H * 0.62 }, size: 34, color: C.yellow, hold: 0.25 })
      if (r.gift) {
        r.gift.lift = 70
        this.pop('+1', { players: [other(pl)], at: { x: this.W * 0.5, y: 60 }, size: 34, color: C.red, hold: 0.3 })
        sfx('big')
      }
    }
    const won = rules.winner(this.s)
    if (won === null) return
    this.pop('Out of cards!', { players: [won], size: 40, color: C.yellow, hold: 1 })
    this.finish(won)
  }

  tick(dt) {
    const k = 1 - Math.exp(-13 * dt)
    const go = (c, p, a, size = 1) => {
      c.size += (size - c.size) * k
      c.x += (p.x - c.x) * k
      c.y += (p.y - c.y) * k
      c.lift -= c.lift * k
      if (a !== undefined) c.a += (a - c.a) * k
    }
    for (const pl of PLAYERS) {
      for (const c of this.s.stacks[pl]) go(c, this.stackAt(pl), this.angle(pl), 0.6)
      this.s.hands[pl].forEach((c, i) => c && go(c, this.slotAt(pl, i), this.angle(pl)))
    }
    this.s.piles.forEach((p, i) => p.forEach(c => go(c, this.pileAt(i))))
    if (!this.live3 || this.over) return
    this.stuckFor = rules.stuck(this.s) ? this.stuckFor + dt : 0
    if (this.stuckFor < STUCK_AFTER) return
    this.stuckFor = 0
    rules.reseed(this.s)
    for (const p of this.s.piles) Object.assign(p[p.length - 1], { x: this.w / 2, y: this.midY, lift: 50 })
    this.pop('New cards!', { size: 34, hold: 0.3 })
    sfx('pop')
  }
}
