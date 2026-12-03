// Yut Nori (rules in rules/yut.js): throw four sticks and race four pieces round the board. Corners are shortcuts, your
// own pieces ride together, and landing on the other sends them back.

import { Scene, PLAYERS, other, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, blob, outline, toon } from '../three-kit.js'
import * as rules from '../rules/yut.js'

const { PIECES, START, HOME, NAMES } = rules, STEP = 0.17, TOSS = 0.9

export class YutNori extends Scene {
  get countdown() { return false }
  get hint() { return 'Throw, pick a throw, tap a piece · land on corners' }

  build() {
    this.s = rules.create()
    this.s.turn = Math.random() < 0.5 ? 0 : 1
    this.side = Math.min(this.W - 64, this.field.h - 316)
    // 'roll', 'rolling', 'move', 'walking'
    this.phase = 'roll'
    this.sticks = [true, false, true, false]
    this.tossAt = -9
    this.use = 0
    this.walk = null
    this.sent = []
    this.r = Math.min(15, this.side / 19)
  }

  /** Where a point of the board is on the screen. */
  at(i) {
    const s = this.side, k = s / 5, x0 = this.w / 2 - s / 2, y0 = this.midY - s / 2, mix = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u })
    const tr = { x: x0 + s, y: y0 }, tl = { x: x0, y: y0 }, bl = { x: x0, y: y0 + s }, br = { x: x0 + s, y: y0 + s }
    if (i < 5) return { x: br.x, y: br.y - i * k }
    if (i < 10) return { x: tr.x - (i - 5) * k, y: tr.y }
    if (i < 15) return { x: tl.x, y: tl.y + (i - 10) * k }
    if (i < 20) return { x: bl.x + (i - 15) * k, y: bl.y }
    if (i < 25) return mix(tr, bl, (i - 19) / 6)
    return mix(tl, br, [1, 2, 4, 5][i - 25] / 6)
  }

  get rowY() { return this.H - this.side / 2 - 30 - Math.min(44, (this.H - this.side / 2 - 108) / 2 + 12) }
  trayAt(pl, n) { return this.sp(26 + (n % 2) * 34, this.rowY + (n < 2 ? 17 : -17), pl) }
  chipAt(pl, n) { return this.sp(this.W - 34 - Math.floor(n / 3) * 58, this.rowY + 26 - (n % 3) * 28, pl) }
  buttonAt() { return { x: this.W / 2, y: 40 } }

  /** Where `pl`'s piece `n` stands. */
  spot(pl, n, at = this.s.pieces[pl][n]) {
    if (at === START || at === HOME) return this.trayAt(pl, n)
    const p = this.at(at)
    // Those riding together stand in a little pile.
    const group = this.s.pieces[pl].flatMap((a, i) => (a === at ? [i] : [])), k = group.indexOf(n)
    return group.length > 1 && k >= 0 ? { x: p.x + (k - (group.length - 1) / 2) * 11, y: p.y + (k % 2 ? 4 : -4) } : p
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const s = this.side, x = this.w / 2 - s / 2, y = this.midY - s / 2, m = 27
    box(ctx, x - m, y - m + 9, s + 2 * m, s + 2 * m, 'rgba(36,33,59,0.4)', { r: 24 })
    box(ctx, x - m, y - m, s + 2 * m, s + 2 * m, '#C9404F', { stroke: C.ink, line: 5, r: 24 })
    box(ctx, x - m + 7, y - m + 7, s + 2 * m - 14, s + 2 * m - 14, '#FFE9C2', { r: 18 })
    // The four colored fields between the ways, like a Korean quilt.
    const tl = this.at(10), tr = this.at(5), bl = this.at(15), br = this.at(0), mid = this.at(22)
    for (const [a, b, c] of [[tl, tr, '#BFE3FF'], [tr, br, '#FFD0D6'], [br, bl, '#D2F0C4'], [bl, tl, '#FFE08A']]) {
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.lineTo(mid.x, mid.y)
      ctx.closePath()
      ctx.fillStyle = c
      ctx.fill()
    }
    ctx.lineCap = 'round'
    for (const [w, c] of [[9, C.ink], [5, '#FFFDF7']]) {
      ctx.beginPath()
      for (const [a, b] of [[tl, tr], [tr, br], [br, bl], [bl, tl], [tr, bl], [tl, br]]) {
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
      }
      ctx.lineWidth = w
      ctx.strokeStyle = c
      ctx.stroke()
    }
    for (let i = 0; i < 29; i++) {
      const p = this.at(i), big = i === 22 || i % 5 === 0 && i < 20, r = big ? this.r + 6 : this.r + 0.5
      circle(ctx, p.x, p.y, r + 2)
      ctx.fillStyle = C.ink
      ctx.fill()
      circle(ctx, p.x, p.y, r - 2)
      ctx.fillStyle = i === 0 ? '#FFC93D' : big ? '#FF9AA6' : '#FFFDF7'
      ctx.fill()
      if (!big) continue
      circle(ctx, p.x, p.y, r - 6)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(36,33,59,0.45)'
      ctx.stroke()
    }
    const p = this.at(0)
    label(ctx, '★', p.x, p.y, 20, { outline: null, fill: C.ink })
    for (const pl of PLAYERS) {
      const a = this.trayAt(pl, 0), b = this.trayAt(pl, 3), c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      box(ctx, c.x - 38, c.y - 36, 76, 76, 'rgba(36,33,59,0.35)', { r: 16 })
      box(ctx, c.x - 38, c.y - 40, 76, 76, '#C98A4B', { stroke: C.ink, line: 4, r: 16 })
      box(ctx, c.x - 32, c.y - 34, 64, 64, '#E2AE6C', { r: 12 })
    }
  }

  stick3() {
    // Half a log: round and dark on one side, flat and pale with a mark on the other.
    const g = new THREE.Group(), r = 9, len = 62, s = new THREE.Shape()
    s.absarc(0, 0, r, 0, Math.PI)
    s.closePath()
    const geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 12 })
    geo.translate(0, 0, -len / 2)
    const m = outline(new THREE.Mesh(geo, toon('#A8632F')), [1.25, 1.25, 1.05])
    m.castShadow = true
    g.add(m)
    const flat = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.8, len * 0.96), toon('#FFE9C2'))
    flat.rotation.x = Math.PI / 2
    flat.position.y = -0.8
    g.add(flat)
    for (const k of [-1, 0, 1]) for (const a of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 11), new THREE.MeshBasicMaterial({ color: '#C9273B' }))
      bar.rotation.y = a * 0.7
      bar.position.set(0, -1.2, k * 19)
      g.add(bar)
    }
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.men3 = PLAYERS.map(pl => Array.from({ length: PIECES }, () => v.add(blob(PLAYER_COLOR[pl], this.r, this.angle(pl)))))
    this.sticks3 = Array.from({ length: 4 }, () => v.add(this.stick3()))
    return v
  }

  get n() { return this.sticks.filter(Boolean).length || 5 }
  get roll() { return this.s.rolls[Math.min(this.use, this.s.rolls.length - 1)] }
  get opts() { return this.phase === 'move' && !this.over ? rules.moves(this.s).filter(m => m.roll === this.roll) : [] }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, w = this.walk, opts = this.opts
    for (const m of opts) {
      const p = this.spot(s.turn, m.piece)
      circle(ctx, p.x, p.y, this.r + 9 + Math.sin(t * 6) * 2)
      ctx.fillStyle = 'rgba(255,225,77,0.85)'
      ctx.fill()
    }
    this.sent = this.sent.filter(f => t - f.t0 < 0.6)
    PLAYERS.forEach(pl => this.men3[pl].forEach((b, n) => {
      let p = this.spot(pl, n), y = 0, big = 1
      if (w && w.pl === pl && w.group.includes(n)) {
        const u = Math.min(w.stops.length - 1.001, (t - w.t0) / STEP), k = Math.max(0, Math.floor(u)), a = w.stops[k], c = w.stops[k + 1], e = u - k
        p = { x: a.x + (c.x - a.x) * e + w.group.indexOf(n) * 9, y: a.y + (c.y - a.y) * e }
        y = Math.sin(e * Math.PI) * 22
      }
      const f = this.sent.find(f => f.pl === pl && f.n === n)
      if (f) {
        const u = (t - f.t0) / 0.6
        p = { x: f.from.x + (p.x - f.from.x) * u, y: f.from.y + (p.y - f.from.y) * u }
        y = Math.sin(u * Math.PI) * 110
        b.rotation.z = u * 9
      } else b.rotation.z = 0
      if (opts.some(m => s.turn === pl && m.piece === n)) y = 4 + Math.abs(Math.sin(t * 6)) * 8
      if (this.over && this.won === pl) y = Math.abs(Math.sin(t * 8 + n)) * 16
      const home = s.pieces[pl][n] === HOME && !(w && w.pl === pl && w.group.includes(n))
      if (home) big = 1.06
      b.scale.setScalar(big)
      b.look(0, pl ? 1 : -1)
      v.at(b, p, y)
    }))
    this.drawSticks(v, t)
    v.draw(ctx)
    for (const pl of PLAYERS) {
      s.pieces[pl].forEach((at, n) => {
        if (at !== HOME || (w && w.pl === pl && w.group.includes(n))) return
        const p = this.trayAt(pl, n)
        label(ctx, '★', p.x + 11, p.y - 9, 17, { fill: C.yellow, angle: this.angle(pl) })
      })
      // Riders: how many on one point.
      const seen = new Map()
      s.pieces[pl].forEach(at => { if (at !== START && at !== HOME) seen.set(at, (seen.get(at) ?? 0) + 1) })
      if (!w) for (const [at, n] of seen) if (n > 1) {
        const p = this.at(at), k = pl ? 1 : -1
        label(ctx, `×${n}`, p.x, p.y + k * (this.r + 13), 15, { angle: this.angle(pl), fill: C.yellow })
      }
    }
    // Where each piece would land.
    for (const m of opts) if (m.to !== HOME) {
      const p = this.at(m.to)
      circle(ctx, p.x, p.y, this.r + 5)
      ctx.setLineDash([6, 5])
      ctx.lineWidth = 4
      ctx.strokeStyle = PLAYER_COLOR[s.turn]
      ctx.stroke()
      ctx.setLineDash([])
    }
    this.drawTurnBar(ctx, s.turn)
    for (const pl of PLAYERS) {
      const mine = pl === s.turn && !this.over, q = this.sp(this.W / 2, 40, pl)
      if (mine && this.phase === 'roll') this.button(ctx, s.rolls.length || this.again ? 'Throw again' : 'Throw', this.buttonAt(), pl, C.yellow, 168)
      else label(ctx, mine ? (this.phase === 'move' ? `${NAMES[this.roll]} · ${this.roll} step${this.roll > 1 ? 's' : ''}` : ' ') : this.over ? ' ' : 'Waiting…', q.x, q.y, 22, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
      if (!mine) continue
      s.rolls.forEach((n, i) => {
        const p = this.chipAt(pl, i), on = this.phase === 'move' && i === Math.min(this.use, s.rolls.length - 1)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(this.angle(pl))
        if (on) ctx.scale(1.08, 1.08)
        box(ctx, -28, -10, 56, 25, C.ink, { r: 12 })
        box(ctx, -28, -13, 56, 25, on ? C.yellow : '#FFFDF7', { stroke: C.ink, line: 3, r: 12 })
        label(ctx, `${NAMES[n]} ${n}`, 0, 0, 14, { fill: C.ink, outline: null })
        ctx.restore()
      })
    }
  }

  drawSticks(v, t) {
    const pl = this.thrower ?? this.s.turn, u = Math.min(1, (t - this.tossAt) / TOSS), c = this.sp(this.W / 2 + 4, this.rowY, pl)
    this.sticks3.forEach((m, i) => {
      const flat = this.sticks[i], x = c.x + (i - 1.5) * 25, up = Math.sin(u * Math.PI) * 150
      // Flat side up when it counts.
      m.rotation.set(0, u < 1 ? (1 - u) * (6 + i) : [0.1, -0.06, 0.05, -0.1][i], (flat ? Math.PI : 0) + (u < 1 ? (1 - u) * (14 + i * 3) : 0), 'YXZ')
      v.at(m, { x: x + (u < 1 ? Math.sin(u * 9 + i * 2) * 16 * (1 - u) : 0), y: c.y }, up + (flat ? 9 : 1))
    })
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (this.over || pl !== s.turn && this.phase === 'roll') return
    if (this.phase === 'roll') {
      const l = this.lp(x, y, pl)
      if (l.y < this.H - this.side / 2 - 20) this.throwSticks()
      return
    }
    if (this.phase !== 'move') return
    for (let i = 0; i < s.rolls.length; i++) {
      const p = this.chipAt(s.turn, i)
      if (Math.abs(p.x - x) > 30 || Math.abs(p.y - y) > 15) continue
      this.use = i
      sfx('tick')
      return buzz(6)
    }
    let best = null
    for (const m of this.opts) for (const p of [this.spot(s.turn, m.piece), m.at === START ? this.sp(43, this.rowY, s.turn) : this.spot(s.turn, m.piece)]) {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < (m.at === START ? 46 : 30) && (!best || d < best.d)) best = { m, d }
    }
    if (best) this.move(best.m)
  }

  throwSticks() {
    const { sticks } = rules.toss()
    this.sticks = sticks
    this.thrower = this.s.turn
    this.tossAt = this.time
    this.phase = 'rolling'
    this.again = false
    sfx('shoot')
    buzz(14)
    this.after(TOSS, () => {
      const n = this.n, s = this.s, pl = s.turn, c = this.sp(this.W / 2, this.rowY, pl)
      rules.roll(s, n)
      sfx(n >= 4 ? 'cheer' : 'hit')
      buzz(n >= 4 ? 34 : 16)
      this.shake(n >= 4 ? 9 : 4)
      this.puff(c.x, c.y, '#FFF6E4', 10, 5)
      this.pop(n >= 4 ? `${NAMES[n]}! Again!` : `${NAMES[n]}!`, { players: [pl], size: n >= 4 ? 40 : 34, color: n >= 4 ? C.yellow : C.white, hold: 0.45 })
      if (n >= 4) this.confetti(c.x, c.y, [PLAYER_COLOR[pl], C.yellow, C.white], 26)
      this.next()
    })
  }

  next() {
    const s = this.s
    if (s.over) return
    this.use = 0
    this.phase = rules.canRoll(s) ? 'roll' : 'move'
  }

  move(m) {
    const s = this.s, pl = s.turn, from = this.spot(pl, m.piece), path = rules.route(m.at, m.roll), tray = this.trayAt(pl, m.piece)
    const where = PLAYERS.map(q => s.pieces[q].map((_, n) => this.spot(q, n)))
    const did = rules.play(s, m)
    this.phase = 'walking'
    this.walk = { pl, group: did.group, t0: this.time, stops: [from, ...path.map(i => (i === HOME ? tray : this.at(i)))] }
    for (let k = 0; k < path.length; k++) this.after(STEP * (k + 1), () => sfx('tick'))
    // Those caught wait on their point until the walker gets there.
    for (const n of did.caught) this.sent.push({ pl: other(pl), n, from: where[other(pl)][n], t0: this.time + STEP * path.length })
    this.after(STEP * path.length, () => {
      this.walk = null
      const p = m.to === HOME ? tray : this.at(m.to)
      if (did.caught.length) {
        this.spark(p.x, p.y, 1.1, C.yellow)
        this.puff(p.x, p.y, '#FFF6E4', 13, 8)
        this.shake(8)
        sfx('hit')
        this.joy = { pl, t: this.time }
        this.again = true
        this.pop('Caught! Again!', { players: [pl], size: 34, color: C.yellow, hold: 0.4 })
        this.pop('Back to the start!', { players: [other(pl)], size: 28, color: C.red, hold: 0.4 })
      } else if (m.to === HOME) {
        this.confetti(p.x, p.y, [PLAYER_COLOR[pl], C.yellow, C.white], 24)
        sfx('cheer')
        if (!s.over) this.pop(did.group.length > 1 ? `${did.group.length} home!` : 'Home!', { players: [pl], size: 36, color: C.yellow, hold: 0.4 })
      } else if (did.joined) {
        sfx('pop')
        this.pop('Riding together!', { players: [pl], size: 28, color: C.yellow, hold: 0.3 })
      } else sfx('tap')
      buzz(12)
      if (s.over) {
        this.pop('All home!', { players: [s.won], size: 40, color: C.yellow, hold: 1 })
        return this.finish(s.won)
      }
      this.next()
    })
  }
}
