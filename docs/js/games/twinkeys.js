// Twin Keys: two keys light up in your half. Hold both down at the same moment to clear them; a key that is not lit locks
// your keyboard for a moment. Both players get the same pairs. First to clear twenty.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const GOAL = 20, KEYS = 8, LOCK = 0.7

/** The pairs to press, never the same key twice in a pair or the same pair twice running. Two keys, as a phone only follows five fingers. */
export function pairs(random = Math.random) {
  const list = []
  while (list.length < GOAL) {
    const a = Math.floor(random() * KEYS), b = (a + 1 + Math.floor(random() * (KEYS - 1))) % KEYS, p = [a, b].sort((x, y) => x - y)
    if (String(p) !== String(list.at(-1))) list.push(p)
  }
  return list
}

export class TwinKeys extends Scene {
  get hint() { return 'Hold both lit keys at the same time · a wrong key locks you out for a moment · first to twenty' }

  build() {
    this.pairs = pairs()
    this.p = PLAYERS.map(() => ({ n: 0, down: new Map(), lock: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'stage') }

  at(k) { return { x: this.W / 2 + ((k % 4) - 1.5) * 88, y: k < 4 ? 250 : 120 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), k = Array.from({ length: KEYS }, (_, k) => k).find(k => Math.abs(this.at(k).x - l.x) < 44 && Math.abs(this.at(k).y - l.y) < 62)
    if (!this.live || this.over || k === undefined || this.time - me.lock < LOCK) return
    const want = this.pairs[me.n]
    if (!want.includes(k)) {
      me.lock = this.time
      me.down.clear()
      sfx('splat')
      return buzz(30)
    }
    me.down.set(id, k)
    sfx(`note${k % 4}`)
    if (!want.every(w => [...me.down.values()].includes(w))) return
    me.n++
    me.down.clear()
    sfx('pop')
    buzz(8)
    if (me.n >= GOAL) this.finish(pl)
  }

  touchUp(id, x, y, pl) { this.p[pl].down.delete(id) }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), locked = this.time - me.lock < LOCK, want = this.live && !this.over ? this.pairs[me.n] : [], down = [...me.down.values()]
      for (let k = 0; k < KEYS; k++) {
        const q = this.at(k), p = this.sp(q.x, q.y, pl), lit = want.includes(k), held = down.includes(k)
        box(ctx, p.x - 38, p.y - 56 + (pl ? -5 : 5), 76, 112, C.ink, { r: 14 })
        box(ctx, p.x - 38, p.y - 56, 76, 112, locked ? '#E8B0B8' : held ? PLAYER_COLOR[pl] : lit ? C.yellow : '#FFFDF7', { stroke: C.ink, line: 4, r: 14 })
      }
      const t = this.sp(this.W / 2, 26, pl)
      label(ctx, `Pairs ${me.n} of ${GOAL} · them ${this.p[1 - pl].n}`, t.x, t.y, 17, { angle: a })
    }
  }
}
