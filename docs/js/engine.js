// Base for every mini-game. The screen is split at the middle: Blue owns the bottom half, Red the top.
//
// Each half has *local* coordinates as seen by its owner: x from their left, y from their end of the
// field towards the middle (y grows towards the center line). Games describe one half in local terms
// and `sp` mirrors it for Red. Canvas coordinates are y-down.

import { World } from './physics.js'
import { disposeScene } from './three-kit.js'
import { C, FONT, PLAYER_COLOR, blinking, box, fans, label, nextFrame, ribbon, scenery, wrapLines } from './draw.js'
import { sfx } from './sound.js'
import { store } from './store.js'
import { drawAmbience } from './ambience.js'
import { blobSVG } from './icons.js'
import { layout } from './screen.js'

export { sfx }

export const BLUE = 0, RED = 1, PLAYERS = [BLUE, RED]
export const other = pl => 1 - pl
export const leader = s => (s[0] === s[1] ? null : s[0] > s[1] ? BLUE : RED)

/** A physical bump: vibration where the browser has it (not iOS Safari), plus a sound as strong as it is long. */
export function buzz(ms = 15) {
  if (store.vibration) navigator.vibrate?.(ms)
  sfx(ms <= 8 ? 'tick' : ms <= 18 ? 'tap' : ms <= 35 ? 'hit' : 'big')
}

const SLOW = 0.75, SWOOP = 0.9
const easeOut = k => 1 - (1 - k) * (1 - k)
const clamp01 = k => Math.max(0, Math.min(1, k))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Illustrated scenery: each picture is one player's end, and the color shows until it loads. */
/** Seconds the coin toss takes. */
const COIN = 1.5
export const SCENERY = {
  tables: { picnic: '#CFE6D0', cafe: '#A4663C', beach: '#F8D58C', room: '#26307F', tea: '#A0AB7E' },
  grounds: { meadow: '#8BC63F', desert: '#FF9F4F', sea: '#3FD3DE', stage: '#2C2478', sky: '#4FB4FF', carnival: '#FFE3C4', forest: '#3E8F6B', dojo: '#E6D3A6', snow: '#E3F0FC', space: '#1C2A64', kitchen: '#D8E6CF', courtyard: '#B5ABB4', gym: '#F0B860', haunted: '#33234A', candy: '#FCC5D4', arcade: '#085A6B', railway: '#B5DA77', jungle: '#AAC433', lab: '#C5C4ED', festival: '#173073', vault: '#768374', garden: '#9FDC96', western: '#F7BE82', lake: '#4CADE6', city: '#C2B8AF', pool: '#A1E1FD' },
}
const pictures = {}
const CROWD = ['#FFC93D', '#6CCB86', '#FF9E5E', '#B98CFF', '#FF9EB8', '#6FD3E0']

export class Scene {
  get hint() { return '' }
  /** Turn-based games start at once instead of counting down. */
  get countdown() { return true }

  /** Lays out the field and builds the game. Called once by the host. `notch`: nothing that matters may go in the margin. */
  start(w, h, insets, dpr) {
    // Symmetric field so neither player gets a bigger half.
    const edge = Math.max(insets.top, insets.bottom, 24) + 8, fit = layout(w, h, edge, this.minHalf)
    this.w = fit.w
    this.h = fit.h
    this.field = fit.field
    this.notch = edge > 44
    this.W = this.field.w
    this.H = this.field.h / 2
    this.midY = this.field.y + this.H
    this.world = new World()
    this.world.onHit = (...hit) => this.impact(...hit)
    this.time = 0
    this.live = false
    this.over = false
    this.timers = []
    this.tweens = []
    this.fx = []
    this.owner = new Map()
    this.presses = new Map()
    this.lastTap = [null, null]
    this.popAt = [-9, -9]
    this.tallies = null
    this.hintAlpha = 1
    this.shakeAmp = 0
    this.slow = 0
    this.onFinish = null
    this.dpr = dpr * fit.k
    this.build()
    this.paintBackground()
    if (this.countdown) this.runCountdown()
    else {
      const starter = [this.s?.turn, this.state?.turn, this.turn].find(v => v === 0 || v === 1)
      const toss = this.coinToss && starter !== undefined && !calm()
      if (toss) this.tossCoin(starter)
      this.after(toss ? COIN : 0, () => {
        this.live = true
        this.begin()
      })
      this.after(2.8, () => this.tween(this, 'hintAlpha', 0, 0.4))
    }
  }

  /** Renders `drawStatic` once into an offscreen canvas; call again when the scenery changes. */
  paintBackground() {
    const { w, h, dpr } = this
    this.bg = document.createElement('canvas')
    this.bg.width = Math.round(w * dpr)
    this.bg.height = Math.round(h * dpr)
    const ctx = this.bg.getContext('2d')
    ctx.scale(dpr, dpr)
    ctx.fillStyle = C.ink
    ctx.fillRect(0, 0, w, h)
    this.drawStatic(ctx)
    // Soft light in the middle and darker corners, so flat fields look lit.
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.15, w / 2, h / 2, h * 0.62)
    g.addColorStop(0, 'rgba(255,255,255,0.07)')
    g.addColorStop(0.55, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(36,33,59,0.2)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    // Comic-book dots growing towards the corners, except over boards.
    if (!this.countdown) return
    ctx.fillStyle = 'rgba(36,33,59,0.07)'
    for (let y = 5, row = 0; y < h; y += 10, row++) for (let x = row % 2 ? 10 : 5; x < w; x += 10) {
      const d = Math.hypot((x / w - 0.5) * 1.5, y / h - 0.5) * 2
      if (d < 1) continue
      ctx.beginPath()
      ctx.arc(x, y, Math.min(4.2, (d - 1) * 9), 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Hooks for games.
  /** Whether a coin shows who starts, in turn-based games where chance decides. */
  get coinToss() { return true }
  build() {}
  /** Frees 3D resources when the game is left. */
  dispose() {
    if (this.v3) disposeScene(this.v3.scene)
  }
  drawStatic(ctx) {}
  draw(ctx) {}
  begin() {}
  tick(dt) {}
  touchDown(id, x, y, pl, t) {}
  touchMove(id, x, y, pl, t) {}
  touchUp(id, x, y, pl, t) {}

  // MARK: Halves

  sp(lx, ly, pl) {
    const f = this.field
    return pl === BLUE ? { x: f.x + lx, y: f.y + f.h - ly } : { x: f.x + f.w - lx, y: f.y + ly }
  }

  lp(x, y, pl) {
    const f = this.field
    return pl === BLUE ? { x: x - f.x, y: f.y + f.h - y } : { x: f.x + f.w - x, y: y - f.y }
  }

  sv(vx, vy, pl) {
    return pl === BLUE ? { x: vx, y: -vy } : { x: -vx, y: vy }
  }

  angle(pl) { return pl === BLUE ? 0 : Math.PI }

  /** The same picture from both ends, each half facing its player. `kind` is a folder in img/. */
  scenery(ctx, kind, theme) {
    const { w, h } = this, half = h / 2
    ctx.fillStyle = SCENERY[kind][theme]
    ctx.fillRect(0, 0, w, h)
    const img = (pictures[theme] ??= Object.assign(new Image(), { src: `img/${kind}/${theme}.webp` }))
    if (!img.complete) img.addEventListener('load', () => {
      this.paintBackground()
      if (this.v3?.floorMat?.map) this.v3.refresh()
    }, { once: true })
    if (!img.naturalWidth) return
    for (const pl of PLAYERS) {
      ctx.save()
      ctx.translate(w / 2, half)
      ctx.rotate(this.angle(pl))
      const size = Math.max(w, half)
      ctx.beginPath()
      ctx.rect(-w / 2, -1, w, half + 1)
      ctx.clip()
      ctx.drawImage(img, -size / 2, half - size, size, size)
      ctx.restore()
    }
  }

  /** Open ground for action games (see SCENERY). */
  ground(ctx, theme) { this.scenery(ctx, 'grounds', theme) }

  /** A table for board games: the same picture from both ends, with a placemat in each player's color. */
  tabletop(ctx, theme) {
    this.scenery(ctx, 'tables', theme)
    const { w, h } = this, half = h / 2
    for (const pl of PLAYERS) {
      ctx.save()
      ctx.translate(w / 2, half)
      ctx.rotate(this.angle(pl))
      for (const [grow, fill] of [[4, C.ink], [0, PLAYER_COLOR[pl]]]) {
        ctx.beginPath()
        ctx.ellipse(0, half + 8, w * 0.25 + grow, Math.min(86, this.H * 0.22) + grow, 0, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
      }
      ctx.beginPath()
      ctx.ellipse(0, half + 8, w * 0.25 - 9, Math.min(86, this.H * 0.22) - 9, 0, 0, Math.PI * 2)
      ctx.setLineDash([9, 8])
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'
      ctx.stroke()
      ctx.restore()
    }
  }

  /** The green cloth of a card table, `half` high on both sides of the middle line. */
  feltMat(ctx, half) {
    const w = Math.min(this.w - 16, 480), x = (this.w - w) / 2
    box(ctx, x, this.midY - half, w, half * 2, '#8A5230', { stroke: C.ink, line: 4, r: 30 })
    box(ctx, x + 7, this.midY - half + 7, w - 14, half * 2 - 14, '#3E9A6C', { stroke: 'rgba(36,33,59,0.45)', line: 3, r: 24 })
    ctx.beginPath()
    ctx.roundRect(x + 17, this.midY - half + 17, w - 34, half * 2 - 34, 17)
    ctx.setLineDash([9, 8])
    ctx.lineWidth = 2.5
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'
    ctx.stroke()
    ctx.setLineDash([])
  }

  /**
   * Moves the context to where card `key` is on its way to (x, y), turned by `a`, and returns whether its face shows: a
   * card glides to each new place, turns over when `up` changes, and comes from the deck when it is new. A card that
   * lies face down jumps, or its owner's opponent could follow it through a shuffle. No key: just put it there.
   */
  slideCard(ctx, key, x, y, a, up) {
    const all = (this.carried ??= new Map()), t = this.time
    let q = key === null ? { x, y, a, f: up ? 1 : -1 } : all.get(key)
    if (!q || t - q.t > 0.25) all.set(key, (q = { x: this.w / 2 - 130, y: this.midY, a, f: -1, t, dealt: true }))
    if (key !== null) {
      const dt = Math.min(0.05, t - q.t), k = !up && q.f <= -1 && !q.dealt ? 1 : 1 - Math.exp(-dt * (q.dealt ? 8 : 14))
      q.x += (x - q.x) * k
      q.y += (y - q.y) * k
      q.a += Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)) * k
      if (Math.hypot(x - q.x, y - q.y) < 2) q.dealt = false
      if (!q.dealt || !up) q.f = Math.max(-1, Math.min(1, q.f + (up ? 9 : -9) * dt))
      else if (Math.hypot(x - q.x, y - q.y) < 60) q.f = Math.min(1, q.f + 9 * dt)
      q.t = t
    }
    ctx.translate(q.x, q.y)
    ctx.rotate(q.a)
    ctx.scale(Math.max(0.06, Math.abs(q.f)), 1)
    return q.f > 0
  }

  /** Runs `paint` with the context mapped to the player's local coordinates. Mirrored: shapes only, no text. */
  local(ctx, pl, paint) {
    const f = this.field
    ctx.save()
    if (pl === BLUE) {
      ctx.translate(f.x, f.y + f.h)
      ctx.scale(1, -1)
    } else {
      ctx.translate(f.x + f.w, f.y)
      ctx.scale(-1, 1)
    }
    paint()
    ctx.restore()
  }

  /** Sky and hills behind each half of a game seen from the side, standing on the ground at local height `base`. */
  vista(ctx, base, sun) {
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => scenery(ctx, -this.field.x - 6, this.w - this.field.x + 6, -this.H, -base, 0, sun))
  }

  /** The wall of a sports hall behind each half of a game seen from the side: tall windows and climbing bars above local height `base`. */
  hall(ctx, base) {
    for (const pl of PLAYERS) this.facing(ctx, this.W / 2, 0, pl, () => {
      const half = this.w / 2 + 6, top = -this.H - 6, foot = -base, tall = foot - top - 74
      box(ctx, -half, top, half * 2, foot - top, '#CDE6F3')
      box(ctx, -half, foot - 34, half * 2, 34, '#8FBBD6')
      box(ctx, -half, foot - 38, half * 2, 5, '#7FA9C4')
      box(ctx, -half, foot - 3, half * 2, 4, C.ink)
      for (const x of [-108, 0, 108]) {
        box(ctx, x - 33, top + 22, 66, tall, '#EAF7FF', { stroke: '#7FA9C4', line: 4, r: 10 })
        box(ctx, x - 2, top + 24, 4, tall - 4, '#7FA9C4')
        for (const u of [1 / 3, 2 / 3]) box(ctx, x - 31, top + 22 + tall * u, 62, 4, '#7FA9C4')
      }
      for (const side of [-1, 1]) {
        for (const x of [side * (half - 12), side * (half - 38)]) box(ctx, x - 3, top + 14, 6, foot - top - 18, '#A8713D')
        for (let y = top + 24; y < foot - 8; y += 19) box(ctx, Math.min(side * (half - 12), side * (half - 38)), y, 26, 5, '#C98F55', { r: 2 })
      }
    })
  }

  /** Spectators on benches along both long sides of a field; `glad` (0 to 1) says how wildly they bob. */
  stands(ctx, glad = 0.25) {
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const seats = []
      for (const x of [17 - this.field.x, this.w - this.field.x - 17]) {
        box(ctx, x - 13, -this.H + 12, 26, this.H - 172, '#A8713D', { stroke: C.ink, line: 3, r: 8 })
        for (let y = this.H - 28; y > 172; y -= 24) seats.push([x, -y])
      }
      fans(ctx, seats, this.time, glad)
    })
  }

  /** Goes over both players and keeps what is drawn for each one inside their own half. */
  *halves(ctx) {
    for (const pl of PLAYERS) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, pl === BLUE ? this.midY : 0, this.w, pl === BLUE ? this.h - this.midY : this.midY)
      ctx.clip()
      try {
        yield pl
      } finally {
        ctx.restore()
      }
    }
  }

  /** Runs `paint` around a local point with the context turned to the player: right is their right, up is away from them. */
  facing(ctx, lx, ly, pl, paint) {
    const p = this.sp(lx, ly, pl)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl))
    paint()
    ctx.restore()
  }

  /** Static wall between two local points. */
  wall(ax, ay, bx, by, pl, cat) {
    const a = this.sp(ax, ay, pl), b = this.sp(bx, by, pl)
    return this.world.seg(a.x, a.y, b.x, b.y, cat)
  }

  // MARK: Time

  after(seconds, fn) { this.timers.push({ at: this.time + seconds, fn }) }

  tween(obj, key, to, dur, ease = easeOut) {
    this.tweens = this.tweens.filter(t => !(t.obj === obj && t.key === key))
    this.tweens.push({ obj, key, from: obj[key], to, t0: this.time, dur, ease })
  }

  /** Quick grow-and-settle, e.g. a score that just changed. */
  bump(obj, key = 'scale', peak = 1.4) {
    obj[key] = peak
    this.tween(obj, key, 1, 0.25)
  }

  frame(dt) {
    // The winning moment plays in slow motion.
    if (this.slow > 0) {
      this.slow -= dt
      dt *= 0.3
    }
    this.time += dt
    const due = this.timers.filter(t => t.at <= this.time)
    this.timers = this.timers.filter(t => t.at > this.time)
    due.forEach(t => t.fn())
    this.tweens = this.tweens.filter(t => {
      const k = clamp01((this.time - t.t0) / t.dur)
      t.obj[t.key] = t.from + (t.to - t.from) * t.ease(k)
      return k < 1
    })
    this.world.step(dt)
    if (this.live) this.tick(dt)
    if (!this.solo) this.cheerPoints()
  }

  /** A player's points, wherever the game keeps them; null when it has none that can be read. */
  pointsOf(pl) {
    const me = this.p?.[pl]
    return [this.score?.[pl], me?.score, me?.got, me?.pts, me?.n, me?.k].find(v => Number.isInteger(v)) ?? null
  }

  /** Every point gained is seen: a number rises from the finger, stars fly and the mascot jumps, unless the game did it. */
  cheerPoints() {
    const now = PLAYERS.map(pl => this.pointsOf(pl)), before = this.tallies
    this.tallies = now
    if (!before || !this.live || this.hush) return
    for (const pl of PLAYERS) {
      const gain = now[pl] - before[pl]
      if (now[pl] === null || before[pl] === null || gain <= 0 || gain > 100) continue
      // Counters that run all the time are no points.
      this.gains = [...(this.gains ?? []), this.time].filter(t => this.time - t < 1.5)
      if (this.gains.length > 7) return void (this.hush = true)
      if (this.joy?.pl === pl && this.time - this.joy.t < 0.25) continue
      const tap = this.lastTap[pl] ?? { x: this.W / 2, y: this.H * 0.4 }, at = { x: Math.max(40, Math.min(this.W - 40, tap.x)), y: Math.min(this.H - 24, tap.y + 46) }, p = this.sp(at.x, at.y, pl)
      this.joy = { pl, t: this.time, x: p.x, y: p.y }
      if (!this.seen) this.starTrail(p, this.sp(this.W / 2, 22, pl), 3)
      if (this.time - this.popAt[pl] > 0.2) this.pop(`+${gain}`, { players: [pl], at, size: 26, color: C.yellow, hold: 0.25 })
    }
  }

  /** Two things bumped: a spark where they touched, a sound, and a wobble for whoever was hit. */
  impact(x, y, speed, a, b) {
    if (speed < 150) return
    const force = Math.min(1, speed / 700)
    for (const body of [a, b]) {
      if (!body || this.time - (body.hitAt ?? -9) < 0.09) continue
      body.hitAt = this.time
      body.hitBy = force
    }
    if (!this.sparks || this.time - (this.lastSpark ?? -9) < 0.07) return
    this.lastSpark = this.time
    sfx(speed > 480 ? 'hit' : 'tap')
    if (speed > 230) this.spark(x, y, force)
  }

  /** Physics bumps show sparks; games whose screen does not match the floor turn this off. */
  get sparks() { return true }

  spark(x, y, force = 0.6, color = '#FFF6D8') {
    const turn = Math.random() * Math.PI, rays = 7
    this.fx.push({
      t0: this.time,
      dur: 0.26,
      draw: (ctx, t) => {
        const k = t / 0.26, r = (8 + 22 * force) * easeOut(k)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(turn)
        ctx.globalAlpha = 1 - k * k
        ctx.lineCap = 'round'
        for (let i = 0; i < rays; i++) {
          const a = (i / rays) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
          for (const [w, style] of [[5.5, C.ink], [2.6, color]]) {
            ctx.beginPath()
            ctx.moveTo(c * r * 0.62, s * r * 0.62)
            ctx.lineTo(c * r * 1.15, s * r * 1.15)
            ctx.lineWidth = w * (1 - k * 0.6)
            ctx.strokeStyle = style
            ctx.stroke()
          }
        }
        ctx.restore()
      },
    })
  }

  /** A cartoon cloud of dust or smoke. */
  puff(x, y, color = '#FFF6E4', size = 12, count = 5) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random(), d = size * (0.6 + Math.random() * 0.8), s = size * (0.5 + Math.random() * 0.4)
      this.fx.push({
        t0: this.time,
        dur: 0.45,
        draw: (ctx, t) => {
          const k = easeOut(t / 0.45)
          ctx.globalAlpha = 1 - k * 0.9
          ctx.beginPath()
          ctx.arc(x + Math.cos(a) * d * k, y + Math.sin(a) * d * k, s * (1 - k * 0.6), 0, Math.PI * 2)
          ctx.fillStyle = color
          ctx.fill()
          ctx.strokeStyle = C.ink
          ctx.lineWidth = 2
          ctx.stroke()
          ctx.globalAlpha = 1
        },
      })
    }
  }

  /** Shakes the whole picture for a moment, e.g. on a goal or an explosion. */
  shake(strength) {
    if (!calm()) this.shakeAmp = Math.max(this.shakeAmp, strength)
  }

  render(ctx) {
    if (this.shakeAmp > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shakeAmp, (Math.random() - 0.5) * this.shakeAmp)
      this.shakeAmp *= 0.88
    } else this.shakeAmp = 0
    const drama = this.slow > 0 ? Math.sin(Math.min(1, (SLOW - this.slow) / 0.16) * Math.PI / 2) * Math.min(1, this.slow / 0.2) : 0
    // Every game opens with the camera coming down onto the field.
    const swoop = this.time < SWOOP && !calm() ? (1 - this.time / SWOOP) ** 3 : 0
    ctx.save()
    if (drama || swoop) {
      const zoom = 1 + 0.045 * drama + 0.4 * swoop
      ctx.translate(this.w / 2, this.h / 2)
      ctx.rotate(0.09 * swoop)
      ctx.scale(zoom, zoom)
      ctx.translate(-this.w / 2, -this.h / 2)
    }
    ctx.drawImage(this.bg, 0, 0, this.w, this.h)
    nextFrame(this.time - (this.drawnAt ?? this.time))
    this.drawnAt = this.time
    this.draw(ctx)
    if (this.crowd) this.drawCrowd(ctx)
    else if (!this.solo && !this.faces && !this.seen) this.drawPeek(ctx)
    if (this.mood && store.shadows !== 'off') drawAmbience(ctx, this.mood, this.w, this.h, this.time)
    this.fx = this.fx.filter(f => this.time - f.t0 < f.dur)
    for (const f of this.fx) f.draw(ctx, this.time - f.t0)
    ctx.restore()
    if (drama) this.drawSpeedLines(ctx, drama)
    if (this.hintAlpha > 0 && this.hint) this.drawHints(ctx)
  }

  /** Where spectators sit behind each player, as [from, to] stretches across their end; null for none. */
  get crowd() { return null }

  /** Where nothing else shows the players, their mascots look over the edge: they jump at a point and sulk at the other's. */
  drawPeek(ctx) {
    const t = this.time
    this.peekFaces ??= PLAYERS.map(pl => ['happy', 'sad'].map(mood => Object.assign(new Image(), { src: `data:image/svg+xml,${encodeURIComponent(blobSVG(pl, { mood, size: 160 }))}` })))
    for (const pl of PLAYERS) {
      const lost = this.over && this.won === other(pl), recent = this.joy && t - this.joy.t < 1
      const glad = this.over ? this.won === pl : recent && this.joy.pl === pl, img = this.peekFaces[pl][lost || (!this.over && recent && this.joy.pl !== pl) ? 1 : 0]
      if (!img.complete || !img.naturalWidth) continue
      const p = this.sp(this.W - 28, (this.notch ? 34 : 0) - this.field.y, pl), up = glad ? 18 + Math.abs(Math.sin(t * 9)) * 14 : 13 + Math.sin(t * 1.7 + pl * 2) * 2
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl))
      ctx.drawImage(img, -22, -32 - up, 44, 55)
      ctx.restore()
    }
  }

  /** Little fans peeping over both ends of the screen. They jump when their player does something good. */
  drawCrowd(ctx) {
    const t = this.time, R = 14
    for (const pl of PLAYERS) {
      const joy = this.over ? this.won === pl : this.joy?.pl === pl && t - this.joy.t < 1.4
      const sad = this.over && this.won === other(pl)
      ctx.save()
      const o = this.sp(0, -this.field.y, pl)
      ctx.translate(o.x, o.y)
      ctx.rotate(this.angle(pl))
      let i = 0
      for (const [from, to] of this.crowd) {
        const n = Math.max(1, Math.round((to - from) / 31))
        for (let k = 0; k < n; k++, i++) {
          const x = from + ((k + 0.5) / n) * (to - from), own = i * 1.7 + pl * 2.3
          const hop = joy ? Math.abs(Math.sin(t * 9 + own)) * 13 : 1.5 + Math.sin(t * 2.2 + own) * 2
          ctx.save()
          ctx.translate(x, -7 - hop)
          if (i % 3 === 1) {
            // A flag in their player's color.
            ctx.save()
            ctx.translate(R - 3, 2)
            ctx.rotate(0.25 + Math.sin(t * (joy ? 13 : 3) + own) * (joy ? 0.5 : 0.12))
            ctx.fillStyle = C.ink
            ctx.fillRect(-1.5, -24, 3, 26)
            ctx.beginPath()
            ctx.moveTo(1, -25)
            ctx.lineTo(17, -19)
            ctx.lineTo(1, -12)
            ctx.closePath()
            ctx.fillStyle = PLAYER_COLOR[pl]
            ctx.fill()
            ctx.lineWidth = 2
            ctx.lineJoin = 'round'
            ctx.strokeStyle = C.ink
            ctx.stroke()
            ctx.restore()
          }
          ctx.beginPath()
          ctx.arc(0, 0, R, 0, Math.PI * 2)
          ctx.fillStyle = CROWD[(i * 5 + pl * 2) % CROWD.length]
          ctx.fill()
          ctx.lineWidth = 2.6
          ctx.strokeStyle = C.ink
          ctx.stroke()
          ctx.fillStyle = 'rgba(255,255,255,0.5)'
          ctx.beginPath()
          ctx.ellipse(-5, -8, 4, 2.2, -0.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = C.ink
          const shut = blinking(t, own * 1.3)
          for (const s of [-1, 1]) {
            ctx.beginPath()
            ctx.ellipse(s * 4.6, -2, 2, shut ? 0.5 : 2.7, 0, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.beginPath()
          if (joy) {
            ctx.ellipse(0, 4, 3.4, 3.8, 0, 0, Math.PI * 2)
            ctx.fill()
          } else {
            ctx.arc(0, sad ? 6 : 2, 2.8, sad ? Math.PI * 1.15 : Math.PI * 0.15, sad ? Math.PI * 1.85 : Math.PI * 0.85)
            ctx.lineWidth = 2
            ctx.lineCap = 'round'
            ctx.stroke()
          }
          ctx.restore()
        }
      }
      ctx.restore()
    }
  }

  /** Comic speed lines closing in from the edges. */
  drawSpeedLines(ctx, k) {
    const { w, h } = this, far = Math.hypot(w, h)
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.fillStyle = `rgba(255,255,255,${0.75 * k})`
    for (let i = 0; i < 54; i++) {
      const a = (i / 54) * Math.PI * 2 + Math.sin(i * 91) * 0.05, thick = 0.008 + 0.016 * Math.abs(Math.sin(i * 37 + Math.floor(this.time * 40)))
      const near = h * (0.33 + 0.12 * Math.abs(Math.sin(i * 53 + Math.floor(this.time * 40))))
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * near, Math.sin(a) * near)
      ctx.lineTo(Math.cos(a - thick) * far, Math.sin(a - thick) * far)
      ctx.lineTo(Math.cos(a + thick) * far, Math.sin(a + thick) * far)
      ctx.fill()
    }
    ctx.restore()
  }

  // MARK: Flow

  finish(winner) {
    if (this.over) return
    this.over = true
    this.won = winner
    this.live = false
    if (!calm()) this.slow = SLOW
    if (store.vibration) navigator.vibrate?.(60)
    this.shake(8)
    sfx(winner === null ? 'go' : 'win')
    this.after(1.2, () => this.onFinish?.(winner))
  }

  /** A big coin with a mascot on each side spins up in the air and lands on whoever starts. */
  tossCoin(starter) {
    const faces = PLAYERS.map(pl => Object.assign(new Image(), { src: `data:image/svg+xml,${encodeURIComponent(blobSVG(pl, { size: 160 }))}` }))
    sfx('shoot')
    this.after(COIN - 0.45, () => {
      sfx('pop')
      buzz(16)
      this.shake(4)
      const p = { x: this.w / 2, y: this.midY }
      this.confetti(p.x, p.y, [PLAYER_COLOR[starter], C.yellow, C.white], 22)
      this.pop('You start!', { players: [starter], at: { x: this.W / 2, y: this.H * 0.52 }, size: 36, color: C.yellow, hold: 0.7 })
    })
    this.fx.push({
      t0: this.time,
      dur: COIN + 0.5,
      draw: (ctx, t) => {
        const up = Math.min(1, t / (COIN - 0.45)), fly = Math.sin(up * Math.PI), spin = (1 - (1 - up) ** 1.6) * Math.PI * 6, flat = Math.cos(spin)
        const out = Math.max(0, (t - COIN - 0.2) / 0.3), r = 58 * (0.75 + fly * 0.55) * (1 - out) * Math.min(1, t / 0.12)
        const bounce = up >= 1 ? 1 + 0.16 * Math.exp(-(t - COIN + 0.45) * 7) * Math.cos((t - COIN + 0.45) * 22) : 1
        const side = flat >= 0 ? starter : other(starter)
        ctx.save()
        ctx.translate(this.w / 2, this.midY)
        ctx.globalAlpha = 0.28 * (1 - out)
        ctx.beginPath()
        ctx.ellipse(0, 10 + fly * 46, r * (1 - fly * 0.3), r * (1 - fly * 0.3), 0, 0, Math.PI * 2)
        ctx.fillStyle = C.ink
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.rotate(this.angle(side))
        ctx.scale(bounce, Math.max(0.07, Math.abs(flat)) * bounce)
        for (const [k, fill] of [[1.08, C.ink], [1, '#E0A21E'], [0.92, C.yellow], [0.76, '#E0A21E'], [0.71, side ? '#FFD7DC' : '#CFE2FF']]) {
          ctx.beginPath()
          ctx.arc(0, 0, r * k, 0, Math.PI * 2)
          ctx.fillStyle = fill
          ctx.fill()
        }
        const img = faces[side]
        if (img.complete && img.naturalWidth && r > 4) ctx.drawImage(img, -r * 0.56, -r * 0.78, r * 1.12, r * 1.41)
        ctx.beginPath()
        ctx.ellipse(-r * 0.5, -r * 0.62, r * 0.2, r * 0.07, -0.7, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.75)'
        ctx.fill()
        ctx.restore()
      },
    })
  }

  runCountdown() {
    ;['3', '2', '1'].forEach((word, i) => this.after(0.3 + i * 0.7, () => {
      this.pop(word, { size: 64, hold: 0.35, burst: [C.blue, C.red, C.purple][i] })
      sfx('count')
    }))
    this.after(2.4, () => {
      this.pop('GO!', { size: 60, color: C.yellow, hold: 0.3, burst: C.purple })
      sfx('go')
      this.tween(this, 'hintAlpha', 0, 0.3)
      this.live = true
      this.begin()
    })
  }

  drawHints(ctx) {
    const size = 19
    const lines = wrapLines(ctx, this.hint, size, this.W - 70)
    const lh = size * 1.25
    const width = Math.max(...lines.map(l => ctx.measureText(l).width)) + 34
    const height = lines.length * lh + 20
    for (const pl of this.solo ? [BLUE] : PLAYERS) {
      const c = this.sp(this.W / 2, this.H * 0.22, pl)
      ctx.save()
      ctx.globalAlpha = this.hintAlpha
      ctx.translate(c.x, c.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -width / 2, -height / 2, width, height, 'rgba(36,33,59,0.75)', { r: 16 })
      lines.forEach((l, i) => label(ctx, l, 0, (i - (lines.length - 1) / 2) * lh, size))
      ctx.restore()
    }
  }

  // MARK: Touches, routed to whoever's half the finger landed in

  pointerDown(id, x, y, t) {
    const pl = this.solo || y > this.midY ? BLUE : RED
    this.owner.set(id, pl)
    this.presses.set(id, { x, y })
    this.lastTap[pl] = this.lp(x, y, pl)
    if (!this.live) return
    this.fx.push({
      t0: this.time,
      dur: 0.32,
      draw: (ctx, age) => {
        const k = easeOut(age / 0.32)
        ctx.globalAlpha = 0.75 * (1 - k)
        ctx.lineWidth = 5 * (1 - k) + 1
        ctx.strokeStyle = C.white
        ctx.beginPath()
        ctx.arc(x, y, 8 + 26 * k, 0, Math.PI * 2)
        ctx.stroke()
        ctx.strokeStyle = PLAYER_COLOR[pl]
        ctx.beginPath()
        ctx.arc(x, y, 4 + 24 * k, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1
      },
    })
    // A tap on your own mascot sends the other side a face.
    const m = this.faces && this.sp(this.W - 26, 12, pl)
    if (m && Math.hypot(m.x - x, m.y - y) < 27) this.emote(pl)
    this.touchDown(id, x, y, pl, t)
  }

  pointerMove(id, x, y, t) {
    const pl = this.owner.get(id)
    if (pl !== undefined && this.live) this.touchMove(id, x, y, pl, t)
  }

  pointerUp(id, x, y, t) {
    const pl = this.owner.get(id)
    this.owner.delete(id)
    this.presses.delete(id)
    if (pl !== undefined && this.live) this.touchUp(id, x, y, pl, t)
  }

  /** A chunky pill button centered on a local point, facing the player. It goes down under a finger. */
  button(ctx, text, local, pl, fill, w = 150) {
    const p = this.sp(local.x, local.y, pl), down = [...this.presses.values()].some(f => Math.abs(f.x - p.x) < w / 2 && Math.abs(f.y - p.y) < 23) ? 3 : 0
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl))
    box(ctx, -w / 2, -20, w, 40, C.ink, { r: 20 })
    box(ctx, -w / 2, -23 + down, w, 40, fill, { stroke: C.ink, line: 3, r: 20 })
    label(ctx, text, 0, -3 + down, 19, { fill: C.ink, outline: null })
    ctx.restore()
  }

  /** A little scoreboard in each half at local (`lx`, `ly`): mine on the left, theirs on the right. A new point bounces. */
  drawScore(ctx, scores, ly, size = 30, lx = this.W / 2) {
    this.seen ??= [{ n: scores[0], at: -9 }, { n: scores[1], at: -9 }]
    for (const pl of PLAYERS) if (this.seen[pl].n !== scores[pl]) {
      // A point that was celebrated flies to the scoreboards.
      const from = scores[pl] > this.seen[pl].n && this.joy?.pl === pl && this.joy.x !== undefined && this.time - this.joy.t < 0.6 ? this.joy : null
      if (from) for (const side of PLAYERS) this.starTrail(from, this.sp(lx + (side === pl ? -1 : 1) * size * 0.75, ly, side))
      if (scores[pl] > this.seen[pl].n) this.streak = this.streak?.pl === pl ? { pl, n: this.streak.n + 1 } : { pl, n: 1 }
      this.seen[pl] = { n: scores[pl], at: this.time + (from ? 0.45 : 0) }
    }
    const w = size * 1.5, h = size * 1.34
    for (const pl of PLAYERS) {
      const p = this.sp(lx, ly, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl))
      // Three points in a row set a player's side of the board on fire.
      if (this.streak?.n >= 3) this.drawFlames(ctx, this.streak.pl === pl ? -w / 2 : w / 2, -h / 2 + 4, w, Math.min(1.5, 0.7 + this.streak.n * 0.12))
      box(ctx, -w - 2, -h / 2 + 2, w * 2 + 4, h + 4, C.ink, { r: h * 0.36 })
      ;[pl, other(pl)].forEach((who, k) => {
        ctx.beginPath()
        ctx.roundRect(k ? 1 : -w, -h / 2, w - 1, h, k ? [2, h * 0.3, h * 0.3, 2] : [h * 0.3, 2, 2, h * 0.3])
        ctx.fillStyle = PLAYER_COLOR[who]
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = C.ink
        ctx.stroke()
        const age = this.time - this.seen[who].at
        label(ctx, String(scores[who]), (k ? 1 : -1) * w / 2, 1, size * (scores[who] > 99 ? 0.68 : 0.92), { scale: age > 0 && age < 0.6 ? 1 + Math.exp(-6 * age) * Math.abs(Math.cos(14 * age)) * 0.9 : 1 })
      })
      ctx.restore()
    }
  }

  /** Cartoon flames standing on (`x`, `y`), `w` wide. */
  drawFlames(ctx, x, y, w, power) {
    const n = 4
    for (const [k, fill, stroke] of [[1, '#FF6A3D', true], [0.62, '#FFC93D', false]]) for (let i = 0; i < n; i++) {
      const t = this.time * 9 + i * 2.1, fx = x + ((i + 0.5) / n - 0.5) * w * 0.94, fw = (w / n) * 0.62 * k
      const fh = w * power * k * (0.42 + 0.16 * Math.sin(t) + (i % 2 ? 0.12 : 0)), lean = Math.sin(t * 0.7 + i) * fw * 0.5
      ctx.beginPath()
      ctx.moveTo(fx - fw, y)
      ctx.bezierCurveTo(fx - fw, y - fh * 0.5, fx + lean, y - fh * 0.5, fx + lean, y - fh)
      ctx.bezierCurveTo(fx + lean + fw * 0.4, y - fh * 0.6, fx + fw, y - fh * 0.4, fx + fw, y)
      if (stroke) {
        ctx.lineWidth = 4
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
      }
      ctx.fillStyle = fill
      ctx.fill()
    }
  }

  /** A few stars that fly along a curve from one point to another, e.g. from a goal to the scoreboard. */
  starTrail(from, to, n = 4) {
    const bend = (Math.random() - 0.5) * 160, dx = to.x - from.x, dy = to.y - from.y, l = Math.hypot(dx, dy) || 1
    for (let i = 0; i < n; i++) this.fx.push({
      t0: this.time + i * 0.05,
      dur: 0.5,
      draw: (ctx, t) => {
        if (t < 0) return
        const k = (t / 0.5) ** 1.6, arc = Math.sin(k * Math.PI) * bend, r = (9 - i) * (0.6 + 0.4 * Math.sin(k * Math.PI))
        ctx.save()
        ctx.translate(from.x + dx * k - (dy / l) * arc, from.y + dy * k + (dx / l) * arc)
        ctx.rotate(t * 9 + i)
        ctx.beginPath()
        for (let s = 0; s < 10; s++) ctx.lineTo(Math.cos(s * Math.PI / 5) * r * (s % 2 ? 0.48 : 1), Math.sin(s * Math.PI / 5) * r * (s % 2 ? 0.48 : 1))
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.fillStyle = C.yellow
        ctx.fill()
        ctx.restore()
      },
    })
  }

  /** A clock in each half that empties as time runs out; it throbs for the last ten seconds and ticks for the last five. */
  drawClock(ctx, left, total, lx, ly, r = 19) {
    const late = left < 10, k = clamp01(left / total), second = Math.ceil(left)
    if (this.live && second !== this.ticked && second > 0 && second <= 5) sfx('tick')
    this.ticked = second
    for (const pl of PLAYERS) {
      const p = this.sp(lx, ly, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl))
      const throb = late && left > 0 ? 1 + 0.12 * Math.max(0, Math.cos((left % 1) * Math.PI * 2)) : 1
      ctx.scale(throb, throb)
      for (const [dy, rr, fill] of [[3, r + 2, C.ink], [0, r + 2, C.ink], [0, r, '#FFF9EC']]) {
        ctx.beginPath()
        ctx.arc(0, dy, rr, 0, Math.PI * 2)
        ctx.fillStyle = fill
        ctx.fill()
      }
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2)
      ctx.closePath()
      ctx.fillStyle = left < 5 ? '#FF7A6B' : late ? '#FFC93D' : '#8FD8A8'
      ctx.fill()
      label(ctx, String(Math.max(0, Math.ceil(left))), 0, 1, r * 1.02, { fill: C.ink, outline: null })
      ctx.restore()
    }
  }

  /** Pulsing bar along the screen edge of the player whose turn it is. */
  drawTurnBar(ctx, turn) {
    for (const pl of PLAYERS) this.local(ctx, pl, () => {
      ctx.globalAlpha = pl === turn && !this.over ? 0.75 + 0.25 * Math.sin(this.time * 5) : 0.15
      box(ctx, this.W * 0.25, this.notch ? -14 : -this.field.y + 6, this.W * 0.5, 8, PLAYER_COLOR[pl], { r: 4 })
      ctx.globalAlpha = 1
    })
    for (const pl of PLAYERS) this.drawMascot(ctx, pl, pl === turn && !this.over)
  }

  /** Each player's mascot by their right edge: it hops on its turn, dozes while waiting and cheers or sulks at the end. */
  drawMascot(ctx, pl, mine) {
    const size = 50, mood = this.over ? (this.won === other(pl) ? 'sad' : 'happy') : mine ? 'happy' : 'sleep'
    this.faces ??= {}
    const img = (this.faces[pl + mood] ??= Object.assign(new Image(), { src: `data:image/svg+xml,${encodeURIComponent(blobSVG(pl, { mood, size: 160 }))}` }))
    if (!img.complete || !img.naturalWidth) return
    const p = this.sp(this.W - 26, 6, pl), t = this.time
    const hop = this.over ? (mood === 'happy' ? Math.abs(Math.sin(t * 9)) * 12 : 0) : mine ? Math.abs(Math.sin(t * 5)) * 5 : 0
    const breath = mine || this.over ? 0 : Math.sin(t * 1.8) * 0.04
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(this.angle(pl))
    ctx.scale(1 - breath, 1 + breath)
    ctx.drawImage(img, -size / 2, -size * 1.18 - hop + 14, size, size * 1.258)
    if (mood === 'sleep') for (let i = 0; i < 2; i++) {
      const k = (t * 0.5 + i / 2) % 1
      label(ctx, 'z', -16 - k * 12, -34 - k * 18, 10 + k * 6, { alpha: Math.sin(k * Math.PI), outline: C.ink })
    }
    ctx.restore()
  }

  /** "Your turn" / "Waiting…" in each half at local height `ly`. */
  drawTurnText(ctx, turn, ly, yours = 'Your turn') {
    if (this.over) return
    for (const pl of PLAYERS) {
      const mine = pl === turn, p = this.sp(this.W / 2, ly, pl)
      if (!mine) {
        label(ctx, 'Waiting…', p.x, p.y, 18, { angle: this.angle(pl), alpha: 0.6 })
        continue
      }
      // A plate in the player's color that pops up when the turn comes round.
      if (this.turnAt?.pl !== pl) this.turnAt = { pl, t: this.time }
      const age = this.time - this.turnAt.t
      ctx.font = `900 20px ${FONT}`
      const w = ctx.measureText(yours).width + 30
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl))
      ctx.scale(1 + 0.25 * Math.exp(-7 * age) * Math.cos(age * 16), 1 + 0.25 * Math.exp(-7 * age) * Math.cos(age * 16))
      box(ctx, -w / 2, -14, w, 32, C.ink, { r: 15 })
      box(ctx, -w / 2, -16, w, 31, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 15 })
      label(ctx, yours, 0, 0, 19)
      ctx.restore()
    }
  }

  /** A speech bubble with a face by a mascot, the right way up for both players. */
  emote(pl) {
    const kind = (this.mood2 = ((this.mood2 ?? -1) + 1) % 5)
    this.fx = this.fx.filter(f => f.emote !== pl)
    sfx('pop')
    this.fx.push({
      t0: this.time,
      dur: 1.8,
      emote: pl,
      draw: (ctx, t) => {
        const k = t < 0.18 ? easeOut(t / 0.18) * 1.12 : t > 1.6 ? (1.8 - t) / 0.2 : 1, p = this.sp(this.W - 70, 74, pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(this.angle(pl))
        ctx.scale(k, k)
        ctx.rotate(Math.sin(t * 8) * 0.06)
        ctx.lineJoin = 'round'
        ctx.lineWidth = 4
        ctx.strokeStyle = C.ink
        ctx.fillStyle = C.white
        ctx.beginPath()
        ctx.moveTo(10, 24)
        ctx.lineTo(34, 42)
        ctx.lineTo(26, 14)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        box(ctx, -38, -32, 76, 62, C.white, { stroke: C.ink, line: 4, r: 26 })
        ctx.fillRect(12, 12, 14, 13)
        // The face is meant for the other player.
        ctx.rotate(Math.PI)
        this.drawFace(ctx, kind, t)
        ctx.restore()
      },
    })
  }

  /** Laughing, in love, angry, crying or cool. */
  drawFace(ctx, kind, t) {
    const R = 22, dot = (x, y, rx, ry, fill = C.ink) => {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
    }
    dot(0, 0, R, R, ['#FFD84D', '#FF9EB8', '#FF7A5C', '#7FC4FF', '#8FE0A8'][kind])
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.stroke()
    const arc = (x, y, r, a, b) => {
      ctx.beginPath()
      ctx.arc(x, y, r, a, b)
      ctx.stroke()
    }
    if (kind === 0) {
      for (const k of [-1, 1]) arc(k * 8, -3, 4.5, Math.PI * 1.1, Math.PI * 1.9)
      ctx.beginPath()
      ctx.arc(0, 4, 10, 0, Math.PI)
      ctx.closePath()
      ctx.fillStyle = '#C93A4E'
      ctx.fill()
      ctx.stroke()
      dot(-17, 4 + Math.sin(t * 12) * 2, 3.5, 5, '#8FD8FF')
      dot(17, 4 + Math.cos(t * 12) * 2, 3.5, 5, '#8FD8FF')
    } else if (kind === 1) {
      const s = 1 + Math.sin(t * 9) * 0.12
      for (const k of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(k * 8, 3 * s)
        ctx.bezierCurveTo(k * 8 - 13 * s, -6 * s, k * 8 - 5 * s, -15 * s, k * 8, -7 * s)
        ctx.bezierCurveTo(k * 8 + 5 * s, -15 * s, k * 8 + 13 * s, -6 * s, k * 8, 3 * s)
        ctx.fillStyle = '#E8314F'
        ctx.fill()
        ctx.lineWidth = 2.5
        ctx.stroke()
      }
      arc(0, 5, 7, Math.PI * 0.12, Math.PI * 0.88)
    } else if (kind === 2) {
      for (const k of [-1, 1]) {
        dot(k * 8, -1, 2.8, 3.6)
        ctx.beginPath()
        ctx.moveTo(k * 3, -6)
        ctx.lineTo(k * 13, -11)
        ctx.stroke()
      }
      arc(0, 14, 7, Math.PI * 1.15, Math.PI * 1.85)
    } else if (kind === 3) {
      for (const k of [-1, 1]) {
        arc(k * 8, -4, 4.5, Math.PI * 0.1, Math.PI * 0.9)
        dot(k * 10, 4 + ((t * 26 + (k + 1) * 4) % 12), 2.6, 4, '#FFFFFF')
      }
      arc(0, 14, 6, Math.PI * 1.15, Math.PI * 1.85)
    } else {
      box(ctx, -17, -10, 15, 11, C.ink, { r: 4 })
      box(ctx, 2, -10, 15, 11, C.ink, { r: 4 })
      box(ctx, -18, -10, 36, 4, C.ink, { r: 2 })
      dot(-12, -6, 2.5, 1.5, C.white)
      dot(7, -6, 2.5, 1.5, C.white)
      arc(2, 4, 8, Math.PI * 0.1, Math.PI * 0.75)
    }
  }

  // MARK: Effects

  /** Big text that pops in, in the middle of each listed half (both by default). `at` is local; `burst` is the color of a comic star behind it. */
  pop(str, { players = PLAYERS, at = null, size = 46, color = C.white, hold = 0.6, burst = null } = {}) {
    for (const pl of players) {
      this.popAt[pl] = this.time
      const p = at ? this.sp(at.x, at.y, pl) : this.sp(this.W / 2, this.H / 2, pl)
      const angle = this.angle(pl)
      const dur = 0.24 + hold + 0.25
      this.fx.push({
        t0: this.time,
        dur,
        draw: (ctx, t) => {
          let scale = 1, alpha = 1
          if (t < 0.14) scale = 0.3 + 0.85 * easeOut(t / 0.14)
          else if (t < 0.24) scale = 1.15 - 0.15 * ((t - 0.14) / 0.1)
          else if (t > 0.24 + hold) {
            const k = (t - 0.24 - hold) / 0.25
            scale = 1 + 0.3 * k
            alpha = 1 - k
          }
          if (burst) {
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(t * 0.5)
            ctx.scale(scale, scale)
            ctx.globalAlpha = alpha
            for (const [dy, fill] of [[5, C.ink], [0, burst]]) {
              ctx.beginPath()
              for (let i = 0; i < 24; i++) {
                const a = (i * Math.PI) / 12, d = size * (i % 2 ? 0.98 : 1.28)
                ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d + dy)
              }
              ctx.closePath()
              ctx.fillStyle = fill
              ctx.fill()
              ctx.lineWidth = 4
              ctx.lineJoin = 'round'
              ctx.strokeStyle = C.ink
              ctx.stroke()
            }
            ctx.restore()
          }
          // Good news comes on a ribbon in the player's color.
          const proud = color === C.yellow && !burst && size >= 34 && players.length === 1
          if (proud) {
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(angle)
            ctx.globalAlpha = alpha
            ctx.font = `900 ${size}px ${FONT}`
            const w = Math.min(this.W - 84, ctx.measureText(str).width + size * 0.8)
            // The ribbon unrolls from the middle.
            ctx.scale(scale * (0.25 + 0.75 * easeOut(Math.min(1, t / 0.2))), scale)
            ribbon(ctx, w, size * 1.28, PLAYER_COLOR[pl])
            ctx.restore()
          }
          label(ctx, str, p.x, p.y, size, { fill: proud ? C.white : color, angle, alpha, scale })
        },
      })
    }
  }

  confetti(x, y, colors, count = 26) {
    if (count >= 30) this.shake(7)
    // Confetti in a player's color means they just did something good: their blob celebrates.
    const pl = PLAYER_COLOR.indexOf(colors[0])
    if (pl >= 0) this.joy = { pl, t: this.time, x, y }
    sfx('cheer')
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 100
      const spin = (Math.random() - 0.5) * 16, rot0 = Math.random() * Math.PI
      const color = colors[i % colors.length]
      this.fx.push({
        t0: this.time,
        dur: 0.9,
        draw: (ctx, t) => {
          const k = easeOut(t / 0.9)
          ctx.save()
          ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.3
          ctx.translate(x + Math.cos(a) * dist * k, y + Math.sin(a) * dist * k)
          ctx.rotate(rot0 + spin * t)
          // Fluttering paper: ribbons, dots and stars.
          ctx.scale(1, Math.abs(Math.cos(t * 9 + i)) * 0.8 + 0.2)
          ctx.beginPath()
          if (i % 3 === 0) ctx.rect(-5, -3, 10, 6)
          else if (i % 3 === 1) ctx.arc(0, 0, 4, 0, Math.PI * 2)
          else for (let s = 0; s < 10; s++) ctx.lineTo(Math.cos(s * Math.PI / 5) * (s % 2 ? 3 : 7), Math.sin(s * Math.PI / 5) * (s % 2 ? 3 : 7))
          ctx.closePath()
          ctx.fillStyle = color
          ctx.fill()
          ctx.strokeStyle = C.ink
          ctx.lineWidth = 1.2
          ctx.stroke()
          ctx.restore()
        },
      })
    }
  }
}

/** Finger speed over the last tenth of a second, for flick controls. Times in seconds. */
export class Flick {
  constructor() { this.samples = [] }
  reset() { this.samples = [] }
  add(p, t) {
    this.samples.push({ p, t })
    this.samples = this.samples.filter(s => t - s.t <= 0.1)
  }
  get velocity() {
    const a = this.samples[0], b = this.samples[this.samples.length - 1]
    if (!a || b.t <= a.t) return { x: 0, y: 0 }
    return { x: (b.p.x - a.p.x) / (b.t - a.t), y: (b.p.y - a.p.y) / (b.t - a.t) }
  }
}
