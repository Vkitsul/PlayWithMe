// Ring Toss: flick rings onto the pegs. Near ones are worth 1, the ones across 3, and the gold one that slides along
// the middle 5. Most points in 45 seconds.

import { Scene, PLAYERS, Flick, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, outline, puck, toon } from '../three-kit.js'

const DURATION = 45, R = 23, RELOAD = 0.55, BASE = 62, SNAP = 23, FLY = 0.62

export class RingToss extends Scene {
  get hint() { return 'Flick a ring · far pegs and the gold one are worth more' }

  build() {
    this.score = [0, 0]
    this.timeLeft = DURATION
    this.pegs = PLAYERS.flatMap(pl => [
      ...[0.2, 0.8].map(u => ({ ...this.sp(this.W * u, this.H * 0.66, pl), side: pl })),
      { ...this.sp(this.W * 0.5, this.H * 0.47, pl), side: pl },
    ])
    this.gold = { x: this.w / 2, y: this.midY, gold: true }
    this.pegs.push(this.gold)
    this.hand = PLAYERS.map(() => ({ id: null, flick: new Flick(), ready: 0, x: this.W / 2, y: BASE, lx: 0, ly: 0 }))
    this.rings = []
    this.running = false
  }

  begin() { this.running = true }

  get crowd() { return [[44, this.W]] }

  worth(peg, pl) { return peg.gold ? 5 : peg.side === pl ? 1 : 3 }

  drawStatic(ctx) {
    this.ground(ctx, 'carnival')
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      circle(ctx, this.W / 2, BASE, 48)
      ctx.fillStyle = PLAYER_COLOR[pl] + '55'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = PLAYER_COLOR[pl]
      ctx.setLineDash([12, 9])
      ctx.stroke()
      ctx.setLineDash([])
    })
    box(ctx, 14, this.midY - 19, this.w - 28, 38, '#8A5230', { stroke: C.ink, line: 4, r: 19 })
    box(ctx, 24, this.midY - 5, this.w - 48, 10, '#5C341C', { r: 5 })
    for (const p of this.pegs) if (!p.gold) {
      circle(ctx, p.x, p.y, 40)
      ctx.fillStyle = C.ink
      ctx.fill()
      circle(ctx, p.x, p.y, 36)
      ctx.fillStyle = '#FFF3DE'
      ctx.fill()
      circle(ctx, p.x, p.y, 28)
      ctx.fillStyle = p.side ? '#FFC6CC' : '#C2DAFF'
      ctx.fill()
    }
  }

  peg3(p) {
    const g = new THREE.Group(), color = p.gold ? '#FFC93D' : PLAYER_COLOR[p.side]
    const base = puck(color, 17, 8)
    const pin = outline(new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 38, 18), toon('#FFFDF7')), [1.18, 1, 1.18])
    pin.position.y = 26
    pin.castShadow = true
    const knob = outline(new THREE.Mesh(new THREE.SphereGeometry(10, 20, 14), toon(color)), [1.14, 1.14, 1.14])
    knob.position.y = 47
    g.add(base, pin, knob)
    return g
  }

  build3D() {
    const v = new View3D(this)
    this.pegs3 = this.pegs.map(p => v.add(this.peg3(p)))
    const geo = new THREE.TorusGeometry(R, 5.5, 12, 34)
    this.rings3 = new Pieces(v, kind => {
      const g = new THREE.Group(), m = outline(new THREE.Mesh(geo, toon(PLAYER_COLOR[+kind])), [1.05, 1.05, 1.5])
      m.rotation.x = Math.PI / 2
      m.position.y = 6
      m.castShadow = true
      g.add(m)
      for (let k = 0; k < 4; k++) {
        const s = new THREE.Mesh(new THREE.TorusGeometry(R, 5.8, 8, 8, 0.5), toon('#FFFDF7'))
        s.rotation.x = Math.PI / 2
        s.rotation.z = (k * Math.PI) / 2
        s.position.y = 6
        g.add(s)
      }
      return g
    })
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time
    this.pegs.forEach((p, i) => {
      const k = t - (p.hit ?? -9)
      v.at(this.pegs3[i], p)
      this.pegs3[i].rotation.z = k < 0.6 ? Math.sin(k * 26) * 0.22 * (1 - k / 0.6) : 0
    })
    this.rings3.begin()
    for (const r of this.rings) {
      const age = t - r.t0
      let p = r, y = 0, s = 1
      if (r.state === 'fly') {
        const k = Math.min(1, age / FLY)
        p = { x: r.from.x + (r.to.x - r.from.x) * k, y: r.from.y + (r.to.y - r.from.y) * k }
        y = 10 + Math.sin(k * Math.PI) * 130 + k * (r.peg ? 34 : 0)
      } else if (r.state === 'on') {
        p = r.peg
        y = 8 + r.level * 10 + Math.max(0, 1 - (t - r.land) / 0.18) * 30
        s = Math.max(0.01, Math.min(1, (r.land + 2.2 - t) * 4))
      } else s = Math.max(0.01, Math.min(1, (r.land + 0.9 - t) * 3))
      const m = this.rings3.put(String(r.pl), p, y, s)
      m.rotation.y = age * (r.state === 'fly' ? 9 : 0)
      m.rotation.x = r.state === 'fly' ? Math.sin(age * 12) * 0.3 : 0
    }
    for (const pl of PLAYERS) {
      const h = this.hand[pl], k = Math.min(1, (t - h.ready) / 0.2)
      if (this.running && k > 0) this.rings3.put(String(pl), this.sp(h.x, h.y, pl), h.id === null ? 0 : 14, Math.max(0.01, k))
    }
    v.draw(ctx)
    for (const p of this.pegs) for (const pl of PLAYERS) {
      const l = this.lp(p.x, p.y, pl)
      if (p.gold ? false : p.side !== pl) continue
      const q = this.sp(l.x, l.y - (p.gold ? 34 : 48), pl)
      label(ctx, p.gold ? '+5' : '+1', q.x, q.y, p.gold ? 20 : 16, { angle: this.angle(pl), fill: p.gold ? C.yellow : C.white })
    }
    for (const p of this.pegs) if (!p.gold) {
      const pl = 1 - p.side, l = this.lp(p.x, p.y, pl), q = this.sp(l.x, l.y - 48, pl)
      label(ctx, '+3', q.x, q.y, 16, { angle: this.angle(pl), fill: C.yellow })
    }
    this.drawScore(ctx, this.score, 40, 24, 52)
    this.drawClock(ctx, this.timeLeft, DURATION, this.W - 46, 40)
  }

  touchDown(id, x, y, pl) {
    const h = this.hand[pl], l = this.lp(x, y, pl)
    if (!this.running || h.id !== null || this.time < h.ready || l.y > this.H * 0.4) return
    h.id = id
    h.flick.reset()
    h.flick.add(l, this.time)
    h.lx = l.x - h.x
    h.ly = l.y - h.y
  }

  touchMove(id, x, y, pl) {
    const h = this.hand[pl]
    if (h.id !== id) return this.touchDown(id, x, y, pl)
    const l = this.lp(x, y, pl)
    h.flick.add(l, this.time)
    h.x = Math.max(R, Math.min(this.W - R, l.x - h.lx))
    h.y = Math.max(R, Math.min(this.H * 0.42, l.y - h.ly))
  }

  touchUp(id, x, y, pl) {
    const h = this.hand[pl]
    if (h.id !== id) return
    h.id = null
    const v = h.flick.velocity
    if (v.y > 120) this.throw(pl, v)
    h.x = this.W / 2
    h.y = BASE
  }

  throw(pl, v) {
    const h = this.hand[pl], speed = Math.hypot(v.x, v.y)
    // The faster the flick, the farther; the far pegs are near the top of what a finger does.
    const reach = Math.min(this.H * 1.5, 30 + speed * 0.19), from = this.sp(h.x, h.y, pl)
    const s = this.sv((v.x / speed) * reach, (v.y / speed) * reach, pl)
    const to = { x: from.x + s.x, y: from.y + s.y }
    // The gold peg is judged where it will be when the ring comes down.
    let best = null
    for (const peg of this.pegs) {
      const at = peg.gold ? this.goldAt(this.time + FLY) : peg, d = Math.hypot(at.x - to.x, at.y - to.y)
      if (d < SNAP + 8 && (!best || d < best.d)) best = { peg, d, at }
    }
    const ring = { pl, state: 'fly', t0: this.time, from, to: best && best.d < SNAP ? { x: best.at.x, y: best.at.y } : to, peg: best && best.d < SNAP ? best.peg : null, near: best?.peg }
    this.rings.push(ring)
    h.ready = this.time + RELOAD
    sfx('shoot')
    this.after(FLY, () => this.land(ring))
  }

  goldAt(t) { return { x: this.w / 2 + Math.sin(t * 1.1) * (this.w / 2 - 62), y: this.midY } }

  land(r) {
    r.land = this.time
    if (this.over) return
    if (!r.peg) {
      Object.assign(r, r.to, { state: 'miss' })
      if (r.near) {
        r.near.hit = this.time
        this.pop('So close!', { players: [r.pl], at: { x: this.W / 2, y: 112 }, size: 24, hold: 0.2 })
      }
      this.puff(r.x, r.y, '#FFF6E4', 7, 4)
      return sfx('tap')
    }
    const n = this.worth(r.peg, r.pl), gold = r.peg.gold
    r.level = this.rings.filter(o => o.state === 'on' && o.peg === r.peg).length
    r.state = 'on'
    r.peg.hit = this.time
    this.score[r.pl] += n
    this.confetti(r.to.x, r.to.y, [PLAYER_COLOR[r.pl], C.white, C.yellow], gold ? 24 : 12)
    const l = this.lp(r.to.x, r.to.y, r.pl)
    this.pop(`+${n}`, { players: [r.pl], at: { x: l.x, y: l.y + 34 }, size: gold ? 46 : 34, color: C.yellow, hold: 0.3 })
    buzz(gold ? 30 : 18)
  }

  tick(dt) {
    Object.assign(this.gold, this.goldAt(this.time))
    if (!this.running || this.over) return
    this.rings = this.rings.filter(r => r.state === 'fly' || this.time - r.land < (r.state === 'on' ? 2.2 : 0.9))
    this.timeLeft -= dt
    if (this.timeLeft <= 0) {
      this.timeLeft = 0
      this.finish(leader(this.score))
    }
  }
}
