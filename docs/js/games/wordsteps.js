// Word Steps: turn one word into another, a letter at a time, and every step has to be a word too. Tap a letter to change it
// into the one below; tap it again to change it back. The same words for both. First to finish five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const ROUNDS = [3, 3, 4, 4, 4], STUCK = 0.8
export const WORDS = new Set(`able ache acid aged area army away baby back bake bald ball band bank bare bark barn base bath bead beak beam bean bear beat been beer bell belt bend bent best bike bill bind bird bite blow blue boat body boil bold bolt bone book boot bore born boss both bowl brag bred bull bump burn bush busy cage cake call calm came camp cane cape card care cart case cash cast cave cell chat chef chin chip city clap claw clay clip club coal coat code coil coin cold colt come cone cook cool cope copy cord core cork corn cost cosy crab crop crow cube cure curl cute damp dare dark dart dash date dawn deal dean dear deck deed deep deer desk dial dice dine dirt dish dive dock dome done door dose dove down drag draw drip drop drum duck dull dusk dust duty each earn ease east easy edge face fact fade fail fair fall fame farm fast fate fear feed feel feet fell felt file fill film find fine fire firm fish fist five flag flap flat flip flow foam fold folk fond food fool foot ford fork form fort foul four free frog from fuel full fund fuse gain game gate gave gear gift girl give glad glow glue goal goat gold golf gone good gown grab gram gray grew grid grin grip grow gulf hail hair half hall halt hand hang hard hare harm hate have hawk head heal heap hear heat heel held hell help herb herd here hero hide high hike hill hint hire hold hole home hook hope horn hose host hour huge hunt hurt idea inch iron item jail joke jump just keen keep kick kind king kiss kite knee knot know lace lack lady laid lake lamb lamp land lane last late lawn lead leaf lean leap left lend lens less life lift like limb lime line link lion list live load loaf loan lock loft long look loop lord lose loss lost loud love luck lump lung made mail main make male mall many mark mask mass mast mate meal mean meat meet melt mend menu mess mice mild mile milk mill mind mine mint miss mist mode mole monk mood moon more moss most moth move much mule must nail name near neat neck need nest news next nice nine none noon nose note oath odds once only open oven over pace pack page paid pain pair pale palm pant park part pass past path peak pear peel pick pile pill pine pink pint pipe plan play plot plug plus poem poet pole poll pond pony pool poor pork port pose post pour pull pump pure push race rack rage raid rail rain rank rare rate read real rear rent rest rice rich ride ring rise risk road roar robe rock role roll roof room root rope rose rude ruin rule rush rust safe said sail sake sale salt same sand save seal seam seat seed seek seem self sell send sent shed ship shoe shop shot show shut sick side sign silk sing sink site size skin skip slam slap sleep slid slim slip slot slow snap snow soap soft soil sold sole some song soon sore sort soul soup sour spin spot star stay stem step stew stir stop such suit sure swan swim tail take tale talk tall tame tank tape task taxi team tear tell tend tent term test text than that them then they thin this tide tidy tile till time tiny tire toad toes told toll tone took tool torn toss tour town trap tray tree trim trip true tube tuna tune turn twin type ugly unit upon used user vase vast veil vein verb very vest view vine vote wage wait wake walk wall want ward warm warn wash wasp wave weak wear weed week well went were west what wheat when whip wide wife wild will wind wine wing wink wipe wire wise wish with wolf wood wool word wore work worm worn wrap yard yarn year yell your zero zone`.split(/\s+/).filter(w => w.length === 4))

/** The word halfway: letters of `to` where `done` has the place, of `from` elsewhere. */
export const step = (from, to, done) => [...from].map((c, i) => (done.includes(i) ? to[i] : c)).join('')

/** How many of the orders of changing letters pass through words only. */
export function orders(from, to, done = []) {
  const left = [0, 1, 2, 3].filter(i => from[i] !== to[i] && !done.includes(i))
  return left.length ? left.reduce((n, i) => n + (WORDS.has(step(from, to, [...done, i])) ? orders(from, to, [...done, i]) : 0), 0) : 1
}

/** Two words with n different letters, and a way from one to the other that not every order finds. */
export function pair(n, random = Math.random) {
  const all = [...WORDS], pick = () => all[Math.floor(random() * all.length)]
  for (;;) {
    const from = pick(), to = pick(), k = [...from].filter((c, i) => c !== to[i]).length
    if (k !== n) continue
    const ways = orders(from, to)
    if (ways && ways <= (n === 3 ? 2 : 6)) return [from, to]
  }
}

export class WordSteps extends Scene {
  get hint() { return 'Tap a letter to change it into the one below, every step has to be a word · first to finish five' }

  build() {
    this.all = ROUNDS.map(n => pair(n))
    this.p = PLAYERS.map(() => ({ k: 0, done: [], wrong: -9, said: '' }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = Math.round((l.x - this.W / 2) / 80 + 1.5), [from, to] = this.all[me.k]
    if (!this.live || this.over || this.time - me.wrong < STUCK || i < 0 || i > 3 || l.y < 80 || l.y > 330 || from[i] === to[i]) return
    const done = me.done.includes(i) ? me.done.filter(k => k !== i) : [...me.done, i], word = step(from, to, done)
    if (!WORDS.has(word)) {
      Object.assign(me, { wrong: this.time, said: word })
      sfx('splat')
      return buzz(25)
    }
    me.done = done
    sfx('tap')
    buzz(5)
    if (word !== to) return
    sfx('cheer')
    if (me.k === ROUNDS.length - 1) return this.finish(pl)
    Object.assign(me, { k: me.k + 1, done: [] })
    this.pop('Got there!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), [from, to] = this.all[me.k], wrong = this.time - me.wrong < STUCK, word = wrong ? me.said : step(from, to, me.done)
      for (let i = 0; i < 4; i++) {
        const x = this.W / 2 + (i - 1.5) * 80, p = this.sp(x, 262, pl), q = this.sp(x, 138, pl), same = from[i] === to[i], ok = same || me.done.includes(i)
        box(ctx, p.x - 35, p.y - 42, 70, 84, wrong ? '#FFB3A7' : ok ? '#9BD37E' : C.cream, { stroke: C.ink, line: 5, r: 12 })
        box(ctx, q.x - 29, q.y - 34, 58, 68, '#B9C3D9', { stroke: C.ink, line: 4, r: 12 })
        if (!(this.live || this.over)) continue
        label(ctx, word[i].toUpperCase(), p.x, p.y, 44, { angle: a })
        label(ctx, to[i].toUpperCase(), q.x, q.y, 32, { angle: a })
        const m = this.sp(x, 196, pl)
        if (!same) label(ctx, '↑', m.x, m.y, 24, { angle: a, fill: C.yellow })
      }
      const t = this.sp(this.W / 2, 34, pl), s = this.sp(this.W / 2, 336, pl)
      label(ctx, `Word ${me.k + 1} of ${ROUNDS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
      if (wrong) label(ctx, `${me.said.toUpperCase()} is not on my list`, s.x, s.y, 18, { angle: a, fill: C.yellow })
    }
  }
}
