// Snap!: cards flip onto the pile one after another. When the new card is exactly the same as the one before (same
// critter, same number), tap your half first to win the pile. A snap at the wrong moment costs a point and freezes
// you for a moment. The flips get quicker. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'
import { critter } from '../critters.js'

const GOAL = 5, FREEZE = 1, KINDS = 4, NUMBERS = 3

/** The next card: now and then a copy of the top one, otherwise a near miss or any card. */
export function nextCard(top, random = Math.random) {
  const roll = random()
  if (top && roll < 0.24) return { ...top }
  if (top && roll < 0.6) {
    // Same critter or same number, but not both: the cards that tempt a wrong snap.
    const card = random() < 0.5 ? { kind: top.kind, n: 1 + ((top.n + Math.floor(random() * (NUMBERS - 1))) % NUMBERS) } : { kind: (top.kind + 1 + Math.floor(random() * (KINDS - 1))) % KINDS, n: top.n }
    return card
  }
  return { kind: Math.floor(random() * KINDS), n: 1 + Math.floor(random() * NUMBERS) }
}

export const same = (a, b) => !!a && !!b && a.kind === b.kind && a.n === b.n

export class Snap extends Scene {
  get hint() { return 'Tap your half when the two cards match exactly' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.prev = null
    this.top = null
    this.flips = 0
    this.flipAt = 0
  }

  begin() { this.flipAt = this.time + 0.6 }

  get gap() { return Math.max(0.75, 1.25 - this.flips * 0.012) }

  tick() {
    if (this.time < this.flipAt) return
    this.prev = this.top
    this.top = nextCard(this.prev)
    this.flips++
    this.flippedAt = this.time
    this.flipAt = this.time + this.gap
    sfx('tick')
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.time - this.frozen[pl] < FREEZE || !this.top) return
    const at = { x: this.W / 2, y: this.H * 0.45 }
    if (same(this.top, this.prev)) {
      this.score[pl]++
      this.slap = { pl, card: this.top, t: this.time }
      this.shake(5)
      this.prev = null
      this.top = null
      this.flipAt = this.time + 1
      this.pop('Snap!', { players: [pl], size: 44, color: C.yellow, at, hold: 0.4 })
      this.pop('Too slow!', { players: [1 - pl], size: 34, color: '#FF7A85', at, hold: 0.4 })
      const p = this.sp(this.W / 2, this.H - 70, pl)
      this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 20)
      sfx('pop')
      buzz(20)
      if (this.score[pl] >= GOAL) this.finish(pl)
      return
    }
    this.score[pl] = Math.max(0, this.score[pl] - 1)
    this.frozen[pl] = this.time
    this.pop('Not a snap!', { players: [pl], size: 32, color: '#FF7A85', at, hold: 0.3 })
    sfx('splat')
    buzz(30)
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  /** A card on its way: the fresh one slides in from the pack and turns over, the other gives it room. */
  card(ctx, pl, lx, card, fresh) {
    const u = card ? Math.min(1, (this.time - this.flippedAt) / 0.22) : 1, e = 1 - (1 - u) ** 3, turn = fresh ? Math.cos((1 - e) * Math.PI) : 1, k = Math.max(0.04, Math.abs(turn)), back = turn < 0
    const p = this.sp(lx + (1 - e) * (fresh ? 80 : 96), this.H - 74, pl), w = 82, h = 110
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl) + (fresh ? (1 - e) * 0.2 : 0))
    ctx.scale(k * (1 + (fresh ? Math.sin(u * Math.PI) * 0.12 : 0)), 1 + (fresh ? Math.sin(u * Math.PI) * 0.12 : 0))
    if (card) box(ctx, -w / 2 + 3, -h / 2 + 7, w, h, 'rgba(36,20,10,0.35)', { r: 12 })
    box(ctx, -w / 2, -h / 2, w, h, card ? (back ? PLAYER_COLOR[pl] : C.cream) : 'rgba(255,255,255,0.18)', { stroke: card ? C.ink : 'rgba(36,33,59,0.35)', line: 3, r: 12 })
    if (card && back) for (let y = -3; y < 4; y++) for (let x = -2; x < 3; x++) box(ctx, x * 14 - 4, y * 14 - 4, 8, 8, 'rgba(255,255,255,0.4)', { r: 4 })
    if (card && !back) {
      box(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 'rgba(0,0,0,0)', { stroke: 'rgba(36,33,59,0.14)', line: 2, r: 8 })
      ctx.translate(0, 4)
      critter(ctx, card.kind, card.n, 24)
    }
    ctx.restore()
  }

  /** The winner's hand comes down flat on the two cards. */
  hand(ctx, pl, s) {
    const u = Math.min(1, s / 0.09), out = Math.max(0, (s - 0.6) / 0.35)
    this.facing(ctx, this.W / 2, this.H - 82 - out * 260, pl, () => {
      const z = 1.5 - u * 0.5
      ctx.globalAlpha = Math.max(0, 1 - out)
      if (u === 1 && s < 0.45) for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, r = 74 + s * 60; seg(ctx, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * (r + 16), Math.sin(a) * (r + 16), C.yellow, 6) }
      ctx.scale(z, z)
      for (const [w, col] of [[25, C.ink], [17, PLAYER_COLOR[this.slap.pl]]]) {
        for (const [x, y, q, r] of [[-20, 0, -31, -42], [-7, -4, -10, -54], [7, -4, 11, -52], [20, 0, 31, -38], [-20, 22, -47, 8]]) seg(ctx, x, y, q, r, col, w)
        const g = (w - 17) / 2
        box(ctx, -31 - g, -14 - g, 62 + g * 2, 58 + g * 2, col, { r: 22 })
        box(ctx, -19 - g, 34 - g, 38 + g * 2, 34 + g * 2, w > 20 ? C.ink : C.white, { r: 8 })
      }
      ctx.globalAlpha = 1
    })
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      this.card(ctx, pl, this.W / 2 - 48, this.prev, false)
      this.card(ctx, pl, this.W / 2 + 48, this.top, true)
      const s = this.slap ? t - this.slap.t : 9
      if (s < 0.95) {
        const was = this.flippedAt
        this.flippedAt = -9
        for (const x of [-48, 48]) this.card(ctx, pl, this.W / 2 + x, this.slap.card, false)
        this.flippedAt = was
        if (pl === this.slap.pl) this.hand(ctx, pl, s)
      }
      const frozen = t - this.frozen[pl] < FREEZE
      const p = this.sp(this.W / 2, 150, pl)
      label(ctx, frozen ? 'Frozen!' : 'Tap to snap', p.x, p.y, 24, { angle: this.angle(pl), fill: frozen ? '#FF7A85' : C.white, alpha: frozen ? 1 : 0.8 })
    }
    this.drawScore(ctx, this.score, 60, 24, this.W / 2)
  }
}
