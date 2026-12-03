// Mini Shogi (rules in rules/shogi.js): Japanese chess on five by five. What you capture becomes yours to drop back.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { THREE, View3D, Pieces, canvasTexture, outline, toon } from '../three-kit.js'
import * as rules from '../rules/shogi.js'

const { N, SIZE, KINDS } = rules, SLIDE = 0.24
const TELL = {
  K: 'King · one step anywhere', G: 'Gold · one step, not slanting back', S: 'Silver · one step, slanting or forward', B: 'Bishop · any slanted line', R: 'Rook · any straight line',
  P: 'Pawn · one step forward', '+S': 'Promoted silver · like a gold', '+P': 'Promoted pawn · like a gold', '+B': 'Horse · bishop, or one step straight', '+R': 'Dragon · rook, or one step slanting',
}

/** The picture of a piece around (0, 0): a symbol, with the ways it moves as ticks around it. */
function paint(c, k) {
  const up = k[0] === '+', b = rules.base(k), ink = up ? '#C9273B' : C.ink
  c.lineJoin = c.lineCap = 'round'
  c.scale(1.16, 1.16)
  // Ways to move: triangles for one step, longer bars for a whole line.
  for (const [dx, dy] of rules.STEPS[k]) {
    c.save()
    c.translate(dx * 60, dy * 60 + 8)
    c.rotate(Math.atan2(dy, dx))
    c.beginPath()
    c.moveTo(14, 0)
    c.lineTo(-8, -13)
    c.lineTo(-8, 13)
    c.closePath()
    c.fillStyle = ink
    c.fill()
    c.restore()
  }
  for (const [dx, dy] of rules.SLIDES[k] ?? []) {
    const l = Math.hypot(dx, dy)
    c.beginPath()
    c.moveTo((dx / l) * 50, (dy / l) * 50 + 8)
    c.lineTo((dx / l) * 78, (dy / l) * 78 + 8)
    c.lineWidth = 15
    c.strokeStyle = ink
    c.stroke()
  }
  c.save()
  c.translate(0, 8)
  c.lineWidth = 6
  c.strokeStyle = C.ink
  const shape = (fill, pts) => {
    c.beginPath()
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.closePath()
    c.fillStyle = fill
    c.fill()
    c.stroke()
  }
  const ball = (fill, x, y, r) => {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fillStyle = fill
    c.fill()
    c.stroke()
  }
  if (b === 'K') shape('#FFC93D', [[-36, 28], [-40, -20], [-18, 2], [0, -36], [18, 2], [40, -20], [36, 28]])
  else if (b === 'G' || b === 'S') {
    const star = Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 16 : 35
      return [Math.cos(a) * r, Math.sin(a) * r]
    })
    if (b === 'G') shape('#FFC93D', star)
    else {
      // A silver moon.
      c.beginPath()
      c.arc(0, 0, 34, -0.9, 2.5)
      c.arc(-8, -12, 27, 1.9, -0.3, true)
      c.closePath()
      c.fillStyle = '#C3CEE8'
      c.fill()
      c.stroke()
    }
  } else if (b === 'R') {
    shape(up ? '#FF8FA0' : '#C98A4B', [[-30, 34], [-26, -6], [-34, -10], [-34, -34], [-18, -34], [-18, -22], [-8, -22], [-8, -34], [8, -34], [8, -22], [18, -22], [18, -34], [34, -34], [34, -10], [26, -6], [30, 34]])
  } else if (b === 'B') {
    c.beginPath()
    c.moveTo(0, -40)
    c.bezierCurveTo(34, -14, 34, 14, 14, 24)
    c.lineTo(26, 36)
    c.lineTo(-26, 36)
    c.lineTo(-14, 24)
    c.bezierCurveTo(-34, 14, -34, -14, 0, -40)
    c.fillStyle = up ? '#FF8FA0' : '#A88BF0'
    c.fill()
    c.stroke()
    c.beginPath()
    c.moveTo(4, -18)
    c.lineTo(-8, 6)
    c.stroke()
  } else {
    shape('#8FCB6B', [[-26, 34], [-14, 4], [14, 4], [26, 34]])
    ball('#8FCB6B', 0, -12, 19)
  }
  if (up) {
    c.font = '900 44px ui-rounded, system-ui, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 10
    c.strokeStyle = '#FFFDF7'
    c.strokeText('+', 28, -24)
    c.fillStyle = '#C9273B'
    c.fillText('+', 28, -24)
  }
  c.restore()
}

export class MiniShogi extends Scene {
  get countdown() { return false }
  get hint() { return 'Trap the king · drop the pieces you captured' }

  build() {
    this.s = rules.create()
    this.s.turn = Math.random() < 0.5 ? 0 : 1
    this.cell = Math.min((this.W - 26) / N, (this.field.h - 286) / N)
    this.pick = null
    this.ask = null
    this.walk = null
    this.last = null
    this.lost = []
    this.check = false
  }

  at(i) { return { x: this.w / 2 + (i % N - 2) * this.cell, y: this.midY + (Math.floor(i / N) - 2) * this.cell } }
  get handY() { return this.H - this.cell * 2.5 - 18 - 34 }
  handAt(pl, k) { return this.sp(this.W / 2 + (KINDS.indexOf(k) - 2) * Math.min(62, this.W * 0.17), this.handY, pl) }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, w = k * N, x = this.w / 2 - w / 2, y = this.midY - w / 2
    box(ctx, x - 13, y - 4, w + 26, w + 26, 'rgba(36,33,59,0.4)', { r: 16 })
    box(ctx, x - 13, y - 13, w + 26, w + 26, '#A8632F', { stroke: C.ink, line: 5, r: 16 })
    box(ctx, x - 5, y - 5, w + 10, w + 10, '#F3CF8A', { r: 8 })
    for (let i = 0; i < 9; i++) {
      ctx.beginPath()
      ctx.moveTo(x, y + 14 + i * (w / 9))
      ctx.bezierCurveTo(x + w * 0.3, y + 2 + i * (w / 9), x + w * 0.6, y + 30 + i * (w / 9), x + w, y + 12 + i * (w / 9))
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(190,130,60,0.25)'
      ctx.stroke()
    }
    for (const pl of PLAYERS) {
      // The far row, where pieces promote.
      box(ctx, x, pl ? y : y + w - k, w, k, PLAYER_COLOR[pl] + '38')
      const a = this.handAt(pl, 'R'), b = this.handAt(pl, 'P'), p = { x: Math.min(a.x, b.x), y: a.y }
      box(ctx, p.x - 32, p.y - 28, Math.abs(a.x - b.x) + 64, 62, 'rgba(36,33,59,0.4)', { r: 18 })
      box(ctx, p.x - 32, p.y - 32, Math.abs(a.x - b.x) + 64, 62, '#C98A4B', { stroke: C.ink, line: 4, r: 18 })
      box(ctx, p.x - 26, p.y - 26, Math.abs(a.x - b.x) + 52, 50, '#E2AE6C', { r: 13 })
    }
    ctx.beginPath()
    for (let i = 0; i <= N; i++) {
      ctx.moveTo(x + i * k, y)
      ctx.lineTo(x + i * k, y + w)
      ctx.moveTo(x, y + i * k)
      ctx.lineTo(x + w, y + i * k)
    }
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#8A5A2B'
    ctx.stroke()
  }

  piece3(kind) {
    const pl = +kind.at(-1), k = kind.slice(0, -1), r = this.cell * 0.46 * ({ K: 1, P: 0.86, '+P': 0.86 }[k] ?? 0.94), g = new THREE.Group()
    const s = new THREE.Shape()
    s.moveTo(0, r)
    s.lineTo(r * 0.72, r * 0.62)
    s.lineTo(r * 0.9, -r * 0.9)
    s.lineTo(-r * 0.9, -r * 0.9)
    s.lineTo(-r * 0.72, r * 0.62)
    s.closePath()
    const geo = new THREE.ExtrudeGeometry(s, { depth: 8, bevelThickness: 2, bevelSize: 2, bevelSegments: 2 })
    geo.rotateX(-Math.PI / 2)
    const m = outline(new THREE.Mesh(geo, toon(pl ? '#FF8B96' : '#7FB4FF')), [1.07, 1.2, 1.07])
    m.castShadow = true
    g.add(m)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(256, 256, c => {
      c.translate(128, 128)
      c.beginPath()
      c.moveTo(0, -116)
      c.lineTo(84, -72)
      c.lineTo(104, 106)
      c.lineTo(-104, 106)
      c.lineTo(-84, -72)
      c.closePath()
      c.fillStyle = k[0] === '+' ? '#FFE27A' : '#FFF3D6'
      c.fill()
      c.lineWidth = 9
      c.strokeStyle = PLAYER_COLOR[pl]
      c.stroke()
      paint(c, k)
    }) }))
    face.rotation.x = -Math.PI / 2
    face.position.y = 10.8
    g.add(face)
    g.userData.yaw = this.angle(pl)
    return g
  }

  build3D() {
    const v = new View3D(this, { floor: false })
    this.pieces3 = new Pieces(v, kind => this.piece3(kind))
    return v
  }

  get busy() { return this.walk || this.over || this.s.over || this.ask }
  get all() { return this.busy ? [] : rules.moves(this.s) }
  mine(m) { return this.pick !== null && (this.pick.hand ? m.drop === this.pick.hand : m.from === this.pick.i) }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D()), t = this.time, w = this.walk, s = this.s, k = this.cell
    for (const i of this.last ?? []) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, 'rgba(255,201,61,0.65)', { r: 6 })
    }
    this.pieces3.begin()
    s.board.forEach((p, i) => {
      if (!p) return
      let q = this.at(i), y = 0
      if (w && w.m.from === i) {
        const u = Math.min(1, (t - w.t0) / SLIDE), e = 1 - (1 - u) ** 2, b = this.at(w.m.to)
        q = { x: q.x + (b.x - q.x) * e, y: q.y + (b.y - q.y) * e }
        y = Math.sin(u * Math.PI) * 16
      } else if (this.pick?.i === i || this.ask?.[0].from === i) y = 8 + Math.sin(t * 8) * 3
      else if (this.over && this.won === p.pl) y = Math.abs(Math.sin(t * 7 + i)) * 12
      if (this.check && p.k === 'K' && p.pl === s.turn && !this.over) q = { x: q.x + Math.sin(t * 34) * 1.8, y: q.y }
      this.pieces3.put(p.k + p.pl, q, y)
    })
    const counts = []
    for (const pl of PLAYERS) for (const kind of KINDS) {
      let n = s.hands[pl].filter(h => h === kind).length
      const p = this.handAt(pl, kind)
      if (w?.m.drop === kind && s.turn === pl) n--
      if (n > 0) {
        this.pieces3.put(kind + pl, p, this.pick?.hand === kind && s.turn === pl ? 10 + Math.sin(t * 8) * 3 : 0, Math.min(0.84, 46 / k))
        if (n > 1) counts.push([p, n, pl])
      }
    }
    if (w?.m.drop) {
      const u = Math.min(1, (t - w.t0) / SLIDE), a = this.handAt(s.turn, w.m.drop), b = this.at(w.m.to)
      this.pieces3.put(w.m.drop + s.turn, { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, Math.sin(u * Math.PI) * 50)
    }
    this.lost = this.lost.filter(f => t - f.t0 < 0.5)
    for (const f of this.lost) {
      const u = (t - f.t0) / 0.5, a = this.at(f.i), b = this.handAt(f.pl, rules.base(f.k)), m = this.pieces3.put(f.k + (1 - f.pl), { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, Math.sin(u * Math.PI) * 90)
      m.rotation.y += u * Math.PI
    }
    v.draw(ctx)
    for (const [p, n, pl] of counts) {
      const s2 = pl ? -1 : 1
      circle(ctx, p.x + s2 * 18, p.y - s2 * 18, 12)
      ctx.fillStyle = C.yellow
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      label(ctx, `${n}`, p.x + s2 * 18, p.y - s2 * 18, 15, { angle: this.angle(pl), fill: C.ink, outline: null })
    }
    if (this.pick) for (const to of new Set(this.all.filter(m => this.mine(m)).map(m => m.to))) {
      const p = this.at(to), hit = s.board[to]
      circle(ctx, p.x, p.y, hit ? k * 0.45 : k * 0.13 + Math.sin(t * 6 + to) * 1.5)
      if (!hit) {
        ctx.fillStyle = this.pick.hand ? C.yellow : C.white
        ctx.fill()
      }
      ctx.lineWidth = hit ? 8 : 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      if (hit) {
        ctx.lineWidth = 4
        ctx.strokeStyle = C.yellow
        ctx.stroke()
      }
    }
    this.drawTurnBar(ctx, s.turn)
    if (this.ask) {
      this.button(ctx, 'Promote', this.askAt(0), s.turn, C.yellow, 118)
      this.button(ctx, 'Keep', this.askAt(1), s.turn, '#FFFDF7', 118)
    } else {
      this.drawTurnText(ctx, s.turn, 34, this.check ? 'Save your king!' : 'Your turn')
      const kind = this.pick?.hand ?? s.board[this.pick?.i]?.k, p = this.sp(this.W / 2, 62, s.turn)
      if (kind) label(ctx, this.pick.hand ? `Drop it · ${TELL[kind]}` : TELL[kind], p.x, p.y, 14, { angle: this.angle(s.turn), fill: '#FFE9A8' })
    }
  }

  askAt(i) { return { x: this.W / 2 + (i ? 66 : -66), y: 42 } }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (this.ask) {
      const l = this.lp(x, y, s.turn)
      for (const i of [0, 1]) {
        const a = this.askAt(i)
        if (Math.abs(l.x - a.x) > 62 || Math.abs(l.y - a.y) > 30) continue
        const m = this.ask.find(m => m.up === !i)
        this.ask = null
        return this.move(m)
      }
      this.ask = null
      return
    }
    if (this.busy) return
    const k = this.cell, cx = Math.floor((x - this.w / 2) / k + N / 2), cy = Math.floor((y - this.midY) / k + N / 2)
    const i = cx >= 0 && cy >= 0 && cx < N && cy < N ? cy * N + cx : null
    if (i !== null && this.pick) {
      const ms = this.all.filter(m => this.mine(m) && m.to === i)
      if (ms.length) {
        // Only a silver may rather stay as it is.
        if (ms.length === 2 && s.board[ms[0].from].k === 'S') {
          this.pick = null
          this.ask = ms
          return sfx('tick')
        }
        return this.move(ms.find(m => m.up) ?? ms[0])
      }
    }
    const was = this.pick
    this.pick = null
    if (i !== null && s.board[i]?.pl === s.turn && was?.i !== i) this.pick = { i }
    else if (i === null) {
      const kind = KINDS.find(h => {
        const p = this.handAt(s.turn, h)
        return s.hands[s.turn].includes(h) && Math.hypot(p.x - x, p.y - y) < 32
      })
      if (kind && was?.hand !== kind) this.pick = { hand: kind }
    }
    sfx('tick')
    buzz(6)
  }

  move(m) {
    const s = this.s, pl = s.turn
    this.pick = null
    this.walk = { m, t0: this.time }
    this.after(SLIDE, () => {
      const p = this.at(m.to), taken = rules.play(s, m)
      this.walk = null
      this.last = m.drop ? [m.to] : [m.from, m.to]
      if (taken) {
        this.lost.push({ k: taken.k, pl, i: m.to, t0: this.time })
        this.spark(p.x, p.y, 1, C.yellow)
        this.puff(p.x, p.y, '#FFF6E4', 12, 6)
        this.shake(5)
        sfx('hit')
        this.joy = { pl, t: this.time }
      } else sfx(m.drop ? 'hit' : 'tap')
      if (m.up) {
        this.spark(p.x, p.y, 0.9, '#FF6B7E')
        this.pop('Promoted!', { players: [pl], size: 32, color: C.yellow, hold: 0.3 })
      }
      buzz(12)
      this.check = !s.over && rules.inCheck(s.board, s.turn)
      if (this.check) {
        this.pop('Check!', { size: 38, color: C.red, hold: 0.4 })
        sfx('count')
      }
      if (!s.over) return
      const won = s.won
      this.pop({ mate: 'Checkmate!', stuck: 'No move left!', repeat: 'The same again: a draw' }[s.why], { ...(won === null ? {} : { players: [won] }), size: 36, color: C.yellow, hold: 1 })
      if (won !== null) this.confetti(p.x, p.y, [PLAYER_COLOR[won], C.white, C.yellow], 40)
      this.finish(won)
    })
  }
}
