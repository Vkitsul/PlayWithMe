// Dominoes (rules in rules/dominoes.js): tap a tile to match an open end of the line. The first hand to run out wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, label } from '../draw.js'
import { THREE, View3D, block, canvasTexture } from '../three-kit.js'
import * as rules from '../rules/dominoes.js'

const U = 27, GAP = 2, FLY = 0.35, HAND_Y = 36, TEXT_Y = 150
const DOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
const DOT_COLOR = ['', '#FF5A6B', '#3D8BFF', '#37B26C', '#B884DC', '#FF8F3A', '#1FA39A']
const key = t => t.join('')

export class Dominoes extends Scene {
  get countdown() { return false }
  get coinToss() { return false }
  get hint() { return 'Match an open end · empty your hand first' }

  build() {
    this.s = rules.deal()
    this.pick = null
    this.busy = 0
    this.scale = 1
    /** Where every tile is drawn now, moving towards its place. */
    this.pos = new Map()
    this.lay()
    this.ready = false
  }

  begin() {
    this.ready = true
    this.think()
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(10, this.sp(0, TEXT_Y - 18, 1).y, this.w - 20, this.midY * 2 - 2 * this.sp(0, TEXT_Y - 18, 1).y, 26)
    ctx.fillStyle = 'rgba(30,110,80,0.82)'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.setLineDash([7, 8])
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.beginPath()
    ctx.roundRect(19, this.sp(0, TEXT_Y - 9, 1).y, this.w - 38, this.midY * 2 - 2 * this.sp(0, TEXT_Y - 9, 1).y, 18)
    ctx.stroke()
    ctx.restore()
  }

  tile3(k) {
    const [a, b] = [...k].map(Number), g = block('#FFF8E8', U, 9, U * 2)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(U - 2, U * 2 - 2), new THREE.MeshBasicMaterial({
      transparent: true,
      map: canvasTexture(132, 264, (c, w) => {
        c.fillStyle = '#24213B'
        c.beginPath()
        c.roundRect(16, 127, 100, 10, 5)
        c.fill()
        c.beginPath()
        c.arc(w / 2, 132, 13, 0, Math.PI * 2)
        c.fillStyle = '#FFC93D'
        c.fill()
        c.lineWidth = 5
        c.strokeStyle = '#24213B'
        c.stroke()
        ;[a, b].forEach((n, half) => DOTS[n].forEach(d => {

          const x = d % 3, y = Math.floor(d / 3)
          c.beginPath()
          c.arc(30 + (n === 6 ? (x ? 72 : 0) : x * 36), 30 + half * 138 + y * 34, n > 4 ? 14 : 15, 0, Math.PI * 2)
          c.fillStyle = DOT_COLOR[n]
          c.fill()
          c.lineWidth = 5
          c.strokeStyle = '#24213B'
          c.stroke()
        }))
      }),
    }))
    face.rotation.x = -Math.PI / 2
    face.position.y = 9.4
    g.add(face)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.tiles3 = new Map(rules.tiles().map(t => [key(t), v.add(this.tile3(key(t)))]))
    return v
  }

  /** Where the line goes: the right arm winds towards Blue, the left arm towards Red, one the other turned around. */
  lay() {
    const s = this.s, out = [], half = (this.w - 56) / 2
    let top = U
    const arms = [null, null]
    for (const put of s.line) {
      const double = put.inner === put.outer
      if (!out.length) {
        const L = double ? U / 2 : U
        out.push({ key: key([Math.min(put.inner, put.outer), Math.max(put.inner, put.outer)]), x: 0, y: 0, a: double ? 0 : Math.PI / 2 })
        for (const e of [0, 1]) arms[e] = { x: L + GAP, y: 0, d: 1, half: double ? U : U / 2, row: 0, down: false }
        continue
      }
      const arm = arms[put.end], L = double ? U : U * 2
      let x, y, dx = 0, dy = 0
      // Turn where the next tile would run off the table.
      if (!arm.down && arm.d * (arm.x + arm.d * L) > half) {
        const cx = arm.x - arm.d * (GAP + U / 2)
        x = cx
        y = arm.y + arm.half + GAP + U
        dy = 1
        Object.assign(arm, { x: cx - arm.d * (U / 2 + GAP), y: y + U / 2, d: -arm.d, half: U / 2, row: arm.row + 1 })
      } else {
        x = arm.x + (arm.d * L) / 2
        y = arm.y
        dx = arm.d
        arm.x += arm.d * (L + GAP)
        arm.half = double ? U : U / 2
      }
      // A double lies across the line.
      if (double && dx) [dx, dy] = [0, 1]
      top = Math.max(top, y + U)
      const k = put.end ? 1 : -1, flip = put.inner > put.outer ? Math.PI : 0
      out.push({ key: key([Math.min(put.inner, put.outer), Math.max(put.inner, put.outer)]), x: x * k, y: y * k, a: Math.atan2(dx * k, dy * k) + flip })
    }
    this.line = out
    this.tips = arms.map((a, e) => a && { x: (a.x + a.d * U * 0.5) * (e ? 1 : -1), y: a.y * (e ? 1 : -1), over: a.d * (a.x + a.d * U * 2) > half })
    this.tips.forEach((p, e) => {
      if (!p?.over) return
      const a = arms[e], k = e ? 1 : -1
      p.x = (a.x - a.d * (GAP + U / 2)) * k
      p.y = (a.y + a.half + U * 0.7) * k
      top = Math.max(top, Math.abs(p.y))
    })
    this.want = Math.min(1, (this.midY - this.sp(0, TEXT_Y - 14, 1).y - 12) / top)
  }

  spot(p) { return { x: this.w / 2 + p.x * this.scale, y: this.midY + p.y * this.scale } }

  /** The places of a hand, in the player's own view. */
  hand(pl) {
    const n = this.s.hands[pl].length, space = this.W - 78, per = Math.max(7, n > 18 ? Math.ceil(n / 2) : 9), step = Math.min(U + 11, space / Math.min(n, per))
    return this.s.hands[pl].map((t, i) => {
      const row = Math.floor(i / per), inRow = Math.min(per, n - row * per)
      return { t, x: 12 + space / 2 + (i % per - (inRow - 1) / 2) * step, y: HAND_Y + row * 60, step }
    })
  }

  get drawAt() { return { x: this.W / 2, y: TEXT_Y - 2 } }

  canDraw() { return this.ready && !this.over && this.time > this.busy && this.s.stock.length > 0 && rules.stuck(this.s) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, s = this.s, dt = Math.min(0.05, t - (this.last ?? t))
    const first = this.last === undefined
    this.last = t
    this.scale += (this.want - this.scale) * Math.min(1, dt * 6)
    const ease = 1 - Math.exp(-dt * 13), seen = new Set()
    const go = (k, p, y, a, scale, lift = 0) => {
      seen.add(k)
      let q = this.pos.get(k)
      if (!q) this.pos.set(k, (q = first ? { ...p, h: y, a, s: scale } : { x: this.w + 30, y: this.midY, h: 0, a, s: scale }))
      const far = Math.hypot(p.x - q.x, p.y - q.y)
      q.x += (p.x - q.x) * ease
      q.y += (p.y - q.y) * ease
      q.h += (y + Math.min(50, far * 0.4) - q.h) * ease
      q.a += (Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) * ease
      q.s += (scale - q.s) * ease
      const m = this.tiles3.get(k)
      m.visible = true
      m.scale.setScalar(q.s)
      m.rotation.set(0, q.a, 0)
      v.at(m, q, q.h + lift)
    }
    this.line.forEach((l, i) => go(l.key, this.spot(l), 0, l.a, this.scale, this.over ? Math.max(0, Math.sin(t * 6 - i * 0.5)) * 8 : 0))
    for (const pl of PLAYERS) for (const h of this.hand(pl)) {
      const k = key(h.t), mine = pl === s.turn && this.ready && !this.over, ok = mine && rules.fits(s, h.t).length > 0, up = this.pick === k
      const p = this.sp(h.x, h.y + (up ? 14 : ok ? 6 : 0), pl)
      if (ok) {
        const c = this.pos.get(k) ?? p
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.beginPath()
        ctx.roundRect(-U / 2 - 5, -U - 5, U + 10, U * 2 + 10, 9)
        ctx.fillStyle = up ? C.yellow : `rgba(255,225,77,${0.5 + 0.25 * Math.sin(t * 5)})`
        ctx.fill()
        ctx.restore()
      }
      go(k, p, up ? 16 : 0, this.angle(pl), 1, ok && !up ? Math.abs(Math.sin(t * 4 + h.x)) * 4 : 0)
    }
    for (const [k, m] of this.tiles3) if (!seen.has(k)) m.visible = false
    v.draw(ctx)
    if (this.pick) for (const e of this.choices()) {
      const tip = this.tips[e], p = this.spot(tip)
      circle(ctx, p.x, p.y, 15 + Math.sin(t * 7) * 2.5)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = C.ink
      ctx.stroke()
      label(ctx, String(s.ends[e]), p.x, p.y, 16, { angle: this.angle(s.turn), fill: C.ink, outline: null })
    }
    this.drawTurnBar(ctx, s.turn)
    if (!this.over) for (const pl of PLAYERS) {
      const mine = pl === s.turn, p = this.sp(this.W / 2, TEXT_Y, pl)
      if (mine && this.canDraw()) this.button(ctx, `Draw · ${s.stock.length} left`, this.drawAt, pl, C.yellow, 170)
      else label(ctx, mine ? (this.pick ? 'Choose an end' : 'Your turn') : 'Waiting…', p.x, p.y, 20, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
    } else for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, TEXT_Y, pl)
      label(ctx, `${rules.pips(s.hands[pl])} pips left`, p.x, p.y, 20, { angle: this.angle(pl) })
    }
  }

  tileOf(k) { return this.s.hands[this.s.turn].find(t => key(t) === k) }
  choices() {
    const t = this.tileOf(this.pick)
    return t ? rules.fits(this.s, t) : []
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.ready || this.over || this.time < this.busy) return
    if (this.pick) {
      const near = this.choices().map(e => ({ e, d: Math.hypot(this.spot(this.tips[e]).x - x, this.spot(this.tips[e]).y - y) })).sort((a, b) => a.d - b.d)[0]
      if (near && near.d < 46) return this.put(this.pick, near.e)
    }
    if (pl !== s.turn) return
    const l = this.lp(x, y, pl)
    if (this.canDraw()) {
      if (Math.abs(l.x - this.drawAt.x) < 90 && Math.abs(l.y - this.drawAt.y) < 30) {
        rules.draw(s)
        this.busy = this.time + 0.3
        sfx('tap')
        buzz(8)
        this.after(0.35, () => this.think())
      }
      return
    }
    const hit = this.hand(pl).filter(h => Math.abs(h.x - l.x) < Math.max(h.step / 2, 12) && Math.abs(h.y - l.y) < 30).sort((a, b) => Math.abs(a.x - l.x) - Math.abs(b.x - l.x))[0]
    if (!hit) return
    const k = key(hit.t), ends = rules.fits(s, hit.t)
    if (!ends.length) return sfx('tick')
    // With equal ends it makes no difference which number it meets, but where the line grows does.
    if (ends.length === 1) return this.put(k, ends[0])
    this.pick = this.pick === k ? null : k
    sfx('tick')
    buzz(6)
  }

  put(k, end) {
    const s = this.s, pl = s.turn, i = s.hands[pl].findIndex(t => key(t) === k)
    this.pick = null
    rules.play(s, i, end)
    this.lay()
    this.busy = this.time + FLY
    this.after(FLY * 0.7, () => {
      const p = this.spot(this.line[this.line.length - 1])
      this.spark(p.x, p.y, 0.5, C.white)
      sfx('hit')
      buzz(14)
    })
    this.after(FLY + 0.05, () => this.think())
  }

  /** Ends the game, or passes for a player who has nothing to play and nothing to draw. */
  think() {
    const s = this.s
    if (this.over) return
    if (s.over) {
      if (s.won !== null && s.hands[s.won].length) this.pop('Blocked!', { size: 36, color: C.yellow, hold: 0.8 })
      this.busy = Infinity
      return this.after(s.won !== null && !s.hands[s.won].length ? 0.1 : 1.2, () => {
        if (s.won !== null) {
          const p = this.sp(this.W / 2, 110, s.won)
          this.confetti(p.x, p.y, [PLAYER_COLOR[s.won], C.white, C.yellow], 40)
        }
        this.finish(s.won)
      })
    }
    if (s.stock.length || !rules.stuck(s)) return
    this.pop('No match · pass', { players: [s.turn], size: 30, color: C.white, at: { x: this.W / 2, y: TEXT_Y + 44 } })
    this.busy = this.time + 1
    this.after(0.9, () => {
      rules.pass(s)
      this.think()
    })
  }
}
