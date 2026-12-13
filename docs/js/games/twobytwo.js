// Shady Pairs: the board is cut into patches. Shade two squares in every patch, so that each shaded square touches exactly one other one,
// in its own patch or next door. The same boards for both; first through two.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import { N, next } from './fishtanks.js'

export const BOARDS = 2
const CELL = 46, MID = 192, ALL = [...Array(N * N).keys()], TINT = ['#FFD3D8', '#CFE6FF', '#FFE9A8', '#CDEFC8', '#E3D4F7', '#FFDDBB', '#BFEDE6', '#F3CBE9']

/** Boards with a single answer, the patch of every square in order. Finding one takes seconds, so they come ready made. */
export const READY = [
  '001111020013020033000443555533555533', '001222001324033324055364555364577766', '000111000122334422355526333526335522',
  '000011203114223514623544677557677777', '000001220111211113444433444435446665', '000111000111002211333245366445364445',
  '000112030122433352433352463555463577', '000011220013423333443355443365446665', '000122330124300124351164755664777766',
  '011222011232114332144552644755644777', '001233011223014333054463055463444443', '000011002111322445366445666665667775',
  '001111202133222434554444556444556644', '001222001222031122334424555444666677', '011111012223022223444533465577466555',
  '001111221113221133222243225644255666', '000000110200122230455535444555444555', '011222001323403333443353644353644444',
  '001111021133425553422655447656777666', '011221011111031144033544003564066664', '001123001223111143554443656667666667',
  '000000110202342222342556344556334555', '011123011223004453664555666555667777', '001111200311200344005554005544555566',
  '011122011111003311043355443555666577', '000011223114253344253344263377666666', '001112000312004312054622054662054466',
  '011223001223405563405667405577445555', '001111022113221133444333444333455566', '000122331124331124335622335622335555',
  '000000100220133324111544555544566644', '000001020011023411053444053464553464', '011122000022000333040355644775644777',
  '000011221111223111243351246655246666', '000111200331244355222355666357666677', '000111020341222344222335622735677775',
  '000011223311243551443651466666466776', '000111000122304222334566355556377777', '000012003112403522443552455556775556',
  '000000102333102244154444154464554464', '011223001443551443555433555533556666', '011122011122034444035466055776057776',
  '001111203444223333255677256677555667', '000011223011223001443555643555663577', '001112000022330042300442335677555677',
  '001223001223044523645555666665667755', '011222001133044434044444556644577777', '001222111123141113544466544446777777',
  '001111001111023314023444225564555564', '011222011122000333040353444556777556', '001112333222344442544422544666554777',
  '000001203311244451224551444561444561', '011222012233004335064775066775066775', '001122002222032244532446533666666666',
  '011111012113002243002243055333555366', '000000112034112234115244165554166444', '000011020011322444325555322655776655',
  '011122011332004533664556665566666666', '001122031442031544035554066544065555', '000112322222333224333544655554665577',
]

/** One of the ready boards, turned and mirrored. */
export function makePatches(random = Math.random) {
  let of = [...READY[Math.floor(random() * READY.length)]].map(c => parseInt(c, 36))
  for (let k = Math.floor(random() * 4); k > 0; k--) of = ALL.map(i => of[(i % N) * N + N - 1 - Math.floor(i / N)])
  return random() < 0.5 ? of : ALL.map(i => of[i - (i % N) + N - 1 - (i % N)])
}

/** What is wrong: the shaded squares that touch two others, and how many each patch has. */
export function check(of, on) {
  const count = Array(Math.max(...of) + 1).fill(0)
  for (const i of on) count[of[i]]++
  const touch = i => next(i).filter(j => on.has(j)).length
  return { count, crowded: new Set([...on].filter(i => touch(i) > 1 || count[of[i]] > 2)), solved: count.every(v => v === 2) && [...on].every(i => touch(i) === 1) }
}

export class ShadyPairs extends Scene {
  get hint() { return 'Shade two squares in every patch · each shaded one touches exactly one other · tap again for a dot · first through two' }

  build() {
    this.all = Array.from({ length: BOARDS }, () => makePatches())
    this.p = PLAYERS.map(() => ({ k: 0, on: new Set(), dots: new Set() }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'tea') }

  cell(i) { return { x: this.W / 2 + ((i % N) - 2.5) * CELL, y: MID + (Math.floor(i / N) - 2.5) * CELL } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = ALL.find(k => Math.abs(this.cell(k).x - l.x) < CELL / 2 && Math.abs(this.cell(k).y - l.y) < CELL / 2)
    if (!this.live || this.over || i === undefined) return
    if (me.on.delete(i)) me.dots.add(i)
    else if (!me.dots.delete(i)) me.on.add(i)
    sfx(me.on.has(i) ? 'tap' : 'tick')
    buzz(5)
    if (!check(this.all[me.k], me.on).solved) return
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    me.k++
    me.on.clear()
    me.dots.clear()
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), of = this.all[me.k], { count, crowded } = check(of, me.on), m = this.sp(this.W / 2, MID, pl), t = this.sp(this.W / 2, 28, pl), side = N * CELL
      box(ctx, m.x - side / 2 - 5, m.y - side / 2 - 5, side + 10, side + 10, '#FFF6E0', { stroke: C.ink, line: 6, r: 8 })
      if (this.live || this.over) {
        for (const i of ALL) {
          const q = this.cell(i), p = this.sp(q.x, q.y, pl)
          box(ctx, p.x - CELL / 2, p.y - CELL / 2, CELL, CELL, TINT[of[i] % TINT.length])
          if (me.on.has(i)) box(ctx, p.x - CELL / 2 + 4, p.y - CELL / 2 + 4, CELL - 8, CELL - 8, crowded.has(i) ? '#E0455A' : count[of[i]] === 2 ? '#3E4A86' : '#6A6690', { stroke: C.ink, line: 3, r: 8 })
          else if (me.dots.has(i)) disc(ctx, p.x, p.y, 4, '#8A84A8', 0, false)
        }
        for (const i of ALL) for (const [j, dx, dy] of [[i % N < N - 1 ? i + 1 : -1, 1, 0], [i + N < N * N ? i + N : -1, 0, 1]]) {
          if (j < 0) continue
          const q = this.cell(i), h = CELL / 2, same = of[i] === of[j], u = this.sp(q.x + dx * h - dy * h, q.y + dy * h - dx * h, pl), v = this.sp(q.x + dx * h + dy * h, q.y + dy * h + dx * h, pl)
          seg(ctx, u.x, u.y, v.x, v.y, same ? 'rgba(36,33,59,0.16)' : C.ink, same ? 1.5 : 4.5)
        }
      }
      label(ctx, `Board ${me.k + 1} of ${BOARDS} · ${count.filter(v => v === 2).length} of ${count.length} patches · them board ${this.p[1 - pl].k + 1}`, t.x, t.y, 15, { angle: a })
    }
  }
}
