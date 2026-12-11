// Liar's Dice (rules in rules/liarsdice.js): bid on both cups together, or call the last bid a lie. Your own dice
// show only while you hold your cup, so keep the other player's eyes off your half.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import * as rules from '../rules/liarsdice.js'

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }

export class LiarsDice extends Scene {
  get countdown() { return false }
  get hint() { return 'Hold your cup to peek · bid how many of a face are under both cups (ones are wild) · or call the last bid a lie' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.peek = [null, null]
    this.pick = [{ qty: 1, face: 2 }, { qty: 1, face: 2 }]
    this.show = null
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  die(ctx, x, y, s, v, a, fill = C.white) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    box(ctx, -s / 2, -s / 2, s, s, fill, { stroke: C.ink, line: 2.5, r: s * 0.2 })
    for (const [px, py] of PIPS[v]) disc(ctx, px * s * 0.26, py * s * 0.26, s * 0.09, v === 1 ? '#E0364F' : C.ink, 0, false)
    ctx.restore()
  }

  /** The smallest bid above the current one, as a starting point for the pickers. */
  least() {
    const b = this.s.bid
    return !b ? { qty: 1, face: 2 } : b.face < 6 ? { qty: b.qty, face: b.face + 1 } : { qty: b.qty + 1, face: 2 }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.show) return
    const l = this.lp(x, y, pl)
    if (Math.hypot(l.x - this.W / 2, l.y - 260) < 70) {
      this.peek[pl] = id
      return
    }
    if (pl !== this.s.turn) return
    const pk = this.pick[pl], total = this.s.hands[0].length + this.s.hands[1].length
    const near = (bx, by, w = 30, h = 22) => Math.abs(l.x - bx) < w && Math.abs(l.y - by) < h
    if (near(60, 160)) pk.qty = Math.max(1, pk.qty - 1)
    else if (near(150, 160)) pk.qty = Math.min(total, pk.qty + 1)
    else if (l.y > 186 && l.y < 222 && l.x > this.W / 2 - 4) pk.face = Math.max(2, Math.min(6, 2 + Math.round((l.x - (this.W / 2 + 10)) / 34)))
    else if (near(this.W / 2 - 80, 110, 70)) return this.bid(pl)
    else if (near(this.W / 2 + 80, 110, 70) && this.s.bid) return this.call()
    else return
    sfx('tick')
  }

  touchUp(id, x, y, pl) { if (this.peek[pl] === id) this.peek[pl] = null }

  bid(pl) {
    const pk = this.pick[pl]
    if (!rules.higher(pk, this.s.bid)) {
      this.pop('Bid higher!', { players: [pl], size: 30, color: C.red, hold: 0.3 })
      return buzz(20)
    }
    this.s = rules.play(this.s, { qty: pk.qty, face: pk.face })
    this.turn = this.s.turn
    this.pick[this.turn] = this.least()
    sfx('tap')
    buzz(8)
  }

  call() {
    sfx('drum0')
    this.s = rules.play(this.s, { call: true })
    const last = this.s.last
    this.show = { ...last, until: this.time + 3 }
    this.turn = -1
    this.pop(last.have >= last.bid.qty ? `${last.have} there: the bid stands` : `Only ${last.have}: a lie!`, { players: [0, 1], size: 28, color: C.yellow, hold: 1.2 })
    this.after(3, () => {
      this.show = null
      const w = rules.winner(this.s)
      if (w !== null) {
        this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[w], C.white, C.yellow], 34)
        return this.finish(w)
      }
      this.turn = this.s.turn
      this.pick[this.turn] = this.least()
    })
  }

  draw(ctx) {
    const s = this.s, sh = this.show
    for (const pl of PLAYERS) {
      const a = this.angle(pl), hand = sh ? sh.hands[pl] : s.hands[pl], open = sh || this.peek[pl] !== null
      // The cup, or the dice under it while held or shown.
      const c = this.sp(this.W / 2, 260, pl)
      if (open) hand.forEach((v, k) => {
        const p = this.sp(this.W / 2 + (k - (hand.length - 1) / 2) * 44, 260, pl)
        const counts = sh && (v === sh.bid.face || v === 1)
        this.die(ctx, p.x, p.y, 36, v, a, counts ? '#FFE28A' : C.white)
      })
      else {
        disc(ctx, c.x, c.y, 54, PLAYER_COLOR[pl], 4)
        label(ctx, `${hand.length} dice · hold to peek`, c.x, c.y, 14, { angle: a })
      }
      const bidText = s.bid ? `Bid: ${s.bid.qty} × ${s.bid.face}${s.by === pl ? ' (yours)' : ''}` : 'No bid yet'
      const t = this.sp(this.W / 2, 330, pl)
      if (!sh) label(ctx, bidText, t.x, t.y, 20, { angle: a })
      if (sh || this.over || s.turn !== pl) continue
      // Pickers: quantity with minus and plus, then the face; then Bid and Liar.
      const pk = this.pick[pl]
      for (const [lx, txt] of [[60, '−'], [150, '+']]) {
        const p = this.sp(lx, 160, pl)
        disc(ctx, p.x, p.y, 20, C.white, 3)
        label(ctx, txt, p.x, p.y, 22, { angle: a, fill: C.ink, outline: null })
      }
      const q = this.sp(105, 160, pl)
      label(ctx, String(pk.qty), q.x, q.y, 28, { angle: a })
      for (let f = 2; f <= 6; f++) {
        const p = this.sp(this.W / 2 + 10 + (f - 2) * 34, 204, pl)
        this.die(ctx, p.x, p.y, f === pk.face ? 32 : 26, f, a, f === pk.face ? '#FFE28A' : C.white)
      }
      this.button(ctx, `Bid ${pk.qty} × ${pk.face}`, { x: this.W / 2 - 80, y: 110 }, pl, rules.higher(pk, s.bid) ? '#9BD37E' : '#CFCFCF', 140)
      if (s.bid) this.button(ctx, 'Liar!', { x: this.W / 2 + 80, y: 110 }, pl, '#FF8A8A', 140)
    }
    const turn = this.over || sh ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, 'Bid or call')
  }
}
