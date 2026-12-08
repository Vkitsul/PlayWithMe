// Snap!: cards flip onto the pile one after another. When the new card is exactly the same as the one before (same
// critter, same number), tap your half first to win the pile. A snap at the wrong moment costs a point and freezes
// you for a moment. The flips get quicker. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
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

  card(ctx, pl, lx, card, fresh) {
    const p = this.sp(lx, this.H - 74, pl), w = 78, h = 104, k = fresh ? Math.min(1, (this.time - this.flippedAt) / 0.12) : 1
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl))
    ctx.scale(k, 1)
    box(ctx, -w / 2, -h / 2 + 4, w, h, C.ink, { r: 12 })
    box(ctx, -w / 2, -h / 2, w, h, card ? C.cream : 'rgba(255,255,255,0.25)', { stroke: C.ink, line: 3, r: 12 })
    if (card) {
      ctx.translate(0, 4)
      critter(ctx, card.kind, card.n, 24)
    }
    ctx.restore()
  }

  draw(ctx) {
    const t = this.time
    for (const pl of PLAYERS) {
      this.card(ctx, pl, this.W / 2 - 48, this.prev, false)
      this.card(ctx, pl, this.W / 2 + 48, this.top, true)
      const frozen = t - this.frozen[pl] < FREEZE
      const p = this.sp(this.W / 2, 150, pl)
      label(ctx, frozen ? 'Frozen!' : 'Tap to snap', p.x, p.y, 24, { angle: this.angle(pl), fill: frozen ? '#FF7A85' : C.white, alpha: frozen ? 1 : 0.8 })
    }
    this.drawScore(ctx, this.score, 60, 24, this.W / 2)
  }
}
