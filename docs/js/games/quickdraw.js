// Quick Draw: wait for the signal, then tap first. Tapping too soon gives the point away. From the second round on, false
// signals flash up that only look like TAP. First to 3.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { View3D, blob } from '../three-kit.js'

const WIN = 3, FAKES = ['TOP!', 'TIP!', 'NAP!', 'TAXI!', 'MAP!', 'TAPE!'], FAKE_TIME = 0.55

export class QuickDraw extends Scene {
  get hint() { return 'Wait for TAP! · then tap first · any other word is a trick' }
  get crowd() { return [[44, this.W]] }

  build() {
    this.score = [0, 0]
    this.state = 'idle'
    this.flash = 0
    this.hop = [0, 0]
  }

  begin() { this.arm() }

  arm() {
    this.state = 'wait'
    this.goAt = this.time + 1.5 + Math.random() * 3
    // No trick in the first round; later up to two, well before the real signal.
    this.fakes = []
    const n = this.score[0] + this.score[1] ? Math.floor(Math.random() * 3) : 0
    for (let k = 0; k < n; k++) {
      this.fakes.push({ at: this.goAt, word: FAKES[Math.floor(Math.random() * FAKES.length)] })
      this.goAt += 1.2 + Math.random() * 1.2
    }
  }

  // High noon in the desert.
  drawStatic(ctx) { this.ground(ctx, 'western') }

  draw(ctx) {
    const go = this.state === 'go'
    const [tint, ray] = go ? ['rgba(55,178,108,0.82)', 'rgba(255,255,255,0.16)'] : this.state === 'wait' ? ['rgba(48,22,60,0.5)', 'rgba(255,255,255,0.05)'] : ['rgba(48,22,60,0)', 'rgba(255,255,255,0.1)']
    ctx.fillStyle = tint
    ctx.fillRect(0, 0, this.w, this.h)
    // Rays turning slowly while they wait, fast when it is time.
    ctx.fillStyle = ray
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + this.time * (go ? 1.2 : 0.12)
      ctx.beginPath()
      ctx.moveTo(this.w / 2, this.midY)
      ctx.lineTo(this.w / 2 + Math.cos(a) * this.h, this.midY + Math.sin(a) * this.h)
      ctx.lineTo(this.w / 2 + Math.cos(a + 0.26) * this.h, this.midY + Math.sin(a + 0.26) * this.h)
      ctx.fill()
    }
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash})`
      ctx.fillRect(0, 0, this.w, this.h)
    }
    const v = (this.v3 ??= new View3D(this, { floor: false }))
    this.blobs3 ??= PLAYERS.map(pl => v.add(blob(PLAYER_COLOR[pl], 38, this.angle(pl))))
    for (const pl of PLAYERS) {
      const m = this.blobs3[pl]
      v.at(m, this.sp(this.W / 2, this.H * 0.3, pl), this.hop[pl] * 60)
      m.look(0, pl === 0 ? -1 : 1)
      m.sad(this.state === 'result' && this.loser === pl)
    }
    v.draw(ctx)
    // Cowboy hats, tipped up by a win.
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, this.H * 0.3 + 30 + this.hop[pl] * 16, pl, () => {
      const lost = this.state === 'result' && this.loser === pl
      ctx.rotate(lost ? 0.35 : Math.sin(this.time * 2 + pl) * 0.05)
      for (const [x, y, w, h, r] of [[-19, -24, 38, 28, 12], [-38, -3, 76, 12, 6]]) box(ctx, x, y, w, h, '#A8642F', { stroke: C.ink, line: 3.5, r })
      box(ctx, -19, -7, 38, 6, PLAYER_COLOR[pl], { r: 1 })
    })
    for (const pl of PLAYERS) {
      const angle = this.angle(pl)
      const t = this.sp(this.W / 2, this.H * 0.62, pl)
      const fake = this.state === 'wait' && this.fakes.find(f => this.time >= f.at && this.time < f.at + FAKE_TIME)
      if (fake) label(ctx, fake.word, t.x, t.y, 90, { angle, fill: '#FF9F43' })
      else if (this.state === 'wait') label(ctx, 'Wait for it…', t.x, t.y, 34, { angle, fill: 'rgba(255,255,255,0.8)' })
      if (go) label(ctx, 'TAP!', t.x, t.y, 90, { angle, fill: C.yellow })
    }
    this.drawScore(ctx, this.score, this.H - 30, 26)
  }

  tick() {
    if (this.state === 'wait' && this.time >= this.goAt) {
      this.state = 'go'
      this.goTime = this.time
      this.flash = 0.8
      this.tween(this, 'flash', 0, 0.25)
      buzz(40)
    }
  }

  touchDown(id, x, y, pl) {
    if (this.state === 'wait') this.award(other(pl), 'Point!', 'Too soon!')
    else if (this.state === 'go') this.award(pl, `${Math.round((this.time - this.goTime) * 1000)} ms`, 'Too slow!')
  }

  award(winner, cheer, jeer) {
    const loser = other(winner)
    this.state = 'result'
    this.loser = loser
    this.score[winner]++
    this.pop(cheer, { players: [winner], size: 40, color: C.yellow })
    this.pop(jeer, { players: [loser], size: 40 })
    this.hop[winner] = 1
    this.tween(this.hop, winner, 0, 0.4)
    buzz(30)
    if (this.score[winner] >= WIN) return this.finish(winner)
    this.after(1.6, () => this.arm())
  }
}
