// Archery: slide to aim, lift your finger to shoot. The same three targets slide along the middle for
// both players; small ones pay more and a bull's-eye pays double. 40 seconds.

import { Scene, PLAYERS, leader, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, label } from '../draw.js'
import { THREE, View3D, Pieces, puck, blob, toon, outline, canvasTexture } from '../three-kit.js'

const DURATION = 40, RELOAD = 0.4, ARROW = 820, BOW_Y = 62
const LANES = [{ dy: -62, r: 30, points: 2, v: 85 }, { dy: 0, r: 20, points: 5, v: 150 }, { dy: 62, r: 30, points: 2, v: 85 }]

export class Archery extends Scene {
  get hint() { return 'Slide to aim · lift to shoot · small targets pay more' }

  build() {
    this.timeLeft = DURATION
    this.score = [0, 0]
    this.scoreFx = [{ scale: 1 }, { scale: 1 }]
    this.bows = PLAYERS.map(() => ({ x: this.W / 2, id: null, reload: 0, pull: 0 }))
    this.arrows = []
    // Mirrored start: the two outer lanes run in opposite directions, so nobody gets the easier one.
    this.targets = LANES.map((l, i) => ({ ...l, x: this.W * [0.3, 0.5, 0.7][i], dir: [1, Math.random() < 0.5 ? 1 : -1, -1][i], hitAt: -9, down: false }))
  }

  at(t) { return { x: this.field.x + t.x, y: this.midY + t.dy } }

  drawStatic(ctx) {
    ctx.fillStyle = '#7CC56B'
    ctx.fillRect(0, 0, this.w, this.h)
    for (let y = 0; y < this.h; y += 56) box(ctx, 0, y, this.w, 28, 'rgba(255,255,255,0.08)')
    for (const l of LANES) {
      box(ctx, this.field.x - 4, this.midY + l.dy - 9, this.W + 8, 18, '#B98A5E', { stroke: C.ink, line: 3, r: 9 })
    }
    // Flowers, away from the shooting lines.
    for (let i = 0; i < 18; i++) {
      const x = (i * 83) % this.w, y = this.midY + (i % 2 ? 1 : -1) * (120 + ((i * 47) % Math.max(40, this.H - 150)))
      for (let k = 0; k < 5; k++) {
        ctx.beginPath()
        ctx.arc(x + Math.cos(k * 1.257) * 5, y + Math.sin(k * 1.257) * 5, 4, 0, Math.PI * 2)
        ctx.fillStyle = i % 3 ? '#FFFFFF' : '#FF9EB8'
        ctx.fill()
      }
      ctx.beginPath()
      ctx.arc(x, y, 3.5, 0, Math.PI * 2)
      ctx.fillStyle = C.yellow
      ctx.fill()
    }
    for (const pl of PLAYERS) this.local(ctx, pl, () => seg(ctx, 0, BOW_Y + 40, this.W, BOW_Y + 40, PLAYER_COLOR[pl], 5))
  }

  arrow3(color) {
    const g = new THREE.Group()
    const shaft = outline(new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 40, 8), toon('#E2B873')), [1.9, 1.02, 1.9])
    shaft.rotation.x = Math.PI / 2
    const tip = outline(new THREE.Mesh(new THREE.ConeGeometry(5, 12, 10), toon('#FFFDF7')), [1.25, 1.1, 1.25])
    tip.rotation.x = -Math.PI / 2
    tip.position.z = -25
    const tail = new THREE.Mesh(new THREE.BoxGeometry(12, 2, 12), toon(color))
    tail.position.z = 18
    g.add(shaft, tip, tail)
    return g
  }

  build3D() {
    const v = new View3D(this)
    const rings = canvasTexture(256, 256, (c, w) => {
      for (const [k, fill] of [[0.5, '#FFFFFF'], [0.4, C.red], [0.29, '#FFFFFF'], [0.18, C.red]]) {
        c.beginPath()
        c.arc(w / 2, w / 2, w * k, 0, Math.PI * 2)
        c.fillStyle = fill
        c.fill()
        c.lineWidth = 5
        c.strokeStyle = C.ink
        c.stroke()
      }
    })
    this.targets3 = this.targets.map(t => v.add(puck('#FFFFFF', t.r, 12, rings)))
    this.blobs3 = PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 24, this.angle(pl))))
    this.bows3 = PLAYERS.map(pl => {
      const bow = outline(new THREE.Mesh(new THREE.TorusGeometry(26, 3.5, 10, 24, Math.PI), toon('#8A5A3B')), [1.06, 1.06, 1.3])
      bow.rotation.x = -Math.PI / 2
      bow.castShadow = true
      const g = new THREE.Group()
      const string = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 52, 6), toon('#FFFDF7'))
      string.rotation.z = Math.PI / 2
      g.add(bow, string)
      g.rotation.y = this.angle(pl)
      return v.add(g)
    })
    this.arrows3 = new Pieces(v, pl => this.arrow3(PLAYER_COLOR[pl]))
    return v
  }

  draw(ctx) {
    const v = (this.v3 ??= this.build3D())
    this.targets.forEach((t, i) => {
      const m = this.targets3[i], k = this.time - t.hitAt
      // A struck target spins up into the air and shrinks away; a new one pops in.
      v.at(m, this.at(t), t.down ? Math.sin(Math.min(1, k / 0.45) * Math.PI) * 60 : 4)
      m.rotation.x = t.down ? k * 16 : 0
      m.scale.setScalar(t.down ? Math.max(0.001, 1 - k / 0.45) : Math.min(1, Math.max(0.001, (k - 0.8) / 0.15)))
    })
    this.arrows3.begin()
    for (const a of this.arrows) this.arrows3.put(a.pl, a, 14).rotation.y = this.angle(a.pl)
    for (const pl of PLAYERS) {
      const b = this.bows[pl]
      v.at(this.blobs3[pl], this.sp(b.x, BOW_Y - 22, pl))
      v.at(this.bows3[pl], this.sp(b.x, BOW_Y, pl), 18)
      const aim = this.targets[1], p = this.at(aim), me = this.sp(b.x, BOW_Y - 22, pl)
      this.blobs3[pl].look(p.x - me.x, p.y - me.y)
      if (b.reload <= 0) this.arrows3.put(pl, this.sp(b.x, BOW_Y + 8 - b.pull * 12, pl), 18).rotation.y = this.angle(pl)
    }
    v.draw(ctx)
    for (const pl of PLAYERS) {
      const b = this.bows[pl]
      if (b.id !== null && b.reload <= 0) {
        const p = this.sp(b.x, BOW_Y + 46, pl), q = this.sp(b.x, this.H - 110, pl)
        ctx.save()
        ctx.setLineDash([4, 12])
        seg(ctx, p.x, p.y, q.x, q.y, 'rgba(255,255,255,0.7)', 4)
        ctx.restore()
      }
      const s = this.sp(this.W - 34, this.H - 130, pl), t = this.sp(34, this.H - 130, pl)
      label(ctx, String(this.score[pl]), s.x, s.y, 42, { fill: PLAYER_COLOR[pl], angle: this.angle(pl), scale: this.scoreFx[pl].scale })
      label(ctx, String(Math.max(0, Math.ceil(this.timeLeft))), t.x, t.y, 28, { angle: this.angle(pl), fill: this.timeLeft < 10 ? C.yellow : C.white })
    }
  }

  touchDown(id, x, y, pl) {
    const b = this.bows[pl]
    if (b.id !== null) return
    b.id = id
    this.tween(b, 'pull', 1, 0.2)
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const b = this.bows[pl]
    if (b.id === id) b.x = Math.max(20, Math.min(this.W - 20, this.lp(x, y, pl).x))
  }

  touchUp(id, x, y, pl) {
    const b = this.bows[pl]
    if (b.id !== id) return
    b.id = null
    this.tween(b, 'pull', 0, 0.08)
    if (b.reload > 0) return
    b.reload = RELOAD
    this.arrows.push({ pl, ...this.sp(b.x, BOW_Y + 10, pl) })
    sfx('shoot')
  }

  tick(dt) {
    this.timeLeft -= dt
    for (const b of this.bows) b.reload -= dt
    for (const t of this.targets) {
      if (t.down) {
        if (this.time - t.hitAt > 0.8) {
          t.down = false
          t.x = t.r + Math.random() * (this.W - 2 * t.r)
        }
        continue
      }
      t.x += t.dir * t.v * dt
      if (t.x < t.r || t.x > this.W - t.r) {
        t.x = Math.max(t.r, Math.min(this.W - t.r, t.x))
        t.dir = -t.dir
      }
    }
    this.arrows = this.arrows.filter(a => {
      const step = this.sv(0, ARROW * dt, a.pl).y, from = a.y
      a.y += step
      // Nearest target whose center line this arrow crossed in this frame.
      const hit = this.targets.filter(t => !t.down && Math.abs(this.at(t).x - a.x) < t.r && (this.at(t).y - from) * (this.at(t).y - a.y) <= 0)
        .sort((p, q) => Math.abs(this.at(p).y - from) - Math.abs(this.at(q).y - from))[0]
      if (hit) {
        this.strike(hit, a)
        return false
      }
      return a.y > this.field.y - 60 && a.y < this.field.y + this.field.h + 60
    })
    if (this.timeLeft <= 0) this.finish(leader(this.score))
  }

  strike(t, a) {
    const p = this.at(t), bull = Math.abs(p.x - a.x) < t.r * 0.36, points = t.points * (bull ? 2 : 1)
    t.down = true
    t.hitAt = this.time
    this.score[a.pl] += points
    this.bump(this.scoreFx[a.pl])
    this.confetti(p.x, p.y, [PLAYER_COLOR[a.pl], C.white, C.yellow], bull ? 30 : 14)
    this.pop(bull ? `Bull's-eye +${points}` : `+${points}`, { players: [a.pl], at: { x: this.W / 2, y: this.H * 0.5 }, size: bull ? 34 : 38, color: C.yellow, hold: 0.2 })
    buzz(bull ? 40 : 22)
  }
}
