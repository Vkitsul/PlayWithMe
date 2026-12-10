// Ship, Captain & Crew, the old dice game: up to three rolls of five dice. A 6 (the ship), then a 5 (the captain),
// then a 4 (the crew) are kept as they turn up; once you have all three, the other two dice are your cargo. Stop
// whenever you like after that. Higher cargo wins the round; first to three rounds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { pips } from '../dice3.js'

export const GOAL = 3, ROLLS = 3
const ROLL = 0.5, NEED = [6, 5, 4], ROLE = ['Ship', 'Captain', 'Crew']

/** Keeps the ship, captain and crew in order from fresh dice. `have` counts how many of them are already kept. */
export function keep(have, dice) {
  const free = [...dice], kept = []
  while (have + kept.length < 3) {
    const k = free.indexOf(NEED[have + kept.length])
    if (k < 0) break
    kept.push(free.splice(k, 1)[0])
  }
  return { kept, free }
}

export class ShipCaptainCrew extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll for a 6, then a 5, then a 4 · the other two dice are your cargo' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.first = this.turn
    this.score = [0, 0]
    this.cargo = [null, null]
    this.fresh()
  }

  fresh() { this.hand = { kept: [], free: [1, 2, 3, 4, 5], rolls: 0, t0: -9 } }

  drawStatic(ctx) { this.tabletop(ctx, 'beach') }

  /** Local centers of the two buttons. */
  buttons() { return { roll: { x: this.W / 2 - 78, y: 128 }, stop: { x: this.W / 2 + 84, y: 128 } } }

  touchDown(id, x, y, pl) {
    const h = this.hand
    if (!this.live || this.over || pl !== this.turn || this.time - h.t0 < ROLL || this.waiting) return
    const l = this.lp(x, y, pl), b = this.buttons(), crew = h.kept.length === 3
    if (crew && Math.abs(l.x - b.stop.x) < 60 && Math.abs(l.y - b.stop.y) < 26) return this.end(pl)
    if (h.rolls >= ROLLS) return
    h.rolls++
    h.t0 = this.time
    const dice = h.free.map(() => 1 + Math.floor(Math.random() * 6))
    sfx('roll')
    buzz(8)
    this.after(ROLL, () => {
      const r = keep(h.kept.length, crew ? [] : dice)
      h.kept.push(...r.kept)
      h.free = crew ? dice : r.free
      if (r.kept.length) sfx('pop')
      if (h.rolls >= ROLLS) this.after(0.6, () => this.end(pl))
    })
  }

  end(pl) {
    const h = this.hand
    if (this.cargo[pl] !== null) return
    this.cargo[pl] = h.kept.length === 3 ? h.free.reduce((a, b) => a + b, 0) : 0
    this.pop(this.cargo[pl] ? `Cargo ${this.cargo[pl]}` : 'No crew!', { players: PLAYERS, size: 30, color: C.white, hold: 0.4, at: { x: this.W / 2, y: this.H * 0.35 } })
    this.waiting = true
    this.after(1, () => {
      this.waiting = false
      this.fresh()
      if (this.cargo[1 - pl] === null) return (this.turn = 1 - pl)
      const [a, b] = this.cargo
      if (a !== b) {
        const w = a > b ? 0 : 1
        this.score[w]++
        sfx('cheer')
        this.pop('Round won!', { players: [w], size: 32, color: C.yellow, hold: 0.4, at: { x: this.W / 2, y: this.H * 0.6 } })
        if (this.score[w] >= GOAL) return this.after(0.8, () => this.finish(w))
      } else this.pop('Tie, again!', { players: PLAYERS, size: 28, color: C.white, hold: 0.3, at: { x: this.W / 2, y: this.H * 0.6 } })
      this.cargo = [null, null]
      this.first = 1 - this.first
      this.turn = this.first
    })
  }

  die(ctx, x, y, n, a, s, lift) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    box(ctx, -s / 2, -s / 2 - lift, s, s, '#FFFDF7', { stroke: C.ink, line: 3, r: s * 0.2 })
    pips(ctx, n, 0, -lift, s)
    ctx.restore()
  }

  draw(ctx) {
    const h = this.hand, pl = this.turn, a = this.angle(pl), rolling = this.time - h.t0 < ROLL, s = Math.min(50, this.W / 7)
    // Kept dice on the left with their jobs, free dice on the right.
    const row = [...h.kept.map((n, k) => ({ n, role: ROLE[k] })), ...h.free.map(n => ({ n }))]
    row.forEach((d, k) => {
      const p = this.sp(this.W / 2 + (k - 2) * (s + 12), this.H * 0.55, pl)
      const n = rolling && !d.role ? 1 + ((Math.floor(this.time * 18) + k) % 6) : d.n
      this.die(ctx, p.x, p.y, n, a + (rolling && !d.role ? Math.sin(this.time * 25 + k) * 0.4 : 0), s, d.role ? 6 : 0)
      if (d.role) {
        const q = this.sp(this.W / 2 + (k - 2) * (s + 12), this.H * 0.55 - s * 0.85, pl)
        label(ctx, d.role, q.x, q.y, 13, { angle: a, fill: C.yellow })
      }
    })
    if (!this.over && this.live && !this.waiting) {
      const b = this.buttons()
      this.button(ctx, h.rolls < ROLLS ? `Roll (${ROLLS - h.rolls} left)` : 'No rolls left', b.roll, pl, h.rolls < ROLLS ? C.yellow : '#DDD', 140)
      if (h.kept.length === 3) this.button(ctx, `Stop · ${h.free.reduce((x, y) => x + y, 0)}`, b.stop, pl, '#8FD46B', 110)
    }
    for (const p of PLAYERS) {
      const q = this.sp(this.W / 2, this.H - 30, p)
      const other = this.cargo[1 - p]
      if (other !== null && p === this.turn) label(ctx, `Beat ${other} to win the round`, q.x, q.y, 15, { angle: this.angle(p), fill: C.white })
    }
    this.drawScore(ctx, this.score, this.H * 0.82, 22, 50)
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, 'Your roll')
  }
}
