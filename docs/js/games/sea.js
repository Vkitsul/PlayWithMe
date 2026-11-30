// Sea Battle (rules in rules/sea.js). Each half shows the grid where that player fires at the enemy.
// Fleets are secret: a player sees their own ships only while holding the grid (setup) or the
// Fleet button (battle), so they can shield the screen with their hand.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, label, circle, disc } from '../draw.js'
import { View3D, Pieces, ball, puck, block } from '../three-kit.js'
import { SIZE, FLEET, randomFleet, fire, sunk, defeated } from '../rules/sea.js'

const WATER = '#4FA9DE'

export class SeaBattle extends Scene {
  get countdown() { return false }
  get hint() { return 'Hold the grid to see your fleet · shuffle it · then tap Ready' }

  build() {
    this.cell = Math.min((this.W - 24) / SIZE, (this.H - 96) / SIZE)
    this.G = this.cell * SIZE
    this.gx = (this.W - this.G) / 2
    this.gy = 12
    this.fleets = PLAYERS.map(() => randomFleet())
    this.shots = PLAYERS.map(() => new Map())
    this.ready = [false, false]
    this.peek = [null, null]
    this.phase = 'setup'
    this.turn = 0
    this.waiting = false
  }

  get headerY() { return this.gy + this.G + 20 }
  get buttonsY() { return this.gy + this.G + 52 }
  shuffleAt() { return { x: this.W * 0.3, y: this.buttonsY } }
  readyAt() { return { x: this.W * 0.7, y: this.buttonsY } }
  fleetAt() { return { x: this.W - 46, y: this.headerY } }

  /** Local center of grid cell i (row 0 at the top as the player sees it). */
  cellAt(i) {
    const r = Math.floor(i / SIZE), c = i % SIZE
    return { x: this.gx + (c + 0.5) * this.cell, y: this.gy + this.G - (r + 0.5) * this.cell }
  }

  indexAt(l) {
    const c = Math.floor((l.x - this.gx) / this.cell), r = Math.floor((this.gy + this.G - l.y) / this.cell)
    return c >= 0 && c < SIZE && r >= 0 && r < SIZE ? r * SIZE + c : -1
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#1E3A5F'
    ctx.fillRect(0, 0, this.w, this.h)
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      const { gx, gy, G, cell } = this
      box(ctx, gx - 6, gy - 6, G + 12, G + 12, WATER, { stroke: C.ink, line: 4, r: 12 })
      for (let k = 1; k < SIZE; k++) {
        seg(ctx, gx + k * cell, gy, gx + k * cell, gy + G, 'rgba(255,255,255,0.25)', 1.5)
        seg(ctx, gx, gy + k * cell, gx + G, gy + k * cell, 'rgba(255,255,255,0.25)', 1.5)
      }
    })
    seg(ctx, 0, this.midY, this.w, this.midY, C.ink, 6)
  }

  /** A ship as a rounded hull over its cells, drawn in the grid of player `pl`. */
  /** Kinds: 'hit', 'miss', or 'ship<size><fill>' for a hull lying along x. */
  makePiece(kind) {
    const r = this.cell * 0.3
    if (kind === 'hit') return ball(C.orange, r)
    if (kind === 'miss') return puck(C.white, r * 0.5, 4)
    const size = +kind[4], fill = kind.slice(5)
    return block(fill, size * this.cell - this.cell * 0.25, 10, this.cell * 0.72)
  }

  drawShip(ctx, pl, ship, fill) {
    const a = this.toScene(ship.cells[0], pl), b = this.toScene(ship.cells.at(-1), pl)
    const m = this.pieces3.put(`ship${ship.size}${fill}`, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
    m.rotation.y = a.x === b.x ? Math.PI / 2 : 0
  }

  drawMark(ctx, p, kind) {
    this.pieces3.put(kind, p, kind === 'hit' ? 10 : 0)
  }

  draw(ctx) {
    this.v3 ??= new View3D(this, { floor: false })
    this.pieces3 ??= new Pieces(this.v3, k => this.makePiece(k))
    this.pieces3.begin()
    // Pieces are queued in this loop; the 3D layer is drawn right after it, before the texts.
    for (const pl of PLAYERS) {
      const enemy = other(pl)
      if (this.peek[pl] !== null) {
        for (const ship of this.fleets[pl]) this.drawShip(ctx, pl, ship, sunk(ship) ? '#5A607A' : '#B8BFD3')
        for (const [i, kind] of this.shots[enemy]) this.drawMark(ctx, this.toScene(i, pl), kind)
      } else {
        for (const ship of this.fleets[enemy]) if (sunk(ship)) this.drawShip(ctx, pl, ship, '#2E4A6B')
        for (const [i, kind] of this.shots[pl]) this.drawMark(ctx, this.toScene(i, pl), kind)
      }
    }
    this.v3.draw(ctx)
    for (const pl of PLAYERS) {
      const enemy = other(pl), angle = this.angle(pl)
      const peeking = this.peek[pl] !== null
      if (!peeking) {
        if (this.phase === 'setup') {
          const c = this.sp(this.W / 2, this.gy + this.G / 2, pl)
          label(ctx, this.ready[pl] ? 'Ready!' : 'Hold here to see your fleet', c.x, c.y, this.ready[pl] ? 34 : 18, { angle })
        }
      }
      if (this.over) continue
      const mine = this.phase === 'battle' && pl === this.turn
      const left = this.fleets[enemy].filter(s => !sunk(s)).length
      const text = this.phase === 'setup'
        ? this.ready[pl] ? 'Waiting for the other player…' : 'Shuffle until you like it'
        : `${mine ? 'Your shot' : 'Their shot'} · enemy ships ${left}/${FLEET.length}`
      const h = this.sp(this.phase === 'battle' ? this.W / 2 - 40 : this.W / 2, this.headerY, pl)
      label(ctx, text, h.x, h.y, 17, { angle, fill: mine || this.phase === 'setup' ? C.white : 'rgba(255,255,255,0.55)', outline: mine ? C.ink : null })
      if (this.phase === 'setup') {
        if (!this.ready[pl]) this.button(ctx, 'Shuffle', this.shuffleAt(), pl, C.white, 120)
        this.button(ctx, this.ready[pl] ? 'Not ready' : 'Ready', this.readyAt(), pl, this.ready[pl] ? C.white : C.yellow, 120)
      } else {
        this.button(ctx, 'Fleet', this.fleetAt(), pl, peeking ? C.yellow : '#B8BFD3', 76)
      }
      this.local(ctx, pl, () => {
        ctx.globalAlpha = mine ? 0.75 + 0.25 * Math.sin(this.time * 5) : 0.15
        box(ctx, this.W * 0.25, -this.field.y + 6, this.W * 0.5, 8, PLAYER_COLOR[pl], { r: 4 })
        ctx.globalAlpha = 1
      })
    }
  }

  toScene(i, pl) {
    const l = this.cellAt(i)
    return this.sp(l.x, l.y, pl)
  }

  near(l, c, w, h) { return Math.abs(l.x - c.x) < w / 2 && Math.abs(l.y - c.y) < h / 2 }

  touchDown(id, x, y, pl) {
    if (this.over) return
    const l = this.lp(x, y, pl)
    const i = this.indexAt(l)
    if (this.phase === 'setup') {
      if (i >= 0) this.peek[pl] = id
      else if (!this.ready[pl] && this.near(l, this.shuffleAt(), 120, 44)) {
        this.fleets[pl] = randomFleet()
        buzz(10)
      } else if (this.near(l, this.readyAt(), 120, 44)) {
        this.ready[pl] = !this.ready[pl]
        buzz(10)
        if (this.ready.every(Boolean)) this.startBattle()
      }
      return
    }
    if (this.near(l, this.fleetAt(), 76, 44)) {
      this.peek[pl] = id
      return
    }
    if (pl !== this.turn || this.waiting || i < 0 || this.peek[pl] !== null || this.shots[pl].has(i)) return
    this.shoot(pl, i)
  }

  touchUp(id, x, y, pl) {
    if (this.peek[pl] === id) this.peek[pl] = null
  }

  startBattle() {
    this.phase = 'battle'
    this.peek = [null, null]
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.pop('Battle!', { size: 48, color: C.yellow })
    this.after(0.9, () => this.pop('You fire first', { players: [this.turn], size: 30 }))
  }

  shoot(pl, i) {
    const enemy = other(pl)
    const { result, ship } = fire(this.fleets[enemy], i)
    this.shots[pl].set(i, result === 'miss' ? 'miss' : 'hit')
    const p = this.toScene(i, pl)
    if (result === 'miss') {
      this.pop('Miss', { players: [pl], size: 32, hold: 0.3 })
      this.pop('They missed', { players: [enemy], size: 26, hold: 0.3 })
      buzz(10)
    } else {
      this.confetti(p.x, p.y, [C.orange, C.yellow, C.white], 18)
      if (result === 'sunk') {
        this.pop(`Sunk: ${ship.name}!`, { players: [pl], size: 32, color: C.yellow, hold: 0.8 })
        this.pop(`Your ${ship.name} sank`, { players: [enemy], size: 26, hold: 0.8 })
        buzz(60)
      } else {
        this.pop('Hit!', { players: [pl], size: 40, color: C.yellow, hold: 0.3 })
        this.pop('You were hit!', { players: [enemy], size: 26, hold: 0.3 })
        buzz(30)
      }
    }
    if (defeated(this.fleets[enemy])) {
      this.after(0.6, () => this.pop('Fleet destroyed!', { size: 34, color: C.yellow, hold: 1 }))
      this.finish(pl)
      return
    }
    // One shot per turn.
    this.waiting = true
    this.after(0.9, () => {
      this.turn = enemy
      this.waiting = false
    })
  }
}
