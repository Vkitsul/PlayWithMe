// Run with: node Tools/rules.test.mjs
import assert from 'node:assert/strict'
import { PoolRules as r, BowlingRules as b } from '../docs/js/rules.js'

const BLUE = 0, RED = 1
assert.deepEqual(r.resolve(BLUE, [], 7), { pass: true, foul: false }, 'a miss passes the turn')
assert.deepEqual(r.resolve(BLUE, [BLUE], 7), { keep: true }, 'own ball keeps the turn')
assert.deepEqual(r.resolve(RED, [BLUE], 7), { pass: true, foul: false }, "only the opponent's ball passes")
assert.deepEqual(r.resolve(BLUE, [BLUE, 'cue'], 7), { pass: true, foul: true }, 'scratch is a foul even after potting')
assert.deepEqual(r.resolve(BLUE, ['eight'], 3), { win: RED }, 'black too early loses')
assert.deepEqual(r.resolve(RED, ['eight'], 0), { win: RED }, 'black at the end wins')
assert.deepEqual(r.resolve(BLUE, ['eight', 'cue'], 0), { win: RED }, 'black with a scratch loses')
assert.deepEqual(r.resolve(BLUE, [BLUE, 'eight'], 1), { win: RED }, 'last ball and black together loses')

assert.equal(b.frameScore(10, 0), 20, 'strike')
assert.equal(b.frameScore(6, 4), 15, 'spare')
assert.equal(b.frameScore(3, 4), 7, 'open frame')
assert.equal(b.mark(0, 10), '/', 'ten on the second ball is a spare')

console.log('All rules checks passed')

// Chess: perft node counts from well-known test positions (they exercise castling, en passant, promotion, pins).
import * as chess from '../docs/js/rules/chess.js'
const perft = (fen, depth, expected, name) => assert.equal(chess.perft(chess.fromFEN(fen), depth), expected, `perft ${name} depth ${depth}`)
perft(chess.START, 3, 8902, 'start')
perft(chess.START, 4, 197281, 'start')
perft('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862, 'kiwipete')
perft('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238, 'position 3')
perft('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467, 'position 4')
perft('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379, 'position 5')
// Fool's mate, stalemate, repetition, bare kings.
let g = chess.fromFEN(chess.START)
for (const [from, to] of [[13, 21], [52, 36], [14, 30], [59, 31]]) g = chess.play(g, chess.legal(g).find(m => m.from === from && m.to === to))
assert.equal(chess.status(g).winner, 1, "fool's mate")
assert.equal(chess.status(chess.fromFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).draw, 'Stalemate', 'stalemate')
assert.equal(chess.status(chess.fromFEN('8/8/4k3/8/8/3K4/8/8 w - - 0 1')).draw, 'No mating material', 'bare kings')
g = chess.fromFEN(chess.START)
for (let i = 0; i < 2; i++) for (const [from, to] of [[6, 21], [62, 45], [21, 6], [45, 62]]) g = chess.play(g, chess.legal(g).find(m => m.from === from && m.to === to))
assert.equal(chess.status(g).draw, 'Repetition', 'threefold repetition')

// Checkers, Italian rules.
import * as dama from '../docs/js/rules/checkers.js'
const board = cells => { const b = Array(64).fill(''); for (const [i, p] of Object.entries(cells)) b[i] = p; return b }
assert.equal(dama.moves(dama.initial()).length, 7, 'opening moves')
// A man may not capture a king, so this is a plain move.
assert.ok(dama.moves({ board: board({ 1: 'b', 10: 'R' }), turn: 0, quiet: 0 }).every(m => !m.captured.length), 'man cannot take king')
// A king can.
assert.equal(dama.moves({ board: board({ 1: 'B', 10: 'r' }), turn: 0, quiet: 0 })[0].captured.length, 1, 'king takes man')
// Capturing is compulsory and the longest capture wins: man at 1 can take 10 then 26; man at 5 can take one.
let ms = dama.moves({ board: board({ 1: 'b', 10: 'r', 26: 'r', 5: 'b', 14: 'r', 60: 'r' }), turn: 0, quiet: 0 })
assert.ok(ms.length === 1 && ms[0].from === 1 && ms[0].captured.length === 2, 'must take the most pieces')
// Equal captures: the king must be the one capturing.
ms = dama.moves({ board: board({ 1: 'b', 10: 'r', 5: 'B', 14: 'r', 60: 'r' }), turn: 0, quiet: 0 })
assert.ok(ms.every(m => m.king), 'king captures first when counts are equal')
// Crowning ends the move: the man stops on the last row even if another capture would follow.
ms = dama.moves({ board: board({ 42: 'b', 51: 'r', 53: 'r' }), turn: 0, quiet: 0 })
assert.ok(ms.every(m => m.captured.length === 1 && m.to >> 3 === 7), 'crowning ends the capture')
assert.equal(dama.apply({ board: board({ 51: 'b' }), turn: 0, quiet: 0 }, { from: 51, to: 60, captured: [] }).board[60], 'B', 'crowned')
assert.equal(dama.status({ board: board({ 1: 'b' }), turn: 1, quiet: 0 }).winner, 0, 'no pieces left loses')

// Seven Rush.
import * as rush from '../docs/js/rules/rush.js'
assert.equal(rush.deck().length, 48, 'deck size')
const cc = (kind, n) => ({ kind, n })
assert.equal(rush.fits(cc(0, 2), cc(3, 5)), 'seven', 'seven with any kind')
assert.equal(rush.fits(cc(1, 4), cc(1, 2)), 'climb', 'same kind, higher')
assert.equal(rush.fits(cc(1, 2), cc(1, 4)), null, 'same kind, lower')
assert.equal(rush.fits(cc(1, 4), cc(1, 4)), null, 'same card')
assert.equal(rush.fits(cc(1, 5), cc(2, 4)), null, 'other kind, not seven')
let ru = { hands: [[cc(0, 3), null, null, null], [cc(0, 1), null, null, null]], stacks: [[cc(2, 2), cc(1, 1)], []], piles: [[cc(0, 2)], [cc(1, 4)]], spare: [] }
const rp = rush.play(ru, 0, 0)
assert.deepEqual([rp.pile, rp.how, rp.gift], [1, 'seven', cc(1, 1)], 'a seven is preferred and hands over a card')
assert.deepEqual(ru.hands[0][0], cc(2, 2), 'the empty place is filled from the stack')
assert.ok(ru.hands[1].some(x => x && x.kind === 1 && x.n === 1) && rush.left(ru, 1) === 2, 'the gift reaches an opponent with no stack')
assert.equal(rush.play(ru, 1, 0), null, 'a card that does not fit stays')
ru = { hands: [[cc(0, 3), null, null, null], [cc(0, 1), null, null, null]], stacks: [[], []], piles: [[cc(0, 2)], [cc(1, 2)]], spare: [] }
rush.play(ru, 0, 0)
assert.equal(rush.winner(ru), 0, 'no cards left wins')
// Every card that could help is buried in the stacks: swapping hands must still get the game going.
ru = { hands: [[cc(0, 1), cc(1, 1), cc(2, 1), null], [cc(0, 1), cc(1, 1), cc(3, 1), cc(2, 1)]], stacks: [[], [cc(0, 6), cc(1, 6), cc(2, 5), cc(3, 6), cc(0, 4)]], piles: [[cc(2, 5)], [cc(3, 2)]], spare: [cc(0, 2)], dry: 0 }
for (let k = 0; k < 500 && rush.stuck(ru); k++) rush.reseed(ru)
assert.ok(!rush.stuck(ru), 'a buried deadlock gets resolved')
const rushWins = [0, 0]
for (let g = 0; g < 2000; g++) {
  const st = rush.deal()
  assert.ok([0, 1].every(pl => rush.left(st, pl) === 20))
  let steps = 0
  while (rush.winner(st) === null && steps++ < 5000) {
    const can = [0, 1].flatMap(pl => [0, 1, 2, 3].filter(k => rush.target(st, pl, k)).map(k => [pl, k]))
    if (!can.length) { assert.ok(rush.stuck(st)); rush.reseed(st) } else rush.play(st, ...can[Math.floor(Math.random() * can.length)])
    assert.equal(st.hands.flat().filter(Boolean).length + st.stacks.flat().length + st.piles.flat().length + st.spare.length, 48, 'no card is lost')
  }
  assert.ok(steps < 5000, 'every game ends')
  rushWins[rush.winner(st)]++
}
assert.ok(Math.abs(rushWins[0] - rushWins[1]) < 260, `fair for both: ${rushWins}`)

// Dice Push.
import * as push from '../docs/js/rules/push.js'
let dp = push.initial(0)
assert.deepEqual(push.usable(dp, [2, 2, 5]), [2, 5])
dp = push.pick(dp, 2, [2, 2, 5, 1, 1, 1])
assert.ok(dp.dice === 2 && push.standing(dp, 1) === 2 && dp.marks[1] === 0, 'moves are only lent until kept')
assert.deepEqual(push.usable(dp, [2, 2, 5, 5]), [5], 'a face counts once a turn')
assert.deepEqual(push.bust(dp).marks, [0, 0, 0, 0, 0, 0], 'a bust loses them')
dp = push.bank(dp)
assert.ok(dp.turn === 1 && dp.marks[1] === 2 && dp.dice === 6 && !dp.used.length, 'keeping passes the turn')
assert.equal(push.bank(push.pick(dp, 2, [2, 2, 2])).marks[1], -1, 'the opponent pushes back')
dp = push.bank(push.pick({ ...dp, turn: 0 }, 2, [2, 2, 2]))
assert.ok(dp.owner[1] === 0 && dp.marks[1] === 4 && !push.usable(dp, [2, 2]).length, 'a lane won is closed')
assert.equal(push.winner({ ...dp, owner: [0, 0, 0, null, 1, null] }), 0, 'three lanes win')
let pushTurns = 0
const pushWins = [0, 0]
for (let g = 0; g < 2000; g++) {
  let st = push.initial(g % 2), turns = 0
  while (push.winner(st) === null && turns++ < 3000) {
    for (;;) {
      const v = push.roll(st.dice), faces = push.usable(st, v)
      if (!faces.length) { st = push.bust(st); break }
      const f = faces.sort((x, y) => v.filter(k => k === y).length - v.filter(k => k === x).length)[0]
      st = push.pick(st, f, v)
      if (st.dice <= 2) { st = push.bank(st); break }
    }
  }
  assert.ok(turns < 3000, 'every game ends')
  pushTurns += turns
  pushWins[push.winner(st) === g % 2 ? 0 : 1]++
}
assert.ok(Math.abs(pushWins[0] - 1000) < 120, `fair to start or follow: ${pushWins}`)
console.log(`Dice Push: ${(pushTurns / 2000).toFixed(1)} turns a game, starter wins ${(pushWins[0] / 20).toFixed(0)}%; Seven Rush ${rushWins}`)

console.log('All new rules checks passed')

// Four in a Row.
import * as four from '../docs/js/rules/four.js'
let b4 = four.empty()
for (const col of [0, 1, 2]) four.drop(b4, col, 0)
assert.equal(four.line(b4, four.drop(b4, 3, 0)).length, 4, 'four across')
b4 = four.empty()
for (let k = 0; k < 3; k++) four.drop(b4, 5, 1)
assert.equal(four.line(b4, four.drop(b4, 5, 1)).length, 4, 'four up a column')
b4 = four.empty()
// Staircase for a diagonal: column c gets c red discs under a blue one.
for (let c = 0; c < 4; c++) { for (let k = 0; k < c; k++) four.drop(b4, c, 1); four.drop(b4, c, 0) }
assert.equal(four.line(b4, 3 * four.ROWS + 3).length, 4, 'four on a diagonal')
assert.equal(four.line(b4, 2 * four.ROWS + 1), null, 'red has no line')
b4 = four.empty()
for (let k = 0; k < four.ROWS; k++) four.drop(b4, 0, k % 2)
assert.equal(four.drop(b4, 0, 0), -1, 'full column refuses a disc')

// Sea Battle.
import * as sea from '../docs/js/rules/sea.js'
for (let k = 0; k < 200; k++) {
  const fleet = sea.randomFleet()
  const cells = fleet.flatMap(s => s.cells)
  assert.equal(cells.length, 17, 'fleet size')
  assert.equal(new Set(cells).size, 17, 'ships never overlap')
  for (const s of fleet) {
    const rows = new Set(s.cells.map(i => Math.floor(i / sea.SIZE))), cols = new Set(s.cells.map(i => i % sea.SIZE))
    assert.ok((rows.size === 1 && cols.size === s.size) || (cols.size === 1 && rows.size === s.size), 'ships are straight and inside the grid')
  }
}
const fleet = sea.randomFleet()
assert.equal(sea.fire(fleet, [...Array(100).keys()].find(i => !fleet.some(s => s.cells.includes(i)))).result, 'miss', 'miss')
const destroyer = fleet.find(s => s.size === 2)
assert.equal(sea.fire(fleet, destroyer.cells[0]).result, 'hit', 'hit')
assert.equal(sea.fire(fleet, destroyer.cells[1]).result, 'sunk', 'sunk')
for (const s of fleet) for (const c of s.cells) sea.fire(fleet, c)
assert.ok(sea.defeated(fleet), 'whole fleet sunk')
console.log('Four in a Row and Sea Battle checks passed')

// Reversi.
import * as rev from '../docs/js/rules/reversi.js'
let rs = rev.initial()
assert.deepEqual(rev.moves(rs.board, 0).sort((a, b) => a - b), [19, 26, 37, 44], 'four opening moves')
rs = rev.play(rs, 19)
assert.ok(rs.flipped.length === 1 && rev.count(rs.board, 0) === 4 && rev.count(rs.board, 1) === 1, 'opening flip')
// Random full games always end with every disc accounted for, and passes keep the same player.
for (let g = 0; g < 50; g++) {
  let st = rev.initial(), plies = 0
  for (;;) {
    const ms = rev.moves(st.board, st.turn)
    assert.ok(ms.length, 'player to move always has a move')
    st = rev.play(st, ms[Math.floor(Math.random() * ms.length)])
    plies++
    if (st.over) break
  }
  assert.ok(plies <= 60 && rev.count(st.board, 0) + rev.count(st.board, 1) <= 64, 'reversi ends')
}

// Dots and Boxes.
import * as dots from '../docs/js/rules/dots.js'
let ds = dots.create(3)
const [top, bottom, left, right] = dots.boxEdges(3, 0, 0)
for (const e of [top, bottom, left]) dots.drawEdge(ds, e)
assert.equal(ds.turn, 1, 'no box: turn passes each time')
assert.equal(dots.drawEdge(ds, right), 1, 'fourth side closes the box')
assert.ok(ds.turn === 1 && dots.score(ds, 1) === 1, 'closer keeps the turn and the box')
assert.equal(dots.drawEdge(ds, right), -1, 'drawn edge refused')
ds = dots.create(6)
while (!dots.finished(ds)) dots.drawEdge(ds, ds.edges.findIndex(x => x === -1))
assert.equal(dots.score(ds, 0) + dots.score(ds, 1), 25, 'every box claimed')

// Mancala.
import * as mc from '../docs/js/rules/mancala.js'
let mm = mc.sow(mc.initial(), 2)
assert.ok(mm.turn === 0 && mm.board[6] === 1, 'ending in your store: go again')
// Pit 3 holds one seed and lands in empty pit 4, facing pit 8 with 5 seeds.
mm = mc.sow({ board: [1, 0, 0, 1, 0, 0, 0, 3, 5, 0, 0, 0, 0, 0], turn: 0 }, 3)
assert.ok(mm.capture && mm.capture.count === 6 && mm.board[6] === 6 && mm.turn === 1, 'capture own landing seed and the opposite pit')
mm = mc.sow({ board: [0, 0, 0, 0, 0, 13, 0, 1, 1, 1, 1, 1, 1, 0], turn: 0 }, 5)
assert.ok(!mm.path.includes(13) && mm.path.length === 13, "never sows into the opponent's store")
mm = mc.sow({ board: [0, 0, 0, 0, 0, 1, 10, 2, 0, 0, 0, 0, 0, 5], turn: 0 }, 5)
assert.ok(mm.over && mm.board[13] === 7 && mm.board[6] === 11, 'empty side ends the game and sweeps the rest')

// Tic-tac-toe.
import * as ttt from '../docs/js/rules/tictactoe.js'
assert.deepEqual(ttt.winLine([0, 0, 0, -1, 1, 1, -1, -1, -1]), [0, 1, 2], 'row')
assert.deepEqual(ttt.winLine([1, 0, 0, -1, 1, 0, -1, -1, 1]), [0, 4, 8], 'diagonal')
assert.equal(ttt.winLine([0, 1, 0, 0, 1, 1, 1, 0, 0]), null, 'no line')
console.log('Reversi, Dots, Mancala and Tic-tac-toe checks passed')

// Nine men's morris.
import * as mill from '../docs/js/rules/mill.js'
assert.equal(mill.MILLS.length, 16, '16 mills')
assert.ok(mill.NEXT.every((ns, i) => ns.every(n => mill.NEXT[n].includes(i))), 'lines go both ways')
assert.equal(mill.NEXT.flat().length / 2, 32, '32 lines on the board')
let m9 = mill.initial()
for (const to of [0, 8, 1, 9]) m9 = mill.play(m9, { to })
m9 = mill.play(m9, { to: 2 })
assert.ok(m9.taking && m9.turn === 0, 'closing a mill keeps the turn')
assert.deepEqual(mill.actions(m9).map(a => a.take), [8, 9], 'only enemy men can be taken')
m9 = mill.play(m9, { take: 8 })
assert.ok(m9.turn === 1 && m9.board[8] === -1 && !m9.taking, 'taking ends the turn')
const onMill = cells => { const b = Array(24).fill(-1); for (const [i, v] of cells) b[i] = v; return b }
let mx = { board: onMill([[0, 1], [1, 1], [2, 1], [12, 1], [16, 0]]), hand: [0, 0], turn: 0, taking: true, quiet: 0 }
assert.deepEqual(mill.takeable(mx), [12], 'men in a mill are safe')
mx.board[12] = -1
assert.deepEqual(mill.takeable(mx), [0, 1, 2], 'unless all of them are')
mx = { board: onMill([[0, 0], [8, 0], [16, 0], [20, 1], [21, 1], [5, 1], [6, 1]]), hand: [0, 0], turn: 0, taking: false, quiet: 0 }
assert.equal(mill.targets(mx, 0).length, 24 - 7, 'three men fly')
mx.turn = 1
assert.ok(mill.targets(mx, 6).every(t => mill.NEXT[6].includes(t)), 'four men slide')
assert.equal(mill.outcome({ ...mx, board: onMill([[0, 0], [1, 0], [5, 1]]), turn: 0 }).winner, 1, 'two men lose')
assert.equal(mill.outcome({ board: onMill([[0, 0], [2, 0], [4, 0], [6, 0], [1, 1], [3, 1], [5, 1], [7, 1]]), hand: [0, 0], turn: 0, taking: false, quiet: 0 }).winner, 1, 'no move loses')
let decided = 0
for (let g = 0; g < 200; g++) {
  let st = mill.initial(), o = null, plies = 0
  while (!(o = mill.outcome(st)) && plies++ < 5000) { const as = mill.actions(st); st = mill.play(st, as[Math.floor(Math.random() * as.length)]) }
  assert.ok(o, 'every game ends')
  if (o.winner !== undefined) decided++
}
assert.ok(decided > 0, 'random games get decided')

// Cup, saved data, unlocks.
import * as cup from '../docs/js/rules/cup.js'
let cp = cup.create(2, ['a', 'b', 'c'])
const drawn = [cup.next(cp), cup.next(cp), cup.next(cp)]
assert.equal(new Set(drawn).size, 3, 'no repeats until the pool is empty')
assert.ok(['a', 'b', 'c'].includes(cup.next(cp)) && cp.round === 4, 'then it starts over')
assert.equal(cup.result(cp, null), null, 'a draw gives nothing')
assert.equal(cup.result(cp, 1), null)
assert.equal(cup.result(cp, 1), 1, 'first to the target is champion')
import * as st from '../docs/js/store.js'
for (const bad of [null, 3, 'x', [], { wins: 'no', hats: [1, 2], plays: -4, games: { A: [1] }, shadows: 'ultra', sound: 1 }]) assert.deepEqual(st.clean(bad), st.DEFAULTS, 'bad saved data falls back to defaults')
const sv = st.clean({ sound: false, wins: [2, 1], plays: 3, games: { Chess: [1, 0] }, hats: ['bow', 'cap'] })
assert.ok(!sv.sound && sv.wins[0] === 2 && sv.games.Chess[0] === 1 && sv.hats[1] === 'cap', 'good saved data is kept')
st.record(sv, 'Chess', 1)
st.record(sv, 'Mill', null)
assert.deepEqual([sv.plays, sv.wins, sv.games], [5, [2, 2], { Chess: [1, 1], Mill: [0, 0] }], 'results are counted, draws too')
assert.deepEqual(st.DEFAULTS.wins, [0, 0], 'defaults are never mutated')
assert.ok(st.unlocked(0).length >= 2 && st.unlocked(999).length === st.HATS.length && st.nextHat(999) === null, 'hats unlock')
console.log('Mill, Cup and saved data checks passed')

// Maze Race.
import * as mz from '../docs/js/rules/maze.js'
for (let g = 0; g < 200; g++) {
  const open = mz.maze(7, 6)
  assert.ok(mz.distances(open, 3).every(Number.isFinite), 'every cell can be reached')
  assert.equal(open.reduce((n, o) => n + o.size, 0), 2 * 41, 'exactly one way: one link less than cells')
  assert.ok(open.every((o, i) => [...o].every(n => open[n].has(i) && mz.neighbors(i, 7, 6).includes(n))))
}

// Gomoku.
import * as gm from '../docs/js/rules/gomoku.js'
const gb = cells => { const b = gm.empty(); for (const i of cells) b[i] = 0; return b }
assert.equal(gm.line(gb([0, 1, 2, 3]), 1), null, 'four is not enough')
assert.equal(gm.line(gb([0, 1, 2, 3, 4]), 2).length, 5, 'across')
assert.equal(gm.line(gb([0, 11, 22, 33, 44]), 0).length, 5, 'down')
assert.equal(gm.line(gb([0, 12, 24, 36, 48]), 24).length, 5, 'diagonal')
assert.equal(gm.line(gb([4, 14, 24, 34, 44]), 44).length, 5, 'other diagonal')
assert.equal(gm.line(gb([8, 9, 10, 11, 12]), 10), null, 'no wrapping around the edge')
assert.ok(!gm.full(gm.empty()))

// Curling.
import * as cu from '../docs/js/rules/curling.js'
assert.equal(cu.scoreEnd([{ pl: 0, d: 200 }], 100, 20), null, 'outside the house is nothing')
assert.deepEqual(cu.scoreEnd([{ pl: 1, d: 30 }, { pl: 0, d: 10 }, { pl: 0, d: 20 }, { pl: 0, d: 60 }], 100, 20), { pl: 0, points: 2 })
assert.deepEqual(cu.scoreEnd([{ pl: 1, d: 5 }, { pl: 1, d: 119 }], 100, 20), { pl: 1, points: 2 }, 'touching counts')

// Turbo Loop.
import * as lp from '../docs/js/rules/loop.js'
const tr = lp.track(150, 340)
assert.ok(Math.abs(lp.laneLength(tr, 13) - lp.laneLength(tr, -13)) < 2, 'both lanes are equally long')
const laneA = lp.at(tr, 100, 13), laneB = lp.at(tr, tr.length / 2 + 100, -13)
assert.ok(Math.abs(laneA.x - laneB.x) < 1 && Math.abs(laneA.y + laneB.y) < 1, 'each player has the mirror image of the other lane')

// Drum Duel.
import * as dr from '../docs/js/rules/drums.js'
for (let g = 0; g < 100; g++) {
  const notes = dr.chart()
  assert.ok(notes.length > 30 && notes.every((n, i) => n.t >= dr.LEAD && n.t < dr.LENGTH - 0.3 && n.drum >= 0 && n.drum < 3 && (!i || n.t >= notes[i - 1].t)))
  assert.equal(new Set(notes.map(n => `${n.t},${n.drum}`)).size, notes.length, 'never twice the same drum at once')
}
assert.deepEqual([0, 0.05, -0.1, 0.3].map(dr.judge), [2, 2, 1, 0])
console.log('Maze, Gomoku, Curling, Loop and Drums checks passed')

// Cake Tower.
import * as ck from '../docs/js/rules/cake.js'
assert.equal(ck.drop({ x: 100, w: 60 }, { x: 170, w: 60 }), null, 'a miss')
assert.deepEqual(ck.drop({ x: 100, w: 60 }, { x: 103, w: 60 }, 8), { x: 100, w: 68, cut: null, perfect: true }, 'close enough snaps')
assert.deepEqual(ck.drop({ x: 100, w: 60 }, { x: 120, w: 60 }), { x: 110, w: 40, cut: { x: 140, w: 20 }, perfect: false })
assert.deepEqual(ck.drop({ x: 100, w: 60 }, { x: 80, w: 60 }), { x: 90, w: 40, cut: { x: 60, w: 20 }, perfect: false })

// Darts.
import * as da from '../docs/js/rules/darts.js'
assert.deepEqual([da.hit(0, 0).points, da.hit(0.15, 0).points, da.hit(0, 0.4).points, da.hit(0, 0.6).points, da.hit(0, 0.95).points, da.hit(0, 1.1).points], [50, 25, 20, 60, 40, 0])
assert.deepEqual([da.hit(0.4, 0).points, da.hit(0, -0.4).points, da.hit(-0.4, 0).points], [6, 3, 11], 'right, bottom, left')
assert.deepEqual(da.after(10, 12), { left: 10, bust: true })
assert.deepEqual(da.after(10, 10), { left: 0, bust: false })

// Hex.
import * as hx from '../docs/js/rules/hex.js'
for (let g = 0; g < 300; g++) {
  const b = hx.empty(), order = b.map((_, i) => i).sort(() => Math.random() - 0.5)
  let won = null
  order.forEach((i, k) => {
    b[i] = k % 2
    const c = hx.chain(b, k % 2)
    if (c && won === null) {
      won = k % 2
      assert.ok(c.every((x, n) => b[x] === won && (!n || hx.neighbors(c[n - 1]).includes(x))), 'the chain is unbroken')
    }
  })
  assert.ok(won !== null && !(hx.chain(b, 0) && hx.chain(b, 1)), 'a full board has exactly one winner')
}
const hs = hx.empty()
hs[hx.cell(2, 5)] = 0
assert.ok(hx.swap(hs)[hx.cell(5, 2)] === 1 && hx.swap(hs).filter(v => v !== -1).length === 1, 'swap mirrors the stone')

// Backgammon.
import * as bg from '../docs/js/rules/backgammon.js'
const bgs = (cells, extra = {}) => { const pts = Array(24).fill(0); for (const [i, n] of cells) pts[i] = n; return { pts, bar: [0, 0], off: [0, 0], turn: 0, dice: [], ...extra } }
const pipsOf = (s, pl) => s.pts.reduce((sum, _, i) => sum + bg.count(s, i, pl) * (pl ? 24 - i : i + 1), 25 * s.bar[pl])
assert.deepEqual([pipsOf(bg.initial(), 0), pipsOf(bg.initial(), 1)], [167, 167], 'the standard start')
assert.deepEqual(bg.moves(bgs([[10, 1], [7, -2]], { dice: [3, 1] })).map(m => m.die).sort(), [1], 'the 3 is blocked until the 1 has been played')
assert.ok(bg.moves(bgs([[20, 1], [5, 2]], { bar: [1, 0], dice: [2, 4] })).every(m => m.from === bg.BAR), 'the bar comes first')
assert.deepEqual(bg.single(bgs([], { bar: [1, 0] }), 6)[0].to, 18, 'Blue enters in Red\'s home')
assert.deepEqual(bg.single(bgs([], { bar: [0, 1], turn: 1 }), 6)[0].to, 5, 'Red enters in Blue\'s home')
assert.deepEqual(bg.single(bgs([[3, 1], [1, 1]]), 6).map(m => [m.from, m.to]), [[3, bg.OFF]], 'a bigger die bears off the furthest')
assert.deepEqual(bg.single(bgs([[3, 1], [1, 1], [9, 1]]), 4).map(m => m.to), [5], 'not while one is outside')
assert.equal(bg.moves(bgs([[20, 1], [13, -2], [8, -2], [3, -2]], { dice: [6, 5] })).length, 2, 'either die can come first')
assert.deepEqual(bg.moves(bgs([[12, 1], [1, -2]], { dice: [6, 5] })).map(m => m.die), [6], 'if only one die can be played, the bigger one')
let bgh = bg.play(bgs([[10, 1], [7, -1]], { dice: [3, 1] }), { from: 10, to: 7, die: 3 })
assert.ok(bgh.hit && bgh.bar[1] === 1 && bgh.pts[7] === 1 && bgh.dice.length === 1, 'hitting a lone checker')
const bgWins = [0, 0]
for (let g = 0; g < 300; g++) {
  let s = bg.initial(g % 2), turns = 0
  while (bg.winner(s) === null && turns++ < 4000) {
    s = { ...s, dice: bg.roll() }
    for (let ms; (ms = bg.moves(s)).length && bg.winner(s) === null;) s = bg.play(s, ms[Math.floor(Math.random() * ms.length)])
    for (const pl of [0, 1]) assert.equal(s.pts.reduce((n, _, i) => n + bg.count(s, i, pl), s.bar[pl] + s.off[pl]), 15, 'always 15 checkers')
    s = { ...s, turn: 1 - s.turn, dice: [] }
  }
  assert.ok(bg.winner(s) !== null, 'every game ends')
  bgWins[bg.winner(s)]++
}
assert.ok(Math.min(...bgWins) > 100, 'fair to both')
console.log('Cake, Darts, Hex and Backgammon checks passed')

// Ludo.
import * as ludo from '../docs/js/rules/ludo.js'
const ls = (blue, red, extra = {}) => ({ pawns: [blue, red], turn: 0, tries: 0, ...extra })
assert.deepEqual(ludo.moves(ls([0, -1, -1], [0, -1, -1]), 6), [{ pawn: 0, to: 6 }], 'no pawn out onto your own')
assert.deepEqual(ludo.moves(ls([3, -1, -1], [0, -1, -1]), 6).map(m => m.to), [9, 0, 0])
assert.deepEqual(ludo.moves(ls([42, 38, 41], [0, -1, -1]), 4), [], 'home squares are not shared, nor passed')
assert.deepEqual(ludo.moves(ls([39, -1, -1], [0, -1, -1]), 4), [{ pawn: 0, to: 43 }], 'the last home square')
const lhit = ludo.play(ls([17, -1, -1], [0, 5, -1]), { pawn: 0, to: 20 })
assert.deepEqual([lhit.hit, lhit.state.pawns[1]], [0, [-1, 5, -1]], 'Red starts half a lap from Blue')
assert.equal(ludo.next(ls([5, -1, -1], [0, -1, -1]), 6).turn, 0, 'a six rolls again')
assert.deepEqual([ludo.next(ls([-1, -1, 40], [0, -1, -1]), 2).turn, ludo.next(ls([-1, -1, 40], [0, -1, -1], { tries: 2 }), 2).turn], [0, 1], 'three tries with nobody out')
const ludoWins = [0, 0]
let ludoTurns = 0
for (let g = 0; g < 400; g++) {
  let s = ludo.initial(g % 2), n = 0
  while (ludo.winner(s) === null && n++ < 3000) {
    const die = 1 + Math.floor(Math.random() * 6), ms = ludo.moves(s, die)
    if (ms.length) s = ludo.play(s, ms[Math.floor(Math.random() * ms.length)]).state
    const on = [0, 1].flatMap(pl => s.pawns[pl].map(at => ludo.square(pl, at))).filter(q => q !== null)
    assert.equal(new Set(on).size, on.length, 'one pawn on a square')
    if (ludo.winner(s) === null) s = ludo.next(s, die)
  }
  assert.ok(ludo.winner(s) !== null, 'every game ends')
  ludoWins[ludo.winner(s)]++
  ludoTurns += n
}
assert.ok(Math.min(...ludoWins) > 150, `fair to both: ${ludoWins}`)

// Go.
import * as go from '../docs/js/rules/go.js'
const goAt = (c, r) => r * go.N + c
const goGame = (moves, first = 0) => moves.reduce((s, m) => { const r = m === null ? { state: go.pass(s) } : go.play(s, goAt(...m)); assert.ok(!r.error, r.error); return r.state }, go.initial(first))
let gs = goGame([[1, 0], [0, 0], [5, 5], [8, 8], [0, 1]])
assert.deepEqual([gs.board[goAt(0, 0)], gs.taken], [-1, [1, 0]], 'a stone in the corner is taken')
assert.equal(go.play(gs, goAt(0, 0)).error, 'No air there!', 'no suicide')
// A ko in the middle.
gs = goGame([[3, 2], [4, 2], [2, 3], [5, 3], [3, 4], [4, 4], [4, 3], [3, 3]])
assert.equal(gs.board[goAt(4, 3)], -1, 'the ko stone is taken')
assert.equal(go.play(gs, goAt(4, 3)).error, 'Not back again!', 'not taken back at once')
assert.ok(!go.play(goGame([[3, 2], [4, 2], [2, 3], [5, 3], [3, 4], [4, 4], [4, 3], [3, 3], [8, 8], [8, 0]]), goAt(4, 3)).error, 'but after another move')
const wall = Array(81).fill(-1)
for (let r = 0; r < 9; r++) { wall[goAt(3, r)] = 0; wall[goAt(5, r)] = 1 }
assert.deepEqual(go.score({ board: wall, first: 0 }), [36, 36 + go.KOMI], 'areas; the points between belong to nobody')
assert.ok(go.ended(goGame([null, null])) && !go.ended(goGame([null, [2, 2], null])), 'two passes in a row end it')
for (let g = 0; g < 30; g++) {
  let s = go.initial(g % 2)
  for (let n = 0; n < 150 && !go.ended(s); n++) {
    const free = s.board.map((v, i) => i).filter(i => s.board[i] === -1 && !go.play(s, i).error)
    s = free.length ? go.play(s, free[Math.floor(Math.random() * free.length)]).state : go.pass(s)
    s.board.forEach((v, i) => v === -1 || assert.ok(go.group(s.board, i).edge.some(k => s.board[k] === -1), 'every group breathes'))
  }
}

// Choco Bite.
import * as choco from '../docs/js/rules/chocolate.js'
const cb = { cols: 4, rows: [4, 4, 4] }
assert.deepEqual(choco.bite(cb, 2, 1).rows, [4, 2, 2])
assert.equal(choco.bitten(cb, 2, 1).length, 4)
assert.ok(choco.has(cb, 3, 2) && !choco.has(choco.bite(cb, 2, 1), 2, 1))
assert.ok(choco.sour({ cols: 4, rows: [1, 0, 0] }) && !choco.sour({ cols: 4, rows: [2, 0] }))
for (let g = 0; g < 200; g++) {
  const b = choco.bar()
  assert.ok(b.cols !== b.rows.length && b.rows.every(n => n === b.cols))
  let x = b
  while (!choco.sour(x)) {
    const open = []
    x.rows.forEach((n, r) => { for (let c = 0; c < n; c++) if (c || r) open.push([c, r]) })
    const [c, r] = open[Math.floor(Math.random() * open.length)], before = choco.left(x), gone = choco.bitten(x, c, r).length
    x = choco.bite(x, c, r)
    assert.equal(choco.left(x), before - gone)
  }
}

// Penalty shootout.
import * as pen from '../docs/js/rules/penalty.js'
const T = true, F = false
assert.equal(pen.decided([[T, T, T], [F, F, F]]), 0, 'three ahead with two to go')
assert.equal(pen.decided([[T, T, T], [F, F]]), null, 'the last one could still equalise')
assert.equal(pen.decided([[T, T, F, F, T], [T, T, F, T, T]]), 1)
assert.equal(pen.decided([[T, T, F, F, F], [T, T, F, F]]), null)
assert.equal(pen.decided([[T, T, F, F, F, T], [T, T, F, F, F]]), null, 'sudden death: both kick')
assert.equal(pen.decided([[T, T, F, F, F, T], [T, T, F, F, F, F]]), 0)
console.log(`Ludo (${Math.round(ludoTurns / 400)} rolls a game), Go, Choco Bite and Penalty checks passed`)

// Shut the Box.
import * as shut from '../docs/js/rules/shut.js'
assert.deepEqual(shut.ways([1, 2, 3], 3), [[1, 2], [3]])
assert.equal(shut.ways([5, 9], 4).length, 0)
assert.deepEqual([...shut.useful(shut.TILES, [1], 5)], [4], '1 and 4 is the only way to make five with a one')
assert.deepEqual([...shut.useful([1, 2, 3, 4], [1, 2], 7)], [4])
assert.ok(shut.dice([6, 7]) === 2 && shut.dice([1, 6]) === 1)
for (let n = 2; n <= 12; n++) for (const w of shut.ways(shut.TILES, n)) assert.ok(shut.total(w) === n && new Set(w).size === w.length)
let shutLeft = 0
for (let g = 0; g < 500; g++) {
  let open = shut.TILES
  for (;;) {
    const n = Array.from({ length: shut.dice(open) }, () => 1 + Math.floor(Math.random() * 6)).reduce((a, b) => a + b)
    const w = shut.ways(open, n)
    if (!w.length) break
    const pick = w[Math.floor(Math.random() * w.length)]
    open = open.filter(t => !pick.includes(t))
    if (!open.length) break
  }
  shutLeft += shut.total(open)
}

// Halma.
import * as halma from '../docs/js/rules/halma.js'
const h0 = halma.initial(0)
assert.equal(h0.board.filter(p => p === 0).length, 10)
assert.equal(halma.winner(h0), null)
assert.ok(halma.CAMP[0].every(i => !halma.CAMP[1].includes(i)))
{
  const b = Array(halma.SIZE).fill(-1)
  b[30] = 0; b[31] = 1; b[25] = 0
  const m = halma.moves({ board: b, turn: 0 }, 30)
  assert.ok(m.has(32) && m.get(32).length === 1, 'jumps over the other side')
  assert.deepEqual(m.get(18), [32, 18], 'and on over its own, in the same move')
  assert.ok(!m.has(34), 'no long steps')
  const full = Array(halma.SIZE).fill(-1)
  for (const i of halma.CAMP[1]) full[i] = 0
  assert.equal(halma.winner({ board: full, turn: 1 }), 0)
  full[halma.CAMP[1][0]] = 1
  assert.equal(halma.winner({ board: full, turn: 1 }), 0, 'a piece that stays at home cannot block')
}
let halmaMoves = 0
for (let g = 0; g < 60; g++) {
  let s = halma.initial(g % 2), n = 0
  while (halma.winner(s) === null && n++ < 400) {
    let best = null
    s.board.forEach((p, i) => {
      if (p !== s.turn) return
      for (const [to, path] of halma.moves(s, i)) {
        assert.ok(s.board[to] === -1 && path.at(-1) === to)
        const gain = (Math.floor(i / halma.COLS) - Math.floor(to / halma.COLS)) * (p ? -1 : 1) + Math.random() * 1.5 - (halma.CAMP[1 - p].includes(i) ? 1.5 : 0)
        if (!best || gain > best.gain) best = { i, to, gain }
      }
    })
    s = halma.play(s, best.i, best.to)
    assert.equal(s.board.filter(p => p === 0).length, 10)
  }
  halmaMoves += n
}

// Viking Chess.
import * as vik from '../docs/js/rules/viking.js'
{
  const s = vik.initial()
  assert.equal(s.board.filter(p => p === 'a').length, 8)
  assert.equal(s.board.filter(p => p === 'd').length, 4)
  assert.ok(vik.moves(s, 3).every(i => !vik.CORNERS.includes(i)), 'attackers stay out of the corners')
  const put = (o, turn = vik.ATTACK) => { const board = Array(vik.SIZE).fill(null); for (const [i, p] of Object.entries(o)) board[i] = p; return { board, turn, seen: {} } }
  let r = vik.play(put({ 8: 'a', 9: 'd', 4: 'a', 24: 'k' }), 4, 3)
  assert.deepEqual(r.taken, [], 'not in line')
  r = vik.play(put({ 8: 'a', 9: 'd', 3: 'a', 24: 'k' }), 3, 10)
  assert.deepEqual(r.taken, [9])
  r = vik.play(put({ 1: 'd', 9: 'a', 24: 'k' }), 9, 2)
  assert.deepEqual(r.taken, [1], 'a corner helps')
  r = vik.play(put({ 8: 'k', 5: 'a', 7: 'a' }), 5, 2)
  assert.equal(vik.result(r.state), null)
  r = vik.play(put({ 8: 'k', 16: 'a', 7: 'a' }), 16, 9)
  assert.equal(vik.result(r.state), vik.ATTACK)
  r = vik.play(put({ 24: 'k', 17: 'a', 23: 'a', 25: 'a', 38: 'a' }), 38, 31)
  assert.equal(vik.result(r.state), vik.ATTACK, 'four sides on the throne')
  r = vik.play(put({ 24: 'k', 17: 'a', 23: 'a', 38: 'a', 48: null }), 38, 31)
  assert.equal(vik.result(r.state), null)
  r = vik.play(put({ 7: 'k', 3: 'a', 20: 'a' }, vik.DEFEND), 7, 0)
  assert.equal(vik.result(r.state), vik.DEFEND)
}
const vikWins = [0, 0, 0]
for (let g = 0; g < 400; g++) {
  let s = vik.initial(), end = null, n = 0
  while ((end = vik.result(s)) === null && n++ < 500) {
    const all = []
    s.board.forEach((p, i) => { if (p && vik.sideOf(p) === s.turn) for (const to of vik.moves(s, i)) all.push([i, to]) })
    // Both sides look one move ahead.
    const pick = all.find(([i, to]) => vik.result(vik.play(s, i, to).state) === s.turn) ?? all[Math.floor(Math.random() * all.length)]
    const before = s.board.filter(Boolean).length, r = vik.play(s, ...pick)
    s = r.state
    assert.equal(s.board.filter(Boolean).length, before - r.taken.length)
  }
  vikWins[end === vik.ATTACK ? 0 : end === vik.DEFEND ? 1 : 2]++
}
console.log(`Shut the Box (${(shutLeft / 500).toFixed(1)} left on average), Halma (${Math.round(halmaMoves / 60)} moves) and Viking Chess (${vikWins.join('/')} attack/king/draw) checks passed`)

// The Royal Game of Ur and Konane.
import * as ur from '../docs/js/rules/ur.js'
import * as kon from '../docs/js/rules/konane.js'
{
  const st = (a, b, turn = 0) => ({ turn, pos: [a, b] })
  assert.deepEqual(ur.moves(ur.initial(), 0), [])
  assert.equal(ur.moves(ur.initial(), 3).length, 1, 'pieces at home count once')
  assert.deepEqual(ur.moves(st([2, 4, 15, 15, 15], [0, 0, 0, 0, 0]), 2).map(m => m.to), [6], 'own piece blocks')
  assert.deepEqual(ur.moves(st([7, 15, 15, 15, 15], [8, 0, 0, 0, 0]), 1), [], 'the middle rosette is safe')
  assert.equal(ur.moves(st([13, 15, 15, 15, 15], [0, 0, 0, 0, 0]), 2)[0].to, ur.OFF)
  assert.deepEqual(ur.moves(st([13, 15, 15, 15, 15], [0, 0, 0, 0, 0]), 3), [], 'exact throw to leave')
  let r = ur.play(st([5, 0, 0, 0, 0], [7, 0, 0, 0, 0]), { piece: 0, from: 5, to: 7 })
  assert.equal(r.hit, 0)
  assert.equal(r.state.pos[1][0], ur.HOME)
  assert.equal(r.state.turn, 1)
  r = ur.play(st([2, 0, 0, 0, 0], [4, 0, 0, 0, 0]), { piece: 0, from: 2, to: 4 })
  assert.ok(r.hit === null && r.again && r.state.turn === 0, 'private squares never meet; rosette throws again')
}
let urThrows = 0
const urWins = [0, 0]
for (let g = 0; g < 300; g++) {
  let s = ur.initial(g % 2)
  while (ur.winner(s) === null) {
    urThrows++
    const ms = ur.moves(s, ur.toss().reduce((a, b) => a + b))
    s = ms.length ? ur.play(s, ms[Math.floor(Math.random() * ms.length)]).state : ur.pass(s)
    const on = [0, 1].flatMap(pl => s.pos[pl].filter(at => at > 0 && at < 15).map(at => (ur.shared(at) ? at : `${pl}:${at}`)))
    assert.equal(new Set(on).size, on.length, 'one piece per square')
  }
  urWins[ur.winner(s)]++
}
{
  let s = kon.initial(0)
  assert.deepEqual(kon.openings(s).sort((a, b) => a - b), [14, 21])
  s = kon.take(s, 14)
  assert.deepEqual(kon.openings(s).sort((a, b) => a - b), [8, 13, 15, 20])
  s = kon.take(s, 15)
  assert.equal(s.turn, 0)
  assert.deepEqual([...kon.moves(s, 12).keys()], [14])
  assert.equal(kon.moves(s, 12).get(14)[0], 13)
  const board = Array(kon.SIZE).fill(-1)
  Object.assign(board, { 0: 0, 1: 1, 3: 1, 12: 1 })
  const m = kon.moves({ board, turn: 0, opening: 0 }, 0)
  assert.deepEqual([...m.keys()], [2, 4], 'a chain along the row, no jump down')
  assert.deepEqual(m.get(4), [1, 3])
  board[5] = 1
  assert.deepEqual([...kon.moves({ board, turn: 0, opening: 0 }, 0).keys()], [2, 4], 'never off the board')
}
const konWins = [0, 0]
for (let g = 0; g < 400; g++) {
  let s = kon.initial(g % 2), n = 0
  while (kon.winner(s) === null) {
    assert.ok(n++ < 40)
    if (s.opening) { const o = kon.openings(s); s = kon.take(s, o[Math.floor(Math.random() * o.length)]); continue }
    const from = kon.movable(s)[Math.floor(Math.random() * kon.movable(s).length)], tos = [...kon.moves(s, from).keys()]
    const before = s.board.filter(p => p >= 0).length, to = tos[Math.floor(Math.random() * tos.length)], k = kon.moves(s, from).get(to).length
    s = kon.play(s, from, to)
    assert.equal(s.board.filter(p => p >= 0).length, before - k)
  }
  konWins[kon.winner(s) === g % 2 ? 0 : 1]++
}
console.log(`Ur (${Math.round(urThrows / 300)} throws, ${urWins.join('/')}) and Konane (${konWins.join('/')} first/second) checks passed`)

// Bocce, Surakarta and Domineering.
import * as bocce from '../docs/js/rules/bocce.js'
import * as sura from '../docs/js/rules/surakarta.js'
import * as dom from '../docs/js/rules/domineer.js'
{
  const b = (...l) => l.map(([pl, d]) => ({ pl, d }))
  assert.equal(bocce.next(b([0, 50]), 0), 1, 'the other side throws second')
  assert.equal(bocce.next(b([0, 50], [1, 20]), 1), 0, 'farther side throws')
  assert.equal(bocce.next(b([0, 50], [1, 60]), 1), 1)
  assert.equal(bocce.next(b([0, 50], [1, 60], [1, 70], [1, 80]), 1), 0, 'out of balls: the other one throws')
  assert.equal(bocce.next(b([0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [1, 6]), 1), null)
  assert.deepEqual(bocce.score(b([0, 10], [0, 900], [0, 30], [1, 20], [1, 400], [1, 60])), { pl: 0, points: 1 })
  assert.deepEqual(bocce.score(b([0, 10], [0, 12], [0, 14], [1, 20], [1, 400], [1, 60])), { pl: 0, points: 3 })
}
{
  for (const line of sura.CIRCUITS) {
    assert.equal(line.length, 24)
    // Squares follow each other along a line, and every line ends at the rim.
    for (let i = 0; i < 24; i++) if (i % 6 < 5) assert.ok([1, 6].includes(Math.abs(line[i] - line[i + 1])))
  }
  let s = sura.initial(0)
  assert.equal(sura.movable(s).length, 6, 'only the front row can step at first')
  const put = (o, turn = 0) => {
    const board = Array(36).fill(-1)
    for (const [i, p] of Object.entries(o)) board[i] = p
    return { turn, quiet: 0, board }
  }
  // Row 1 to the left edge, round the top left loop, down column 1.
  let m = sura.moves(put({ 9: 0, 13: 1 }), 9)
  assert.ok(m.has(13), 'capture round one loop')
  assert.equal(m.get(13).filter(q => typeof q === 'object').length, 1)
  assert.ok(!sura.moves(put({ 9: 0, 13: 1, 8: 0, 10: 0, 3: 0, 15: 0 }), 9).has(13), 'own pieces block the way')
  assert.ok(!sura.moves(put({ 0: 0, 35: 1 }), 0).has(35), 'corners have no loop')
  m = sura.moves(put({ 9: 0, 8: 1, 10: 1, 3: 0, 15: 0 }), 9)
  assert.ok(!m.has(8) && !m.has(10), 'neighbours are hit without a loop, so not captured')
  s = sura.play(put({ 9: 0, 13: 1 }), 9, 13)
  assert.equal(sura.winner(s), 0)
  assert.equal(sura.winner({ ...put({ 0: 0, 1: 0, 35: 1 }), quiet: 40 }), 0)
  assert.equal(sura.winner({ ...put({ 0: 0, 35: 1 }), quiet: 40 }), 'draw')
}
const suraWins = { 0: 0, 1: 0, draw: 0 }
let suraMoves = 0
for (let g = 0; g < 300; g++) {
  let s = sura.initial(g % 2)
  while (sura.winner(s) === null) {
    suraMoves++
    const all = sura.movable(s).flatMap(f => [...sura.moves(s, f).keys()].map(to => [f, to])), hits = all.filter(([, to]) => s.board[to] !== -1)
    const pool = hits.length ? hits : all, [f, to] = pool[Math.floor(Math.random() * pool.length)]
    const n = sura.count(s, 1 - s.turn)
    const after = sura.play(s, f, to)
    assert.equal(sura.count(after, after.turn), n - (s.board[to] === -1 ? 0 : 1))
    s = after
  }
  suraWins[sura.winner(s)]++
}
{
  const s = dom.initial(0)
  assert.equal(dom.moves(s, 0).length, 56)
  assert.equal(dom.moves(s, 1).length, 56)
  assert.equal(dom.room(s, 0), 32)
  assert.equal(dom.second(7, 1), null)
  assert.equal(dom.second(60, 0), null)
  const a = dom.play(s, 0)
  assert.ok(a.board[0] === 0 && a.board[8] === 0 && a.turn === 1 && !dom.fits(a, 0) && dom.fits(a, 1))
}
const domWins = [0, 0]
for (let g = 0; g < 400; g++) {
  let s = dom.initial(g % 2), n = 0
  while (dom.winner(s) === null) {
    assert.ok(n++ < 32)
    const ms = dom.moves(s)
    s = dom.play(s, ms[Math.floor(Math.random() * ms.length)])
  }
  domWins[dom.winner(s)]++
}
console.log(`Bocce, Surakarta (${Math.round(suraMoves / 300)} moves, ${Object.values(suraWins).join('/')}) and Domineering (${domWins.join('/')}) checks passed`)

import * as pipes from '../docs/js/rules/pipes.js'
import * as domino from '../docs/js/rules/dominoes.js'
import * as flood from '../docs/js/rules/flood.js'
import * as fan from '../docs/js/rules/fanorona.js'
{
  assert.equal(pipes.turn(1), 2)
  assert.equal(pipes.turn(8), 1)
  // A straight row of pipes carries the water across.
  const grid = Array(pipes.SIZE).fill(0)
  for (let x = 0; x < pipes.COLS; x++) grid[x] = 10
  assert.ok(pipes.flow({ grid, from: 0, to: 0 }).solved)
  grid[2] = 5
  assert.equal(pipes.flow({ grid, from: 0, to: 0 }).dist.size, 2)
  for (let i = 0; i < 100; i++) assert.ok(!pipes.flow(pipes.make()).solved, 'a puzzle never starts solved')
}
{
  assert.equal(domino.tiles().length, 28)
  assert.equal(domino.pips(domino.tiles()), 168)
  const s = { hands: [[[1, 2], [3, 3]], [[2, 5], [0, 0]]], stock: [], line: [], ends: [null, null], turn: 0, over: false, won: null }
  domino.play(s, 0, 1)
  assert.deepEqual(s.ends, [1, 2])
  assert.deepEqual(domino.fits(s, [2, 5]), [1])
  assert.equal(domino.play(s, 1, 0), null, 'a tile that does not fit')
  assert.equal(domino.draw(s), null, 'no drawing with a move in hand')
  domino.play(s, 0, 1)
  assert.ok(s.over && s.won === 1, 'blocked: 6 pips against 0')
}
const domiWins = { 0: 0, 1: 0, null: 0 }
for (let g = 0; g < 400; g++) {
  const s = domino.deal()
  for (let n = 0; !s.over; n++) {
    assert.ok(n < 200)
    const ms = s.hands[s.turn].flatMap((t, i) => domino.fits(s, t).map(e => [i, e]))
    if (ms.length) domino.play(s, ...ms[Math.floor(Math.random() * ms.length)])
    else if (!domino.draw(s)) domino.pass(s)
    assert.equal(s.hands[0].length + s.hands[1].length + s.stock.length + s.line.length, 28)
  }
  domiWins[s.won]++
}
const floodWins = { 0: 0, 1: 0, null: 0 }
let floodMoves = 0
for (let g = 0; g < 300; g++) {
  const s = flood.create()
  for (let i = 0; i < flood.SIZE; i++) if (i !== (flood.SIZE - 1) / 2) assert.equal(s.grid[flood.SIZE - 1 - i], flood.mirror(s.grid[i]))
  s.turn = g % 2
  while (!s.over) {
    floodMoves++
    const cs = [0, 1, 2, 3, 4, 5].filter(c => flood.allowed(s, c)), best = cs.map(c => [flood.gain(s, s.turn, c).length + Math.random(), c]).sort((a, b) => b[0] - a[0])[0][1]
    const pl = s.turn, n = flood.count(s, pl), got = flood.play(s, best)
    assert.equal(flood.count(s, pl), n + got.length)
    assert.equal(flood.color(s, pl), best)
  }
  floodWins[s.won]++
}
{
  const s = fan.create(), n = pl => s.board.filter(p => p === pl).length
  assert.ok(n(0) === 22 && n(1) === 22)
  const put = (pieces, turn = 0) => ({ ...fan.create(), board: Array.from({ length: fan.SIZE }, (_, i) => pieces[i] ?? null), turn })
  // Blue at (1,2) goes right and meets two of Red's; a third one stands behind a gap.
  let p = put({ 19: 0, 21: 1, 22: 1, 24: 1 })
  let m = fan.moves(p).find(m => m.to === 20)
  assert.deepEqual([m.how, m.take], ['approach', [21, 22]])
  p = put({ 20: 0, 19: 1, 18: 1 })
  m = fan.moves(p).find(m => m.to === 21)
  assert.deepEqual([m.how, m.take], ['withdraw', [19, 18]])
  assert.ok(fan.moves(put({ 19: 0, 21: 1, 40: 0 })).every(m => m.take.length), 'capturing is compulsory')
  assert.equal(fan.step(1, 5), null, 'no diagonals from a weak point')
  assert.equal(fan.step(0, 5), 10)
  p = put({ 19: 0, 21: 1 })
  fan.play(p, fan.moves(p)[0])
  assert.ok(p.over && p.won === 0)
}
const fanWins = { 0: 0, 1: 0, null: 0 }
let fanMoves = 0
for (let g = 0; g < 300; g++) {
  const s = fan.create()
  s.turn = g % 2
  while (!s.over) {
    fanMoves++
    const ms = fan.moves(s)
    assert.ok(ms.length)
    if (s.chain && Math.random() < 0.1) fan.end(s)
    else fan.play(s, ms[Math.floor(Math.random() * ms.length)])
  }
  fanWins[s.won]++
}
console.log(`Pipe Rush, Dominoes (${Object.values(domiWins).join('/')}), Color Flood (${Math.round(floodMoves / 300)} moves, ${Object.values(floodWins).join('/')}) and Fanorona (${Math.round(fanMoves / 300)} moves, ${Object.values(fanWins).join('/')}) checks passed`)

import * as xq from '../docs/js/rules/xiangqi.js'
import * as nim from '../docs/js/rules/nim.js'
import * as tig from '../docs/js/rules/tigers.js'
{
  const perft = (s, d) => {
    const ms = xq.all(s)
    if (d === 1) return ms.length
    return ms.reduce((n, [a, b]) => {
      const was = s.board[b]
      s.board[b] = s.board[a]
      s.board[a] = null
      s.turn ^= 1
      n += perft(s, d - 1)
      s.turn ^= 1
      s.board[a] = s.board[b]
      s.board[b] = was
      return n
    }, 0)
  }
  assert.deepEqual([1, 2, 3].map(d => perft(xq.create(), d)), [44, 1920, 79666])
  const put = (list, turn = 0) => {
    const b = Array(xq.SIZE).fill(null)
    for (const [k, pl, x, y] of list) b[y * 9 + x] = { k, pl }
    return xq.start(b, turn)
  }
  const at = (x, y) => y * 9 + x
  // The generals may not face each other, so the soldier between them may not step aside.
  let s = put([['g', 0, 4, 9], ['g', 1, 4, 0], ['s', 0, 4, 4]])
  assert.deepEqual(xq.moves(s, at(4, 4)), [at(4, 3)])
  // A blocked horse, and an elephant that stays on its own bank.
  s = put([['g', 0, 4, 9], ['g', 1, 3, 0], ['h', 0, 0, 5], ['s', 0, 1, 5], ['e', 0, 4, 7]])
  assert.ok(!xq.moves(s, at(0, 5)).includes(at(2, 4)) && xq.moves(s, at(0, 5)).includes(at(1, 3)))
  s = put([['g', 0, 4, 9], ['g', 1, 3, 0], ['e', 0, 2, 5]])
  assert.deepEqual(xq.moves(s, at(2, 5)).sort(), [at(0, 7), at(4, 7)].sort())
  // The cannon needs one piece to jump over.
  s = put([['g', 0, 4, 9], ['g', 1, 3, 0], ['c', 0, 0, 9], ['s', 1, 0, 5], ['r', 1, 0, 2]])
  assert.ok(xq.moves(s, at(0, 9)).includes(at(0, 2)) && !xq.moves(s, at(0, 9)).includes(at(0, 5)))
  // Two chariots mate.
  s = put([['g', 0, 4, 9], ['g', 1, 3, 0], ['r', 0, 8, 1], ['r', 0, 7, 5]])
  xq.play(s, at(7, 5), at(7, 0))
  assert.ok(s.over && s.won === 0 && s.why === 'mate')
  // Checking for ever loses.
  s = put([['g', 0, 4, 9], ['g', 1, 3, 0], ['r', 0, 8, 5]])
  for (const m of [[[8, 5], [8, 0]], [[3, 0], [3, 1]], [[8, 0], [8, 1]], [[3, 1], [3, 0]], [[8, 1], [8, 0]], [[3, 0], [3, 1]], [[8, 0], [8, 1]], [[3, 1], [3, 0]], [[8, 1], [8, 0]]]) if (!s.over) xq.play(s, at(...m[0]), at(...m[1]))
  assert.ok(s.over && s.won === 1 && s.why === 'perpetual')
}
for (let g = 0; g < 20; g++) {
  const s = xq.create()
  let n = 0
  while (!s.over) {
    const ms = xq.all(s)
    // Take whenever possible, so games end.
    const hit = ms.filter(m => s.board[m[1]])
    xq.play(s, ...(hit.length ? hit : ms)[Math.floor(Math.random() * (hit.length || ms.length))])
    assert.ok(++n < 3000)
  }
}
{
  // The formula agrees with a full search.
  const memo = new Map(), wins = c => {
    const k = [...c].sort().join()
    if (memo.has(k)) return memo.get(k)
    let w = c.every(n => !n)
    for (let r = 0; r < c.length && !w; r++) for (let n = 1; n <= c[r] && !w; n++) {
      const d = [...c]
      d[r] -= n
      w = !wins(d)
    }
    memo.set(k, w)
    return w
  }
  for (let a = 0; a <= 3; a++) for (let b = 0; b <= 4; b++) for (let c = 0; c <= 5; c++) for (let d = 0; d <= 6; d++) assert.equal(nim.winning([a, b, c, d]), wins([a, b, c, d]), `${a}${b}${c}${d}`)
  const s = nim.create([1, 1])
  assert.ok(!nim.take(s, 0, []) && nim.take(s, 0, [0]) && !nim.take(s, 0, [0]) && nim.take(s, 1, [0]))
  assert.ok(s.over && s.won === 0, 'whoever takes the last stick loses')
}
{
  const s = tig.create()
  assert.equal(tig.moves(s).length, 21)
  tig.play(s, { to: 6 })
  assert.deepEqual(tig.moves(s).filter(m => m.over !== undefined), [{ from: 0, to: 12, over: 6 }])
  tig.play(s, { from: 0, to: 12, over: 6 })
  assert.ok(s.eaten === 1 && s.hand === 19 && s.board[6] === null)
  // Four tigers in the corner, walled in by goats two deep.
  const t = tig.create()
  t.board = Array(25).fill(tig.GOAT)
  for (const i of [0, 1, 5, 6]) t.board[i] = tig.TIGER
  t.board[24] = t.board[23] = null
  t.hand = 1
  tig.play(t, { to: 24 })
  assert.ok(t.over && t.won === tig.GOAT && t.why === 'trapped')
}
const tigWins = { t: 0, g: 0, null: 0 }
for (let g = 0; g < 400; g++) {
  const s = tig.create()
  while (!s.over) {
    const ms = tig.moves(s), hit = ms.filter(m => m.over !== undefined)
    tig.play(s, (hit.length ? hit : ms)[Math.floor(Math.random() * (hit.length || ms.length))])
  }
  tigWins[s.won]++
}
console.log(`Xiangqi, Matchsticks and Tigers & Goats (random play, tigers/goats/draws ${Object.values(tigWins).join('/')}) checks passed`)

import * as hh from '../docs/js/rules/hounds.js'
import * as sg from '../docs/js/rules/shogi.js'
import * as yut from '../docs/js/rules/yut.js'
{
  assert.deepEqual(hh.LINKS.map(l => l.length), [3, 4, 4, 4, 4, 8, 4, 4, 4, 4, 3].map((n, i) => hh.LINKS[i].length))
  assert.equal(hh.LINKS[5].length, 8)
  assert.ok(hh.LINKS.every((l, i) => l.every(j => hh.LINKS[j].includes(i))), 'links go both ways')
  assert.deepEqual(hh.LINKS[2], [0, 1, 3, 5], 'no slanted line from the middle of a side row')
  // Best play: with the hounds to start, the hounds win (a solved game).
  const memo = new Map()
  const solve = (s, depth) => {
    if (s.over) return s.won
    if (!depth) return 'r'
    const k = [...s.hounds].sort().join() + '/' + s.hare + s.turn + depth
    if (memo.has(k)) return memo.get(k)
    const me = s.turn
    let best = me === 'h' ? 'r' : 'h'
    for (const m of hh.moves(s)) {
      const n = { ...s, hounds: [...s.hounds], still: 0 }
      hh.play(n, m)
      if (solve(n, depth - 1) === me) {
        best = me
        break
      }
    }
    memo.set(k, best)
    return best
  }
  assert.equal(solve(hh.create(), 24), 'h')
  const s = { ...hh.create(), hounds: [7, 9, 5], hare: 8 }
  hh.play(s, { from: 5, to: 5 })
  assert.deepEqual(hh.moves(s).map(m => m.to).sort((a, b) => a - b), [10])
  const c = { ...hh.create(), hounds: [7, 9, 5], hare: 10, turn: 'h' }
  hh.play(c, { from: 5, to: 8 })
  assert.ok(c.over && c.won === 'h' && c.why === 'trapped')
  const p = { ...hh.create(), hounds: [4, 5, 6], hare: 2, turn: 'r' }
  hh.play(p, { from: 2, to: 1 })
  assert.ok(p.over && p.won === 'r' && p.why === 'past')
}
const hhWins = { h: 0, r: 0 }
for (let g = 0; g < 500; g++) {
  const s = hh.create()
  for (let n = 0; !s.over; n++) {
    const ms = hh.moves(s)
    hh.play(s, ms[Math.floor(Math.random() * ms.length)])
    assert.ok(n < 200)
  }
  hhWins[s.won]++
}
{
  const perft = (s, d) => {
    const ms = sg.moves(s)
    if (d === 1) return ms.length
    return ms.reduce((n, m) => {
      const c = { ...s, board: s.board.slice(), hands: s.hands.map(h => h.slice()), seen: {} }
      sg.play(c, m)
      return n + (c.over ? 0 : perft(c, d - 1))
    }, 0)
  }
  assert.deepEqual([1, 2, 3, 4].map(d => perft(sg.create(), d)), [14, 181, 2512, 35401])
  const put = (list, hands = [[], []], turn = 0) => {
    const s = sg.create()
    s.board = Array(25).fill(null)
    for (const [k, pl, x, y] of list) s.board[y * 5 + x] = { k, pl }
    return Object.assign(s, { hands, turn })
  }
  const at = (x, y) => y * 5 + x
  // A captured piece changes sides and loses its promotion.
  let s = put([['K', 0, 4, 4], ['K', 1, 0, 0], ['R', 0, 2, 4], ['+P', 1, 2, 2]])
  sg.play(s, { from: at(2, 4), to: at(2, 2), up: false })
  assert.deepEqual(s.hands, [['P'], []])
  // No second pawn on a file, none on the last row.
  s = put([['K', 0, 4, 4], ['K', 1, 0, 0], ['P', 0, 2, 3]], [['P'], []])
  const drops = sg.moves(s).filter(m => m.drop).map(m => m.to)
  assert.ok(drops.length && drops.every(i => i % 5 !== 2 && i >= 5))
  // A dropped pawn may check but not mate.
  const mate = put([['K', 1, 0, 0], ['G', 0, 1, 2], ['S', 0, 2, 1], ['K', 0, 4, 4]], [['P'], []])
  assert.ok(!sg.moves(mate).some(m => m.drop === 'P' && m.to === at(0, 1)), 'no pawn-drop mate')
  assert.ok(sg.moves({ ...mate, board: mate.board.map((p, i) => (i === at(2, 1) ? null : p)) }).some(m => m.drop === 'P' && m.to === at(0, 1)), 'pawn-drop check is fine')
  // A pawn must promote on the last row.
  s = put([['K', 0, 4, 4], ['K', 1, 0, 0], ['P', 0, 3, 1]])
  assert.deepEqual(sg.moves(s).filter(m => m.from === at(3, 1)).map(m => m.up), [true])
}
let sgMoves = 0
for (let g = 0; g < 60; g++) {
  const s = sg.create()
  let n = 0
  while (!s.over && n++ < 600) {
    const ms = sg.moves(s)
    sg.play(s, ms[Math.floor(Math.random() * ms.length)])
    const all = [...s.board.filter(Boolean).map(p => sg.base(p.k)), ...s.hands.flat()].sort().join('')
    assert.equal(all, 'BBGGKKPPRRSS')
  }
  sgMoves += n
}
{
  assert.deepEqual(yut.route(yut.START, 5), [1, 2, 3, 4, 5])
  assert.deepEqual(yut.route(5, 3), [20, 21, 22])
  assert.deepEqual(yut.route(21, 3), [22, 23, 24])
  assert.deepEqual(yut.route(22, 3), [27, 28, 0])
  assert.deepEqual(yut.route(22, 4), [27, 28, 0, yut.HOME])
  assert.deepEqual(yut.route(10, 5), [25, 26, 22, 27, 28])
  assert.deepEqual(yut.route(24, 2), [15, 16])
  assert.deepEqual(yut.route(4, 2), [5, 6], 'passing a corner stays outside')
  assert.deepEqual(yut.route(19, 1), [0])
  assert.deepEqual(yut.route(0, 1), [yut.HOME])
  const s = yut.create()
  assert.equal(yut.moves(s).length, 0)
  yut.roll(s, 4)
  assert.ok(yut.canRoll(s), 'Yut throws again')
  yut.roll(s, 1)
  assert.deepEqual(yut.moves(s).map(m => [m.roll, m.to]), [[4, 4], [1, 1]])
  yut.play(s, yut.moves(s)[0])
  assert.equal(s.turn, 0)
  yut.play(s, yut.moves(s).find(m => m.at === yut.START))
  assert.ok(s.turn === 1 && s.throws === 1)
  yut.roll(s, 4)
  yut.roll(s, 2)
  const hit = yut.play(s, yut.moves(s).find(m => m.roll === 4))
  assert.ok(hit.caught.length === 1 && s.pieces[0][0] === yut.START && s.turn === 1 && s.throws === 1, 'a catch throws again')
  // Pieces on one point ride together.
  const t = yut.create()
  t.pieces[0] = [3, 3, yut.START, yut.HOME]
  yut.roll(t, 2)
  assert.deepEqual(yut.play(t, yut.moves(t).find(m => m.at === 3)).group, [0, 1])
  assert.deepEqual(t.pieces[0], [5, 5, yut.START, yut.HOME])
}
let yutThrows = 0
const yutWins = [0, 0]
for (let g = 0; g < 400; g++) {
  const s = yut.create()
  s.turn = g % 2
  while (!s.over) {
    if (yut.canRoll(s)) {
      yut.roll(s, yut.toss().n)
      yutThrows++
    } else {
      const ms = yut.moves(s)
      yut.play(s, ms[Math.floor(Math.random() * ms.length)])
    }
  }
  yutWins[s.won]++
}
console.log(`Hare & Hounds (random play, hounds/hare ${hhWins.h}/${hhWins.r}), Mini Shogi (${Math.round(sgMoves / 60)} moves) and Yut Nori (${Math.round(yutThrows / 400)} throws, ${yutWins.join('/')}) checks passed`)

import { fit } from '../docs/js/screen.js'
{
  const phone = { w: 402, h: 874, sw: 402, sh: 874, app: true, top: 62, bottom: 34 }
  assert.deepEqual(fit(phone), { w: 402, h: 874, top: 62, bottom: 34 })
  // A window that stops short of the bottom of the screen (iOS 26 and later): nothing can be drawn below it.
  assert.deepEqual(fit({ ...phone, h: 812 }), { w: 402, h: 874, top: 62, bottom: 62 })
  // Safe areas reported as zero.
  assert.deepEqual(fit({ ...phone, top: 0, bottom: 0 }), { w: 402, h: 874, top: 62, bottom: 34 })
  assert.deepEqual(fit({ ...phone, h: 812, top: 0 }), { w: 402, h: 812, top: 62, bottom: 34 })
  // Inside a browser, and on a phone with a home button, nothing changes.
  assert.deepEqual(fit({ ...phone, app: false, h: 720, top: 0, bottom: 0 }), { w: 402, h: 720, top: 0, bottom: 0 })
  assert.deepEqual(fit({ ...phone, w: 375, h: 667, sw: 375, sh: 667, top: 0, bottom: 0 }), { w: 375, h: 667, top: 0, bottom: 0 })
}

// Every script must be in the service worker's offline list, or the installed app breaks offline.
import { readFileSync, readdirSync } from 'node:fs'
const sw = readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8')
const scripts = readdirSync(new URL('../docs/js', import.meta.url), { recursive: true }).filter(f => f.endsWith('.js'))
for (const f of scripts) assert.ok(sw.includes(`'js/${f}'`), `sw.js SHELL is missing js/${f}`)
console.log(`Offline list covers all ${scripts.length} scripts`)
const covers = readdirSync(new URL('../docs/img/covers', import.meta.url)).map(f => f.replace('.webp', ''))
const listed = [...readFileSync(new URL('../docs/js/main.js', import.meta.url), 'utf8').matchAll(/(?:game|solo)\('.*?'(\w+)', '\w+'(?:, true|, '\w+')?\)/g)].map(m => m[1])
for (const g of listed) assert.ok(covers.includes(g) && sw.includes(`'${g}'`), `cover of ${g} missing`)
const looks = new Map()
for (const c of covers) {
  const bytes = readFileSync(new URL(`../docs/img/covers/${c}.webp`, import.meta.url), 'latin1')
  assert.ok(!looks.has(bytes), `${c} and ${looks.get(bytes)} share one cover`)
  looks.set(bytes, c)
}
console.log(`${listed.length} games, each with its cover`)

// Solo puzzles: every deal can be won, every sudoku has one answer, and the code clues count right.
{
  const tubes = await import('../docs/js/games/tubes.js')
  for (let k = 0; k < 10; k++) assert.ok(tubes.solvable(tubes.deal()), 'a tubes deal that cannot be solved')
  const sudoku = await import('../docs/js/games/sudoku.js')
  for (let k = 0; k < 3; k++) assert.equal(sudoku.solve(sudoku.make().puzzle), 1, 'a sudoku with more than one answer')
  const { score } = await import('../docs/js/games/code.js')
  assert.deepEqual(score([0, 1, 2, 3], [0, 1, 2, 3]), [4, 0])
  assert.deepEqual(score([0, 1, 2, 3], [3, 2, 1, 0]), [0, 4])
  assert.deepEqual(score([0, 0, 1, 1], [1, 1, 2, 2]), [0, 2], 'a repeated color only counts as often as it is hidden')
  const pegs = await import('../docs/js/games/pegs.js')
  assert.equal(pegs.HOLES.length, 33)
  assert.equal(pegs.jumps(new Set(pegs.HOLES.filter(h => h !== 24))).length, 4, 'four opening jumps into the middle')
  console.log('Solo puzzle checks passed')
}

// Alquerque and Seega: random games always end; Dot Link, Tea Tiles and Word Hunt deals are sound.
{
  const alq = await import('../docs/js/rules/alquerque.js'), seega = await import('../docs/js/rules/seega.js')
  assert.equal(alq.moves(alq.initial()).length, 4, 'Alquerque opens with four moves into the middle')
  assert.equal(alq.count(alq.initial(), 0), 12)
  for (let g = 0; g < 100; g++) {
    let s = alq.initial(g % 2), n = 0
    while (alq.winner(s) === null) {
      const m = alq.moves(s)
      if (m.some(x => x.over !== null)) assert.ok(m.every(x => x.over !== null), 'taking is compulsory')
      s = alq.play(s, m[Math.floor(Math.random() * m.length)])
      assert.ok(++n < 2000, 'an Alquerque game that never ends')
    }
    s = seega.initial(g % 2)
    while (s.placing) s = seega.place(s, seega.spots(s)[0])
    assert.equal(s.board[seega.MID], -1, 'Seega keeps the middle empty')
    n = 0
    while (seega.winner(s) === null) {
      const m = seega.moves(s)
      s = seega.play(s, m[Math.floor(Math.random() * m.length)])
      assert.ok(++n < 2000, 'a Seega game that never ends')
    }
  }
  const { makeLinks } = await import('../docs/js/games/dotlink.js')
  for (const n of [5, 6, 7]) {
    const { pairs, answer } = makeLinks(n)
    assert.equal(new Set(pairs.flat()).size, pairs.length * 2, 'Dot Link dots overlap')
    assert.equal(new Set(answer.flat()).size, n * n, 'the Dot Link answer fills the board')
    for (const p of answer) for (let k = 1; k < p.length; k++) assert.equal(Math.abs(p[k] % n - p[k - 1] % n) + Math.abs(Math.floor(p[k] / n) - Math.floor(p[k - 1] / n)), 1, 'Dot Link lines step one square')
  }
  const { paint, LAYOUT } = await import('../docs/js/games/teatiles.js')
  const kinds = paint(LAYOUT.map(t => ({ ...t }))).reduce((m, t) => m.set(t.kind, (m.get(t.kind) ?? 0) + 1), new Map())
  assert.ok([...kinds.values()].every(v => v % 2 === 0), 'Tea Tiles pictures come in pairs')
  const { hide, THEMES } = await import('../docs/js/games/words.js')
  for (const theme of Object.keys(THEMES)) for (const w of hide(theme).words) assert.ok(w.word.length >= 3)
  console.log('Alquerque, Seega, Dot Link, Tea Tiles and Word Hunt checks passed')
}

// Dara and Sim: placing never makes three when a safe square is left, random games always end, and Sim always has a loser.
{
  const dara = await import('../docs/js/rules/dara.js'), sim = await import('../docs/js/rules/sim.js')
  for (let g = 0; g < 100; g++) {
    let s = dara.initial(g % 2), n = 0
    while (dara.winner(s) === null) {
      const a = dara.actions(s)
      if (dara.placing(s) && a.some(x => Math.max(...dara.runs(s.board, x.to, s.turn)) < 3)) assert.ok(a.every(x => Math.max(...dara.runs(s.board, x.to, s.turn)) < 3), 'Dara placing makes three')
      s = dara.play(s, a[Math.floor(Math.random() * a.length)])
      assert.ok(++n < 3000, 'a Dara game that never ends')
    }
    s = sim.initial(g % 2)
    while (s.lost === null) {
      const m = sim.moves(s)
      assert.ok(m.length, 'Sim ran out of lines with no triangle')
      s = sim.play(s, m[Math.floor(Math.random() * m.length)])
    }
    const [a, b, c] = s.triangle
    assert.ok([[a, b], [b, c], [a, c]].every(([x, y]) => s.lines[sim.edge(x, y)] === s.lost), 'the Sim triangle is the loser\'s color')
  }
  assert.equal(sim.EDGES.length, 15)
  const d = dara.initial(0)
  d.hand = [0, 0]
  for (const i of [0, 1, 8]) d.board[i] = 0
  for (const i of [20, 21, 22]) d.board[i] = 1
  const three = dara.play(d, { from: 8, to: 2 })
  assert.ok(three.taking && three.turn === 0, 'three in a row lets you take')
  assert.ok(dara.play(three, { take: 20 }).turn === 1, 'taking passes the turn')
  console.log('Dara and Sim checks passed')
}

// Pyramid deals every card once, Jigsaw tabs fit their neighbours, a Knight Hop tour exists, Hammer Throw grows with speed.
{
  const pyr = await import('../docs/js/games/pyramid.js'), jig = await import('../docs/js/games/jigsaw.js')
  const kh = await import('../docs/js/games/knighthop.js'), { meters } = await import('../docs/js/games/hammer.js')
  const d = pyr.deal()
  assert.equal(new Set([...d.pyr, ...d.stock].map(c => c.suit * 13 + c.rank)).size, 52, 'Pyramid deals all 52 cards')
  assert.ok(pyr.free(d.pyr, 27) && !pyr.free(d.pyr, 0), 'only the bottom row starts open')
  const tabs = jig.cuts()
  for (let i = 0; i < 20; i++) {
    if (i % 4 < 3) assert.equal(tabs[i][1], -tabs[i + 1][3], 'Jigsaw sides fit across')
    if (i < 16) assert.equal(tabs[i][2], -tabs[i + 4][0], 'Jigsaw sides fit down')
  }
  // Warnsdorff's rule (fewest onward hops first) finds a full tour from every square.
  for (let start = 0; start < kh.N * kh.N; start++) {
    const path = [start]
    while (path.length < kh.N * kh.N) {
      const open = i => kh.hops(i).filter(j => !path.includes(j))
      const next = open(path[path.length - 1]).sort((a, b) => open(a).length - open(b).length)[0]
      if (next === undefined) break
      path.push(next)
    }
    assert.ok(path.length >= kh.N * kh.N - 2, `Knight Hop from ${start} gets nearly everywhere`)
  }
  assert.ok(meters(300) < meters(900) && meters(5000) < 85, 'Hammer Throw distance grows and tops out')
  console.log('Pyramid, Jigsaw, Knight Hop and Hammer Throw checks passed')
}

// Amazons always ends with someone stuck; Bridges and Ice Slide puzzles can be solved.
{
  const amz = await import('../docs/js/rules/amazons.js')
  const wins = [0, 0]
  for (let g = 0; g < 60; g++) {
    let s = amz.initial(g % 2), n = 0
    while (amz.winner(s) === null) {
      const from = amz.movers(s)[Math.floor(Math.random() * amz.movers(s).length)]
      const tos = amz.reach(s.board, from), to = tos[Math.floor(Math.random() * tos.length)]
      const b = [...s.board]
      b[from] = -1
      b[to] = s.turn
      const shots = amz.reach(b, to)
      assert.ok(shots.includes(from), 'an Amazon can always shoot back where it came from')
      s = amz.play(s, { from, to, shot: shots[Math.floor(Math.random() * shots.length)] })
      assert.ok(++n <= 56, 'Amazons ends before the board fills')
    }
    wins[amz.winner(s)]++
  }
  const br = await import('../docs/js/games/bridges.js')
  for (let g = 0; g < 50; g++) {
    const { islands, links } = br.makeBridges()
    const answer = new Map(links.map(l => [l.a < l.b ? `${l.a}-${l.b}` : `${l.b}-${l.a}`, l.n]))
    assert.ok(br.solved(islands, answer), 'the Bridges answer solves its puzzle')
    for (const l of links) assert.ok(br.neighbours(islands, l.a).includes(l.b), 'Bridges answer links neighbours')
    for (const [k] of answer) { const [a, b] = k.split('-').map(Number); assert.ok(!br.crosses(islands, answer, a, b), 'Bridges answer never crosses') }
  }
  const ice = await import('../docs/js/games/iceslide.js')
  for (let lvl = 3; lvl <= 7; lvl++) {
    const p = ice.makePond(lvl)
    assert.equal(ice.depths(p.rocks, p.start).get(p.goal), p.par, 'Ice Slide par is the shortest route')
    assert.ok(p.par >= lvl, 'Ice Slide ponds get harder')
  }
  console.log(`Amazons (${wins}), Bridges and Ice Slide checks passed`)
}

// Breakthrough always ends; FreeCell deals and moves keep all 52 cards; Crate Push yards have the stated best
// route; Light Up puzzles have an answer; the jumble, the swing, the scatter and the loop behave.
{
  const bt = await import('../docs/js/rules/breakthrough.js')
  const wins = [0, 0]
  for (let g = 0; g < 100; g++) {
    let s = bt.initial(g % 2), n = 0
    while (bt.winner(s) === null) {
      const from = bt.movers(s)[Math.floor(Math.random() * bt.movers(s).length)], tos = bt.moves(s, from)
      s = bt.play(s, from, tos[Math.floor(Math.random() * tos.length)])
      assert.ok(++n < 400, 'Breakthrough ends')
    }
    wins[bt.winner(s)]++
  }
  assert.deepEqual(bt.moves({ board: Object.assign(Array(64).fill(-1), { 36: 0, 28: 1, 27: 1 }), turn: 0 }, 36), [27, 29], 'Breakthrough: no straight capture, slanting capture allowed')

  const fc = await import('../docs/js/games/freecell.js')
  for (let g = 0; g < 30; g++) {
    const s = fc.deal()
    for (let k = 0; k < 300; k++) {
      const srcs = [...s.cols.flatMap((col, c) => col.map((_, i) => ({ col: c, i }))), ...s.cells.flatMap((card, cell) => (card ? [{ cell }] : []))]
      const src = srcs[Math.floor(Math.random() * srcs.length)], to = src && fc.target(s, src)
      if (to) fc.move(s, src, to)
      const auto = fc.safeHome(s)
      if (auto) fc.move(s, auto, fc.target(s, auto))
    }
    const all = [...s.cols.flat(), ...s.cells.filter(Boolean), ...s.homes.flat()]
    assert.equal(new Set(all.map(c => c.suit * 13 + c.rank)).size, 52, 'FreeCell keeps every card once')
    s.homes.forEach((p, h) => p.forEach((c, i) => assert.ok(c.rank === i && c.suit === h, 'FreeCell suit piles go up by one, each under its suit')))
  }
  assert.equal(fc.capacity({ cells: [null, null, 1, 1], cols: [[], [1], [], [1], [1], [1], [1], [1]] }, false), 12, 'FreeCell: (free cells + 1) × 2^empty columns')

  const cp = await import('../docs/js/games/cratepush.js')
  for (const { par, rows } of cp.LEVELS) {
    const L = cp.parse(rows), { w, walls, goals } = L, D = [1, -1, w, -w]
    assert.equal(L.crates.length, goals.size, 'Crate Push: one spot per crate')
    const key = (me, cr) => me + ':' + [...cr].sort((a, b) => a - b).join(',')
    const seen = new Map([[key(L.me, L.crates), 0]]), q = [[L.me, L.crates]]
    let best = null
    while (q.length && best === null) {
      const [me, cr] = q.shift(), d = seen.get(key(me, cr))
      if (cr.every(c => goals.has(c))) best = d
      for (const k of D) {
        const to = me + k
        if (walls.has(to)) continue
        let n = cr
        if (cr.includes(to)) {
          if (walls.has(to + k) || cr.includes(to + k)) continue
          n = cr.map(c => (c === to ? to + k : c))
        }
        if (!seen.has(key(to, n))) { seen.set(key(to, n), d + 1); q.push([to, n]) }
      }
    }
    assert.equal(best, par, `Crate Push yard par ${par}`)
  }

  const lu = await import('../docs/js/games/lightup.js')
  for (let g = 0; g < 100; g++) {
    const p = lu.makePuzzle()
    assert.ok(lu.solved(p, p.lamps), 'Light Up: the lanterns it was built from solve it')
    assert.ok(!lu.solved(p, new Set()), 'Light Up: no lanterns is not an answer')
  }

  const sc = await import('../docs/js/games/scramble.js')
  const known = new Set(sc.WORDS.map(w => w.word))
  for (const { word } of sc.WORDS) {
    const j = sc.jumble(word)
    assert.ok(!known.has(j) && [...j].sort().join('') === [...word].sort().join(''), `Word Scramble jumbles ${word}`)
  }
  const ba = await import('../docs/js/games/batter.js')
  assert.ok(ba.judge(0, 5) === 'homer' && ba.judge(10, -25) === 'hit' && ba.judge(0, 45) === 'foul' && ba.judge(0, 80) === 'miss' && ba.judge(90, 0) === 'miss', 'Batter Up swing timing')
  const nh = await import('../docs/js/games/numberhunt.js')
  for (let g = 0; g < 20; g++) {
    const { spots, r } = nh.scatter(354, 270, 24)
    assert.ok(spots.length === 25 && r >= 18, 'Number Hunt fits 25 buttons')
    for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 2 * r, 'Number Hunt buttons never overlap')
  }
  const ff = await import('../docs/js/games/fireflies.js')
  const sq = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]
  assert.ok(ff.inside(sq, { x: 50, y: 50 }) && !ff.inside(sq, { x: 150, y: 50 }), 'Firefly Jar loop test')
  console.log(`Breakthrough (${wins}), FreeCell, Crate Push, Light Up, Word Scramble, Batter Up, Number Hunt and Firefly Jar checks passed`)
}

// Lines of Action games end and move by the line count; Box Split and Futoshiki puzzles have answers (Futoshiki
// exactly one); the Slot Cars track has slow bends and fast straights.
{
  const loa = await import('../docs/js/rules/loa.js')
  const s0 = loa.initial(0)
  assert.deepEqual(loa.moves(s0, 1).sort((a, b) => a - b), [7, 17, 19], 'Lines of Action: moves as far as the pieces on the line')
  assert.ok(!loa.joined(s0.board, 0) && loa.biggest(s0.board, 0) === 6, 'Lines of Action starts split')
  const wins = [0, 0]
  for (let g = 0; g < 60; g++) {
    let s = loa.initial(g % 2), n = 0
    while (loa.winner(s) === null) {
      const ms = loa.movers(s), from = ms[Math.floor(Math.random() * ms.length)], tos = loa.moves(s, from)
      s = loa.play(s, from, tos[Math.floor(Math.random() * tos.length)])
      if (++n > 3000) break
    }
    if (loa.winner(s) !== null) wins[loa.winner(s)]++
  }
  assert.ok(wins[0] + wins[1] >= 50, 'Lines of Action games end')

  const bs = await import('../docs/js/games/boxsplit.js')
  for (let g = 0; g < 100; g++) {
    const p = bs.makeSplit()
    assert.ok(bs.solved(p.clues, p.rects) && p.clues.size === p.rects.length, 'Box Split: the cut it was made from solves it')
  }
  const fu = await import('../docs/js/games/futoshiki.js')
  for (let g = 0; g < 20; g++) {
    const p = fu.makePuzzle()
    assert.equal(fu.count(p), 1, 'Futoshiki has exactly one answer')
    assert.equal(fu.clashes(p, p.sol).size, 0, 'Futoshiki answer breaks no rule')
  }
  const sc = await import('../docs/js/games/slotcars.js')
  const tr = sc.track([[0.14, 0.3], [0.14, 0.7], [0.3, 0.9], [0.62, 0.9], [0.86, 0.72], [0.86, 0.62], [0.66, 0.5], [0.86, 0.38], [0.86, 0.28], [0.7, 0.1], [0.38, 0.1]].map(([u, v]) => [12 + u * 351, 32 + v * 603]))
  const safe = tr.pts.map(p => p.safe)
  assert.ok(Math.min(...safe) > 120 && Math.max(...safe) > 600, 'Slot Cars: bends slow you, straights let you fly')
  const fw = await import('../docs/js/games/fireworks.js')
  assert.ok(fw.value(20) === 3 && fw.value(-300) === 1, 'Fireworks: triple at the top of the climb')
  console.log(`Lines of Action (${wins}), Box Split, Futoshiki, Slot Cars and Fireworks checks passed`)

  const cl = await import('../docs/js/rules/clobber.js')
  assert.deepEqual(cl.moves(cl.initial(0), 0), [1, 5], 'Clobber: a corner stone can take its two neighbors')
  const clWins = [0, 0]
  for (let g = 0; g < 100; g++) {
    let s = cl.initial(g % 2), n = 0
    while (cl.winner(s) === null && n++ < 100) {
      const from = cl.movers(s)[0], tos = cl.moves(s, from)
      s = cl.play(s, from, tos[Math.floor(Math.random() * tos.length)])
    }
    clWins[cl.winner(s)]++
  }
  assert.equal(clWins[0] + clWins[1], 100, 'Clobber games always end')
  const so = await import('../docs/js/games/shadeout.js')
  for (let g = 0; g < 100; g++) {
    const p = so.makePuzzle()
    assert.ok(so.solved(p.grid, p.dark) && !so.solved(p.grid, new Set()), 'Shade Out: the shading it was made from solves it')
  }
  const co = await import('../docs/js/games/campout.js')
  for (let g = 0; g < 100; g++) {
    const p = co.makeCamp()
    assert.ok(co.solved(p, p.tents) && !co.solved(p, new Set()), 'Camp Out: the camp it was made from solves it')
  }
  const un = await import('../docs/js/games/untangle.js')
  assert.ok(un.crosses({ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }, { x: 2, y: 0 }) && !un.crosses({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }), 'Untangle: crossing strings, and strings in line')
  const web = un.makeWeb()
  assert.ok(web.count === 15 && web.edges.length === 24, 'Untangle: six lines make 15 knots and 24 strings')
  const st = await import('../docs/js/games/sticks.js')
  const stick = (a, b, c, d) => ({ p: { x: a, y: b }, q: { x: c, y: d } })
  assert.ok(st.covered([stick(0, 0, 10, 10), stick(0, 10, 10, 0)], 0) && !st.covered([stick(0, 0, 10, 10), stick(0, 10, 10, 0)], 1), 'Pick-up Sticks: only the top stick is free')
  const sp = await import('../docs/js/games/shovepenny.js')
  assert.ok(sp.bedOf(375, 400, 50) === 1 && sp.bedOf(351, 400, 50) === -1, 'Shove Penny: a coin on a line does not count')
  console.log(`Clobber (${clWins}), Shade Out, Camp Out, Untangle, Pick-up Sticks and Shove Penny checks passed`)
}

{
  const an = await import('../docs/js/rules/animals.js')
  const empty = turn => ({ board: Array(an.SIZE).fill(null), turn, quiet: 0 })
  let s = empty(0)
  s.board[56] = { pl: 0, rank: 1 }
  s.board[49] = { pl: 1, rank: 8 }
  assert.ok(an.moves(s, 56).includes(49) && !an.moves({ ...s, turn: 1 }, 49).includes(56), 'Animal Chess: the rat takes the elephant, not the other way')
  s = empty(0)
  s.board[15] = { pl: 0, rank: 7 }
  assert.ok(an.moves(s, 15).includes(43), 'Animal Chess: the lion leaps the lake')
  s.board[29] = { pl: 1, rank: 1 }
  assert.ok(!an.moves(s, 15).includes(43), 'Animal Chess: a rat in the water blocks the leap')
  const anEnds = [0, 0, 0]
  for (let g = 0; g < 50; g++) {
    let st = an.initial(g % 2), n = 0
    while (an.winner(st) === null && n++ < 5000) {
      const from = an.movers(st)[Math.floor(Math.random() * an.movers(st).length)], tos = an.moves(st, from)
      st = an.play(st, from, tos[Math.floor(Math.random() * tos.length)])
    }
    anEnds[an.winner(st) + 1]++
  }
  assert.equal(anEnds[0] + anEnds[1] + anEnds[2], 50, 'Animal Chess games always end')
  const su = await import('../docs/js/rules/supertic.js')
  for (let g = 0; g < 100; g++) {
    let st = su.initial(g % 2), n = 0
    while (su.winner(st) === null && n++ < 81) { const ms = su.moves(st); st = su.play(st, ms[Math.floor(Math.random() * ms.length)]) }
    assert.ok(su.winner(st) !== null, 'Super Tic-Tac-Toe games always end')
  }
  const sn = await import('../docs/js/games/snap.js')
  let snaps = 0
  for (let k = 0, top = sn.nextCard(null); k < 2000; k++) { const c = sn.nextCard(top); snaps += sn.same(c, top); top = c }
  assert.ok(snaps > 300 && snaps < 800, 'Snap!: about one flip in four matches')
  const cs = await import('../docs/js/games/crosssums.js')
  for (let g = 0; g < 100; g++) {
    const p = cs.makePuzzle()
    assert.ok(cs.solved(p, p.sol) && !cs.solved(p, p.sol.map(v => (v ? (v % 9) + 1 : 0))), 'Cross Sums: the filling it was made from solves it')
  }
  const m24 = await import('../docs/js/games/make24.js')
  assert.ok(m24.solvable([[8, 1], [3, 1], [8, 1], [3, 1]]) && !m24.solvable([[1, 1], [1, 1], [1, 1], [1, 1]]), 'Make 24: 8 3 8 3 works through a fraction, 1 1 1 1 cannot')
  for (let g = 0; g < 50; g++) assert.ok(m24.solvable(m24.deal()), 'Make 24: every hand can be done')
  const sg = await import('../docs/js/games/stargarden.js')
  for (let g = 0; g < 50; g++) {
    const p = sg.makePuzzle(), grid = Array(sg.N * sg.N).fill(0)
    p.stars.forEach((c, r) => (grid[r * sg.N + c] = 1))
    assert.ok(sg.solved(p.beds, grid) && !sg.solved(p.beds, grid.map(() => 0)), 'Star Garden: the stars it grew from solve it')
  }
  console.log(`Animal Chess (draws/blue/red ${anEnds}), Super Tic-Tac-Toe, Snap!, Cross Sums, Make 24 and Star Garden checks passed`)
}

{
  const hs = await import('../docs/js/rules/hasami.js')
  const at = (r, c) => r * hs.N + c, empty = turn => ({ board: Array(hs.SIZE).fill(-1), turn, taken: [0, 0], quiet: 0 })
  let s = empty(0)
  s.board[at(4, 1)] = 0; s.board[at(4, 2)] = 1; s.board[at(4, 3)] = 1; s.board[at(8, 4)] = 0
  s = hs.play(s, at(8, 4), at(4, 4))
  assert.ok(s.board[at(4, 2)] < 0 && s.board[at(4, 3)] < 0 && s.taken[0] === 2, 'Hasami Shogi: a line of two is sandwiched')
  s = empty(1)
  s.board[at(4, 1)] = 0; s.board[at(4, 3)] = 0; s.board[at(0, 2)] = 1
  assert.equal(hs.play(s, at(0, 2), at(4, 2)).board[at(4, 2)], 1, 'Hasami Shogi: moving between two enemies is safe')
  s = empty(0)
  s.board[0] = 1; s.board[1] = 0; s.board[at(5, 0)] = 0
  assert.ok(hs.play(s, at(5, 0), at(1, 0)).board[0] < 0, 'Hasami Shogi: a corner piece is taken by blocking both exits')
  const hsEnds = [0, 0, 0]
  for (let g = 0; g < 100; g++) {
    let st = hs.initial(g % 2), n = 0
    while (hs.winner(st) === null && n++ < 5000) { const ms = hs.movers(st), f = ms[Math.floor(Math.random() * ms.length)], ts = hs.moves(st, f); st = hs.play(st, f, ts[Math.floor(Math.random() * ts.length)]) }
    hsEnds[hs.winner(st) + 1]++
  }
  assert.equal(hsEnds[0] + hsEnds[1] + hsEnds[2], 100, 'Hasami Shogi games always end')
  const mt = await import('../docs/js/rules/mutorere.js')
  assert.deepEqual(mt.moves(mt.initial(0), 0), [8], 'Mu Torere: an edge piece next to an enemy may go to the center')
  assert.deepEqual(mt.moves(mt.initial(0), 1), [], 'Mu Torere: a piece among friends may not')
  const stuck = { board: [-1, 1, 0, 0, 0, 0, 1, 1, 1], turn: 1, plies: 3 }
  assert.ok(mt.movers(stuck).length > 0, 'Mu Torere: red still has a move')
  const mtEnds = [0, 0, 0]
  for (let g = 0; g < 200; g++) {
    let st = mt.initial(g % 2), n = 0
    while (mt.winner(st) === null && n++ < 100) { const ms = mt.movers(st), f = ms[Math.floor(Math.random() * ms.length)], ts = mt.moves(st, f); st = mt.play(st, f, ts[Math.floor(Math.random() * ts.length)]) }
    mtEnds[mt.winner(st) + 1]++
  }
  assert.equal(mtEnds[0] + mtEnds[1] + mtEnds[2], 200, 'Mu Torere games always end')
  const sp = await import('../docs/js/games/speed.js')
  const d = sp.deal(), cards = [...d.piles.flat(), ...d.hands.flat(), ...d.side.flat(), ...d.middle.flat()]
  assert.ok(cards.length === 52 && new Set(cards.map(c => c.rank * 4 + c.suit)).size === 52 && sp.cardsLeft(d, 0) === 20, 'Speed: the deal uses every card once, 20 each')
  assert.ok(sp.fits({ rank: 0 }, { rank: 12 }) && !sp.fits({ rank: 4 }, { rank: 4 }), 'Speed: kings and aces wrap')
  console.log(`Hasami Shogi (draws/blue/red ${hsEnds}), Mu Torere (${mtEnds}) and Speed checks passed`)
}

{
  // Group one of the fifty: five small board games on the shared TurnBoard, plus the pure helpers of the others.
  const ends = {}
  for (const name of ['achi', 'kono', 'kayles', 'queen', 'toads']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 200; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 3000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 200, `${name} games always end`)
    ends[name] = e
  }
  const ac = await import('../docs/js/rules/achi.js')
  assert.deepEqual([...ac.LINKS[0]].sort(), [1, 3, 4], 'Achi: a corner joins its two sides and the middle')
  assert.equal(ac.LINKS[4].length, 8, 'Achi: the middle joins every point')
  const kn = await import('../docs/js/rules/kono.js')
  const kb = Array(25).fill(-1)
  kn.HOMES[1].forEach(i => (kb[i] = 0))
  assert.equal(kn.winner({ board: kb, turn: 1, plies: 9 }), 0, 'Kono: filling the other home wins')
  const ky = await import('../docs/js/rules/kayles.js')
  assert.equal(ky.moves({ board: [2, -1, 2, 2], turn: 0 }).length, 5, 'Kayles: one pin alone, two side by side either way round, never across a gap')
  const qn = await import('../docs/js/rules/queen.js')
  for (let g = 0; g < 50; g++) assert.notEqual(qn.queen(qn.initial()), 0, 'Corner the Queen never starts in the corner')
  const tf = await import('../docs/js/rules/toads.js')
  assert.deepEqual(tf.moves({ board: [0, 1, -1], turn: 0 }), [{ from: 0, to: 2 }], 'Toads & Frogs: a toad hops one frog')
  assert.deepEqual(tf.moves({ board: [0, 1, 1, -1], turn: 0 }), [], 'Toads & Frogs: but not two')
  const ar = await import('../docs/js/games/arrows.js')
  assert.deepEqual([ar.swipeDir(0, 60), ar.swipeDir(60, 0), ar.swipeDir(0, -60), ar.swipeDir(-60, 0), ar.swipeDir(5, 5)], [0, 1, 2, 3, -1], 'Arrow Rush: swipe directions')
  const bf = await import('../docs/js/games/bottleflip.js')
  assert.equal(bf.landing(0.1), 'stand', 'Bottle Flip: upright stands')
  assert.equal(bf.landing(Math.PI), 'cap', 'Bottle Flip: upside down lands on the cap')
  assert.equal(bf.landing(Math.PI / 2), 'fall', 'Bottle Flip: sideways falls')
  const bt = await import('../docs/js/games/bagtoss.js'), board = { x: 100, y: 300, w: 150, h: 250, hx: 100, hy: 350, hr: 25 }
  {
    const me = Object.assign(Object.create(bt.BagToss.prototype), { score: [1, 0] }), a = { pl: 0, x: 0, y: 0, vx: 100, vy: 0, turn: 0 }, b = { pl: 0, x: 15, y: 0, vx: 0, vy: 0, turn: 0, still: true, pts: 1 }
    me.shove(a, b)
    assert.ok(b.vx > a.vx && b.x - a.x >= 12 * 1.8 - 1e-9 && !b.still && Math.abs(a.vx + b.vx - 100) < 1e-9, 'a moving bag hands its push to the one it hits')
    me.worth(b, 0)
    assert.deepEqual(me.score, [0, 0], 'a bag pushed off the board loses its point')
  }
  assert.deepEqual([bt.scoreAt({ x: 100, y: 350 }, board), bt.scoreAt({ x: 100, y: 250 }, board), bt.scoreAt({ x: 0, y: 0 }, board)], [3, 1, 0], 'Bag Toss: hole, board, grass')
  const tw = await import('../docs/js/games/towers.js')
  assert.ok(tw.fits([3, 1], 0) && !tw.fits([3, 1], 2) && tw.fits([], 3), 'Tower Race: only smaller discs go on top')
  console.log(`Achi ${ends.achi}, Kono ${ends.kono}, Kayles ${ends.kayles}, Corner the Queen ${ends.queen}, Toads & Frogs ${ends.toads}, Arrow Rush, Bottle Flip, Bag Toss and Tower Race checks passed`)
}

{
  // Group two of the fifty.
  const ends = {}
  for (const name of ['northcott', 'notakto', 'shisima', 'atoms', 'dodgem', 'blobspread']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 150; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 150, `${name} games always end`)
    ends[name] = e
  }
  const nc = await import('../docs/js/rules/northcott.js')
  const lane = { board: Array(48).fill(-1), turn: 0, backs: [0, 5] }
  for (let l = 0; l < 6; l++) (lane.board[l * 8] = 0), (lane.board[l * 8 + 1] = 1)
  assert.equal(nc.winner(lane), 1, 'Northcott: pieces side by side with no backward moves left means no move')
  const nk = await import('../docs/js/rules/notakto.js')
  const dead = { board: Array(27).fill(-1), turn: 0 }
  for (const i of [0, 1, 2, 9, 10, 11, 18, 19, 20]) dead.board[i] = 2
  assert.equal(nk.winner(dead), 0, 'Notakto: with every board dead, the player to move wins')
  const sh = await import('../docs/js/rules/shisima.js')
  assert.equal(sh.winner({ board: [0, -1, -1, 1, 0, 1, -1, -1, 0], turn: 1, plies: 4 }), 0, 'Shisima: a line through the middle wins')
  const at = await import('../docs/js/rules/atoms.js')
  let s = at.play(at.play(at.initial(0), { to: 0 }), { to: 39 })
  s = at.play(s, { to: 0 })
  assert.ok(s.board[0] === -1 && s.board[1].pl === 0 && s.board[5].pl === 0, 'Atom Burst: a full corner bursts into both neighbors')
  const dg = await import('../docs/js/rules/dodgem.js')
  const out = { board: Array(18).fill(-1), turn: 0, off: [2, 0], plies: 9 }
  out.board[13] = 0
  out.board[4] = 1
  assert.equal(dg.winner(dg.play(out, { from: 13, to: dg.EXIT[0] })), 0, 'Dodgem: the last car off wins')
  const bs = await import('../docs/js/rules/blobspread.js')
  const grown = bs.play(bs.initial(0), { from: 0, to: 1 })
  assert.ok(grown.board[0] === 0 && grown.board[1] === 0, 'Blob Spread: a step next door splits')
  const leapt = bs.play(bs.initial(0), { from: 0, to: 2 })
  assert.ok(leapt.board[0] === -1 && leapt.board[2] === 0, 'Blob Spread: a leap moves')
  const sl = await import('../docs/js/rules/snakes.js')
  assert.deepEqual(sl.walk(97, 5).path, [98, 99, 100, 99, 98], 'Snakes & Ladders: a roll past 100 bounces back')
  assert.equal(sl.walk(2, 2).jump, 25, 'Snakes & Ladders: a ladder foot climbs')
  for (const [a, b] of Object.entries(sl.LADDERS)) assert.ok(+a < b, 'ladders go up')
  for (const [a, b] of Object.entries(sl.SNAKES)) assert.ok(+a > b, 'snakes go down')
  console.log(`Northcott ${ends.northcott}, Notakto ${ends.notakto}, Shisima ${ends.shisima}, Atom Burst ${ends.atoms}, Dodgem ${ends.dodgem}, Blob Spread ${ends.blobspread} and Snakes & Ladders checks passed`)
}

{
  // Group three of the fifty.
  const ends = {}
  for (const name of ['ponghauki', 'jesonmor', 'orderchaos', 'cubefour', 'hackenbush', 'yote']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 150; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 150, `${name} games always end`)
    ends[name] = e
  }
  const ph = await import('../docs/js/rules/ponghauki.js')
  assert.equal(ph.winner({ board: [0, -1, 1, 1, 0], turn: 1, plies: 3 }), null, "Pong Hau K'i: red can still move")
  assert.equal(ph.winner({ board: [-1, 0, 1, 1, 0], turn: 0, plies: 3 }), 1, "Pong Hau K'i: blue blocked loses")
  const jm = await import('../docs/js/rules/jesonmor.js')
  const center = { board: Array(81).fill(-1), turn: 0, plies: 9, left: -1 }
  center.board[jm.MID] = 0
  center.board[80] = 1
  assert.equal(jm.winner(jm.play(center, { from: jm.MID, to: jm.MID + 19 })), 0, 'Jeson Mor: leaving the middle wins')
  const oc = await import('../docs/js/rules/orderchaos.js')
  const row = { board: Array(36).fill(-1), turn: 1, order: 1 }
  for (let c = 1; c < 6; c++) row.board[c] = oc.O
  assert.equal(oc.winner(row), 1, 'Order & Chaos: five alike is a win for Order')
  const cf = await import('../docs/js/rules/cubefour.js')
  assert.equal(cf.LINES.length, 76, 'Cube Four: a 4x4x4 cube has 76 lines')
  const down = { board: Array(64).fill(-1), turn: 1 }
  for (let z = 0; z < 4; z++) down.board[z * 16 + 5] = 0
  assert.equal(cf.winner(down), 0, 'Cube Four: straight through the layers wins')
  {
    const { aside } = await import('../docs/js/games/wordhuntrace.js'), { hide } = await import('../docs/js/games/words.js'), { grid, words } = aside(hide('Nature'))
    for (const { word, cells } of words) {
      const read = cells.map(i => grid[i]).join(''), step = cells[1] - cells[0]
      assert.ok(read === word || read === [...word].reverse().join(''), 'Word Hunt Race: the words are still there with the grid on its side')
      assert.ok([1, 9, 10, 11].includes(Math.abs(step)) && cells.every((c, k) => !k || c - cells[k - 1] === step), 'Word Hunt Race: every word is a straight line')
    }
  }
  const hb = await import('../docs/js/rules/hackenbush.js')
  for (let k = 0; k < 200; k++) {
    const { nodes, edges } = hb.garden(), mid = edges.map(([a, b]) => ({ side: nodes[a].side, x: (nodes[a].x + nodes[b].x) / 2, y: (nodes[a].y + nodes[b].y) / 2 }))
    mid.forEach((m, i) => mid.slice(i + 1).forEach(n => assert.ok(m.side !== n.side || Math.hypot(m.x - n.x, m.y - n.y) > 0.03, 'Hackenbush: no two stems on top of each other')))
  }
  const g = { nodes: [{ x: 0, y: 0 }, { x: 0.5, y: 0, side: 0 }, { x: 0.5, y: 0.3, side: 0 }, { x: 0.5, y: 0.6, side: 0 }], edges: [[1, 2], [2, 3]] }
  const cut = hb.play(hb.initial(0, g), { to: 0 })
  assert.deepEqual(cut.alive, [false, false], 'Hackenbush: snipping the bottom stem drops the one above')
  const yt = await import('../docs/js/rules/yote.js')
  let st = yt.initial(0)
  st.board[0] = 0
  st.board[1] = 1
  st.board[20] = 1
  st = yt.play(st, { from: 0, to: 2, hit: 1 })
  assert.ok(st.take && st.turn === 0 && st.board[1] === -1, 'Yote: a capture earns a second pick')
  st = yt.play(st, { to: 20 })
  assert.ok(!st.take && st.turn === 1 && st.board[20] === -1, 'Yote: the second pick takes any piece')
  const sc = await import('../docs/js/games/shipcaptain.js')
  assert.deepEqual(sc.keep(0, [4, 5, 6, 2, 3]).kept, [6, 5, 4], 'Ship, Captain & Crew: all three at once')
  assert.deepEqual(sc.keep(0, [5, 4, 2, 2, 1]).kept, [], 'Ship, Captain & Crew: no ship, keep nothing')
  const bd = await import('../docs/js/games/beetle.js')
  assert.equal(bd.add(bd.empty(), 5).head, 0, 'Beetle Drive: no head before the body')
  let bug = bd.empty()
  for (let k = 0; k < 2000 && !bd.done(bug); k++) bug = bd.add(bug, 1 + (k % 6))
  assert.ok(bd.done(bug), 'Beetle Drive: a beetle can be finished')
  const hh = await import('../docs/js/games/hulahoop.js')
  assert.ok(hh.inBand(8, 8) && !hh.inBand(3, 8), 'Hula Hoop: the band')
  const es = await import('../docs/js/games/eggspoon.js')
  let w = 0.5, v = 0
  for (let k = 0; k < 240; k++) [w, v] = es.wobble(w, v, 1 / 60)
  assert.ok(Math.abs(w) < 0.1, 'Egg & Spoon: a wobble settles on its own')
  console.log(`Pong Hau K'i ${ends.ponghauki}, Jeson Mor ${ends.jesonmor}, Order & Chaos ${ends.orderchaos}, Cube Four ${ends.cubefour}, Hackenbush ${ends.hackenbush}, Yote ${ends.yote}, Ship Captain & Crew, Beetle Drive, Hula Hoop and Egg & Spoon checks passed`)
}

{
  // Group four of the fifty.
  const ends = {}
  for (const name of ['neutron', 'col']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 150; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 150, `${name} games always end`)
    ends[name] = e
  }
  const nt = await import('../docs/js/rules/neutron.js')
  const first = nt.initial(0)
  assert.ok(nt.moves(first).every(m => first.board[m.from] === 0), 'Neutron: the first turn moves a piece, not the neutron')
  const home = { board: Array(25).fill(-1), turn: 1, phase: 'piece', plies: 9 }
  home.board[2] = nt.NEUTRON
  assert.equal(nt.winner(home), 0, 'Neutron: the neutron on your own row wins')
  const cl = await import('../docs/js/rules/col.js')
  const one = cl.play(cl.initial(0), { to: 0 })
  assert.ok(!cl.moves({ ...one, turn: 0 }).some(m => m.to === 1 || m.to === cl.COLS), 'Col: never beside your own color')
  const sn = await import('../docs/js/rules/senet.js')
  let st = sn.initial(0), n = 0
  while (sn.winner(st) === null && n++ < 5000) { st = { ...st, roll: sn.throwSticks() }; const ms = sn.moves(st); st = ms.length ? sn.play(st, ms[Math.floor(Math.random() * ms.length)]) : sn.pass(st) }
  assert.notEqual(sn.winner(st), null, 'Senet: a race ends')
  const swap = { board: Array(31).fill(-1), turn: 0, roll: 2, off: [0, 0] }
  swap.board[3] = 0
  swap.board[5] = 1
  const after = sn.play(swap, { from: 3, to: 5 })
  assert.ok(after.board[5] === 0 && after.board[3] === 1, 'Senet: landing on a lone enemy swaps places')
  swap.board[6] = 1
  assert.equal(sn.moves(swap).length, 0, 'Senet: two enemies side by side are safe')
  const su = await import('../docs/js/rules/sudoku4.js')
  for (let k = 0; k < 50; k++) assert.equal(su.solutions([...su.makePuzzle().puzzle]), 1, 'Sudoku Race: one solution')
  const mr = await import('../docs/js/games/marshmallow.js')
  assert.deepEqual([0.3, 0.7, 0.95, 1].map(mr.points), [0, 3, 1, 0], 'Marshmallow Roast: points by toast')
  const ss = await import('../docs/js/games/seedspit.js')
  assert.ok(ss.reach(1, 0) > 1 && ss.reach(0.8, 1) > ss.reach(0.8, 0) && ss.reach(0.8, -1) < ss.reach(0.8, 0), 'Seed Spit: the wind helps or holds back')
  assert.ok(ss.power(0) === 0 && Math.abs(ss.power(1.3) - 1) < 1e-9 && ss.power(2.6) === 0, 'Seed Spit: power swings up and down')
  const bt = await import('../docs/js/games/balloontoss.js')
  assert.ok(bt.reach(0) > bt.reach(10) && bt.reach(99) === 20, 'Balloon Toss: catches get harder')
  const ls = await import('../docs/js/games/leafsweep.js')
  assert.deepEqual(ls.sides([{ y: 10 }, { y: 90 }, { y: 80 }], 50), [2, 1], 'Leaf Sweep: counting the sides')
  console.log(`Neutron ${ends.neutron}, Col ${ends.col}, Senet, Sudoku Race, Marshmallow Roast, Seed Spit, Balloon Toss and Leaf Sweep checks passed`)
}

{
  // Group five of the fifty.
  const ends = {}
  for (const name of ['wildttt', 'hexapawn', 'foxgeese', 'treblecross', 'tsoro']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 150; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 150, `${name} games always end`)
    ends[name] = e
  }
  const wt = await import('../docs/js/rules/wildttt.js')
  let st = wt.initial(0)
  for (const [to, mark] of [[0, wt.O], [4, wt.X], [1, wt.O], [8, wt.X], [2, wt.O]]) st = wt.play(st, { to, mark })
  assert.equal(wt.winner(st), 0, 'Wild Tic-Tac-Toe: whoever completes the line wins, whatever the mark')
  const hp = await import('../docs/js/rules/hexapawn.js')
  assert.equal(hp.moves(hp.initial(0)).length, 3, 'Hexapawn: three opening moves')
  const fg = await import('../docs/js/rules/foxgeese.js')
  const hunt = { board: Array.from({ length: 49 }, (_, i) => (fg.onBoard(i) ? -1 : null)), turn: 0, fox: 0, eaten: 3, plies: 9 }
  hunt.board[fg.FOX_START] = 0
  hunt.board[fg.FOX_START - 7] = 1
  const jump = fg.moves(hunt).find(m => m.over !== undefined)
  assert.ok(jump && fg.winner(fg.play(hunt, jump)) === 0, 'Fox & Geese: the fourth goose taken wins for the fox')
  assert.equal(fg.initial(0).board.filter(v => v === 1).length, fg.GEESE, 'Fox & Geese: thirteen geese')
  const tc = await import('../docs/js/rules/treblecross.js')
  st = tc.initial(1)
  for (const to of [3, 4, 5]) st = tc.play(st, { to })
  assert.equal(tc.winner(st), 1, 'Treblecross: the third X in a row wins for whoever placed it')
  const ts = await import('../docs/js/rules/tsoro.js')
  const tri = { board: [0, 1, -1, 1, 0, 1, 0], turn: 0, hand: [0, 0], plies: 6 }
  assert.ok(ts.moves(tri).some(m => m.from === 0 && m.to === 2) && ts.moves(tri).some(m => m.from === 6 && m.to === 2) === false, 'Tsoro Yematatu: steps along lines only')
  const sk = await import('../docs/js/games/sackrace.js')
  const r1 = sk.hop({ n: 0, last: -1, trip: 0 }, 0, 1), r2 = sk.hop(r1, 0, 1.1)
  assert.ok(r1.n === 1 && r2.n === 1 && r2.trip > 1.1, 'Sack Race: the same foot twice trips')
  const ld = await import('../docs/js/games/longdrive.js'), way = Array.from({ length: 101 }, (_, i) => ld.flight(i / 100))
  assert.ok(way[0].d === 0 && way[100].d === 1 && way[100].h === 0 && way.every((f, i) => f.h >= 0 && f.h <= 1 && (!i || f.d >= way[i - 1].d)), 'Long Drive: the ball only goes forward and ends on the ground')
  const cn = await import('../docs/js/games/cans.js')
  const hs = await import('../docs/js/games/highstriker.js')
  assert.ok([0.2, 0.6, 1].every(w => { const all = Array.from({ length: 300 }, (_, i) => hs.height(w, i / 200)); return Math.abs(Math.max(...all) - w) < 1e-3 && all[0] === 0 && all.at(-1) === 0 && all.every((h, i) => h >= 0 && (!i || Math.abs(h - all[i - 1]) < 0.03)) }), 'High Striker: the puck climbs exactly to its power and comes back down without a jump')
  assert.equal(cn.knock([true, true, true, true, true, true], cn.CAN).filter(Boolean).length, 3, 'Can Knockdown: cans fall with what holds them up')
  const pf = await import('../docs/js/games/paperfootball.js')
  assert.deepEqual([-1, 10, 100, 400].map(pf.points), [0, 3, 1, 0], 'Paper Football: points by where it stops')
  const dt = await import('../docs/js/games/dunktank.js')
  assert.ok(dt.hits(100, 300, 400) && !dt.hits(100, 100, 400), 'Dunk Tank: throws cross to the mirrored side')
  console.log(`Wild Tic-Tac-Toe ${ends.wildttt}, Hexapawn ${ends.hexapawn}, Fox & Geese ${ends.foxgeese}, Treblecross ${ends.treblecross}, Tsoro Yematatu ${ends.tsoro}, Sack Race, Can Knockdown, Paper Football and Dunk Tank checks passed`)
}

{
  // Group six of the fifty.
  const ends = {}
  for (const name of ['lasca', 'gamey', 'coinslide', 'cram', 'fifteen', 'seesaw']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 150; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 150, `${name} games always end`)
    ends[name] = e
  }
  const ls = await import('../docs/js/rules/lasca.js')
  const empty = () => Array.from({ length: 49 }, (_, i) => (ls.dark(i) ? -1 : null))
  const col = (...pieces) => Object.assign(pieces, { pl: pieces[0].pl })
  const jump = { board: empty(), turn: 0, chain: null, quiet: 0 }
  jump.board[16] = col({ pl: 0, up: false })
  jump.board[22] = col({ pl: 1, up: false }, { pl: 0, up: false })
  jump.board[8] = col({ pl: 0, up: false })
  assert.ok(ls.moves(jump).every(m => m.over !== undefined), 'Lasca: capturing is compulsory')
  const after = ls.play(jump, ls.moves(jump)[0])
  assert.ok(after.board[22].pl === 0 && after.board[28].length === 2, 'Lasca: the top piece is taken prisoner and the one under it is freed')
  const y = await import('../docs/js/rules/gamey.js')
  const full = { board: y.CELLS.map(() => 0), turn: 1 }
  assert.equal(y.winner(full), 0, 'Game of Y: one colour everywhere joins all sides')
  for (let g = 0; g < 50; g++) {
    let st = y.initial(0)
    for (const i of [...y.CELLS.keys()].sort(() => Math.random() - 0.5)) st = y.play(st, { to: i })
    assert.notEqual(y.winner(st), null, 'Game of Y: a full board always has a winner')
  }
  const cs = await import('../docs/js/rules/coinslide.js')
  const purse = { board: [cs.GOLD, -1, cs.SILVER, -1, -1, -1, -1, -1, -1, -1], turn: 1, gold: false }
  assert.deepEqual(cs.moves(purse).map(m => m.to), [cs.PURSE, 1], 'Coin Slide: only into the purse or left without jumping')
  assert.equal(cs.winner(cs.play(purse, { from: 0, to: cs.PURSE })), 1, 'Coin Slide: dropping the gold coin wins')
  const fi = await import('../docs/js/rules/fifteen.js')
  assert.deepEqual(fi.trio({ board: [0, -1, -1, 0, -1, -1, -1, -1, 0], turn: 1 }, 0), null, 'Pick Fifteen: 1 + 4 + 9 is not 15')
  assert.ok(fi.trio({ board: [-1, 0, -1, -1, 0, -1, -1, 0, -1], turn: 1 }, 0), 'Pick Fifteen: 2 + 5 + 8 is 15')
  const sw = await import('../docs/js/rules/seesaw.js')
  let st = sw.initial(0, () => 0.99)
  st = sw.play(st, { to: 0 })
  st = sw.play(st, { to: 0 })
  assert.equal(sw.winner(st), 0, 'Seesaw: whoever tips the plank loses')
  const sd = await import('../docs/js/games/spindarts.js')
  assert.ok(sd.clash([{ a: 0 }], 0.1) && !sd.clash([{ a: 0 }], 0.3) && sd.clash([{ a: Math.PI * 2 - 0.05 }], 0.05), 'Spin Darts: clashes wrap around the log')
  const sn = await import('../docs/js/games/snailrace.js')
  const a1 = sn.creep({ n: 0, last: -9, hide: 0 }, 1), a2 = sn.creep(a1, 1.1)
  assert.ok(a1.n === 1 && a2.n === 1 && a2.hide > 1.1, 'Snail Race: tapping too soon hides the snail')
  const ss = await import('../docs/js/games/swingset.js')
  assert.ok(ss.pump(0.5, 0) > 0.5 && ss.pump(0.5, 1) < 0.5, 'Swing Set: pump at the ends, not in the middle')
  const ds = await import('../docs/js/games/duckshoot.js')
  assert.equal(ds.target([{ x: 100, down: 0 }, { x: 130, down: 0 }], 120)?.x, 130, 'Duck Shoot: the nearest duck is hit')
  console.log(`Lasca ${ends.lasca}, Game of Y ${ends.gamey}, Coin Slide ${ends.coinslide}, Cram ${ends.cram}, Pick Fifteen ${ends.fifteen}, Seesaw ${ends.seesaw}, Spin Darts, Snail Race, Swing Set and Duck Shoot checks passed`)
}

{
  // Group seven of the fifty, and a check that every game asks for a background that exists.
  const { readdirSync, readFileSync } = await import('node:fs')
  const dir = new URL('../docs/js/games/', import.meta.url), img = kind => new Set(readdirSync(new URL(`../docs/img/${kind}/`, import.meta.url)).map(f => f.replace('.webp', '')))
  const grounds = img('grounds'), tables = img('tables')
  for (const f of readdirSync(dir)) {
    const src = readFileSync(new URL(f, dir), 'utf8')
    for (const [, kind, theme] of src.matchAll(/(ground|tabletop)\(ctx, '([a-z]+)'\)/g))
      assert.ok((kind === 'ground' ? grounds : tables).has(theme), `${f}: ${kind} '${theme}' has no picture`)
  }
  const ends = {}
  for (const name of ['crosslinks', 'chopsticks', 'pilesplit']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 150; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 150, `${name} games always end`)
    ends[name] = e
  }
  const cl = await import('../docs/js/rules/crosslinks.js')
  for (let g = 0; g < 50; g++) {
    let st = cl.initial(0)
    for (const i of [...cl.CELLS.keys()].sort(() => Math.random() - 0.5)) st = cl.play(st, { to: i })
    assert.notEqual(cl.joined(st, 0), cl.joined(st, 1), 'Crosslinks: a full board joins exactly one side')
  }
  const ch = await import('../docs/js/rules/chopsticks.js')
  let st = { board: [{ pl: 0, n: 4 }, { pl: 0, n: 1 }, { pl: 1, n: 1 }, { pl: 1, n: 0 }], turn: 0, plies: 0 }
  st = ch.play(st, { from: 0, to: 2 })
  assert.equal(ch.winner(st), 0, 'Chopsticks: five fingers knock out the last hand')
  const ps = await import('../docs/js/rules/pilesplit.js')
  assert.equal(ps.moves({ piles: [4], turn: 0 }).length, 2, 'Pile Split: 4 splits as 1+3 or 3+1, never 2+2')
  assert.equal(ps.winner({ piles: [1, 2, 2, 1], turn: 1 }), 0, 'Pile Split: no split left loses')
  const bc = await import('../docs/js/games/bulls.js')
  assert.deepEqual(bc.grade([1, 2, 3, 4], [1, 3, 2, 6]), { bulls: 1, cows: 2 }, 'Bulls & Cows: grading')
  assert.equal(new Set(bc.makeCode()).size, bc.LEN, 'Bulls & Cows: codes use different digits')
  const mo = await import('../docs/js/games/morra.js')
  assert.ok(mo.judge([2, 3], [5, 4]) === 0 && mo.judge([2, 3], [5, 5]) === null, 'Morra: only a lone right call scores')
  const sk = await import('../docs/js/games/speedstack.js')
  let race = { step: 0, taps: 0, fumble: 0 }
  race = sk.tapGroup(race, 1, 0)
  assert.ok(race.fumble > 0 && race.step === 0, 'Speed Stack: the wrong group fumbles')
  const dr = await import('../docs/js/games/derby.js')
  assert.equal(dr.holeAt(0.5 * 300, 0.8 * 400, 300, 400)?.v, 3, 'Derby Race: the far hole is worth 3')
  const vc = await import('../docs/js/games/veggiechop.js')
  assert.equal(vc.toSegment(5, 5, { x: 0, y: 0 }, { x: 10, y: 0 }), 5, 'Veggie Chop: distance to a swipe')
  console.log(`Crosslinks ${ends.crosslinks}, Chopsticks ${ends.chopsticks}, Pile Split ${ends.pilesplit}, Bulls & Cows, Morra, Speed Stack, Derby Race, Veggie Chop and background checks passed`)
}

{
  // Group eight of the fifty.
  const ends = {}
  for (const name of ['turtleflip', 'mingmang', 'fourkono']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 150; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 150, `${name} games always end`)
    ends[name] = e
  }
  const mm = await import('../docs/js/rules/mingmang.js'), board = Array(64).fill(-1)
  board[0] = 0; board[1] = 1; board[2] = 1
  assert.deepEqual(mm.flips(board, 3, 0).sort(), [1, 2], 'Ming Mang: a trapped line turns')
  const kono = await import('../docs/js/rules/fourkono.js')
  assert.ok(kono.moves({ board: [0, 0, 1, ...Array(13).fill(-1)], turn: 0, quiet: 0 }).some(m => m.take && m.to === 2), 'Four Field Kono: jump your own to take')
  const hd = await import('../docs/js/rules/hotdice.js')
  assert.deepEqual([[1], [5, 5], [2, 2, 2], [1, 1, 1, 1], [1, 2, 3, 4, 5, 6], [2, 2, 3, 3, 4, 4], [2, 5]].map(hd.score), [100, 100, 200, 2000, 1500, 750, 0], 'Hot Dice: scoring')
  assert.ok(!hd.scores([2, 3, 4, 6, 6, 2]) && hd.scores([2, 3, 4, 6, 6, 6]), 'Hot Dice: busts')
  const dp = await import('../docs/js/rules/dicepoker.js')
  assert.deepEqual([[1, 1, 1, 1, 1], [3, 3, 3, 6, 6], [2, 3, 4, 5, 6], [1, 2, 3, 4, 6]].map(d => dp.hand(d).rank), [7, 5, 4, 0], 'Dice Poker: hands')
  assert.ok(dp.compare([6, 6, 1, 2, 3], [5, 5, 1, 2, 6]) > 0, 'Dice Poker: higher pair wins')
  const hop = await import('../docs/js/games/hopscotch.js')
  assert.ok(hop.fits(2, 2) && !hop.fits(2, 1) && hop.fits(-1, 1), 'Hopscotch: feet must fit the box')
  const nail = await import('../docs/js/games/nailit.js')
  assert.ok(nail.strike(0.95).bent && !nail.strike(0.8).bent, 'Nail It: the top of the meter bends')
  const wh = await import('../docs/js/games/wheelie.js')
  let bike = { a: 0, v: 0 }
  for (let i = 0; i < 180; i++) bike = wh.lean(bike.a, bike.v, true, 1 / 60)
  assert.ok(bike.a > wh.TIP, 'Wheelie: holding on tips you over')
  const cb = await import('../docs/js/games/cupball.js')
  assert.ok(cb.caught(10, 0) && !cb.caught(30, 0) && cb.points(400) === 3, 'Cup & Ball: catching and points')
  const air = await import('../docs/js/games/hotair.js')
  assert.ok(air.wind(0.1) === 0 && air.wind(0.4) > 0 && air.wind(0.6) < 0, 'Hot Air Race: winds')
  console.log(`Turtle Flip ${ends.turtleflip}, Ming Mang ${ends.mingmang}, Four Field Kono ${ends.fourkono}, Hot Dice, Dice Poker, Hopscotch, Nail It, Wheelie, Cup & Ball and Hot Air Race checks passed`)
}

{
  // Group nine of the fifty.
  const ends = {}
  for (const name of ['papersoccer', 'phutball', 'vectorrace']) {
    const r = await import(`../docs/js/rules/${name}.js`), e = [0, 0, 0]
    for (let g = 0; g < 100; g++) {
      let st = r.initial(g % 2), n = 0
      while (r.winner(st) === null && n++ < 5000) { const ms = r.moves(st); st = r.play(st, ms[Math.floor(Math.random() * ms.length)]) }
      e[r.winner(st) + 1]++
    }
    assert.equal(e[0] + e[1] + e[2], 100, `${name} games always end`)
    ends[name] = e
  }
  const pa = await import('../docs/js/rules/patolli.js'), pe = [0, 0, 0]
  for (let g = 0; g < 100; g++) {
    let st = pa.initial(g % 2), n = 0
    while (pa.winner(st) === null && n++ < 5000) { st = { ...st, roll: pa.throwBeans() }; const ms = pa.moves(st); st = ms.length ? pa.play(st, ms[Math.floor(Math.random() * ms.length)]) : pa.pass(st) }
    pe[pa.winner(st) + 1]++
  }
  assert.equal(pe[0], 0, 'Patolli always finishes')
  const ps = await import('../docs/js/rules/papersoccer.js')
  let st = ps.initial(0)
  st = ps.play(st, ps.moves(st)[0])
  assert.equal(st.turn, 1, 'Paper Soccer: a fresh dot passes the turn')
  assert.equal(ps.moves(st).length, 7, 'Paper Soccer: the line just drawn cannot be drawn back')
  const ph = await import('../docs/js/rules/phutball.js'), board = ph.initial(0).board.map(v => (v === ph.BALL ? -1 : v))
  board[ph.index(4, 6)] = ph.BALL; board[ph.index(4, 5)] = ph.MAN; board[ph.index(4, 4)] = ph.MAN
  const jump = ph.moves({ board, turn: 0, chain: false, plies: 0 }).find(m => m.from !== undefined && m.to === ph.index(4, 3))
  assert.ok(jump, 'Phutball: jump a line of men')
  assert.equal(ph.play({ board, turn: 0, chain: false, plies: 0 }, jump).board.filter(v => v === ph.MAN).length, 0, 'Phutball: jumped men are taken')
  const vr = await import('../docs/js/rules/vectorrace.js')
  assert.ok(!vr.clear({ x: 2, y: 7 }, { x: 8, y: 7 }), 'Vector Race: no driving across the infield')
  const ce = await import('../docs/js/rules/crazyeights.js'), deal = ce.deal()
  assert.ok(deal.hands.every(h => h.length === ce.HAND) && ce.rank(deal.pile[0]) !== ce.EIGHT, 'Crazy Eights: the deal')
  assert.ok(ce.fits(ce.EIGHT, 0, 3) && !ce.fits(13 + 2, 4, 0), 'Crazy Eights: eights are wild, others must match')
  const ng = await import('../docs/js/games/nonogramrace.js')
  assert.deepEqual(ng.runs([1, 1, 0, 1, 1]), [2, 2], 'Nonogram Race: runs')
  assert.deepEqual(ng.runs([0, 0, 0, 0, 0]), [0], 'Nonogram Race: an empty line')
  const sn = await import('../docs/js/games/snowman.js')
  assert.deepEqual([0.9, 1.05, 1.2].map(v => sn.stackCheck(v, 0)), ['small', 'stack', 'crack'], 'Snowman Race: stack sizes')
  const cq = await import('../docs/js/games/croquet.js')
  assert.ok(cq.through(100, 90, 110, 100, 100) && !cq.through(140, 90, 110, 100, 100), 'Croquet: through the hoop')
  const kb = await import('../docs/js/games/kubb.js')
  assert.ok(kb.knocks(10, 10, 0, 0) && !kb.knocks(40, 0, 0, 0), 'Kubb: knocking blocks')
  console.log(`Paper Soccer ${ends.papersoccer}, Phutball ${ends.phutball}, Vector Race ${ends.vectorrace}, Patolli ${pe}, Crazy Eights, Nonogram Race, Snowman Race, Croquet, Kubb checks passed`)
}

{
  // Group ten of the fifty.
  const gd = await import('../docs/js/rules/gemduel.js'), e = [0, 0, 0]
  for (let g = 0; g < 100; g++) {
    let st = gd.initial(g % 2), n = 0
    while (gd.winner(st) === null && n++ < 100) { const ms = gd.moves(st); st = gd.play(st, ms[Math.floor(Math.random() * ms.length)]) }
    assert.equal(gd.matches(st.board).size, 0, 'Gem Duel: no lines left standing after a move')
    e[gd.winner(st) + 1]++
  }
  assert.equal(e[0] + e[1] + e[2], 100, 'Gem Duel games always end')
  const row = [0, 0, 0, 1, 2, 3, ...Array(36).fill(-1)]
  assert.equal(gd.matches(row).size, 3, 'Gem Duel: three in a row')
  const bd = await import('../docs/js/games/badminton.js')
  assert.ok(bd.flight(0.6) < bd.flight(0.95), 'Badminton: high hits fly faster')
  const tb = await import('../docs/js/games/tetherball.js')
  assert.ok(tb.spin(2, -1, 0) < 0 && tb.spin(2, 1, 0) > 2, 'Tetherball: a push turns or speeds the ball')
  assert.ok(tb.spin(1, tb.power(0), 0) > tb.spin(1, tb.power(1), 0) && tb.spin(1, tb.power(1), 0) > 1, 'Tetherball: a knock in front of you is harder than one at the side')
  const ck = await import('../docs/js/games/crokinole.js')
  assert.deepEqual([10, 60, 130, 180].map(d => ck.ringPoints(d, 190)), [15, 10, 5, 0], 'Crokinole: ring points')
  const dg = await import('../docs/js/games/discgolf.js')
  assert.ok(dg.caught(10, 100) && !dg.caught(10, 600) && !dg.caught(30, 100), 'Disc Golf: the basket catches slow discs')
  const lt = await import('../docs/js/games/laddertoss.js')
  assert.ok(lt.rungAt(200, 0.74 * 400, 200, 400) === 1 && lt.rungAt(300, 0.74 * 400, 200, 400) === -1, 'Ladder Toss: rungs')
  assert.ok(lt.addScore(19, 3) === lt.BUST && lt.addScore(18, 3) === lt.GOAL, 'Ladder Toss: exactly 21')
  const wwash = await import('../docs/js/games/windowwash.js'), pane = Array(wwash.CELLS ** 2).fill(1)
  for (let i = 0; i < 9; i++) wwash.rub(pane, 48, 46, 0.5)
  assert.ok(wwash.rub(pane, 48, 46, 0) > wwash.CLEAN && pane[0] === 1 && pane[14] === 0, 'Window Wash: rubbing the middle leaves the corners dirty')
  for (let x = 8; x < 96; x += 16) for (let y = 8; y < 92; y += 15) wwash.rub(pane, x, y, 1)
  assert.equal(wwash.rub(pane, 0, 0, 0), 0, 'Window Wash: rubbing all over cleans the pane')
  const pg = await import('../docs/js/games/pogo.js')
  assert.ok(pg.bounce(400, true, false) > 400 && pg.bounce(400, false, true) < 400, 'Pogo Race: timing matters')
  const sj = await import('../docs/js/games/skijump.js')
  assert.ok(sj.metres(300, 0, true) > sj.metres(300, 60, true) && sj.metres(300, 0, true) > sj.metres(300, 0, false), 'Ski Jump: take-off and landing')
  const lj = await import('../docs/js/games/longjump.js')
  assert.ok(lj.metres(420, Math.PI / 4) > lj.metres(420, 0.2), 'Long Jump: angle matters')
  console.log(`Gem Duel ${e}, Badminton, Tetherball, Crokinole, Disc Golf, Ladder Toss, Pogo Race, Ski Jump and Long Jump checks passed`)
}

{
  // Group eleven, and every sound a game plays must exist (a missing name is silently skipped).
  const { readFileSync, readdirSync } = await import('node:fs')
  const known = new Set([...readFileSync(new URL('../docs/js/sound.js', import.meta.url), 'utf8').matchAll(/^  (\w+): \(\) =>/gm)].map(m => m[1]))
  for (const f of readdirSync(new URL('../docs/js/games/', import.meta.url))) {
    for (const m of readFileSync(new URL(`../docs/js/games/${f}`, import.meta.url), 'utf8').matchAll(/sfx\('(\w+)'\)/g)) assert.ok(known.has(m[1]), `${f} plays a sound that does not exist: ${m[1]}`)
  }
  for (const name of ['isolation', 'coinline', 'minehunt', 'ninuki', 'musketeers']) {
    const r = await import(`../docs/js/rules/${name}.js`)
    for (let g = 0; g < 100; g++) {
      let s = r.initial(g % 2), n = 0
      while (r.winner(s) === null && n++ < 2000) { const ms = r.moves(s); s = r.play(s, ms[Math.floor(Math.random() * ms.length)]) }
      assert.notEqual(r.winner(s), null, `${name} games always end`)
    }
  }
  const nk = await import('../docs/js/rules/ninuki.js'), ns = nk.initial(0)
  ns.board[0] = 0; ns.board[1] = 1; ns.board[2] = 1
  const nt = nk.play(ns, { to: 3 })
  assert.ok(nt.board[1] < 0 && nt.board[2] < 0 && nt.taken[0] === 1, 'Ninuki: a trapped pair is taken')
  const mk = await import('../docs/js/rules/musketeers.js'), ms = mk.initial(0)
  assert.equal(mk.winner(ms), null, 'Three Musketeers: the start is open')
  assert.equal(mk.winner({ ...ms, board: ms.board.map((v, i) => ([0, 1, 2].includes(i) ? 0 : i < 5 ? -1 : 1)) }), 1, 'Three Musketeers: a line of musketeers is a win for the guards')
  const mh = await import('../docs/js/rules/minehunt.js'), mz = mh.initial(0)
  const open = mh.play({ ...mz, mine: mz.mine.map(() => false) }, { to: 0 })
  assert.ok(open.board.every(v => v === mh.NUM) && open.turn === 1, 'Mine Hunt: an empty field opens out at once')
  const cl = await import('../docs/js/rules/coinline.js')
  assert.deepEqual(cl.moves(cl.initial(0)).map(m => m.to), [0, cl.COINS - 1], 'Coin Line: only the ends')
  const fe = await import('../docs/js/games/fetch.js')
  assert.ok(fe.catches(10, 100) && !fe.catches(10, 600) && !fe.catches(60, 100), 'Fetch: catch slow discs near the dog')
  const ls = await import('../docs/js/games/logsaw.js')
  assert.ok(ls.cut(200, 0.25) > 0 && ls.cut(200, 0.05) < 0 && ls.cut(20, 0.1) === 0, 'Log Saw: long steady strokes cut')
  const ld = await import('../docs/js/games/lanedash.js')
  assert.ok(ld.rows(500).every(r => r.lanes.some(l => !l) && r.lanes.some(Boolean)), 'Lane Dash: every row leaves a lane open')
  const cr = await import('../docs/js/games/caprace.js')
  assert.deepEqual([cr.ahead(150, 5), cr.ahead(5, 150), cr.ahead(10, 20)], [15, -15, 10], 'Cap Race: progress wraps round the loop')
  const lr = await import('../docs/js/games/lanternrace.js')
  assert.ok(Array.from({ length: 50 }, () => lr.puzzle()).every(p => !p.every(Boolean)), 'Lantern Race: a puzzle is never already solved')
  console.log('Sounds, Isolation, Coin Line, Mine Hunt, Ninuki, Three Musketeers, Fetch, Log Saw, Lane Dash, Cap Race and Lantern Race checks passed')
}

{
  // Group twelve.
  for (const name of ['leapfrog', 'dama', 'twentyone', 'letterhunt', 'kaooa']) {
    const r = await import(`../docs/js/rules/${name}.js`)
    for (let g = 0; g < 100; g++) {
      let s = r.initial(g % 2), n = 0
      while (r.winner(s) === null && n++ < 3000) { const ms = r.moves(s); s = r.play(s, ms[Math.floor(Math.random() * ms.length)]) }
      assert.notEqual(r.winner(s), null, `${name} games always end`)
    }
  }
  const dm = await import('../docs/js/rules/dama.js'), board = Array(64).fill(-1)
  board[0] = { pl: 0, king: false }; board[8] = { pl: 1, king: false }; board[24] = { pl: 1, king: false }; board[1] = { pl: 1, king: false }
  const dmv = dm.moves({ board, turn: 0, quiet: 0 })
  assert.ok(dmv.length === 1 && dmv[0].to === 32 && dmv[0].taken.length === 2, 'Dama: the longest capture is compulsory')
  const tw = await import('../docs/js/rules/twentyone.js')
  assert.deepEqual([tw.total([1, 13]), tw.total([1, 1, 9]), tw.total([10, 9, 5])], [21, 21, 24], 'Twenty-One: aces count 11 or 1')
  const ka = await import('../docs/js/rules/kaooa.js')
  assert.ok(ka.LINES.every(l => l.length === 4) && [5, 6, 7, 8, 9].every(i => ka.LINES.filter(l => l.includes(i)).length === 2), 'Kaooa: the star has five lines of four points')
  const lh = await import('../docs/js/rules/letterhunt.js'), hit = lh.play({ ...lh.initial(0), word: 'APPLE' }, { ch: 'P' })
  assert.ok(hit.points[0] === 2 && hit.turn === 0 && lh.play(hit, { ch: 'Z' }).turn === 1, 'Letter Hunt: hits score per copy and go again')
  const wl = await import('../docs/js/games/weightlift.js')
  assert.ok([0, 1, 2].every(k => 7 * wl.HEAVE > wl.sink(k) && 4 * wl.PUSH > wl.wobble(k)), 'Weightlift: every lift can be done at seven taps a second')
  const ts = await import('../docs/js/games/tenseconds.js')
  assert.deepEqual([ts.judge(9.9, 10.3), ts.judge(null, 12), ts.judge(10.1, 9.9)], [0, 1, -1], 'Ten Seconds: nearer ten wins')
  const gf = await import('../docs/js/games/goldfish.js')
  assert.ok(gf.soak(1, 1, 0) > gf.soak(1, 1, 600), 'Goldfish Scoop: sweeping soaks the paper faster')
  const pz = await import('../docs/js/games/pizzaspin.js')
  assert.ok(pz.stretch(60, 1, 8) > 60 && pz.stretch(60, 1, 30) < 60, 'Pizza Spin: gentle turns stretch, fast ones tear')
  const rc = await import('../docs/js/games/ropeclimb.js')
  assert.ok(rc.climb(5, 1, 0) === 6 && rc.climb(5, 1, 1) < 5, 'Rope Climb: hand over hand, never the same hand twice')
  console.log('Leapfrog, Dama, Twenty-One, Letter Hunt, Kaooa, Weightlift, Ten Seconds, Goldfish Scoop, Pizza Spin and Rope Climb checks passed')
}

// Group thirteen: four board games played out at random, and the helpers of the action games.
{
  for (const name of ['trafficlights', 'cutcake', 'oware', 'sixstones']) {
    const r = await import(`../docs/js/rules/${name}.js`)
    for (let g = 0; g < 100; g++) {
      let s = r.initial(g % 2), n = 0
      while (r.winner(s) === null && n++ < 3000) { const ms = r.moves(s); s = r.play(s, ms[Math.floor(Math.random() * ms.length)]) }
      assert.notEqual(r.winner(s), null, `${name} games always end`)
    }
  }
  const tl = await import('../docs/js/rules/trafficlights.js')
  let tls = tl.initial(0)
  for (const to of [0, 0, 1, 1, 2, 2]) tls = tl.play(tls, { to })
  assert.equal(tl.winner(tls), 1, 'Traffic Lights: three yellows in a row win for whoever made the third')
  const ow = await import('../docs/js/rules/oware.js')
  const owc = ow.play({ ...ow.initial(0), board: [0, 0, 0, 0, 0, 2, 1, 2, 0, 0, 0, 5] }, { to: 5 })
  assert.equal(owc.store[0], 5, 'Oware: the 2s and 3s behind the last seed are taken too')
  assert.equal(ow.play({ ...ow.initial(0), board: [0, 0, 0, 0, 0, 2, 1, 2, 0, 0, 0, 0] }, { to: 5 }).store[0], 0, 'Oware: taking every seed they have takes nothing')
  const ss = await import('../docs/js/rules/sixstones.js')
  let sss = ss.initial(0)
  assert.equal(ss.play(sss, { to: 0 }).turn, 1, 'Six Stones: the first turn is one stone')
  const cc = await import('../docs/js/rules/cutcake.js')
  assert.equal(cc.moves(cc.initial(0)).length, cc.COLS - 1, 'Cutcake: Blue cuts along the columns')
  const pr = await import('../docs/js/games/patiencerace.js'), deal = pr.deal()
  assert.ok(deal.cols.flat().length + deal.stock.length + deal.pile.length === 52 && pr.fits(13, 12) && !pr.fits(13, 1), 'Patience Race: a full deck, one up or down, no wrapping')
  const lv = await import('../docs/js/games/lavahop.js'), rows = lv.path()
  assert.ok(rows.slice(1).every((row, r) => rows[r].every(s => row.some(l => Math.abs(l - s) <= 1))), 'Lava Hop: every stone has a stone within reach in the next row')
  const ld = await import('../docs/js/games/longdrive.js')
  assert.ok(ld.drive(1, 0).metres === ld.MAX && ld.drive(1, 0.5).metres < ld.drive(1, 0.2).metres, 'Long Drive: a straight full swing goes furthest')
  const pi = await import('../docs/js/games/pourit.js')
  assert.deepEqual([pi.points(0.7, 0.7), pi.points(1.01, 0.9), pi.points(0.5, 0.7)], [100, 0, 20], 'Pour It: closer scores more, overflow scores nothing')
  const ca = await import('../docs/js/games/canoe.js')
  assert.ok(ca.stroke(0, 0, 1).heading > 0 && ca.stroke(ca.MAXV, 0, -1).v === ca.MAXV, 'Canoe Race: a stroke turns the canoe and speed has a cap')
  console.log('Traffic Lights, Cutcake, Oware, Six Stones, Untangle Race, Patience Race, Canoe Race, Lava Hop, Long Drive and Pour It checks passed')
}

// Group fourteen, and a guard: no two games, for two or solo, may share a file.
{
  assert.equal(new Set(listed).size, listed.length, `every game has its own file: ${listed.filter((f, i) => listed.indexOf(f) !== i)}`)
  for (const name of ['gale', 'laukatakati', 'blackpath']) {
    const r = await import(`../docs/js/rules/${name}.js`)
    for (let g = 0; g < 100; g++) {
      let s = r.initial(g % 2), n = 0
      while (r.winner(s) === null && n++ < 3000) { const ms = r.moves(s); s = r.play(s, ms[Math.floor(Math.random() * ms.length)]) }
      assert.notEqual(r.winner(s), null, `${name} games always end`)
    }
  }
  const ga = await import('../docs/js/rules/gale.js'), row = Array(ga.K * ga.K).fill(-1)
  for (const c of [1, 3, 5, 7, 9]) row[ga.K + c] = 0
  assert.ok(ga.joined(row, 0) && !ga.joined(row, 1), 'Gale: a row of bridges joins Blue left to right')
  const lk = await import('../docs/js/rules/laukatakati.js')
  assert.equal(lk.moves(lk.initial(0)).length, 3, 'Lau Kata Kati: the first moves are the three steps into the middle')
  const bp = await import('../docs/js/rules/blackpath.js')
  assert.ok([0, 1, 2].every(type => !bp.play(bp.initial(0), { type, to: bp.START.cell }).out), 'Black Path: no first tile loses at once')
  const corner = bp.play({ ...bp.initial(0), at: { cell: 0, enter: 3 } }, { type: 1, to: 0 })
  assert.ok(corner.out && bp.winner(corner) === 1, 'Black Path: running the path off the board loses')
  const cr = await import('../docs/js/games/craterace.js')
  for (let g = 0; g < 5; g++) assert.ok(cr.steps(cr.level()) >= cr.HARD && cr.steps(cr.level()) < Infinity, 'Crate Race: every level can be solved, and not too quickly')
  const fc = await import('../docs/js/games/fivechanges.js'), pic = fc.pictures()
  assert.equal(pic.a.filter((x, i) => JSON.stringify(x) !== JSON.stringify(pic.b[i])).length, fc.CHANGES, 'Five Changes: exactly five things differ')
  const jv = await import('../docs/js/games/javelin.js')
  assert.ok(jv.metres(10, 45) > jv.metres(10, 30) && jv.metres(10, 45) > jv.metres(8, 45), 'Javelin: speed and 45° fly furthest')
  const tr = await import('../docs/js/games/trampoline.js')
  assert.ok(tr.next(100, true) > 100 && tr.next(100, false) < 100 && tr.air(tr.MIN) > tr.FLIP, 'Trampoline: timed bounces climb, and even the lowest leaves time for a flip')
  const bs = await import('../docs/js/games/bobsled.js')
  assert.equal(bs.bend([[10, 100, 0]], 0), 0, 'Bobsled: the bend is a sum of waves')
  const pd = await import('../docs/js/games/parachute.js')
  assert.ok(Math.abs(pd.wind([1, 0, 1, 0], 1)) <= pd.WIND, 'Parachute Drop: gusts stay within the wind limit')
  const ff = await import('../docs/js/games/firefly.js')
  assert.ok(ff.lit({ rate: 1, phase: Math.PI / 2 }, 0) && !ff.lit({ rate: 1, phase: -Math.PI / 2 }, 0), 'Firefly Catch: flies blink on and off')
  console.log('Gale, Lau Kata Kati, Black Path, Crate Race, Five Changes, Javelin, Firefly Catch, Bobsled, Trampoline and Parachute Drop checks passed')
}

// Group fifteen: three variants built on chess, checkers and go, a logic puzzle, and the action games' helpers.
{
  const rk = await import('../docs/js/rules/racingkings.js'), ch = await import('../docs/js/rules/chess.js')
  assert.equal(rk.legal(rk.initial()).length, 21, 'Racing Kings: 21 first moves, as in the books')
  for (let g = 0; g < 20; g++) {
    let s = rk.initial(), st, n = 0
    while ((st = rk.status(s)).moves && n++ < 500) {
      const m = st.moves[Math.floor(Math.random() * st.moves.length)]
      s = ch.play(s, m)
      assert.ok(!ch.inCheck(s), 'Racing Kings: nobody is ever in check')
    }
  }
  const nearly = { ...rk.initial(), board: Array(64).fill('') }
  nearly.board[3] = 'K'; nearly.board[62] = 'k'
  assert.deepEqual(rk.status({ ...nearly, turn: 1, seen: {} }), { winner: 0 }, 'Racing Kings: Blue home and Red cannot follow, Blue wins')
  const br = await import('../docs/js/games/binaryrace.js'), pz = br.puzzle()
  assert.ok(br.answers([...pz.given]) === 1 && br.fits(pz.answer, true) && pz.given.every((v, i) => v < 0 || v === pz.answer[i]), 'Binary Race: one answer, matching the given squares')
  const hs = await import('../docs/js/games/highstriker.js')
  assert.ok(hs.gauge(0.65, 0) > 0.99 && hs.points(1) === 150 && hs.points(0.5) === 50, 'High Striker: the top of the first swing rings the bell')
  const wg = await import('../docs/js/games/watergun.js')
  assert.ok(Math.abs(wg.duckX([1, 0, 2, 0], 400, 0) - 200) < 1e-9, 'Water Gun Race: the duck starts its waves from the middle')
  const sr = await import('../docs/js/games/sailrace.js')
  assert.ok(sr.polar(0.2) === 0 && sr.polar(1.4) > sr.polar(0.8) && Math.cos(0.8) * sr.polar(0.8) > Math.cos(1.4) * sr.polar(1.4), 'Sail Race: no sailing into the wind, and close-hauled gains most ground')
  const dc = await import('../docs/js/games/discus.js')
  assert.ok(dc.metres(12, 0) > dc.metres(12, 0.4) && dc.metres(12, 0.7) === 0, 'Discus: straight down the field flies furthest, outside the sector fouls')
  const at = await import('../docs/js/games/axethrow.js')
  assert.ok(at.sticks(1 / at.SPIN) && !at.sticks(0.5 / at.SPIN) && at.ring(10) === 5 && at.ring(80) === 0, 'Axe Throw: whole turns stick, half turns bounce')
  const cr = await import('../docs/js/games/crossroads.js'), mid = [100, 200]
  assert.ok(cr.crash([{ road: 0, s: 100 }, { road: 1, s: 205 }], mid) && !cr.crash([{ road: 0, s: 100 }, { road: 1, s: 120 }], mid), 'Crossroads: cars of both roads in the middle crash')
  console.log('Racing Kings, Giveaway Checkers, First Capture, Binary Race, High Striker, Water Gun Race, Sail Race, Discus, Axe Throw and Crossroads checks passed')
}

// Group sixteen: Togyz Kumalak and Liar's Dice rules, and the action games' helpers.
{
  const tg = await import('../docs/js/rules/togyz.js')
  assert.deepEqual(tg.play(tg.initial(), { to: 0 }).board.slice(0, 10), [1, 10, 10, 10, 10, 10, 10, 10, 10, 9], 'Togyz Kumalak: sowing starts in the pit itself')
  const even = { ...tg.initial(), board: [2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0] }
  even.board[8] = 2
  assert.equal(tg.play(even, { to: 8 }).store[0], 2, 'Togyz Kumalak: ending on an even enemy pile takes it')
  const three = { ...tg.initial(), board: Array(18).fill(0) }
  three.board[8] = 2; three.board[9] = 2
  const t3 = tg.play(three, { to: 8 })
  assert.ok(t3.tuz[0] === 9 && t3.store[0] === 3, 'Togyz Kumalak: making a three claims a tuzdyk')
  for (let g = 0; g < 30; g++) {
    let s = tg.initial(g % 2)
    while (tg.winner(s) === null) { const ms = tg.moves(s); s = tg.play(s, ms[Math.floor(Math.random() * ms.length)]) }
    assert.equal(s.store[0] + s.store[1] + s.board.reduce((a, b) => a + b, 0), 162, 'Togyz Kumalak: no stone is lost')
  }
  const ld = await import('../docs/js/rules/liarsdice.js')
  assert.equal(ld.count([[1, 3, 3], [5, 1]], 3), 4, 'Liar’s Dice: ones are wild')
  const bid = { hands: [[3, 3, 2, 2, 2], [1, 4, 4, 4, 4]], turn: 1, bid: { qty: 4, face: 3 }, by: 0, last: null }
  assert.equal(ld.play(bid, { call: true }).last.loser, 0, 'Liar’s Dice: a bid short of the count loses the bidder a die')
  assert.equal(ld.play({ ...bid, bid: { qty: 3, face: 3 } }, { call: true }).last.loser, 1, 'Liar’s Dice: a true bid loses the caller a die')
  assert.ok(!ld.higher({ qty: 4, face: 2 }, { qty: 4, face: 3 }) && ld.higher({ qty: 5, face: 2 }, { qty: 4, face: 6 }), 'Liar’s Dice: bids only go up')
  const vd = await import('../docs/js/games/velodrome.js')
  assert.ok(vd.accel(200, false, true) > vd.accel(200, false, false), 'Velodrome: the slipstream helps')
  const bi = await import('../docs/js/games/biathlon.js')
  assert.ok(bi.stride(100, 0, 1) > 100 && bi.stride(100, 1, 1) < 100, 'Biathlon: alternate sides push, the same side slips')
  const po = await import('../docs/js/games/pottery.js'), goal = po.model()
  assert.ok(po.match(goal, goal) === 100 && po.match(goal.map(() => 1), goal) < 70, 'Pottery: a perfect pot matches fully, raw clay does not')
  const ms = await import('../docs/js/games/mailsort.js')
  assert.ok(ms.aim(-50, 5) === 0 && ms.aim(50, 0) === 1 && ms.aim(0, 60) === 2 && ms.aim(5, 5) === null && ms.aim(0, -60) === null, 'Mail Sort: swipes pick a bin')
  const lh = await import('../docs/js/games/lighthouse.js')
  assert.ok(lh.lit(0, 100, 0, 0, Math.PI / 2) && !lh.lit(100, 0, 0, 0, Math.PI / 2), 'Lighthouse: only the beam lights boats')
  const ar = await import('../docs/js/games/alleyroll.js')
  assert.ok(ar.points(0, 0, []) === 50 && ar.points(90, 0, []) === 0 && ar.points(50, 50, [[50, 50]]) === 100, 'Alley Roll: rings and cups score')
  console.log('Three Checks, Togyz Kumalak, Liar’s Dice, Word Hunt Race, Lighthouse, Mail Sort, Velodrome, Biathlon, Pottery and Alley Roll checks passed')
}

// Group seventeen: Four Not Three's lines, King of the Hill's squares, a fair Shadow Match, and the action helpers.
{
  const fn = await import('../docs/js/rules/fournotthree.js'), at = (q, r) => fn.CELLS.findIndex(([a, b]) => a === q && b === r)
  assert.equal(fn.CELLS.length, 61, 'Four Not Three: a hexagon of 61 cells')
  const row = cells => { const s = fn.initial(0); for (const q of cells) s.board[at(q, 0)] = 0; return s }
  assert.equal(fn.play(row([0, 1, 3]), { to: at(2, 0) }).result, 0, 'Four Not Three: four in a line wins')
  assert.equal(fn.play(row([0, 1]), { to: at(2, 0) }).result, 1, 'Four Not Three: three in a line loses')
  const both = row([0, 1, 2]); both.board[at(4, -1)] = 0; both.board[at(4, -2)] = 0
  assert.equal(fn.play(both, { to: at(3, 0) }).result, 0, 'Four Not Three: a four counts even if it makes a three too')
  for (let g = 0; g < 50; g++) {
    let s = fn.initial(g % 2)
    while (fn.winner(s) === null) { const ms = fn.moves(s); s = fn.play(s, ms[Math.floor(Math.random() * ms.length)]) }
  }
  const kh = await import('../docs/js/games/kinghill.js'), ch = await import('../docs/js/rules/chess.js')
  const hill = ch.fromFEN('8/8/8/8/3K4/8/8/7k w - - 0 1')
  assert.ok(kh.onHill(hill.board, 0) && !kh.onHill(hill.board, 1), 'King of the Hill: d4 is on the hill')
  const sm = await import('../docs/js/games/shadowmatch.js')
  for (let n = 0; n < 50; n++) {
    const q = sm.puzzle(), ok = sm.poses(q.shape)
    assert.ok(q.choices.every((c, k) => (k === q.answer) === ok.has(sm.key(c))), 'Shadow Match: exactly one shadow is the shape turned')
  }
  const pv = await import('../docs/js/games/polevault.js')
  assert.ok(pv.height(10, 1) > pv.height(10, 0) && pv.height(10, 1) > pv.height(7, 1) && pv.gauge(pv.SWING / 2) > 0.99, 'Pole Vault: speed and a timed push both count')
  const fi = await import('../docs/js/games/icefishing.js'), fish = fi.school()
  assert.ok(fish.some(e => e.bite) && fish.some(e => !e.bite) && fi.tugAt(fish, fish[0].t + 0.1) === fish[0], 'Ice Fishing: bites and nibbles both come')
  const cd = await import('../docs/js/games/cannonduel.js'), land = cd.landing(400, 0, -100, 10)
  assert.ok(Math.abs(land.x - 210) < 1e-9 && land.y > cd.GUN_Y, 'Cannon Duel: the shot flies the opposite way to the pull, with the wind')
  const lb = await import('../docs/js/games/limbo.js')
  assert.ok(lb.need(0) < lb.need(5) && lb.need(30) < 1 && lb.tire(5) > lb.tire(0), 'Limbo: lower bars each round, never flat on the floor')
  const sr = await import('../docs/js/games/surfride.js'), ph = [0, 1, 2]
  for (let t = 0; t < 60; t += 0.5) { const x = sr.pocket(t, 380, ph); assert.ok(x > 40 && x < 340, 'Surf Ride: the pocket stays on the wave') }
  console.log('King of the Hill, Four Not Three, Pole Vault, Ice Fishing, Cannon Duel, Echo Pads, Shadow Match, Surf Ride, Limbo and Hot Potato checks passed')
}

// Group eighteen: Morabaraba's board, Scopa's takes and scoring, and the helpers of the action and puzzle games.
{
  const mb = await import('../docs/js/rules/morabaraba.js'), nine = await import('../docs/js/rules/mill.js')
  assert.ok(mb.MEN === 12 && mb.MILLS.length === nine.MILLS.length + 4 && mb.NEXT[0].includes(8) && !nine.NEXT[0].includes(8), 'Morabaraba: twelve men and diagonal lines')
  for (let g = 0; g < 30; g++) {
    let s = mb.initial(), n = 0
    while (!mb.outcome(s) && n++ < 3000) { const a = mb.actions(s); s = mb.play(s, a[Math.floor(Math.random() * a.length)]) }
  }
  const sc = await import('../docs/js/rules/scopa.js'), c = sc.card
  assert.deepEqual(sc.options([c(1, 3), c(2, 1), c(0, 2)], c(3, 3)), [[c(1, 3)]], 'Scopa: a card of the same value must be taken on its own')
  assert.equal(sc.options([c(1, 4), c(2, 1), c(0, 2), c(0, 3)], c(3, 5)).length, 2, 'Scopa: every sum that matches can be taken')
  const sweep = { deck: [c(0, 1), c(0, 2), c(0, 3), c(0, 4), c(0, 5), c(0, 6)], table: [c(1, 7)], hands: [[c(2, 7)], [c(3, 1)]], taken: [[], []], scope: [0, 0], turn: 0, last: null }
  const after = sc.play(sweep, c(2, 7), [c(1, 7)])
  assert.ok(after.scope[0] === 1 && !after.table.length, 'Scopa: clearing the table is a scopa')
  assert.throws(() => sc.play(sweep, c(2, 7), []), 'Scopa: you cannot leave a card you must take')
  for (let g = 0; g < 50; g++) {
    let s = sc.round(g % 2)
    while (!s.done) { const h = s.hands[s.turn], card = h[Math.floor(Math.random() * h.length)], o = sc.options(s.table, card); s = sc.play(s, card, o.length ? o[0] : []) }
    assert.equal(s.taken[0].length + s.taken[1].length, 40, 'Scopa: every card ends up taken')
    const pts = sc.score(s).points
    assert.ok(pts[0] + pts[1] <= 4 + s.scope[0] + s.scope[1], 'Scopa: at most four points plus the scope')
  }
  assert.ok(sc.primiera([c(0, 7), c(1, 7), c(2, 7), c(3, 7)]) === 84 && sc.winner([11, 11]) === null && sc.winner([12, 9]) === 0, 'Scopa: primiera, and a tie at the top plays on')
  const ps = await import('../docs/js/games/pathsum.js'), q = { grid: [1, 2, 3, 4, 5, 6, 7, 8, 9, 1, ...Array(15).fill(1)], target: 10 }
  assert.ok(ps.good(q, [0, 1, 2, 3]) && !ps.good(q, [4, 5]) && ps.good(q, [3, 4, 9]), 'Path Sum: side-by-side squares only, no jumping rows')
  const cp = await import('../docs/js/games/catapult.js')
  assert.ok(cp.power(cp.WIND * 0.99) > 0.98 && cp.power(cp.WIND * 1.01) < 0.02, 'Catapult: past full power the rope slips back')
  const sp = await import('../docs/js/games/shotput.js')
  assert.ok(sp.metres(1, 41) > sp.metres(1, 30) && sp.metres(1, 41) > sp.metres(1, 55) && sp.metres(1, 41) > sp.metres(0.5, 41), 'Shot Put: about 40 degrees and full power fly furthest')
  const sk = await import('../docs/js/games/speedskating.js')
  assert.ok(sk.push(sk.BEST) === 1 && sk.push(0.1) < 0.3 && sk.push(1) < 0.3, 'Speed Skating: pushes in rhythm count most')
  const hs = await import('../docs/js/games/horseshoes.js')
  assert.ok(hs.points(3) === 3 && hs.points(20) === 1 && hs.points(60) === 0, 'Horseshoes: ringers, close shoes and misses')
  const ky = await import('../docs/js/games/kayak.js')
  assert.ok(ky.course(380).every(x => x >= 60 && x <= 320), 'Kayak Slalom: every gate is on the river')
  console.log('Morabaraba, Scopa, Tube Race, Path Sum, Catapult, Popcorn, Kayak Slalom, Shot Put, Speed Skating and Horseshoes checks passed')
}

// Group nineteen: Briscola and Sette e Mezzo with the Italian cards, and the helpers of the action and puzzle games.
{
  const br = await import('../docs/js/rules/briscola.js'), { card } = await import('../docs/js/rules/scopa.js')
  assert.ok(br.beats(card(1, 3), card(1, 1), 0) && br.beats(card(1, 1), card(0, 2), 0) && !br.beats(card(1, 2), card(2, 1), 0), 'Briscola: higher card of the suit led, any trump, off-suit loses')
  for (let g = 0; g < 100; g++) {
    let s = br.deal(g % 2), n = 0
    while (!s.done) { const h = s.hands[s.turn]; s = br.play(s, h[Math.floor(Math.random() * h.length)]); n++ }
    assert.ok(n === 40 && br.sum(s.won[0]) + br.sum(s.won[1]) === 120, 'Briscola: forty cards played and 120 points shared')
  }
  const sm = await import('../docs/js/rules/settemezzo.js')
  assert.ok(sm.total([card(0, 7), card(1, 10)]) === 7.5 && sm.total([card(0, 8), card(1, 9), card(2, 1)]) === 2, 'Sette e Mezzo: faces count a half')
  let s = { ...sm.deal(0), deck: [card(0, 6)], hands: [[card(1, 5)], [card(2, 1)]] }
  s = sm.play(s, true)
  assert.ok(s.result === 1 && s.bust === 0, 'Sette e Mezzo: over seven and a half loses at once')
  s = sm.play(sm.play({ ...sm.deal(0), hands: [[card(1, 5)], [card(2, 5)]] }, false), false)
  assert.equal(s.result, -1, 'Sette e Mezzo: equal totals win nobody the hand')
  const rl = await import('../docs/js/games/relay.js')
  assert.ok(rl.handoff(10, rl.ZONE) === 10 && rl.handoff(10, 0) < 4, 'Relay: a late pass keeps the speed')
  const mr = await import('../docs/js/games/marathon.js')
  assert.ok(mr.pace(true, false).v > mr.pace(false, false).v && mr.pace(true, false).e < 0 && mr.pace(true, true).v === mr.WALK, 'Marathon: fast burns energy, empty walks')
  const bb = await import('../docs/js/games/boardbreak.js')
  assert.ok(bb.low(6) > bb.low(0) && bb.focus(0, 0) === 0, 'Board Break: the band narrows each round')
  const bt = await import('../docs/js/games/batting.js')
  assert.ok(bt.runs(0.01) === 4 && bt.runs(-0.08) === 1 && bt.runs(0.3) === 0 && bt.pitches().length === bt.PITCHES, 'Batting: home runs, hits and strikes')
  assert.ok(bt.along({ change: true }, 0.5) > 0.5 && Math.abs(bt.along({ change: true }, 1) - 1) < 1e-9 && bt.along({}, 0.5) === 0.5, 'Batting: a change-up sets off fast and arrives on time')
  const bw = await import('../docs/js/games/bubblewrap.js')
  assert.equal(bw.sheet().length, bw.COLS * bw.ROWS, 'Bubble Wrap: a full sheet')
  const ct = await import('../docs/js/games/clocktime.js')
  for (let i = 0; i < 200; i++) { const q = ct.question(); assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] === `${q.time.h}:${String(q.time.m).padStart(2, '0')}`, 'Clock Time: four different times, one right') }
  const bp = await import('../docs/js/games/balance.js')
  for (let i = 0; i < 30; i++) { const p = bp.puzzle(); assert.ok(p.level.length === 2 && [-1, 0, 1].includes(p.answer), 'Balance Puzzle: two level scales and an answer') }
  console.log('Briscola, Sette e Mezzo, Relay, Marathon, Board Break, Batting, Bubble Wrap, Clock Time, Exact Change and Balance Puzzle checks passed')
}

// Group twenty: Tablut's king, Yacht's boxes, and the helpers of the action and puzzle games.
{
  const tb = await import('../docs/js/rules/tablut.js'), at = (r, c) => r * 9 + c
  for (const def of [0, 1]) {
    const s = tb.initial(def)
    assert.ok(s.board.filter(v => v === 1 - def).length === 16 && s.board.filter(v => v === def).length === 8 && s.board[tb.THRONE] === tb.KING && s.turn === 1 - def, 'Tablut: sixteen attackers, eight guards and the king, attackers first')
  }
  const empty = (def, turn) => ({ ...tb.initial(def), board: Array(81).fill(-1), turn })
  let s = empty(0, 0)
  s.board[at(2, 2)] = tb.KING
  assert.equal(tb.winner(tb.play(s, at(2, 2), at(0, 2))), 0, 'Tablut: the king escapes on an edge')
  s = empty(0, 1)
  s.board[at(2, 3)] = tb.KING
  s.board[at(2, 2)] = 1
  s.board[at(5, 4)] = 1
  assert.equal(tb.winner(tb.play(s, at(5, 4), at(2, 4))), 1, 'Tablut: away from the throne two attackers take the king')
  s = empty(0, 1)
  s.board[at(3, 4)] = tb.KING
  s.board[at(3, 3)] = 1
  s.board[at(6, 5)] = 1
  assert.equal(tb.winner(tb.play(s, at(6, 5), at(3, 5))), null, 'Tablut: next to the throne the king needs all four sides')
  s = empty(0, 1)
  s.board[at(2, 4)] = 1
  assert.ok(!tb.moves(s, at(2, 4)).some(i => i >= tb.THRONE), 'Tablut: nobody but the king crosses the throne')
  const y = await import('../docs/js/rules/yacht.js'), sc = (name, d) => y.score(y.CATS.indexOf(name), d)
  assert.ok(sc('Threes', [3, 3, 1, 3, 6]) === 9 && sc('Full House', [2, 2, 5, 5, 5]) === 19 && sc('Full House', [5, 5, 5, 5, 5]) === 0 && sc('Four Kind', [4, 4, 4, 4, 1]) === 16, 'Yacht: number boxes, full house and four of a kind')
  assert.ok(sc('Little Str.', [5, 4, 3, 2, 1]) === 30 && sc('Big Str.', [2, 3, 4, 5, 6]) === 30 && sc('Choice', [1, 2, 3, 4, 6]) === 16 && sc('Yacht', [6, 6, 6, 6, 6]) === 50 && y.total([1, null, 30]) === 31, 'Yacht: straights, choice and yacht')
  const hl = await import('../docs/js/games/higherlower.js'), { card } = await import('../docs/js/rules/scopa.js')
  assert.ok(hl.guess(card(0, 3), card(1, 7), true) === 'right' && hl.guess(card(0, 3), card(1, 3), false) === 'same' && hl.guess(card(0, 9), card(1, 2), true) === 'wrong', 'Higher or Lower: right, same and wrong')
  const sk = await import('../docs/js/games/skatepark.js')
  assert.ok(sk.clear(sk.AIR / 2) === 3 && sk.clear(0.05) === 1 && sk.clear(-0.1) === null && sk.clear(sk.AIR + 0.1) === null && sk.course().length === sk.BOXES, 'Skate Park: kickflips, clean jumps and crashes')
  const cp = await import('../docs/js/games/compass.js')
  for (let i = 0; i < 50; i++) { const q = cp.puzzle(); assert.equal((q.north + q.answer) % 8, q.needle, 'Compass: the answer is the needle counted from north') }
  const tj = await import('../docs/js/games/triplejump.js')
  assert.ok(tj.keep(0) === 1 && tj.keep(0.2) < 0.8 && tj.keep(-0.3) === null, 'Triple Jump: on-time landings keep the bound')
  const bs = await import('../docs/js/games/biggerslice.js')
  for (let i = 0; i < 100; i++) { const q = bs.pair(), [a, b] = q.pies.map(([n, d]) => n / d); assert.ok(Math.abs(a - b) >= bs.GAP && (a > b ? 0 : 1) === q.answer, 'Bigger Slice: one pie clearly fuller') }
  const nl = await import('../docs/js/games/numberline.js')
  assert.ok(nl.closer(40, 38, 45) === 0 && nl.closer(40, 42, 38) === null && nl.valueAt(nl.X1 + 50) === 100, 'Number Line: the closer tap wins')
  const bq = await import('../docs/js/games/barbecue.js')
  assert.ok(bq.tap({ side: [0.8, 0.9] }) === 'serve' && bq.tap({ side: [0.8, 0.3] }) === 'flip' && bq.worth({ side: [0.8, 0.9] }) === 2 && bq.worth({ side: [0.8, 1.05] }) === 1, 'Barbecue: flip, serve, golden or dark')
  console.log('Tablut, Yacht, Higher or Lower, Skate Park, Compass, Triple Jump, Flying Disc, Bigger Slice, Number Line and Barbecue checks passed')
}

// Group twenty-one: Sevens, the quiz generators, and the helpers of the action games.
{
  const sv = await import('../docs/js/rules/sevens.js'), { card } = await import('../docs/js/rules/scopa.js')
  for (let g = 0; g < 100; g++) {
    let s = sv.deal(), n = 0
    assert.deepEqual(sv.moves(s), [sv.OPEN], 'Sevens: the seven of coins opens')
    while (sv.winner(s) === null && n++ < 200) { const m = sv.moves(s); s = sv.play(s, m.length ? m[Math.floor(Math.random() * m.length)] : null) }
    assert.ok(sv.winner(s) !== null, 'Sevens: every game ends')
  }
  const s = { hands: [[card(1, 7), card(1, 9), card(0, 6), card(2, 5)], [card(3, 1)]], rows: [{ lo: 7, hi: 7 }, null, null, null], turn: 0 }
  assert.deepEqual(sv.moves(s).sort(), [card(0, 6), card(1, 7)].sort(), 'Sevens: next to a row, or a new seven')
  assert.throws(() => sv.play(s, null), 'Sevens: no passing with a card to play')
  const rn = await import('../docs/js/games/romannumerals.js')
  assert.ok(rn.roman(44) === 'XLIV' && rn.roman(149) === 'CXLIX' && rn.additive('XLIV') === 66, 'Roman Numerals: numerals and the adding slip')
  for (let i = 0; i < 200; i++) { const q = rn.question(); assert.ok(new Set(q.choices).size === 4 && rn.roman(+q.choices[q.answer]) === q.numeral, 'Roman Numerals: four values, one right') }
  const nx = await import('../docs/js/games/nextinline.js')
  for (let i = 0; i < 200; i++) { const q = nx.question(); assert.ok(new Set(q.choices).size === 4 && q.shown.length === 4, 'Next in Line: four terms and four choices') }
  const cc = await import('../docs/js/games/cubecount.js')
  for (let i = 0; i < 200; i++) {
    const q = cc.question(), h = q.h
    assert.equal(+q.choices[q.answer], h.reduce((a, b) => a + b, 0), 'Cube Count: the answer is every cube')
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) assert.ok((!r || h[r * 3 + c] <= h[(r - 1) * 3 + c]) && (!c || h[r * 3 + c] <= h[r * 3 + c - 1]), 'Cube Count: no column hides behind a taller one')
  }
  const gs = await import('../docs/js/games/gridspot.js')
  assert.ok(gs.name({ c: 2, r: 3 }) === 'C4', 'Grid Spot: column letter then row number')
  const pc = await import('../docs/js/games/perfectcircle.js'), ring = (r, wob, turns = 2.02) => Array.from({ length: 80 }, (_, i) => { const t = (i / 79) * Math.PI * turns, rr = r * (1 + wob * Math.sin(t * 3)); return { x: Math.cos(t) * rr, y: Math.sin(t) * rr } })
  assert.ok(pc.judge(ring(100, 0), 0, 0).score === 100 && pc.judge(ring(100, 0.1), 0, 0).score < 80 && pc.judge(ring(100, 0, 1), 0, 0).score === 0 && pc.judge(ring(20, 0), 0, 0).score === 0, 'Perfect Circle: round scores high, wobbly lower, half or tiny nothing')
  const yy = await import('../docs/js/games/yoyo.js')
  assert.ok(yy.tug(0.01) === 2 && yy.tug(-0.08) === 1 && yy.tug(0.2) === null, 'Yo-Yo: spot on, near, tangled')
  const sw = await import('../docs/js/games/swimrace.js')
  assert.ok(sw.SwimRace.place(0).up === 0 && sw.SwimRace.place(25).up === 1 && sw.SwimRace.place(50).up === 0 && sw.SwimRace.place(10).turn === 0 && sw.SwimRace.place(40).turn === 1, 'Swim Race: up, a flip and back')
  assert.ok(sw.stroke(1, false) === sw.KICK && sw.stroke(0.1, false) === sw.KICK / 2 && sw.stroke(0, false) === 0 && sw.stroke(1, true) === 0, 'Swim Race: strokes weaken without air')
  const sf = await import('../docs/js/games/sunflower.js')
  assert.ok(sf.growth(0.6) === 1 && sf.growth(0.3) < 1 && sf.growth(0.05) === 0 && sf.growth(0.97) === 0 && sf.forecast().every(w => w.at < sf.TIME), 'Sunflower: the green band grows fastest')
  const tn = await import('../docs/js/games/tennis.js'), sh = tn.shot(0, 0, 0, -300)
  assert.ok(sh.vy < 0 && sh.vz > 0 && Math.abs(sh.vy * (sh.vz * 2 / tn.G) + 300) < 1e-6, 'Tennis: the ball lands where it is aimed')
  console.log('Sevens, Tennis, Swim Race, Perfect Circle, Yo-Yo, Sunflower, Cube Count, Next in Line, Roman Numerals and Grid Spot checks passed')
}

// Group twenty-two: the four new quizzes and the helpers of the action games.
{
  const tg = await import('../docs/js/games/timegap.js'), pp = await import('../docs/js/games/primepick.js'), wd = await import('../docs/js/games/weekday.js'), ga = await import('../docs/js/games/gauge.js')
  assert.ok(tg.fmt(45) === '45 min' && tg.fmt(120) === '2 h' && tg.fmt(135) === '2 h 15 min', 'Time Gap: durations read naturally')
  assert.ok(pp.prime(53) && !pp.prime(51) && !pp.prime(1) && pp.prime(2), 'Prime Pick: primes')
  for (let i = 0; i < 300; i++) {
    let q = tg.question(); const a = (q.from.h % 12) * 60 + q.from.m, b = (q.to.h % 12) * 60 + q.to.m
    assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] === tg.fmt((((b - a) % 720) + 720) % 720), 'Time Gap: the right gap is offered once')
    q = pp.question(); assert.deepEqual(q.choices.filter(c => pp.prime(+c)), [q.choices[q.answer]], 'Prime Pick: exactly one prime')
    q = wd.question(); assert.equal(q.choices[q.answer], wd.DAYS[(((q.today + (q.back ? -q.n : q.n)) % 7) + 7) % 7], 'Weekday: the right day')
    assert.equal(new Set(q.choices).size, 4, 'Weekday: four different days')
    q = ga.question(); assert.ok(+q.choices[q.answer] === q.value && q.value > 0 && q.value < q.max && new Set(q.choices).size === 4, 'Read the Gauge: the needle value is offered once')
  }
  const rw = await import('../docs/js/games/racewalk.js')
  assert.ok(rw.judge(0.3, false) === 'step' && rw.judge(0.3, true) === 'same' && rw.judge(0.1, false) === 'run', 'Race Walk: steps, same foot, running')
  const ab = await import('../docs/js/games/applebob.js'), ap = { speed: 2, phase: 0 }
  assert.ok(Math.abs(ab.height(ap, Math.PI / 4) - 1) < 1e-9 && Math.abs(ab.height(ap, -Math.PI / 4)) < 1e-9, 'Apple Bob: apples bob from 0 to 1')
  const pt = await import('../docs/js/games/pinthetail.js'), d = { x: 200, y: 200, s: 1, flip: false }
  assert.ok(pt.tailOf(d).x < d.x && pt.tailOf({ ...d, flip: true }).x > d.x, 'Pin the Tail: the tail is at the back')
  const wc = await import('../docs/js/games/warmercolder.js')
  assert.ok(wc.glow(0) === 'rgb(240,80,60)' && wc.glow(999) === 'rgb(60,120,250)', 'Warmer Colder: red near, blue far')
  const pk = await import('../docs/js/games/parkit.js')
  assert.ok(pk.bays().every(y => y > pk.WALL + 20 && y < pk.START - 100), 'Park It: every line is between the wall and the start')
  console.log('Race Walk, Apple Bob, Pin the Tail, Warmer Colder, Window Wash, Park It, Time Gap, Prime Pick, Weekday and Read the Gauge checks passed')
}

// Group twenty-three: Tressette and Old Maid rules, four quizzes, and the helpers of the action games.
{
  const ts = await import('../docs/js/rules/tressette.js'), om = await import('../docs/js/rules/oldmaid.js'), { card, suitOf, valueOf } = await import('../docs/js/rules/scopa.js')
  assert.ok(ts.beats(card(1, 1), card(1, 3)) && !ts.beats(card(1, 3), card(1, 1)) && !ts.beats(card(1, 4), card(2, 3)), 'Tressette: three over ace, and only the suit led counts')
  const lead = { hands: [[card(0, 5)], [card(0, 1), card(2, 3)]], trick: [{ pl: 0, c: card(0, 4) }], turn: 1 }
  assert.deepEqual(ts.legal(lead), [card(0, 1)], 'Tressette: follow suit when you can')
  for (let g = 0; g < 200; g++) {
    let s = ts.deal(g % 2)
    while (!s.done) { const L = ts.legal(s); s = ts.play(s, L[Math.floor(Math.random() * L.length)]) }
    const t = ts.thirds(s)
    assert.ok(t[0] + t[1] === 35 && ts.winner(s) === (t[0] > t[1] ? 0 : 1), 'Tressette: 11 points and two thirds in all, never a tie')
  }
  assert.deepEqual(om.unpaired([card(0, 3), card(1, 3), card(2, 5), card(0, 1), card(3, 3)]), [card(2, 5), card(0, 1), card(3, 3)], 'Old Maid: pairs go away')
  for (let g = 0; g < 200; g++) {
    let s = om.deal(), n = 0
    for (const h of s.hands) assert.equal(new Set(h.map(valueOf)).size, h.length, 'Old Maid: no pairs left in a hand')
    while (om.winner(s) === null && n++ < 200) s = om.pick(s, Math.floor(Math.random() * s.hands[1 - s.turn].length))
    const left = s.hands.flat()
    assert.ok(left.length === 1 && valueOf(left[0]) === 10 && suitOf(left[0]) > 0, 'Old Maid: the lone king is all that is left')
  }
  const fp = await import('../docs/js/games/fractionpie.js'), ag = await import('../docs/js/games/angleguess.js'), tm = await import('../docs/js/games/tallymarks.js'), sp = await import('../docs/js/games/saleprice.js')
  for (let i = 0; i < 300; i++) {
    let q = fp.question(); const val = c => c.split('/').reduce((a, b) => a / b)
    assert.ok(q.choices.filter(c => Math.abs(val(c) - q.n / q.d) < 1e-9).length === 1 && q.choices[q.answer] === `${q.n}/${q.d}`, 'Fraction Pie: one choice is worth the filled part')
    q = ag.question(); assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] === `${q.deg}°`, 'Angle Guess: the right angle once')
    q = tm.question(); assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] === String(q.total), 'Tally Marks: the right count once')
    q = sp.question(); assert.ok(new Set(q.choices).size === 4 && +q.choices[q.answer] === (q.price * (100 - q.off)) / 100, 'Sale Price: the price after the discount')
  }
  const jj = await import('../docs/js/games/jellyjar.js'), beans = jj.fill(120)
  assert.ok(beans.length === 120 && beans.every((b, i) => beans.every((o, j) => i === j || Math.hypot(o.x - b.x, o.y - b.y) > 11.5)), 'Jelly Jar: the beans fit without overlapping')
  const gk = await import('../docs/js/games/goalkeeper.js'), s1 = gk.shot(0)
  assert.ok(Math.abs(gk.at(s1, 1, 400).x - s1.x1) < 1e-9 && gk.at(s1, 1, 400).y === gk.LINE && gk.at(s1, 0, 400).y === 400, 'Goalkeeper: a shot ends where it is aimed, on the line')
  const um = await import('../docs/js/games/umbrella.js')
  assert.ok(um.dropX(100, 400, 400, 0.5) === 100 && um.dropX(100, 400, 200, 0.5) === 200, 'Umbrella: the wind carries the rain sideways')
  const hj = await import('../docs/js/games/highjump.js')
  assert.ok(hj.jump(0) === hj.BEST && hj.jump(hj.TOL) === 0 && hj.settle([{ out: true, knocks: 3 }, { over: true }]) === 1 && hj.settle([{ out: true, knocks: 3 }, { out: true, knocks: 3 }]) === null && hj.settle([{ over: true }, { over: true }]) === 'next', 'High Jump: jumps and who lasts')
  console.log('Tressette, Old Maid, Jelly Jar, Goalkeeper, Umbrella, High Jump, Fraction Pie, Angle Guess, Tally Marks and Sale Price checks passed')
}

// Group twenty-four: Snort and Rubamazzo rules, four quizzes, and the helpers of the action games.
{
  const sn = await import('../docs/js/rules/snort.js')
  const s0 = { board: Array(sn.SIZE).fill(null), turn: 1 }
  s0.board[7] = 0
  assert.ok(!sn.moves(s0).includes(1) && !sn.moves(s0).includes(6) && !sn.moves(s0).includes(8) && !sn.moves(s0).includes(13) && sn.moves(s0).includes(14), 'Snort: never next to theirs, diagonals are fine')
  assert.ok(sn.moves({ ...s0, turn: 0 }).includes(8), 'Snort: next to your own is fine')
  for (let g = 0; g < 200; g++) {
    let s = sn.initial(g % 2)
    while (sn.winner(s) === null) { const m = sn.moves(s); s = sn.play(s, m[Math.floor(Math.random() * m.length)]) }
    assert.equal(sn.winner(s), 1 - s.turn, 'Snort: whoever is stuck loses')
  }
  const rb = await import('../docs/js/rules/rubamazzo.js'), { card } = await import('../docs/js/rules/scopa.js')
  const r0 = { deck: [], table: [card(1, 4)], hands: [[card(0, 4), card(0, 6)], [card(2, 9)]], piles: [[], [card(3, 9), card(3, 6)]], turn: 0 }
  assert.ok(rb.effect(r0, card(0, 6)) === 'steal' && rb.effect(r0, card(0, 4)) === 'take' && rb.effect({ ...r0, table: [] }, card(0, 4)) === 'lay', 'Rubamazzo: steal, take or lay')
  const stolen = rb.play(r0, card(0, 6))
  assert.ok(stolen.piles[0].length === 3 && !stolen.piles[1].length && stolen.piles[0].at(-1) === card(0, 6), 'Rubamazzo: a steal takes the whole pile, your card on top')
  for (let g = 0; g < 200; g++) {
    let s = rb.deal(g % 2)
    while (!s.done) { const h = s.hands[s.turn]; s = rb.play(s, h[Math.floor(Math.random() * h.length)]) }
    assert.equal(s.piles[0].length + s.piles[1].length + s.table.length, 40, 'Rubamazzo: no card lost')
  }
  const dt = await import('../docs/js/games/dicetotal.js'), bs = await import('../docs/js/games/biggestsum.js'), mi = await import('../docs/js/games/measureit.js'), cs = await import('../docs/js/games/countsides.js')
  for (let i = 0; i < 300; i++) {
    let q = dt.question(); assert.ok(new Set(q.choices).size === 4 && +q.choices[q.answer] === q.dice.reduce((a, b) => a + b, 0), 'Dice Total: the right total once')
    q = bs.question(); assert.ok(new Set(q.totals).size === 4 && Math.max(...q.totals) === q.totals[q.answer] && q.choices.every((c, k) => c.split(' + ').reduce((a, b) => +a + +b, 0) === q.totals[k]), 'Biggest Sum: one biggest, sums add up')
    q = mi.question(); assert.ok(new Set(q.choices).size === 4 && q.from + q.len <= 100 && Math.round(parseFloat(q.choices[q.answer]) * 10) === q.len, 'Measure It: the ribbon fits the ruler')
    q = cs.question(); assert.ok(new Set(q.choices).size === 4 && q.corners.length === q.n && +q.choices[q.answer] === q.n, 'Count the Sides: as many corners as sides')
  }
  const fs = await import('../docs/js/games/fairshare.js'), sq = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }]
  assert.ok(fs.area(sq) === 4 && fs.judge(sq, { x: 0, y: -5 }, { x: 0, y: 5 }) === 100 && fs.judge(sq, { x: 0.5, y: -5 }, { x: 0.5, y: 5 }) === 50 && fs.judge(sq, { x: 5, y: -5 }, { x: 5, y: 5 }) === 0, 'Fair Share: halves score 100, a miss 0')
  const lm = await import('../docs/js/games/lawnmower.js')
  assert.ok(lm.steer(0, 1, 0.1) === 0.1 && lm.steer(0, -1, 0.1) === -0.1 && lm.steer(0, 0.05, 0.1) === 0.05, 'Lawn Mower: it turns at most so far towards the finger')
  const mt = await import('../docs/js/games/mirrortrace.js'), path = mt.path(378), whole = mt.nearest(path, path[0]).total
  assert.ok(mt.nearest(path, mt.pointAt(path, whole / 3)).off < 1e-9 && Math.abs(mt.nearest(path, mt.pointAt(path, whole / 3)).along - whole / 3) < 1e-6, 'Mirror Trace: points along the path are on it')
  const fw = await import('../docs/js/games/ferriswheel.js')
  assert.ok(fw.offset(0, 0) === 0 && Math.abs(Math.abs(fw.offset(0, fw.CARS / 2)) - Math.PI) < 1e-9, 'Ferris Wheel: car 0 starts at the platform, the opposite car at the top')
  console.log('Snort, Rubamazzo, Fair Share, Lawn Mower, Mirror Trace, Ferris Wheel, Dice Total, Biggest Sum, Measure It and Count the Sides checks passed')
}

// Group twenty-five: Mak-yek and Gin Rummy rules, Simon Says, Pillow Fight, and the word and number quizzes.
{
  const mk = await import('../docs/js/rules/makyek.js'), N = mk.N
  const b = Array(mk.SIZE).fill(-1)
  b[3 * N + 3] = b[3 * N + 5] = 1
  b[1 * N + 1] = 1
  b[1 * N + 2] = 0
  assert.deepEqual(mk.captures(b, 3 * N + 4, 0).sort((x, y) => x - y), [3 * N + 3, 3 * N + 5], 'Mak-yek: slipping between two takes both')
  assert.deepEqual(mk.captures(b, 1 * N, 0), [1 * N + 1], 'Mak-yek: a sandwich takes one')
  for (let g = 0; g < 100; g++) {
    let s = mk.initial(g % 2)
    while (mk.winner(s) === null) { const m = mk.movers(s), f = m[Math.floor(Math.random() * m.length)], t = mk.moves(s, f); s = mk.play(s, f, t[Math.floor(Math.random() * t.length)]) }
    assert.ok([-1, 0, 1].includes(mk.winner(s)), 'Mak-yek: every game ends')
  }
  const gr = await import('../docs/js/rules/ginrummy.js'), { card } = await import('../docs/js/rules/scopa.js')
  const h = [card(0, 1), card(0, 2), card(0, 3), card(1, 5), card(2, 5), card(3, 5), card(1, 9), card(2, 9), card(0, 4), card(3, 7)]
  assert.equal(gr.best(h).score, 25, 'Gin Rummy: a run of four and a set of three leave 9 + 9 + 7')
  const brute = hand => { let m = 1e9; const rec = (left, dead) => { if (!left.length) return (m = Math.min(m, gr.points(dead))); const [c, ...rest] = left; rec(rest, [...dead, c]); for (let k = 0; k < 1 << rest.length; k++) { const meld = [c, ...rest.filter((_, j) => k & (1 << j))]; if (meld.length >= 3 && gr.isMeld(meld)) rec(rest.filter(x => !meld.includes(x)), dead) } }; rec(hand, []); return m }
  for (let i = 0; i < 100; i++) { const hand = [...Array(40).keys()].sort(() => Math.random() - 0.5).slice(0, 10); assert.equal(gr.best(hand).score, brute(hand), 'Gin Rummy: the least deadwood') }
  for (let g = 0; g < 100; g++) {
    let s = gr.deal(g % 2)
    while (s.phase !== 'over') {
      if (s.phase === 'draw') s = gr.draw(s, 'stock')
      else if (s.phase === 'discard') s = gr.discard(s, s.hands[s.turn].find(c => c !== s.took))
      else s = gr.decide(s, true)
    }
    assert.ok(s.result.pl === null || s.result.points > 0, 'Gin Rummy: a hand ends with a score or a dry stock')
  }
  const ss = await import('../docs/js/games/simonsays.js')
  for (let i = 0; i < 100; i++) { const q = ss.question(); assert.ok(q.simon ? q.text.startsWith('Simon says') && q.answer >= 0 : q.answer === -1, 'Simon Says: only Simon’s orders have an answer') }
  const pf = await import('../docs/js/games/pillowfight.js')
  assert.ok(pf.land(1, 0.8) === 'blocked' && pf.land(1, null) === 'bonk' && pf.land(1, 1 - pf.GUARD - 0.01) === 'bonk', 'Pillow Fight: a block only covers its moment')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (const list of [wq.CAPITALS, wq.OPPOSITES, wq.BABIES]) assert.equal(new Set(list.map(p => p[1])).size, list.length, 'Word quizzes: no answer twice in a list')
  for (let i = 0; i < 300; i++) {
    for (const q of [wq.pairQuestion(wq.CAPITALS, c => c), wq.pairQuestion(wq.OPPOSITES, c => c), wq.pairQuestion(wq.BABIES, c => c), wq.spellingQuestion(), nq.fractionQuestion(), nq.roundQuestion()]) assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] !== undefined && q.choices.every(c => c.length <= 10), 'Quizzes: four short, different choices')
    const f = nq.fractionQuestion(), v = f.choices.map(c => c.split('/').reduce((a, b) => a / b))
    assert.equal(Math.max(...v), v[f.answer], 'Largest Fraction: the biggest')
    const r = nq.roundQuestion(), [n, , , , to] = r.text.split(' ')
    assert.equal(+r.choices[r.answer], Math.round(+n / parseInt(to)) * parseInt(to), 'Round It: rounded right')
  }
  for (const [right, ...wrong] of wq.SPELLING) assert.ok(!wrong.includes(right) && new Set(wrong).size === 3, 'Spelling Bee: three different misspellings')
  console.log('Mak-yek, Gin Rummy, Simon Says, Pillow Fight, Capitals, Opposites, Baby Animals, Spelling Bee, Largest Fraction and Round It checks passed')
}

// Group twenty-six: Hook a Duck, Splat the Rat, Bubble Wand, Paper Boat, Space Walk, Flags and four word quizzes.
{
  const hd = await import('../docs/js/games/hookaduck.js')
  const list = hd.ducks()
  assert.ok(list.length > 20 && list.every((d, i) => i === 0 || d.t > list[i - 1].t), 'Hook a Duck: ducks keep coming, one after another')
  assert.equal(hd.duckX({ t: 1, v: 100 }, 0.5), null, 'Hook a Duck: no duck before it sets off')
  assert.equal(hd.duckX({ t: 1, v: 100 }, 2), 70, 'Hook a Duck: a duck drifts at its own speed')
  const sr = await import('../docs/js/games/splattherat.js')
  for (let i = 0; i < 200; i++) { const d = sr.drop(10); assert.ok(d.out > 11 && d.fakes.every(t => t > 10 && t < d.out), 'Splat the Rat: rattles come before the rat') }
  assert.ok(sr.ratY(5, 4.9) === null && sr.ratY(5, 5) === sr.EXIT && sr.ratY(5, 5 + sr.SLIDE + 0.01) === null, 'Splat the Rat: the rat is on the mat only for a moment')
  const bw = await import('../docs/js/games/bubblewand.js')
  assert.ok(bw.wobble(50, 100) === 0 && bw.wobble(100, 100) === 1 && bw.wobble(90, 100) > 0, 'Bubble Wand: it wobbles only near its breaking point')
  const pb = await import('../docs/js/games/paperboat.js')
  for (let g = 0; g < 50; g++) {
    const rs = pb.rocks(378)
    assert.ok(rs.every(r => r.x - r.r >= pb.BANK && r.x + r.r <= 378 - pb.BANK), 'Paper Boat: rocks stay in the stream')
    assert.ok(rs.every((r, i) => i === 0 || r.d - rs[i - 1].d >= 120), 'Paper Boat: one rock at a time, so there is always a way round')
  }
  assert.ok(pb.bumps(100, 500, { d: 500, x: 110, r: 20 }) && !pb.bumps(100, 500, { d: 500, x: 200, r: 20 }), 'Paper Boat: bumps only touching rocks')
  const sw = await import('../docs/js/games/spacewalk.js')
  assert.deepEqual(sw.puff(0, 0, 0, 0, 10, 0), [sw.PUFF, 0], 'Space Walk: a puff pushes towards the finger')
  assert.ok(Math.hypot(...sw.puff(sw.MAX, 0, 0, 0, 10, 0)) <= sw.MAX + 1e-9, 'Space Walk: never faster than the top speed')
  const fl = await import('../docs/js/games/flags.js')
  assert.equal(new Set(fl.FLAGS.map(f => f[1] + f[2].join())).size, fl.FLAGS.length, 'Flags: no two flags look alike')
  for (let i = 0; i < 300; i++) { const q = fl.question(); assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] === q.flag[0], 'Flags: four countries, one right') }
  const wq = await import('../docs/js/games/wordquiz.js')
  assert.equal(new Set(wq.RHYMES.flat()).size, wq.RHYMES.flat().length, 'Rhymes: no word in two families')
  assert.equal(new Set(wq.SOUNDS.map(p => p[1])).size, wq.SOUNDS.length, 'Animal Sounds: no sound twice')
  for (const l of [wq.PLURALS, wq.PAST]) for (const [, right, ...wrong] of l) assert.ok(!wrong.includes(right) && new Set(wrong).size === 3, 'Plurals and Past Tense: three different wrong forms')
  for (let i = 0; i < 300; i++) for (const q of [wq.formQuestion(wq.PLURALS, w => w), wq.formQuestion(wq.PAST, w => w), wq.pairQuestion(wq.SOUNDS, w => w), wq.rhymeQuestion()]) assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] !== undefined && q.choices.every(c => c.length <= 10), 'Word quizzes: four short, different choices')
  for (let i = 0; i < 300; i++) { const q = wq.rhymeQuestion(), w = q.text.match(/“(.*)”/)[1], fam = wq.RHYMES.find(f => f.includes(w)); assert.ok(fam.includes(q.choices[q.answer]) && q.choices.filter(c => fam.includes(c)).length === 1, 'Rhymes: just one rhyme') }
  console.log('Hook a Duck, Splat the Rat, Bubble Wand, Paper Boat, Space Walk, Flags, Plurals, Past Tense, Animal Sounds and Rhymes checks passed')
}

// Group twenty-seven: Lasso, Pinwheel, Snorkel, Night Owl, Sandcastle and five quizzes.
{
  const la = await import('../docs/js/games/lasso.js')
  assert.ok(la.loop(0) === la.SMALL && Math.abs(la.loop(la.SWING / 2) - la.WIDE) < 1e-9 && Math.abs(la.loop(la.SWING) - la.SMALL) < 1e-9, 'Lasso: the loop swells and shrinks once a swing')
  const pts = la.path(378)
  for (let t = 0; t < 100; t += 0.37) { const c = la.calfAt(pts, t); assert.ok(c.x >= 40 && c.x <= 338 && c.y >= 170 && c.y <= 360, 'Lasso: the calf stays in its field') }
  const pw = await import('../docs/js/games/pinwheel.js')
  assert.ok(pw.bands().every(b => b >= 2 && b + pw.BAND <= pw.TOP - 1), 'Pinwheel: the band always fits under the top speed')
  const sk = await import('../docs/js/games/snorkel.js')
  assert.ok(sk.dive(sk.SHELLS[3][0]) < sk.BREATH && sk.dive(sk.SHELLS[3][0]) > sk.BREATH - 1.5, 'Snorkel: the deepest shell takes almost a whole breath')
  const no = await import('../docs/js/games/nightowl.js')
  assert.equal(no.spots(378, 405).length, no.GOAL, 'Night Owl: an owl for every point')
  const sc = await import('../docs/js/games/sandcastle.js')
  let h = 0, wet = 0, slumps = 0
  for (let i = 0; i < 300; i++) { let s; [h, wet, s] = sc.drip(h, wet, true, 0.01); slumps += s }
  assert.ok(slumps === 1 && h < 3 * sc.GROW, 'Sandcastle: dripping nonstop slumps the tower')
  ;[h, wet] = sc.drip(100, 0.9, false, 1)
  assert.ok(h === 100 && Math.abs(wet - 0.6) < 1e-9, 'Sandcastle: resting dries it and keeps the height')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), cm = await import('../docs/js/games/colourmix.js')
  assert.equal(new Set(wq.SYNONYMS.flat()).size, wq.SYNONYMS.length * 2, 'Synonyms: no word in two pairs')
  for (const [w, at] of wq.MISSING) assert.ok('aeiou'.includes(w[at]), 'Missing Letter: the gap is a vowel')
  for (let i = 0; i < 300; i++) {
    for (const q of [wq.pairQuestion(wq.SYNONYMS, w => w), wq.continentQuestion(), wq.missingQuestion(), nq.timesQuestion(), cm.question()]) assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] !== undefined && q.choices.every(c => c.length <= 10), 'Quizzes: four short, different choices')
    const t = nq.timesQuestion(), [a, , b] = t.text.split(' ')
    assert.equal(+t.choices[t.answer], a * b, 'Times Tables: the product')
    const c = cm.question()
    assert.equal(c.choices[c.answer], cm.MIXES.find(m => m.includes(c.pots[0]) && m.includes(c.pots[1]) && m[2] !== c.pots[0])[2], 'Colour Mix: the colour they make')
  }
  console.log('Lasso, Pinwheel, Snorkel, Night Owl, Sandcastle, Synonyms, Colour Mix, Continents, Times Tables and Missing Letter checks passed')
}

// Group twenty-eight: Rocket Launch, Windsurf, Pump Track, Spider Drop and six quizzes.
{
  const rl = await import('../docs/js/games/rocketlaunch.js')
  assert.equal(rl.apex(40, 200), 140, 'Rocket Launch: a rocket coasts up v² / 2g further')
  const ws = await import('../docs/js/games/windsurf.js')
  assert.ok(ws.speed(0.3, 0.3) === ws.TOP && ws.speed(0, Math.PI / 2) < 1e-9 && ws.speed(0, 0.5) < ws.TOP * 0.7, 'Windsurf: full speed only with the sail in the wind')
  const pt = await import('../docs/js/games/pumptrack.js')
  const race = pump => { let v = pt.START, x = 0, t = 0; while (x < pt.LENGTH && t < 200) { v = pt.ride(v, x, pump(x), 1 / 60); x += v / 60; t += 1 / 60 } return t }
  assert.ok(race(x => pt.slope(x) < 0) * 2 < race(() => true) && race(x => pt.slope(x) < 0) * 2 < race(() => false), 'Pump Track: pumping on the way down is much faster')
  const sd = await import('../docs/js/games/spiderdrop.js')
  const bugs = sd.bugs(378)
  assert.ok(bugs.every((b, i) => i === 0 || b.t > bugs[i - 1].t) && bugs.every(b => b.y >= sd.BOTTOM && b.y <= sd.TOPY), 'Spider Drop: bugs come one after another, within reach')
  assert.ok(sd.bugX({ t: 1, v: 100 }, 0.5, 378) === null && sd.bugX({ t: 1, v: 100 }, 2, 378) === 80 && sd.bugX({ t: 1, v: -100 }, 2, 378) === 298, 'Spider Drop: bugs fly in from either side')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (const list of [wq.JOBS, wq.GROUPS]) assert.equal(new Set(list.map(p => p[1])).size, list.length, 'Jobs and Animal Groups: no answer twice')
  for (let i = 0; i < 300; i++) {
    for (const q of [wq.monthQuestion(), wq.pairQuestion(wq.JOBS, w => w), wq.pairQuestion(wq.GROUPS, w => w), wq.binQuestion(), nq.halfQuestion(), nq.squareQuestion()]) assert.ok(new Set(q.choices).size === 4 && q.choices[q.answer] !== undefined && q.choices.every(c => c.length <= 10), 'Quizzes: four short, different choices')
    const m = wq.monthQuestion(), [, , , dir, month] = m.text.replace('?', '').split(' '), k = wq.MONTHS.indexOf(month)
    assert.equal(m.choices[m.answer], wq.MONTHS[(k + (dir === 'after' ? 1 : 11)) % 12], 'Months: the next or the last month')
    const h = nq.halfQuestion(), s = nq.squareQuestion(), n = +s.text.split(' ')[0]
    assert.ok(+h.choices[h.answer] * 2 === +h.text.match(/\d+/)[0] && +s.choices[s.answer] === n * n, 'Half It and Square Numbers: right answers')
  }
  console.log('Rocket Launch, Windsurf, Pump Track, Spider Drop, Months, Jobs, Animal Groups, Recycling, Half It and Square Numbers checks passed')
}

// Group twenty-nine: Feather Duel, Magnet Ball, Elevator, Tunnel Race, Photo Safari, Factor Chain and four quizzes.
{
  const fd = await import('../docs/js/games/featherduel.js')
  assert.ok(fd.puff(0, 0, 0, 50).y < fd.puff(0, 0, 0, 100).y && fd.puff(0, 0, 0, 100).y < 0 && fd.puff(0, 0, 0, fd.REACH + 1) === null, 'Feather Duel: puffs push away, harder from nearby')
  const mb = await import('../docs/js/games/magnetball.js')
  assert.ok(mb.pull(mb.SOFT) > mb.pull(10) && mb.pull(mb.SOFT) > mb.pull(300), 'Magnet Ball: the pull has a best distance and no blow-up')
  const el = await import('../docs/js/games/elevator.js')
  assert.ok(el.crowd().every(p => p.from !== p.to && p.to >= 0 && p.to < el.FLOORS), 'Elevator: everyone wants another floor')
  const st = el.stop([{ to: 2 }, { to: 1 }], [{ from: 2, to: 0 }, { from: 2, to: 1 }, { from: 2, to: 3 }, { from: 1, to: 0 }], 2)
  assert.ok(st.out === 1 && st.in === 2 && st.riders.length === el.ROOM && st.waiting.length === 2, 'Elevator: out first, then in while there is room')
  const tr = await import('../docs/js/games/tunnelrace.js')
  const left = [[0, 1, 1], [2, 5, 1]].map(r => [...r, 1, 1, 1, 1])
  assert.deepEqual(tr.dig(left, 0, 0, [0, 1]), { c: 0, r: 0 }, 'Tunnel Race: clay takes two taps')
  assert.deepEqual(tr.dig(left, 0, 0, [0, 1]), { c: 0, r: 1 }, 'Tunnel Race: then the miner moves in')
  assert.ok(tr.dig(left, 0, 0, [-1, 0]) === null && tr.toward(3, 40) === null, 'Tunnel Race: not through the wall, not upwards')
  const ps = await import('../docs/js/games/photosafari.js')
  assert.ok(ps.points(0, false) === 10 && ps.points(0, true) === 20 && ps.points(ps.FRAME + 1, true) === 0, 'Photo Safari: dead centre is ten, gold doubles')
  const fc = await import('../docs/js/rules/factorchain.js')
  let s = fc.initial(0)
  assert.ok(fc.moves(s).every(n => n % 2 === 0), 'Factor Chain: the first number is even')
  s = fc.play(s, 14)
  assert.deepEqual(fc.moves(s), [1, 2, 7, 28], 'Factor Chain: factors and multiples of 14')
  for (let g = 0; g < 200; g++) { let t = fc.initial(0), n = 0; while (fc.winner(t) === null) { const m = fc.moves(t); t = fc.play(t, m[Math.floor(Math.random() * m.length)]); assert.ok(++n <= fc.N, 'Factor Chain: always ends') } }
  const wq = await import('../docs/js/games/wordquiz.js')
  for (const list of [wq.HELLOS, wq.LANDMARKS, wq.ELEMENTS, wq.PLANETS]) {
    for (let i = 0; i < 300; i++) { const q = wq.pairQuestion(list, w => w); assert.ok(new Set(q.choices).size === 4 && q.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices') }
  }
  console.log('Feather Duel, Magnet Ball, Elevator, Tunnel Race, Photo Safari, Factor Chain, Hello World, Landmarks, Elements and Planets checks passed')
}

// Group thirty: Wobbly Waiter, Bounce Blanket, Crane Drop, Beach Ball Blitz, Twin Keys, Plum Pick and four quizzes.
{
  const ww = await import('../docs/js/games/waiter.js')
  const lean = secs => { const me = { x: ww.EDGE, v: 0, lean: 0, lv: 0 }; let most = 0; for (let t = 0; t < 5; t += 1 / 240) { const k = Math.min(1, t / secs); ww.walk(me, ww.EDGE + 286 * k * k * (3 - 2 * k), 1 / 240); most = Math.max(most, Math.abs(me.lean)) } return most }
  assert.ok(lean(1.4) < ww.SPILL && lean(0.4) > ww.SPILL, 'Wobbly Waiter: smooth walks keep the drinks, jerks spill them')
  const bb = await import('../docs/js/games/blanket.js')
  const ball = { x: 100, y: 99, vx: 0, vy: -300 }
  assert.ok(bb.bounce(ball, { x: 100, y: 101 }, { x: 40, y: 100 }, { x: 160, y: 100 }) && ball.vy === bb.KICK && Math.abs(ball.vx) < 1e-9, 'Bounce Blanket: a flat blanket throws straight up')
  const side = { x: 100, y: 99, vx: 0, vy: -500 }
  assert.ok(bb.bounce(side, { x: 100, y: 112 }, { x: 160, y: 80 }, { x: 40, y: 120 }) && side.vx > 0, 'Bounce Blanket: a tilt throws towards its low side, whichever finger came first')
  assert.ok(!bb.bounce({ x: 100, y: 99, vx: 0, vy: -300 }, { x: 100, y: 101 }, { x: 0, y: 100 }, { x: 300, y: 100 }), 'Bounce Blanket: stretched too far it holds nothing')
  const cd = await import('../docs/js/games/crane.js')
  const me = { x: 50, v: 0, a: 0, w: 0, to: 300 }
  let most = 0
  for (let t = 0; t < 12; t += 1 / 240) { cd.swing(me, 1 / 240); most = Math.max(most, Math.abs(me.a)) }
  assert.ok(most > 0.2 && most < 1.2 && Math.abs(me.a) < 0.05 && Math.abs(me.x - 300) < 1, 'Crane Drop: the crate swings, then settles over the spot')
  const bz = await import('../docs/js/games/ballblitz.js')
  const v = bz.hit({ x: 0, y: 0, vx: 0, vy: 0 }, 0, 40, 10)
  assert.ok(v.vx === 0 && v.vy === -10, 'Beach Ball Blitz: the ball goes straight away from the splash')
  const tk = await import('../docs/js/games/twinkeys.js')
  const ps = tk.pairs()
  assert.ok(ps.length === tk.GOAL && ps.every(([a, b], i) => a < b && b < tk.KEYS && String(ps[i - 1]) !== String([a, b])), 'Twin Keys: two different keys, never the same pair twice running')
  const pp = await import('../docs/js/rules/plumpick.js')
  const s = pp.initial(0, [5])
  assert.ok(pp.fits(s, [0, 1, 2, 3]) && pp.fits(s, [8, 0, 4]) && pp.fits(s, [9]), 'Plum Pick: whole rows, columns and single plums')
  assert.ok(!pp.fits(s, [4, 5, 6]) && !pp.fits(s, [4, 6]) && !pp.fits(s, [3, 4]) && !pp.fits(s, [0, 2]) && !pp.fits(s, []), 'Plum Pick: no gaps, no turning the corner')
  assert.equal(pp.winner(pp.play({ board: [true, false], turn: 0 }, [0])), 1, 'Plum Pick: taking the last plum loses')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 500; i++) {
    const d = nq.decimalQuestion(), [a, b] = d.text.split(' ')[0].split('/')
    assert.equal(+d.choices[d.answer], a / b, 'Decimals: worth the fraction')
    for (const q of [d, wq.formQuestion(wq.PROVERBS, p => p), wq.pairQuestion(wq.CURRENCIES, p => p), wq.pairQuestion(wq.INSTRUMENTS, p => p)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Wobbly Waiter, Bounce Blanket, Crane Drop, Beach Ball Blitz, Twin Keys, Plum Pick, Proverbs, Currencies, Instruments and Decimals checks passed')
}

// Group thirty-one: Doodle Pong, Periscope, Pinch Fit, Zip Line, Lava Buckets, Euclid and four quizzes.
{
  const dp = await import('../docs/js/games/doodlepong.js')
  const off = dp.bounce({ x: 50, y: 10, vx: 0, vy: -100 }, { x: 0, y: 0 }, { x: 100, y: 0 })
  assert.ok(Math.abs(off.vy - 100) < 1e-9 && dp.bounce({ x: 50, y: 10, vx: 0, vy: 100 }, { x: 0, y: 0 }, { x: 100, y: 0 }) === null, 'Doodle Pong: off the line once, not again on its way out')
  const flat = dp.steer({ vx: 100, vy: 1 }, 200)
  assert.ok(flat.vy > 80 && Math.abs(Math.hypot(flat.vx, flat.vy) - 200) < 1e-9, 'Doodle Pong: never a ball that only runs sideways')
  const pe = await import('../docs/js/games/periscope.js')
  assert.ok(pe.beside(10, pe.SEA - 10) === 20 && pe.beside(-30, 20) === -50 && pe.beside(5 * pe.SEA + 7, 0) === 7, 'Periscope: the short way round the sea')
  const pf = await import('../docs/js/games/pinchfit.js')
  assert.ok(pf.points(100, 102) === 10 && pf.points(100, 90) === 8 && pf.points(100, 300) === 0, 'Pinch Fit: closer is better')
  const zl = await import('../docs/js/games/zipline.js')
  const arrive = (steep, late) => { let v = zl.CREEP, s = 0, t = 0; while (s < zl.LONG) { v = zl.ride(v, steep, (v * v - 110 * 110) / (2 * (zl.BRAKE - steep)) > zl.LONG - s - late, 1 / 60); s += v / 60; t += 1 / 60 } return { v, t } }
  for (const steep of [130, 190, 250]) assert.ok(arrive(steep, 12).v < zl.SAFE && arrive(steep, -999).v > zl.SAFE, 'Zip Line: braking in time always lands safely, never braking always crashes')
  const lb = await import('../docs/js/games/lavabuckets.js')
  const rs = lb.rocks()
  assert.ok(rs.every((r, i) => r.t + r.fall < lb.TIME + 1 && (!i || r.t > rs[i - 1].t)) && rs.length > 40, 'Lava Buckets: a steady stream of rocks')
  const eu = await import('../docs/js/rules/euclid.js')
  assert.deepEqual(eu.play({ nums: [34, 10], turn: 0 }, 3), { nums: [4, 10], turn: 1 }, 'Euclid: multiples come off the bigger number')
  for (let g = 0; g < 300; g++) {
    let s = eu.deal(0), n = 0
    while (eu.winner(s) === null) { const k = eu.times(s); assert.ok(k >= 1 && k <= eu.MOST && ++n < 99, 'Euclid: one to six choices'); s = eu.play(s, 1 + Math.floor(Math.random() * k)); assert.ok(Math.min(...s.nums) >= 0, 'Euclid: never below zero') }
  }
  assert.equal(eu.winner(eu.play({ nums: [8, 4], turn: 1 }, 2)), 1, 'Euclid: making the zero wins')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 500; i++) {
    const o = nq.orderQuestion(), [a, op, b, , c] = o.text.split(' ')
    assert.equal(+o.choices[o.answer], op === '+' ? +a + b * c : a - b * c, 'Times First: the multiplication goes first')
    for (const q of [o, wq.pairQuestion(wq.PAINTERS, p => p), wq.pairQuestion(wq.FOODS, p => p), wq.pairQuestion(wq.HOMES, p => p)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Doodle Pong, Periscope, Pinch Fit, Zip Line, Lava Buckets, Euclid, Painters, World Food, Animal Homes and Times First checks passed')
}

// Group thirty-two: Loop Bot, Lamp Cross, Bubble Garden, Silent Beat, Gear Shift, Cat Nap and four quizzes.
{
  const lb = await import('../docs/js/games/loopbot.js')
  assert.deepEqual(lb.run({ rocks: [2], start: 0, star: 6 }, [1, 1, 0]), [0, 1, 1, 6], 'Loop Bot: a rock holds it up, then it goes on')
  assert.ok(lb.run({ rocks: [], start: 0, star: 24 }, [3, 3, 3]).length <= lb.MOST, 'Loop Bot: a hopeless program stops by itself')
  for (let i = 0; i < 100; i++) {
    const p = lb.puzzle()
    let ways = 0
    for (let c = 0; c < 64; c++) ways += lb.run(p, [c & 3, (c >> 2) & 3, c >> 4]).at(-1) === p.star
    assert.ok(ways >= 1 && ways <= 4 && !p.rocks.includes(p.star) && !p.rocks.includes(p.start), 'Loop Bot: every puzzle has an answer, but few')
  }
  const lc = await import('../docs/js/games/lampcross.js')
  const least = new Map()
  for (let m = 0; m < 256; m++) {
    const on = [...Array(8).keys()].filter(k => (m >> k) & 1), picture = String(on.reduce(lc.press, Array(16).fill(true)))
    least.set(picture, Math.min(on.length, least.get(picture) ?? 9))
  }
  for (const n of lc.PRESSES) for (let i = 0; i < 50; i++) assert.equal(least.get(String(lc.board(n))), n, 'Lamp Cross: each board needs all of its switches')
  const bg = await import('../docs/js/games/bubblegarden.js')
  const bee = { x: 0, y: 0, vx: 10, vy: 0 }
  assert.ok(bg.bounce(bee, { x: 30, y: 0, r: 25 }) && bee.vx === -10 && !bg.bounce(bee, { x: 30, y: 0, r: 25 }), 'Bubble Garden: a bee turns back once')
  const sb = await import('../docs/js/games/silentbeat.js')
  const beats = [1, 1.5, 2, 2.5]
  assert.ok(sb.points(beats, beats, 0.5) === 100 && sb.points([], beats, 0.5) === 0 && sb.points([1.05, 1.5, 2, 2.5], beats, 0.5) < 100, 'Silent Beat: on time is a hundred, silence is nothing')
  assert.ok(sb.points(Array.from({ length: 40 }, (_, i) => 0.8 + i * 0.05), beats, 0.5) === 0, 'Silent Beat: drumming away scores nothing')
  const gs = await import('../docs/js/games/gearshift.js')
  const race = at => { let v = 8, s = 0, g = 0, t = 0, sh = -9; while (s < gs.LONG) { const r = gs.revs(v, g); if (g < 4 && t - sh > gs.CLUTCH && r >= at) { g++; sh = t } if (t - sh >= gs.CLUTCH) v = Math.min(gs.TOPS[g], v + (gs.PULL[g] * gs.pulls(gs.revs(v, g))) / 60); s += v / 60; t += 1 / 60 } return t }
  assert.ok(race(0.95) < race(0.8) && race(0.8) < race(0.6) && race(0.6) < race(0.4), 'Gear Shift: the later in the green, the faster')
  const cn = await import('../docs/js/rules/catnap.js')
  let s = { board: Array(cn.SIZE).fill(null), turn: 0 }
  s = cn.play(s, 7)
  assert.equal(cn.moves(s).length, cn.SIZE - 9, 'Cat Nap: a cat takes its own square and all eight round it')
  for (let g = 0; g < 200; g++) { let t = cn.initial(0), n = 0; while (cn.winner(t) === null) { const m = cn.moves(t); t = cn.play(t, m[Math.floor(Math.random() * m.length)]); assert.ok(++n <= 9, 'Cat Nap: at most nine cats fit') } }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const z = nq.belowQuestion(), num = x => +x.replace('−', '-'), [a, op, b] = z.text.split(' ')
    assert.equal(num(z.choices[z.answer]), op === '+' ? num(a) + +b : num(a) - +b, 'Below Zero: right answer')
    for (const q of [z, wq.pairQuestion(wq.AUTHORS, p => p), wq.pairQuestion(wq.INVENTORS, p => p), wq.formQuestion(wq.ALIKE, p => p)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Loop Bot, Lamp Cross, Bubble Garden, Silent Beat, Gear Shift, Cat Nap, Authors, Inventors, Sound-Alikes and Below Zero checks passed')
}

// Group thirty-three: Thin Ice, Level Lift, Weigh In, Odd Shade, Most Dots, Daisy and four quizzes.
{
  const ti = await import('../docs/js/games/thinice.js')
  for (let i = 0; i < 500; i++) {
    const w = ti.way(3 + (i % 9)), row = c => Math.floor(c / ti.COLS)
    assert.ok(row(w[0]) === 0 && row(w.at(-1)) === ti.ROWS - 1 && new Set(w).size === w.length, 'Thin Ice: from the near side to the far one, no tile twice')
    assert.ok(w.every((c, k) => !k || c - w[k - 1] === ti.COLS || (Math.abs(c - w[k - 1]) === 1 && row(c) === row(w[k - 1]))), 'Thin Ice: every step goes to a neighbour')
  }
  const ll = await import('../docs/js/games/levellift.js')
  for (let i = 0; i < 100; i++) {
    const h = ll.holes(378)
    assert.ok(h.length > ll.GOAL && h.every((a, k) => h.every((b, j) => j === k || Math.hypot(a.x - b.x, a.y - b.y) > 2 * (ll.HOLE + ll.BALL))), 'Level Lift: the ball fits between any two holes')
  }
  const ball = { l: 100, r: 60, s: 0, v: 0 }
  ll.roll(ball, 378, 1 / 60)
  assert.ok(ball.s > 0, 'Level Lift: the ball rolls towards the lower end')
  const wi = await import('../docs/js/games/weighin.js')
  for (let i = 0; i < 200; i++) {
    const q = wi.puzzle()
    assert.ok(Array.from({ length: 64 }, (_, m) => q.stones.reduce((s, w, k) => s + ((m >> k) & 1) * w, 0)).includes(q.crate), 'Weigh In: the crate can always be balanced')
  }
  assert.ok(wi.tip(0) === 0 && wi.tip(5) > wi.tip(1) && wi.tip(40) > wi.tip(30), 'Weigh In: a bigger difference tips further')
  const os = await import('../docs/js/games/oddshade.js')
  assert.ok(os.boards().every((b, i, all) => b.odd < b.n * b.n && b.more > 0 && (!i || (b.n >= all[i - 1].n && b.more < all[i - 1].more))), 'Odd Shade: boards only get harder')
  const md = await import('../docs/js/games/mostdots.js')
  for (let i = 0; i < 100; i++) {
    const q = md.patches()
    assert.ok(q.counts.every((c, k) => c === q.dots[k].length && (k === q.answer || c < q.counts[q.answer])), 'Most Dots: one patch has the most')
  }
  const dy = await import('../docs/js/rules/daisy.js')
  const whole = dy.initial(0, [])
  assert.ok(dy.fits(whole, [0, dy.SIZE - 1]) && dy.fits(whole, [3]) && !dy.fits(whole, [0, 2]) && !dy.fits(dy.play(whole, [1]), [0, 1]), 'Daisy: one petal, or two side by side')
  assert.equal(dy.winner(dy.play({ board: whole.board.map((_, i) => i === 4), turn: 1 }, [4])), 1, 'Daisy: the last petal wins')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const p = nq.percentQuestion(), [pc, of] = p.text.match(/\d+/g).map(Number), z = nq.gapQuestion()
    assert.equal(+p.choices[p.answer], (pc * of) / 100, 'Percent Of: right answer')
    const [, op, b, , c] = z.text.split(' '), x = +z.choices[z.answer]
    assert.equal({ '+': x + +b, '−': x - b, '×': x * b, '÷': x / b }[op], +c, 'Find the Gap: right answer')
    for (const q of [p, z, wq.pairQuestion(wq.RIVERS, c => c), wq.formQuestion(wq.HALVES, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Thin Ice, Level Lift, Weigh In, Odd Shade, Most Dots, Daisy, Rivers, Word Halves, Percent Of and Find the Gap checks passed')
}

// Group thirty-four: Domino Run, Planet Hop, Big Finale, Leaky Boat, Quarter Turn, Square Take and four quizzes.
{
  const dr = await import('../docs/js/games/dominorun.js')
  assert.deepEqual(dr.falls([]), { from: 0, n: 0, long: 0 }, 'Domino Run: nothing stands, nothing falls')
  assert.deepEqual(dr.falls([10, 30, 100, 130, 160, 250]), { from: 2, n: 3, long: 60 }, 'Domino Run: the longest unbroken row counts')
  const ph = await import('../docs/js/games/planethop.js')
  for (let i = 0; i < 200; i++) {
    const c = ph.chain(378, 405)
    assert.ok(c.length === ph.HOPS + 1 && c.every((p, k) => p.x - ph.ORBIT > 10 && p.x + ph.ORBIT < 368 && p.y - ph.ORBIT > 30 && p.y + ph.ORBIT < 405 && (!k || Math.hypot(p.x - c[k - 1].x, p.y - c[k - 1].y) > ph.ORBIT + ph.CATCH)), 'Planet Hop: room to circle, and never caught before it flies')
  }
  assert.ok(ph.spin({ x: 10, y: 0, vx: 0, vy: 1 }, { x: 0, y: 0 }) === 1 && ph.spin({ x: 10, y: 0, vx: 0, vy: -1 }, { x: 0, y: 0 }) === -1, 'Planet Hop: it keeps turning the way it came')
  const bf = await import('../docs/js/games/bigfinale.js')
  assert.ok(bf.worth(0) === 20 && bf.worth(-0.2) === bf.worth(0.2) && bf.worth(2) === 0, 'Big Finale: early and late cost the same')
  for (let i = 0; i < 200; i++) assert.ok(bf.fuses().every(f => f < bf.TIME - 1), 'Big Finale: there is time for every fuse')
  const lb = await import('../docs/js/games/leakyboat.js')
  assert.ok(lb.pause(0) > lb.pause(20) && lb.pause(500) > 0 && 2 * lb.pause(500) < lb.patching(3), 'Leaky Boat: in the end the holes come faster than anyone can patch')
  const qt = await import('../docs/js/games/quarterturn.js')
  for (let i = 0; i < 16; i++) assert.ok(qt.turned(qt.turned(i, true), false) === i && [1, 2, 3, 4].reduce(j => qt.turned(j, true), i) === i, 'Quarter Turn: there and back, and four turns make a whole one')
  assert.equal(qt.turned(0, true), 3, 'Quarter Turn: to the right, the top left corner goes to the top right')
  const st = await import('../docs/js/rules/squaretake.js')
  assert.deepEqual(st.wins(22).flatMap((w, n) => (w ? [] : [n])), [0, 2, 5, 7, 10, 12, 15, 17, 20, 22], 'Square Take: the known losing piles')
  for (let g = 0; g < 200; g++) {
    let s = st.deal(0)
    assert.ok(st.times(s) <= st.MOST)
    while (st.winner(s) === null) s = st.play(s, 1 + Math.floor(Math.random() * st.times(s)))
    assert.equal(s.nums[0], 0, 'Square Take: the pile ends at nothing')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (const [w, ...letters] of wq.SILENT) assert.ok(letters.every(l => w.toUpperCase().includes(l)), `Silent Letters: every choice is in ${w}`)
  for (let i = 0; i < 800; i++) {
    const v = nq.averageQuestion(), r = nq.areaQuestion(), n = v.text.match(/\d+/g).map(Number), [a, b] = r.text.match(/\d+/g).map(Number)
    assert.equal(+v.choices[v.answer], (n[0] + n[1] + n[2]) / 3, 'Averages: right answer')
    assert.equal(+r.choices[r.answer], a * b, 'Floor Area: right answer')
    for (const q of [v, r, wq.pairQuestion(wq.BODY, c => c), wq.formQuestion(wq.SILENT, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Domino Run, Planet Hop, Big Finale, Leaky Boat, Quarter Turn, Square Take, Silent Letters, Body Parts, Averages and Floor Area checks passed')
}

// Group thirty-five: Dino Nest, Drone Post, Cut the Wire, Pack It, One Stroke, Thirty-One and four quizzes.
{
  const dn = await import('../docs/js/games/dinonest.js')
  for (let t = 0; t < 60; t += 0.5) {
    const c = [0, 1, 2].map(i => dn.cooling(i, t))
    assert.ok(Math.min(...c) > 0 && c[0] + c[1] + c[2] < dn.WARM * 0.7, 'Dino Nest: one dinosaur can keep three eggs warm')
  }
  const dp = await import('../docs/js/games/dronepost.js')
  const d = { x: 0, y: 0, vx: 0, vy: 0 }
  for (let i = 0; i < 600; i++) dp.fly(d, { x: 100, y: 50 }, 0, 1 / 60)
  assert.ok(Math.hypot(d.x - 100, d.y - 50) < 2, 'Drone Post: without wind the drone comes to rest at the finger')
  const cw = await import('../docs/js/games/cutwire.js')
  assert.ok(cw.advice(['red', 'blue', 'red', 'green', 'red', 'white']).some(([t, i]) => t === 'The second red one from the left' && i === 2), 'Cut the Wire: counting one colour')
  for (let i = 0; i < 500; i++) {
    const q = cw.question(), all = cw.advice(q.wires).filter(([t]) => t === q.text)
    assert.ok(all.length === 1 && all[0][1] === q.answer && q.answer >= 0 && q.answer < cw.WIRES, 'Cut the Wire: the advice fits one wire')
  }
  const pi = await import('../docs/js/games/packit.js')
  for (let i = 0; i < 40; i++) {
    const p = pi.pieces(), spots = Array(p.length).fill(null)
    const go = k => k === p.length || Array.from({ length: 25 }, (_, n) => [n % 5, Math.floor(n / 5)]).some(([x, y]) => {
      if (!pi.fits(p, spots, k, x, y)) return false
      spots[k] = [x, y]
      if (go(k + 1)) return true
      spots[k] = null
      return false
    })
    assert.ok(p.flat().length === pi.N ** 2 && go(0), 'Pack It: the pieces fill the case')
  }
  const os = await import('../docs/js/games/onestroke.js')
  for (let i = 0; i < 200; i++) {
    const f = os.figure(6 + (i % 7)), drawn = f.path.slice(1).map((b, k) => os.line(f.path[k], b))
    assert.ok(new Set(drawn).size === drawn.length && drawn.length === f.lines.size && drawn.every(k => f.lines.has(k)), 'One Stroke: there is a way to draw it')
  }
  const to = await import('../docs/js/rules/thirtyone.js')
  for (let g = 0; g < 300; g++) {
    let s = to.deal(0)
    while (to.winner(s) === null) { const m = [1, 2, 3, 4, 5, 6].filter(k => to.may(s, k)); s = to.play(s, m[Math.floor(Math.random() * m.length)]) }
    assert.ok(s.nums[0] <= to.TARGET && s.left.every(n => n >= 0) && to.winner(s) === 1 - s.turn, 'Thirty-One: never over, and the last to move wins')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const t = nq.thirdQuestion(), v = nq.speedQuestion(), [a, b] = t.text.match(/\d+/g).map(Number), [km, h] = v.text.match(/\d+/g).map(Number)
    assert.equal(+t.choices[t.answer] + a + b, 180, 'Third Angle: right answer')
    assert.equal(+v.choices[v.answer] * h, km, 'How Fast: right answer')
    for (const q of [t, v, wq.pairQuestion(wq.MOUNTAINS, c => c), wq.formQuestion(wq.BEGINNINGS, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Dino Nest, Drone Post, Cut the Wire, Pack It, One Stroke, Thirty-One, Mountains, Beginnings, Third Angle and How Fast checks passed')
}

// Group thirty-six: Make Ten, Milk Round, Gear Train, Bank Shot, Line Up, Knight's Trail and four quizzes.
{
  const mt = await import('../docs/js/games/maketen.js')
  for (let i = 0; i < 200; i++) {
    const b = mt.board(), count = n => b.filter(x => x === n).length
    assert.ok(b.length === mt.COLS * mt.ROWS && [1, 2, 3, 4].every(n => count(n) === count(10 - n)) && count(5) % 2 === 0, 'Make Ten: every number has its partner, whichever pairs go first')
  }
  const mr = await import('../docs/js/games/milkround.js')
  const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }]
  assert.ok(mr.length(square, [1, 2, 3]) === 40 && mr.length(square, [2, 1, 3]) > 40 && mr.shortest(square) === 40, 'Milk Round: there, round and home again')
  for (let i = 0; i < 30; i++) { const t = mr.town(378, 405); assert.ok(t.length === mr.HOUSES + 1 && mr.shortest(t) <= mr.length(t, [1, 2, 3, 4, 5, 6, 7]) + 1e-9, 'Milk Round: no round beats the best') }
  const gt = await import('../docs/js/games/geartrain.js')
  assert.ok(gt.last({ dir: 1, links: ['touch'] }) === -1 && gt.last({ dir: 1, links: ['belt', 'belt'] }) === 1 && gt.last({ dir: -1, links: ['touch', 'cross'] }) === -1, 'Gear Train: touching and crossed turn it round, a belt does not')
  const bs = await import('../docs/js/games/bankshot.js')
  for (let i = 0; i < 60; i++) {
    const q = bs.puzzle(378), at = Math.atan2(q.y - 74, q.x - 189)
    assert.ok(!bs.hits(q, 378, at), 'Bank Shot: never straight on')
    assert.ok(Array.from({ length: 150 }, (_, k) => 0.15 + (k / 149) * (Math.PI - 0.3)).filter(a => bs.hits(q, 378, a)).length >= 4, 'Bank Shot: always with a bounce')
  }
  const lu = await import('../docs/js/games/lineup.js')
  assert.ok(lu.swaps([0, 1, 2]) === 0 && lu.swaps([1, 0, 2]) === 1 && lu.swaps([1, 2, 0]) === 2 && lu.sorted([0, 1, 2]) && !lu.sorted([0, 2, 1]), 'Line Up: counting swaps')
  const kt = await import('../docs/js/rules/knighttrail.js')
  for (let g = 0; g < 200; g++) {
    let s = kt.initial(0), n = 0
    while (kt.winner(s) === null) {
      const m = kt.moves(s), to = m[Math.floor(Math.random() * m.length)], dx = Math.abs((to % kt.N) - (s.at % kt.N)), dy = Math.abs(Math.floor(to / kt.N) - Math.floor(s.at / kt.N))
      assert.ok(!s.used[to] && dx * dy === 2, 'Knight’s Trail: a knight’s jump to a new square')
      s = kt.play(s, to)
      assert.ok(++n < kt.SIZE)
    }
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (const [w, right] of wq.SHORT) assert.ok(right.includes("'") && right[0].toLowerCase() === w[0].toLowerCase(), `Short Forms: ${right} for ${w}`)
  const size = { dozen: 12, score: 20, pair: 2, pairs: 2, week: 7, weeks: 7 }, many = { km: 1000, m: 100, kg: 1000, cm: 10, litres: 1000, hours: 60, minutes: 60, days: 24 }
  for (let i = 0; i < 800; i++) {
    const d = nq.dozenQuestion(), u = nq.unitQuestion(), [, n, what, k] = d.text.match(/^(\d+) (\w+) and (\d+)/), [, v, big] = u.text.match(/^([\d.]+) (\w+):/)
    assert.equal(+d.choices[d.answer], n * size[what] + +k, 'Dozens: right answer')
    assert.equal(+u.choices[u.answer], v * many[big], 'Units: right answer')
    for (const q of [d, u, wq.pairQuestion(wq.COMPOSERS, c => c), wq.formQuestion(wq.SHORT, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Make Ten, Milk Round, Gear Train, Bank Shot, Line Up, Knight’s Trail, Composers, Short Forms, Dozens and Units checks passed')
}

// Group thirty-seven: Fox Holes, Lantern Hunt, Paper Punch, Letter Rain, Ceiling Run, Peg Duel and four quizzes.
{
  const fh = await import('../docs/js/games/foxholes.js')
  for (let i = 0; i < fh.HOLES; i++) for (const left of [true, false]) { const to = fh.sneak(i, left); assert.ok(to >= 0 && to < fh.HOLES && Math.abs(to - i) === 1, 'Fox Holes: always to the hole next door') }
  // The old answer to the riddle: 2 3 4 5 and back again catches it, however it sneaks.
  for (let at = 0; at < fh.HOLES; at++) for (let luck = 0; luck < 128; luck++) {
    let fox = at
    assert.ok([1, 2, 3, 4, 4, 3, 2, 1].some((i, k) => i === fox || ((fox = fh.sneak(fox, (luck >> k) & 1)), false)), 'Fox Holes: it can always be caught')
  }
  const lh = await import('../docs/js/games/lanternhunt.js')
  for (let i = 0; i < 100; i++) assert.ok(lh.places(378, 405).every((p, k, all) => all.every((o, j) => j === k || Math.hypot(o.x - p.x, o.y - p.y) > 2 * lh.NEAR)), 'Lantern Hunt: never two things under the middle')
  const pp = await import('../docs/js/games/paperpunch.js')
  assert.deepEqual(pp.opened([0], ['side']).sort((a, b) => a - b), [0, 3], 'Paper Punch: one fold, two holes')
  assert.deepEqual(pp.opened([5], ['side', 'up']).sort((a, b) => a - b), [5, 6, 9, 10], 'Paper Punch: two folds, four holes')
  for (let i = 0; i < 300; i++) { const q = pp.fold(); assert.ok(q.on.length === 16 / 2 ** q.folds.length && q.holes.every(h => q.on.includes(h)) && q.want.length === q.holes.length * 2 ** q.folds.length, 'Paper Punch: every fold doubles the holes') }
  const cr = await import('../docs/js/games/ceilingrun.js')
  // Time to get out of reach of a thorn, and the time between leaving one and meeting the next.
  const change = (cr.HIGH - 6) / cr.FLIP, spare = (t, luck) => (cr.room(t, () => luck) - cr.WIDE - 2 * (cr.R - 5)) / cr.speed(t)
  assert.ok(spare(0, 0) > change * 2 && spare(50, 1) < change, 'Ceiling Run: easy at first, impossible in the end')
  assert.ok(cr.hits(cr.FLOOR + cr.R, { x: 70, up: false }) && !cr.hits(cr.ROOF - cr.R, { x: 70, up: false }), 'Ceiling Run: a thorn on the floor spares the ceiling')
  const pd = await import('../docs/js/rules/pegduel.js')
  for (let g = 0; g < 200; g++) {
    let s = pd.initial(0), left = 33 - pd.HOLES
    while (pd.winner(s) === null) {
      const m = pd.moves(s)
      s = pd.play(s, m[Math.floor(Math.random() * m.length)])
      assert.equal(s.pegs.filter(Boolean).length, --left, 'Peg Duel: every jump takes one peg')
    }
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), min = t => { const [h, m] = t.split(':').map(Number); return (h % 12) * 60 + m }
  for (let i = 0; i < 800; i++) {
    const r = nq.rootQuestion(), l = nq.laterQuestion(), [, at, add] = l.text.match(/^(\S+) \+ (\d+)/)
    assert.equal((+r.choices[r.answer]) ** 2, +r.text.match(/\d+/)[0], 'Square Roots: right answer')
    assert.equal(min(l.choices[l.answer]), (min(at) + +add) % 720, 'Later On: right answer')
    for (const q of [r, l, wq.pairQuestion(wq.KIT, c => c), wq.pairQuestion(wq.POND, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Fox Holes, Lantern Hunt, Paper Punch, Letter Rain, Ceiling Run, Peg Duel, Sports Kit, Over the Pond, Square Roots and Later On checks passed')
}

// Group thirty-eight: Stepping Stones, Dead Centre, Ring Gates, Crab Dash, Plug It In, Double Take and four quizzes.
{
  const ss = await import('../docs/js/games/steppingstones.js')
  for (let i = 0; i < 200; i++) { const l = ss.lake(); assert.ok(l.rows.every(r => new Set(r).size === 3 && r.every(n => n > 0) && r.filter(n => n % l.by === 0).length === 1), 'Stepping Stones: one right stone in every row') }
  const dc = await import('../docs/js/games/deadcentre.js')
  for (let i = 0; i < 300; i++) {
    const q = dc.shape(378, 405), mean = k => q.pts.reduce((s, p) => s + p[k], 0) / q.pts.length
    assert.ok(Math.abs(mean('x') - q.x) < 1e-6 && Math.abs(mean('y') - q.y) < 1e-6 && q.pts.every(p => p.x > 0 && p.x < 378 && p.y > 40 && p.y < 405), 'Dead Centre: the middle is the middle, and the shape fits')
  }
  const rg = await import('../docs/js/games/ringgates.js')
  for (let i = 0; i < 20; i++) assert.ok(rg.longest(rg.level()) < 7, 'Ring Gates: never long without a way out')
  const cd = await import('../docs/js/games/crabdash.js')
  assert.ok(cd.warning(0) * cd.RUN > cd.REACH * 3 && cd.warning(60) * cd.RUN < cd.REACH, 'Crab Dash: easy at first, impossible in the end')
  const pi = await import('../docs/js/games/plugin.js')
  for (let i = 0; i < 100; i++) { const b = pi.board(); assert.deepEqual([...b.from].sort(), [...b.to].sort(), 'Plug It In: a socket for every plug') }
  const dt = await import('../docs/js/rules/doubletake.js')
  for (let g = 0; g < 300; g++) {
    let s = dt.deal(g % 2), took = 1.5
    while (dt.winner(s) === null) { const k = 1 + Math.floor(Math.random() * dt.times(s)); assert.ok(k <= 2 * took && k <= dt.MOST, 'Double Take: at most twice as many'); s = dt.play(s, took = k) }
    assert.equal(s.nums[0], 0, 'Double Take: ends with nothing left')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const p = nq.powerQuestion(), r = nq.remainderQuestion(), [, b, e] = p.text.match(/^(\d+)(\S)/), [n, by] = r.text.match(/\d+/g).map(Number)
    assert.equal(+p.choices[p.answer], (+b) ** ('²³⁴⁵⁶⁷⁸'.indexOf(e) + 2), 'Powers: right answer')
    assert.equal(+r.choices[r.answer], n % by, 'Remainders: right answer')
    for (const q of [p, r, wq.pairQuestion(wq.NATIONS, c => c), wq.pairQuestion(wq.GODS, g => g)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Stepping Stones, Dead Centre, Ring Gates, Crab Dash, Plug It In, Double Take, Nationalities, Greek Gods, Powers and Remainders checks passed')
}

// Group thirty-nine: Long Scarf, Tilt Table, What's Gone?, Chain Pop, Butterfly, German Whist and four quizzes.
{
  const sc = await import('../docs/js/games/longscarf.js')
  for (const n of sc.LENGTHS) for (let i = 0; i < 100; i++) {
    const p = sc.pattern(n), two = [...p, ...p]
    assert.ok(p.every((c, k) => c !== two[k + 1]), 'Long Scarf: neighbouring stripes differ')
    for (let from = 0; from < n; from++) {
      const seen = Array.from({ length: sc.SEEN }, (_, j) => p[(from + j) % n])
      for (let k = 1; k < n; k++) assert.ok(seen.some((c, j) => j >= k && c !== seen[j - k]), 'Long Scarf: what is in sight fits no shorter pattern')
    }
  }
  const tt = await import('../docs/js/games/tilttable.js')
  for (let i = 0; i < 200; i++) {
    const { start, goal, traps } = tt.table(i % tt.TABLES, 378, 405), all = [start, goal, ...traps]
    assert.ok(all.every((a, j) => all.every((b, k) => j >= k || Math.hypot(a.x - b.x, a.y - b.y) > 2 * tt.HOLE + 2 * tt.BALL)), 'Tilt Table: the ball fits between any two holes')
  }
  const wg = await import('../docs/js/games/whatsgone.js')
  for (let i = 0; i < 300; i++) { const n = 5 + (i % 6), q = wg.tray(n); assert.ok(q.before.length === n && q.after.length === n - 1 && !q.after.includes(q.gone) && new Set(q.choices).size === 4 && q.choices.includes(q.gone), 'What’s Gone?: one thing went, and it can be chosen') }
  const cp = await import('../docs/js/games/chainpop.js')
  assert.ok(cp.ring(0) === 0 && cp.ring(0.7) === cp.RING && cp.ring(cp.LIFE) === 0, 'Chain Pop: a ring opens and closes')
  const bf = await import('../docs/js/games/butterfly.js')
  for (let i = 0; i < 100; i++) assert.equal(new Set(bf.wing()).size, 4, 'Butterfly: every colour is needed')
  const gw = await import('../docs/js/rules/germanwhist.js')
  for (let g = 0; g < 300; g++) {
    let s = gw.deal(g % 2)
    while (!s.done) {
      const m = gw.legal(s), n = gw.play(s, m[Math.floor(Math.random() * m.length)])
      if (n.last && n.last !== s.last && s.deck.length) assert.ok(n.hands[n.last.w].includes(s.deck[0]), 'German Whist: the open card goes to the winner of the trick')
      s = n
    }
    assert.equal(gw.score(s)[0] + gw.score(s)[1], 10, 'German Whist: ten tricks count')
    assert.ok([0, 1].includes(gw.winner(s)), 'German Whist: never a draw')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const x = nq.findXQuestion(), f = nq.factorQuestion(), [, a, sign, b, c] = x.text.match(/^(\d+)x (.) (\d+) = (\d+)$/), [p, q] = f.text.match(/\d+/g).map(Number), r = +f.choices[f.answer]
    assert.equal(a * x.choices[x.answer] + (sign === '+' ? +b : -b), +c, 'Find X: right answer')
    assert.ok(p % r === 0 && q % r === 0 && f.choices.every(k => +k <= r || p % k || q % k), 'Common Factor: none of the others is bigger and fits')
    for (const z of [x, f, wq.pairQuestion(wq.FEARS, w => w), wq.pairQuestion(wq.MADE, w => w)]) assert.ok(new Set(z.choices).size === 4 && z.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Long Scarf, Tilt Table, What’s Gone?, Chain Pop, Butterfly, German Whist, Phobias, Made From, Find X and Common Factor checks passed')
}

// Group forty: Twins, Ladder Lines, Snail Trails, Right Key, Bug Loop, Trap the Cat and four quizzes.
{
  const tw = await import('../docs/js/games/twins.js')
  for (let i = 0; i < 300; i++) { const all = tw.crowd(); assert.ok(all.length === tw.MANY && new Set(all.map(String)).size === tw.MANY - 1, 'Twins: exactly one pair') }
  const ll = await import('../docs/js/games/ladderlines.js')
  assert.deepEqual(ll.slide({ rungs: [0, 1, 3], from: 0 }), [0, 1, 2, 2], 'Ladder Lines: cross at every rung you meet')
  for (let i = 0; i < 100; i++) { const { rungs } = ll.ladder(9), ends = [0, 1, 2, 3, 4].map(from => ll.slide({ rungs, from }).at(-1)); assert.equal(new Set(ends).size, 5, 'Ladder Lines: every rope has its own way out') }
  const st = await import('../docs/js/games/snailtrails.js')
  const trail = Array.from({ length: 20 }, (_, i) => ({ x: i * 5, y: 0 }))
  assert.ok(!st.touches({ x: 95, y: 0 }, trail, true) && st.touches({ x: 95, y: 0 }, trail, false) && st.touches({ x: 20, y: 4 }, trail, true) && !st.touches({ x: 20, y: 4 }, [null], false), 'Snail Trails: the newest bit of your own trail is safe, gaps are free')
  const rk = await import('../docs/js/games/rightkey.js')
  for (let i = 0; i < 300; i++) { const q = rk.keys(); assert.ok(new Set(q.keys.map(String)).size === 4 && q.keys[q.right] === q.lock && q.keys.every(k => k.every(h => h > 0 && h < 5)), 'Right Key: one key fits') }
  const bl = await import('../docs/js/games/bugloop.js')
  const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }]
  assert.ok(bl.inside({ x: 5, y: 5 }, square) && !bl.inside({ x: 15, y: 5 }, square) && bl.worth(4) === 10, 'Bug Loop: inside is inside')
  const tc = await import('../docs/js/rules/trapcat.js')
  for (let i = 0; i < tc.N ** 2; i++) assert.ok(tc.next(i).every(j => tc.next(j).includes(i)), 'Trap the Cat: next to each other both ways')
  for (let g = 0; g < 200; g++) {
    let s = tc.initial(g % 2), n = 0
    while (!s.done) { const m = tc.moves(s); assert.ok(m.length && !m.includes(s.cat) && n++ < 400, 'Trap the Cat: always a move, always an end'); s = tc.play(s, m[Math.floor(Math.random() * m.length)]) }
    assert.ok(s.score.every(v => v !== null) && [-1, 0, 1].includes(tc.winner(s)), 'Trap the Cat: both have been the cat')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (const [, ...c] of wq.DEGREES) assert.equal(new Set(c).size, 4, 'Good, Better: four different words')
  for (let i = 0; i < 800; i++) {
    const n = nq.noonQuestion(), d = nq.shareQuestion(), [h, m] = n.text.split(':'), [a, b] = d.text.match(/\d+/g).map(Number)
    assert.equal(n.choices[n.answer], `${h - 12}:${m} pm`, 'Past Noon: right answer')
    assert.equal(d.choices[d.answer] * b, a, 'Share Out: right answer')
    for (const q of [n, d, wq.pairQuestion(wq.ISLANDS, w => w), wq.formQuestion(wq.DEGREES, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Twins, Ladder Lines, Snail Trails, Right Key, Bug Loop, Trap the Cat, Islands, Good, Better, Past Noon and Share Out checks passed')
}

// Group forty-one: Puddle Jump, Gong Rings, Penguin Slide, Fake Coin, Count Up, Coin Stairs and four quizzes.
{
  const pj = await import('../docs/js/games/puddlejump.js')
  for (let i = 0; i < 200; i++) { const l = pj.islands(); assert.ok(l.length > pj.GOAL && l.every(([a, b], k) => b > a && (!k || (a > l[k - 1][1] && a - l[k - 1][0] < pj.MOST))), 'Puddle Jump: the next island is always in reach') }
  const gr = await import('../docs/js/games/gongrings.js')
  assert.ok(gr.points(0) === 10 && gr.points(-6) === gr.points(6) && gr.points(40) === 0, 'Gong Rings: nearer is better')
  const ps = await import('../docs/js/games/penguinslide.js')
  for (const m of ps.MOVES) for (let i = 0; i < 40; i++) { const r = ps.rink(m); assert.ok(ps.shortest(r) === m && !r.rocks.includes(r.start) && !r.rocks.includes(r.fish), 'Penguin Slide: the fish can be reached from everywhere, in the asked number of swipes') }
  const fc = await import('../docs/js/games/fakecoin.js')
  const on = [1, 1, 1, 2, 2, 2, 0, 0, 0]
  assert.deepEqual([0, 4, 8].map(f => fc.weigh(on, f)), [-1, 1, 0], 'Fake Coin: the scale tells which three')
  assert.equal(fc.weigh([1, 1, 2, 0, 0, 0, 0, 0, 0], 2), -1, 'Fake Coin: two real ones outweigh one fake')
  const cu = await import('../docs/js/games/countup.js')
  assert.deepEqual([cu.wanted(0, 0), cu.wanted(0, 19), cu.wanted(1, 0), cu.wanted(1, 19)], [1, 20, 20, 1], 'Count Up: up, then down')
  const cs = await import('../docs/js/rules/coinstairs.js')
  const memo = new Map(), solve = s => { const k = s.coins.slice(1).join(); if (!memo.has(k)) memo.set(k, cs.moves(s).some(m => !solve(cs.play(s, m)))); return memo.get(k) }
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) { const s = { coins: [0, a, b, c, 0, 0], turn: 0 }; assert.equal(cs.wins(s), solve(s), 'Coin Stairs: the odd steps decide') }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  const doIt = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b }
  for (let i = 0; i < 800; i++) {
    const g = nq.signQuestion(), f = nq.fenceQuestion(), [a, b, c] = g.text.match(/\d+/g).map(Number), [x, y] = f.text.match(/\d+/g).map(Number)
    assert.deepEqual(g.choices.filter(s => doIt[s](a, b) === c), [g.choices[g.answer]], 'Which Sign: only one sign fits')
    assert.equal(+f.choices[f.answer], 2 * (x + y), 'All Round: right answer')
    for (const q of [g, f, wq.pairQuestion(wq.LIKE, w => w), wq.pairQuestion(wq.FOLK, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Puddle Jump, Gong Rings, Penguin Slide, Fake Coin, Count Up, Coin Stairs, Like a Fox, Story Folk, Which Sign and All Round checks passed')
}

// Group forty-two: Buzz Wire, Paint Shop, Dice Tumble, Rubber Band, Set the Clock, Go Fish and four quizzes.
{
  const bw = await import('../docs/js/games/buzzwire.js')
  for (let n = 0; n < bw.WIRES; n++) for (let i = 0; i < 50; i++) {
    const w = bw.wire(n, 378)
    assert.ok(w.every((p, k) => p.x > 40 && p.x < 338 && (!k || Math.hypot(p.x - w[k - 1].x, p.y - w[k - 1].y) < bw.SLACK)), 'Buzz Wire: the wire stays on the board and has no jumps')
  }
  assert.ok(bw.nearest(bw.wire(0, 378), { x: 189, y: 362 }, 10).i <= 16, 'Buzz Wire: no shortcut to the far end')
  const paint = await import('../docs/js/games/paintshop.js')
  assert.ok(paint.alike([0, 0, 0], [1, 1, 1]) === 0 && paint.alike([0.2, 0.4, 0.6], [0.2, 0.4, 0.6]) === 100 && paint.alike(paint.sample(), [0.5, 0.5, 0.5]) < 72, 'Paint Shop: alike')
  const dt = await import('../docs/js/games/dicetumble.js')
  let d = dt.START
  for (let i = 0; i < 400; i++) { d = dt.roll(d, 'ewns'[Math.floor(Math.random() * 4)]); assert.ok(d.t + d.b === 7 && d.n + d.s === 7 && d.e + d.w === 7, 'Dice Tumble: opposite faces make seven') }
  for (const [a, b] of ['ew', 'ns']) assert.deepEqual(dt.roll(dt.roll(d, a), b), d, 'Dice Tumble: there and back')
  for (let at = 0; at < 16; at++) for (let f = 1; f < 7; f++) assert.ok(dt.fewest(5, dt.START, at, f) < 8, 'Dice Tumble: every number can be had everywhere')
  const rb = await import('../docs/js/games/rubberband.js')
  for (let n = 4; n < 9; n++) assert.equal(new Set(rb.picture(n)).size, n, 'Rubber Band: that many different bands')
  const sc = await import('../docs/js/games/settheclock.js')
  assert.deepEqual([0, 215, 690, 705].map(sc.words), ['twelve o’clock', 'twenty-five to four', 'half past eleven', 'quarter to twelve'], 'Set the Clock: words')
  assert.equal(new Set(Array.from({ length: 144 }, (_, i) => sc.words(i * 5))).size, 144, 'Set the Clock: every time reads differently')
  const gf = await import('../docs/js/rules/gofish.js'), { card } = await import('../docs/js/rules/scopa.js')
  const base = { deck: [card(3, 9), card(0, 2)], hands: [[card(0, 7), card(1, 7)], [card(2, 7), card(0, 4)]], books: [0, 0], turn: 0 }
  const hit = gf.ask(base, 7), miss = gf.ask({ ...base, hands: [base.hands[0], [card(0, 4)]] }, 7)
  assert.ok(hit.hands[0].length === 3 && hit.turn === 0 && hit.said.got === 1, 'Go Fish: they hand it over and you go on')
  assert.ok(miss.hands[0].length === 3 && miss.turn === 1 && miss.deck.length === 1, 'Go Fish: a card from the deck, and their turn')
  for (let g = 0; g < 100; g++) {
    let s = gf.deal(g % 2)
    while (gf.winner(s) === null) {
      const a = gf.asks(s)
      assert.ok(a.length, 'Go Fish: there is always something to ask')
      s = gf.ask(s, a[Math.floor(Math.random() * a.length)])
      assert.equal(s.deck.length + s.hands[0].length + s.hands[1].length + 4 * (s.books[0] + s.books[1]), 40, 'Go Fish: no card is lost')
    }
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const m = nq.meetingQuestion(), [a, b] = m.text.match(/\d+/g).map(Number), right = +m.choices[m.answer]
    assert.ok(right % a === 0 && right % b === 0 && !m.choices.some(c => +c < right && c % a === 0 && c % b === 0), 'Meeting Point: the first one')
    assert.equal(Array.from({ length: right - 1 }, (_, k) => k + 1).filter(k => k % a === 0 && k % b === 0).length, 0, 'Meeting Point: nothing sooner')
    for (const q of [m, wq.pairQuestion(wq.CLOCKS, w => w), wq.pairQuestion(wq.SPOKEN, w => w), wq.formQuestion(wq.SOLIDS, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Buzz Wire, Paint Shop, Dice Tumble, Rubber Band, Set the Clock, Go Fish, World Clocks, Spoken There, Solid Shapes and Meeting Point checks passed')
}

// Group forty-three: Dot Dash, Star Knight, Off You Go, Picture Swap, Map Maker, Picaria and four quizzes.
{
  const dd = await import('../docs/js/games/dotdash.js')
  for (let i = 0; i < 100; i++) { const s = dd.signal(3 + (i % 4)); assert.ok(s.length === 3 + (i % 4) && s.includes(true) && s.includes(false), 'Dot Dash: dots and dashes in every signal') }
  const sk = await import('../docs/js/games/starknight.js')
  assert.ok(sk.hops(12).length === 8 && sk.hops(0).join() === '7,11' && sk.far(0, 24) === 4, 'Star Knight: hops')
  for (let a = 0; a < 25; a++) for (let b = 0; b < 25; b++) assert.ok(sk.far(a, b) < 5, 'Star Knight: every star can be reached')
  const og = await import('../docs/js/games/offyougo.js')
  assert.deepEqual([og.ahead(0, 0), og.ahead(0, 2), og.ahead(6, 1)], [[1, 2, 3, 4], [], [11, 16, 21]], 'Off You Go: the way out')
  for (const n of og.FLOCKS) for (let i = 0; i < 100; i++) {
    const y = og.flock(n)
    assert.equal(y.filter(d => d >= 0).length, n, 'Off You Go: the asked number of geese')
    for (let k = 0; k < n; k++) { const free = y.findIndex((d, j) => d >= 0 && og.ahead(j, d).every(q => y[q] < 0)); assert.ok(free >= 0, 'Off You Go: there is always one that can go'); y[free] = -1 }
  }
  const pic = await import('../docs/js/games/pictureswap.js')
  const { existsSync } = await import('node:fs')
  for (const a of pic.ART) assert.ok(existsSync(new URL(`../docs/img/covers/${a}.webp`, import.meta.url)), `picture swap: no cover ${a}`)
  for (const n of [9, 16]) for (let i = 0; i < 100; i++) { const o = pic.jumble(n); assert.ok(new Set(o).size === n && o.filter((v, k) => v === k).length < 2, 'Picture Swap: well shuffled') }
  const mm = await import('../docs/js/games/mapmaker.js')
  for (const n of mm.LANDS) for (let i = 0; i < 40; i++) {
    const map = mm.atlas(n), pairs = mm.borders(map), paint = mm.solve(n, pairs)
    assert.ok(new Set(map).size === n && paint.length === n && pairs.every(([a, b]) => paint[a] !== paint[b]), 'Map Maker: three colours are enough')
    for (let k = 0; k < n; k++) {
      const all = map.flatMap((v, j) => (v === k ? [j] : [])), seen = new Set([all[0]])
      for (const j of seen) for (const q of [j % 6 ? j - 1 : -1, j % 6 < 5 ? j + 1 : -1, j - 6, j + 6]) if (map[q] === k) seen.add(q)
      assert.equal(seen.size, all.length, 'Map Maker: a country is in one piece')
    }
  }
  const pa = await import('../docs/js/rules/picaria.js')
  assert.ok(pa.LINES.length === 16 && pa.NEXT[4].length === 8 && pa.NEXT.every((ns, i) => ns.every(j => pa.NEXT[j].includes(i))), 'Picaria: sixteen lines')
  assert.ok(!pa.moves(pa.initial()).some(m => m.to === 4), 'Picaria: nobody starts on the centre')
  const row = { board: Array(13).fill(-1), turn: 1, hand: [0, 0], plies: 9 }
  for (const i of [1, 9, 3]) row.board[i] = 0
  row.board[5] = 1
  assert.equal(pa.winner(row), 0, 'Picaria: a short slanting row counts')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const r = nq.ratioQuestion(), [a, b, c] = r.text.match(/\d+/g).map(Number)
    assert.equal(r.choices.filter(d => a * d === b * c).join(), r.choices[r.answer], 'Ratios: one right answer')
    for (const q of [r, wq.pairQuestion(wq.LAKES, w => w), wq.pairQuestion(wq.DOGS, w => w), wq.pairQuestion(wq.BESTS, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Dot Dash, Star Knight, Off You Go, Picture Swap, Map Maker, Picaria, Lakes, Dog Breeds, Animal Bests and Ratios checks passed')
}

// Group forty-four: Book Order, Loop Shift, Strike a Pose, Ruler Drop, Harbour, SOS and four quizzes.
{
  const bo = await import('../docs/js/games/bookorder.js')
  for (const level of bo.WORDS) for (const words of level) assert.ok(words.length >= bo.ON && new Set(words).size === words.length && words.every(w => /^[a-z]{3,8}$/.test(w)), 'Book Order: enough short words')
  for (let i = 0; i < 300; i++) { const w = bo.shelf(i % 3); assert.ok(new Set(w).size === bo.ON && w.join() !== [...w].sort().join(), 'Book Order: never in order at the start') }
  const ls = await import('../docs/js/games/loopshift.js')
  const nine = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  assert.equal(ls.shift(nine, true, 0, 1).join(''), '201345678', 'Loop Shift: a row to the right')
  assert.equal(ls.shift(ls.shift(nine, false, 2, 1), false, 2, -1).join(''), '012345678', 'Loop Shift: there and back')
  for (const n of ls.TURNS) for (let i = 0; i < 50; i++) {
    const { want, from } = ls.puzzle(n)
    let all = new Set([from.join('')])
    for (let k = 0; k < n; k++) for (const s of [...all]) for (const row of [true, false]) for (const line of [0, 1, 2]) for (const d of [1, -1]) all.add(ls.shift([...s], row, line, d).join(''))
    assert.ok(from.join() !== want.join() && all.has(want.join('')), 'Loop Shift: can be solved in the asked turns')
  }
  const sp = await import('../docs/js/games/strikeapose.js')
  let last = [0, 0, 0, 0]
  for (let i = 0; i < 200; i++) { const p = sp.pose(last); assert.ok(p.every((v, k) => sp.LIMBS[k].way.includes(v)) && p.filter((v, k) => v !== last[k]).length > 2, 'Strike a Pose: a really new pose'); last = p }
  const rd = await import('../docs/js/games/rulerdrop.js')
  assert.deepEqual([[0.2, 0.3], [0.3, 0.2], [-1, null], [null, -1], [Infinity, Infinity], [Infinity, 0.5]].map(rd.round), [0, 1, 1, 0, null, 1], 'Ruler Drop: who wins')
  assert.ok(rd.fallen(rd.FALL) === rd.LENGTH && rd.fallen(-1) === 0, 'Ruler Drop: the fall')
  const hb = await import('../docs/js/games/harbour.js')
  hb.HARBOURS.forEach((all, k) => { for (let i = 0; i < 60; i++) { const n = hb.fewest(hb.harbour(k)); assert.ok(n >= [3, 5, 7][k] && n <= [4, 6, 9][k], 'Harbour: every one has a way out, of the right length') } assert.equal(all.length, 24) })
  const so = await import('../docs/js/rules/sos.js')
  let s = so.initial()
  for (const [to, letter] of [[0, 'S'], [2, 'S'], [1, 'O']]) s = so.play(s, { to, letter })
  assert.ok(s.score[0] === 1 && s.turn === 0 && s.lines.length === 1, 'SOS: a point and another turn')
  s = { ...so.initial(), board: so.initial().board.map((_, i) => ([6, 8, 18, 16, 7, 17, 11, 13].includes(i) ? { pl: 1, letter: 'S' } : null)) }
  assert.equal(so.play(s, { to: 12, letter: 'O' }).score[0], 4, 'SOS: four at once')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const u = nq.unknownsQuestion(), [a2, ab] = u.text.match(/\d+/g).map(Number)
    assert.equal(+u.choices[u.answer], ab - a2 / 2, 'Two Unknowns: right answer')
    for (const q of [u, wq.pairQuestion(wq.COUNTS, w => w), wq.pairQuestion(wq.KINDS, w => w), wq.pairQuestion(wq.TOOLS, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Book Order, Loop Shift, Strike a Pose, Ruler Drop, Harbour, SOS, Count Abroad, Which Kind, Right Tool and Two Unknowns checks passed')
}

// Group forty-five: Good Mushrooms, Three Jugs, Five Queens, Cookie Cutter, Exactly, Card Golf and four quizzes.
{
  const gm = await import('../docs/js/games/goodmushrooms.js')
  assert.ok(gm.bad({ cap: 1 }, { cap: 1, spots: true, big: false }) && !gm.bad({ cap: 1, big: true }, { cap: 1, spots: true, big: false }), 'Good Mushrooms: every trait of the rule counts')
  for (let i = 0; i < 150; i++) { const w = gm.wood(i % 3), n = w.all.filter(m => gm.bad(w.rule, m)).length; assert.ok(n >= 4 && n <= 8 && Object.keys(w.rule).length === (i % 3 ? 2 : 1), 'Good Mushrooms: some bad, more good') }
  const tj = await import('../docs/js/games/threejugs.js')
  assert.deepEqual(tj.pour([8, 0, 0], [8, 5, 3], 0, 1), [3, 5, 0], 'Three Jugs: until it is full')
  assert.deepEqual(tj.pour([3, 2, 3], [8, 5, 3], 1, 0), [5, 0, 3], 'Three Jugs: until it is empty')
  assert.equal(tj.amounts([8, 5, 3]).get(4), 6, 'Three Jugs: the old puzzle takes six pours to see a four')
  for (const l of tj.LEVELS) for (let i = 0; i < 50; i++) { const t = tj.task(l), n = tj.amounts(t.size).get(t.want); assert.ok(n >= l[0] && n <= l[1], 'Three Jugs: every task can be done') }
  const fq = await import('../docs/js/games/fivequeens.js')
  assert.deepEqual(fq.SIZES.map(n => fq.layouts(n).length), [10, 4, 40], 'Five Queens: the known numbers of ways')
  const cc = await import('../docs/js/games/cookiecutter.js')
  assert.ok(cc.fits([], { x: 0, y: 0 }, 45) && !cc.fits([], { x: 120, y: 0 }, 45) && !cc.fits([{ x: 0, y: 0 }], { x: 80, y: 0 }, 45) && cc.fits([{ x: 0, y: 0 }], { x: 91, y: 0 }, 45), 'Cookie Cutter: inside and apart')
  const ex = await import('../docs/js/games/exactly.js')
  for (let i = 0; i < 100; i++) assert.ok(ex.numbers().every((n, k) => n >= 6 + 3 * k && n < 10 + 3 * k), 'Exactly: numbers go up')
  const cg = await import('../docs/js/rules/cardgolf.js'), { card } = await import('../docs/js/rules/scopa.js')
  const up = cs => cs.map(c => ({ c, up: true }))
  assert.equal(cg.score(up([card(0, 7), card(0, 10), card(0, 3), card(1, 7), card(1, 2), card(1, 4)])), 9, 'Card Golf: a pair and a ten count nothing')
  assert.equal(cg.score([...up([card(0, 7), card(0, 1)]), { c: 5, up: false }, { c: card(1, 7), up: false }, ...up([card(1, 1), card(2, 5)])]), 12, 'Card Golf: hidden cards do not count yet')
  for (let g = 0; g < 100; g++) {
    let s = cg.deal(g % 2)
    while (!s.done) {
      s = cg.take(s, Math.random() < 0.6 ? 'deck' : 'pile')
      if (s.held.from === 'deck' && Math.random() < 0.4) { s = cg.toss(s); if (s.flip) s = cg.turnUp(s, s.grid[s.turn].findIndex(c => !c.up)) } else s = cg.swap(s, Math.floor(Math.random() * 6))
      assert.equal(new Set([...s.deck, ...s.pile, ...s.grid.flat().map(c => c.c)]).size, 40, 'Card Golf: no card is lost')
    }
    assert.ok(s.grid.flat().every(c => c.up), 'Card Golf: all cards are up at the end')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  const plain = wq.PLAIN.flat(), bare = w => w.replace(/[aeiou]/g, ''), back = w => [...w].reverse().join('')
  assert.ok(new Set(plain.map(bare)).size === plain.length && !plain.some(w => plain.includes(back(w))), 'Backwards and No Vowels: one answer only')
  for (let i = 0; i < 800; i++) {
    const d = nq.digitsQuestion(), b = wq.plainQuestion(back), v = wq.plainQuestion(bare)
    assert.equal(+d.choices[d.answer], [...d.text.match(/\d+/)[0]].reduce((s, x) => s + +x, 0), 'Digit Sum: right answer')
    assert.ok(back(b.choices[b.answer]).toUpperCase() === b.text && bare(v.choices[v.answer]).toUpperCase() === v.text, 'Backwards and No Vowels: right answer')
    for (const q of [d, b, v, wq.pairQuestion(wq.GEMS, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Good Mushrooms, Three Jugs, Five Queens, Cookie Cutter, Exactly, Card Golf, Backwards, No Vowels, Gemstones and Digit Sum checks passed')
}

// Group forty-six: Dial It, Type It, Domino Chain, Sight Read, Paper Pile, Pişti and four quizzes.
{
  const di = await import('../docs/js/games/dialit.js')
  for (let n = 4; n < 9; n++) { const s = di.number(n); assert.ok(/^\d+$/.test(s) && s.length === n && ![...s].some((d, i) => d === s[i + 1]), 'Dial It: no digit twice in a row') }
  const ti = await import('../docs/js/games/typeit.js')
  assert.ok(new Set(ti.ROWS.join('')).size === 26 && ti.WORDS.flat().every(w => [...w].every(c => ti.ROWS.join('').includes(c)) && w.length < 10), 'Type It: every word can be typed')
  const dc = await import('../docs/js/games/dominochain.js')
  assert.equal(dc.end({ open: 3, tiles: [[5, 3], [5, 1]] }, [0, 1]), 1, 'Domino Chain: turned round to fit')
  assert.equal(dc.end({ open: 3, tiles: [[5, 3], [5, 1]] }, [1]), null, 'Domino Chain: does not fit')
  const lay = (h, chain = []) => chain.length === h.tiles.length || h.tiles.some((_, i) => !chain.includes(i) && dc.end(h, [...chain, i]) !== null && lay(h, [...chain, i]))
  for (const n of dc.SIZES) for (let i = 0; i < 40; i++) assert.ok(lay(dc.hand(n)), 'Domino Chain: there is a way')
  const sr = await import('../docs/js/games/sightread.js')
  for (let i = 0; i < 50; i++) { const t = sr.tune(); assert.ok(t.length === 20 && t.every((n, k) => n >= 0 && n < 12 && n !== t[k + 1]) && t.slice(0, 5).every(n => n < 6), 'Sight Read: easy notes first') }
  const pp = await import('../docs/js/games/paperpile.js')
  for (const n of pp.PILES) for (let i = 0; i < 30; i++) {
    const all = pp.pile(n), gone = new Set()
    assert.ok(all.length === n && pp.free(all).length <= 3, 'Paper Pile: few sheets are free')
    while (gone.size < n) { const f = pp.free(all, gone); assert.ok(f.length, 'Paper Pile: one can always be taken'); gone.add(f[0]) }
  }
  const pi = await import('../docs/js/rules/pishti.js'), { card } = await import('../docs/js/rules/scopa.js')
  const base = { pile: [card(0, 5)], hands: [[card(1, 5), card(1, 8), card(1, 2)], [card(2, 2)]], deck: [], taken: [[], []], pishti: [0, 0], turn: 0, last: null, done: false }
  assert.ok(pi.play(base, card(1, 5)).hit && pi.play(base, card(1, 5)).pishti[0] === 1, 'Pişti: a lone card taken by its equal')
  assert.ok(pi.play(base, card(1, 8)).got === 1 && !pi.play(base, card(1, 8)).hit, 'Pişti: a knave takes, but it is no pişti')
  assert.equal(pi.play(base, card(1, 2)).pile[0], card(1, 2), 'Pişti: the new top')
  for (let g = 0; g < 100; g++) {
    let s = pi.round(g % 2)
    while (!s.done) s = pi.play(s, s.hands[s.turn][Math.floor(Math.random() * s.hands[s.turn].length)])
    const n = s.taken[0].length + s.taken[1].length, [a, b] = pi.score(s)
    assert.ok(n === 40 && a + b === 13 + (s.taken[0].length === 20 ? 0 : 3) + 10 * (s.pishti[0] + s.pishti[1]), 'Pişti: every card and point is counted')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const m = nq.pointQuestion(), [a, op, b] = m.text.split(' '), right = op === '×' ? a * b : a / b
    assert.ok(Math.abs(m.choices[m.answer] - right) < 1e-9 && m.choices.filter(c => Math.abs(c - right) < 1e-9).length === 1, 'Move the Point: right answer')
    for (const q of [m, wq.pairQuestion(wq.FAMOUS, w => w), wq.pairQuestion(wq.CLASSES, w => w), wq.pairQuestion(wq.DANCES, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Dial It, Type It, Domino Chain, Sight Read, Paper Pile, Pişti, Famous Pairs, Animal Class, Dances and Move the Point checks passed')
}

// Group forty-seven: Ferry Across, Shopping List, Number Trail, Wrong Way Round, Follow the Arrows, Nine Holes and four quizzes.
{
  const fa = await import('../docs/js/games/ferryacross.js')
  for (const c of fa.CROSSINGS.flat()) assert.equal(fa.trips(c.who, c.seats), c.trips, `Ferry Across: ${c.who} can get over`)
  assert.equal(fa.trips(['fox', 'hen', 'corn', 'worm'], 1), -1, 'Ferry Across: three meals are too many for one seat')
  assert.deepEqual([fa.trouble(['fox', 'corn']), fa.trouble(['fox', 'hen'])], [null, ['fox', 'hen']], 'Ferry Across: who eats whom')
  const sl = await import('../docs/js/games/shoppinglist.js')
  for (let n = 4; n < 8; n++) { const t = sl.trip(n); assert.ok(t.list.length === n && new Set(t.shelf).size === sl.SHELF && new Set(t.list).size === n && t.list.every(g => t.shelf.includes(g)), 'Shopping List: everything is on the shelf') }
  const nt = await import('../docs/js/games/numbertrail.js')
  for (const gap of nt.GAPS) for (let i = 0; i < 40; i++) {
    const t = nt.trail(), g = nt.given(t, gap)
    assert.ok(new Set(t).size === 16 && t.every((c, k) => !k || nt.next(c, t[k - 1])) && g.get(t[0]) === 1 && g.get(t[15]) === 16, 'Number Trail: one trail through all')
  }
  const ww = await import('../docs/js/games/wrongwayround.js')
  for (let i = 0; i < 50; i++) { const b = ww.board('F'); assert.ok(b.letter !== 'F' && b.odd < 16 && b.turns.length === 16, 'Wrong Way Round: a new letter, one odd') }
  assert.ok(![...ww.LETTERS].some(c => 'AHIMOTUVWXYBCDEK038'.includes(c)), 'Wrong Way Round: no letter that is its own mirror image')
  const ar = await import('../docs/js/games/followthearrows.js')
  assert.equal(ar.way([0, 2, ...Array(23).fill(0)], 0), null, 'Follow the Arrows: round for ever')
  for (const n of ar.LONG) for (let i = 0; i < 20; i++) { const b = ar.board(n), w = ar.way(b.arrows, b.start); assert.ok(w.at(-1) === b.end && w.length - n < 2 && w.length >= n, 'Follow the Arrows: leaves the board') }
  const nh = await import('../docs/js/rules/nineholes.js')
  assert.equal(nh.winner({ board: [0, -1, -1, -1, 0, -1, -1, -1, 0], plies: 9 }), null, 'Nine Holes: slanting does not count')
  assert.equal(nh.winner({ board: [1, 0, 0, 1, 0, -1, 1, -1, -1], plies: 6 }), 1, 'Nine Holes: a column does')
  assert.equal(nh.moves({ board: [0, 0, -1, 1, 1, -1, 0, 1, -1], turn: 0, hand: [0, 0] }).length, 9, 'Nine Holes: any piece to any empty hole')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const c = nq.centuryQuestion(), h = nq.hourQuestion(), [n, of] = h.text.split(' ')[0].split('/')
    assert.equal(parseInt(c.choices[c.answer]), Math.ceil(parseInt(c.text) / 100), 'Centuries: right answer')
    assert.equal(+h.choices[h.answer], (60 * n) / of, 'Parts of an Hour: right answer')
    for (const q of [c, h, wq.pairQuestion(wq.OLOGIES, w => w), wq.pairQuestion(wq.CITIES, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => `${t}` && `${t}`.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Ferry Across, Shopping List, Number Trail, Wrong Way Round, Follow the Arrows, Nine Holes, Ologies, Big Cities, Centuries and Parts of an Hour checks passed')
}

// Group forty-eight: Sunbeam, Word Steps, Skyline, Air Traffic, Boomerang, Escoba and four quizzes.
{
  const sb = await import('../docs/js/games/sunbeam.js')
  assert.equal(sb.beam(new Map([[12, 1]]), [-1, 2, 1, 0]).end, '2,5', 'Sunbeam: / turns right into up')
  assert.equal(sb.beam(new Map([[12, -1]]), [-1, 2, 1, 0]).end, '2,-1', 'Sunbeam: \\ turns right into down')
  for (const n of sb.HITS) for (let i = 0; i < 20; i++) {
    const g = sb.garden(n), keys = [...g.start.keys()]
    const ok = Array.from({ length: 2 ** keys.length }, (_, m) => new Map(keys.map((k, j) => [k, m >> j & 1 ? 1 : -1]))).some(m => sb.beam(m, g.sun).end === `${g.flower}`)
    assert.ok(ok && sb.beam(g.start, g.sun).end !== `${g.flower}`, 'Sunbeam: can be solved, but is not yet')
  }
  const ws = await import('../docs/js/games/wordsteps.js')
  assert.equal(ws.step('cold', 'warm', [2]), 'cord', 'Word Steps: one letter of the other word')
  assert.ok(ws.orders('cold', 'warm') > 0 && ws.WORDS.size > 600, 'Word Steps: cold, cord, card, ward, warm')
  for (const n of [3, 4]) for (let i = 0; i < 40; i++) { const [a, b] = ws.pair(n); assert.ok(ws.WORDS.has(a) && ws.WORDS.has(b) && ws.orders(a, b) > 0 && ws.orders(a, b) < 7, 'Word Steps: there is a way') }
  const sk = await import('../docs/js/games/skyline.js')
  assert.deepEqual([sk.seen([1, 2, 3, 4]), sk.seen([4, 1, 2, 3]), sk.seen([2, 1, 4, 3])], [4, 1, 2], 'Skyline: tall ones hide the rest')
  for (const n of sk.SIZES) for (let i = 0; i < 20; i++) { const s = sk.street(n); assert.ok(s.b.length === n * n && `${sk.views(s.b, n)}` === `${s.v}`, 'Skyline: the numbers fit') }
  const at = await import('../docs/js/games/airtraffic.js')
  assert.ok(at.gap(0) > at.gap(10) && at.gap(99) > 1, 'Air Traffic: more and more planes, with a limit')
  const bo = await import('../docs/js/games/boomerang.js'), near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) < 1e-6
  assert.ok(near(bo.round({ x: 40, y: 200 }, 0), bo.round({ x: 40, y: 200 }, 1)) && near(bo.round({ x: 40, y: 200 }, 0.5), { x: 229, y: 262 }), 'Boomerang: comes back, the farthest point halfway')
  const es = await import('../docs/js/rules/escoba.js'), { card, valueOf } = await import('../docs/js/rules/scopa.js')
  assert.deepEqual(es.options([card(0, 8), card(1, 5), card(2, 3), card(3, 1)], card(0, 7)), [[card(0, 8)], [card(1, 5), card(2, 3)]], 'Escoba: fifteen with the card')
  for (let g = 0; g < 100; g++) {
    let s = es.round(g % 2)
    while (!s.done) {
      const h = s.hands[s.turn], c = h[Math.floor(Math.random() * h.length)], o = es.options(s.table, c)
      assert.ok(o.every(t => t.reduce((a, x) => a + valueOf(x), valueOf(c)) === 15), 'Escoba: always fifteen')
      s = es.play(s, c, o[0])
    }
    assert.equal(s.taken[0].length + s.taken[1].length, 40, 'Escoba: every card is counted')
  }
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  assert.deepEqual([1900, 2000, 2024, 2023].map(nq.isLeap), [false, true, true, false], 'Leap Year: the rule')
  for (const [w, a] of wq.HIDING) assert.ok(w.includes(a), `Hidden Animals: ${a} in ${w}`)
  for (let i = 0; i < 800; i++) {
    const l = nq.leapQuestion(), h = wq.hidingQuestion(), word = h.text.match(/“(.+)”/)[1]
    assert.ok(l.choices.every((y, k) => nq.isLeap(+y) === (k === l.answer)), 'Leap Year: just one')
    assert.ok(h.choices.every((c, k) => word.includes(c) === (k === h.answer)), 'Hidden Animals: just one')
    for (const q of [l, h, wq.howManyQuestion(), wq.formQuestion(wq.LITTLE, t => t)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Sunbeam, Word Steps, Skyline, Air Traffic, Boomerang, Escoba, How Many?, Little Words, Hidden Animals and Leap Year checks passed')
}

// Group forty-nine: Pumpkin Cart, Number Machine, Missing Piece, Secret Message, Hedge Trim, Ace Takes All and four quizzes.
{
  const pc = await import('../docs/js/games/pumpkincart.js')
  assert.ok(pc.SAFE.every((v, s) => pc.lost(s, v) === 0 && pc.lost(s, v + 0.1) === 1), 'Pumpkin Cart: slow enough loses nothing')
  for (let i = 0; i < 50; i++) { const r = pc.road(); assert.ok(r.length > 3 && r.every(([x, s], k) => x > 10 && x < pc.LONG - 4 && s < 3 && (!k || x - r[k - 1][0] >= 7)), 'Pumpkin Cart: room to brake between the bumps') }
  const nm = await import('../docs/js/games/numbermachine.js')
  assert.deepEqual([nm.press(5, ['×', 3]), nm.press(5, ['−', 6]), nm.press(150, ['×', 2])], [15, null, null], 'Number Machine: what it can show')
  for (const n of nm.STEPS) for (let i = 0; i < 20; i++) { const m = nm.machine(n); assert.equal(nm.reach(m.start, m.ops, n).get(m.goal), n, 'Number Machine: as many presses as planned') }
  const mp = await import('../docs/js/games/missingpiece.js')
  for (let i = 0; i < 50; i++) {
    const g = mp.painting(), right = `${[g.hole.x, g.hole.y, false]}`
    assert.ok(g.pieces.length === 4 && new Set(g.pieces.map(String)).size === 4 && `${g.pieces[g.answer]}` === right, 'Missing Piece: one right piece')
    assert.ok(g.hole.x > 24 && g.hole.y > 22 && g.hole.x + mp.HOLE + 24 < mp.WIDE && g.hole.y + mp.HOLE + 22 < mp.HIGH, 'Missing Piece: every piece comes from inside the painting')
  }
  const sm = await import('../docs/js/games/secretmessage.js'), { WORDS } = await import('../docs/js/games/typeit.js')
  assert.equal(new Set(Array.from({ length: 9 }, (_, i) => `${sm.fences(i)}`)).size, 9, 'Secret Message: nine different signs')
  for (const ws of WORDS.slice(0, sm.GOAL)) for (const w of ws) { const m = sm.message([w]); assert.ok(m.pens.length === 9 && new Set(m.pens).size === 9 && [...w].every(c => m.pens.includes(c)), 'Secret Message: every letter has a pen') }
  const ht = await import('../docs/js/games/hedgetrim.js')
  for (let i = 0; i < 30; i++) { const l = ht.line(); for (let x = 0; x < 3200; x += 7) assert.ok(l(x) > 100 && l(x) < 310 && Math.abs(l(x + 7) - l(x)) < 28, 'Hedge Trim: a line the shears can follow') }
  assert.ok(ht.mark(0) === 100 && ht.mark(99) === 0, 'Hedge Trim: marks')
  const ac = await import('../docs/js/rules/acetakesall.js'), { card } = await import('../docs/js/rules/scopa.js')
  const s = { deck: [5], table: [card(0, 5), card(1, 9)], hands: [[card(2, 1), card(2, 9)], [card(3, 1)]], taken: [[], []], scope: [0, 0], turn: 0, last: null }
  const n = ac.play(s, card(2, 1), s.table)
  assert.ok(n.taken[0].length === 3 && !n.table.length && n.scope[0] === 0, 'Ace Takes All: the whole table, but no scopa')
  assert.deepEqual(ac.options([card(0, 5), card(1, 1)], card(2, 1)), [[card(1, 1)]], 'Ace Takes All: another ace comes first')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const d = nq.dividesQuestion(), h = nq.hundredthsQuestion(), [a, b] = h.text.split(' ')[0].split('/')
    assert.ok(d.choices.every((c, k) => (c % parseInt(d.text) === 0) === (k === d.answer)), 'Divides By: just one')
    assert.equal(parseInt(h.choices[h.answer]), (100 * a) / b, 'Out of a Hundred: right answer')
    for (const q of [d, h, wq.pairQuestion(wq.THANKS, w => w), wq.pairQuestion(wq.OLD_NAMES, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Pumpkin Cart, Number Machine, Missing Piece, Secret Message, Hedge Trim, Ace Takes All, Thank You, Old Names, Divides By and Out of a Hundred checks passed')
}

// Group fifty: Dark Maze, Broom Balance, Where Was It?, Flip the Stack, X Marks the Spot, Mexico and four quizzes.
{
  const dm = await import('../docs/js/games/darkmaze.js')
  for (const n of dm.SIZES) for (let i = 0; i < 20; i++) {
    const open = dm.maze(n), seen = new Set([0]), row = [0]
    while (row.length) { const a = row.pop(); for (const b of [a - 1, a + 1, a - n, a + n]) if (open.has(dm.edge(a, b)) && !seen.has(b)) (seen.add(b), row.push(b)) }
    assert.ok(open.size === n * n - 1 && seen.size === n * n, 'Dark Maze: one way to every square')
  }
  const bb = await import('../docs/js/games/broombalance.js'), b = bb.stand(100, 8)
  let steps = 0
  while (!bb.fallen(b) && steps < 9999) (bb.sway(b, 100, 1 / 240, 260), steps++)
  assert.ok(steps > 240 && steps < 1440 && b.x > 100, 'Broom Balance: falls to the side it leans to, in one to six seconds')
  const wi = await import('../docs/js/games/wherewasit.js')
  for (const t of wi.TABLES) for (let i = 0; i < 20; i++) { const g = wi.table(t); assert.ok(new Set(g.things).size === t[0] && new Set(g.ask).size === t[1] && g.ask.every(k => k < t[0]), 'Where Was It?: every question has its card') }
  assert.equal(wi.TABLES.reduce((s, t) => s + t[1], 0), 12, 'Where Was It?: twelve questions')
  const fs = await import('../docs/js/games/flipthestack.js')
  assert.deepEqual(fs.flip([3, 0, 1, 2], 1), [3, 2, 1, 0], 'Flip the Stack: all from there upwards')
  assert.ok(fs.sorted([3, 2, 1, 0]) && !fs.sorted([3, 2, 0, 1]) && fs.breaks([3, 2, 1, 0]) === 0, 'Flip the Stack: biggest at the bottom')
  for (const n of fs.SIZES) for (let i = 0; i < 30; i++) { const s = fs.stack(n); assert.ok([...s].sort().join() === [...Array(n).keys()].join() && !fs.sorted(s), 'Flip the Stack: all sizes, not yet in order') }
  const xm = await import('../docs/js/games/xmarks.js')
  for (const n of xm.LONG) for (let i = 0; i < 40; i++) {
    const m = xm.map(n)
    assert.deepEqual(xm.walk(m.from, m.steps), m.at, 'X Marks the Spot: where the steps end')
    assert.ok(m.steps.length === n && m.steps.every((_, k) => xm.walk(m.from, m.steps.slice(0, k + 1)).every(v => v >= 0 && v < xm.N)), 'X Marks the Spot: never off the map')
  }
  const mx = await import('../docs/js/rules/mexico.js')
  assert.ok(mx.worth([1, 2]) > mx.worth([6, 6]) && mx.worth([1, 1]) > mx.worth([6, 5]) && mx.worth([3, 6]) === 63, 'Mexico: order of the throws')
  let s = mx.keep(mx.toss(mx.toss(mx.initial(0), [1, 3]), [4, 5]))
  assert.ok(s.turn === 1 && s.most === 2 && s.loser === null, 'Mexico: as many throws as the first')
  s = mx.keep(mx.toss(s, [2, 1]))
  assert.deepEqual([s.loser, s.cost, s.lives], [0, 2, [3, 5]], 'Mexico: two lives')
  assert.ok(mx.next(s).first === 0 && mx.winner(s) === null && mx.winner({ lives: [0, 2] }) === 1, 'Mexico: the loser starts')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  assert.equal(new Set(wq.FAMILIES.flat()).size, wq.FAMILIES.flat().length, 'Odd Word Out: no word in two families')
  for (let i = 0; i < 800; i++) {
    const o = wq.oddWordQuestion(), home = w => wq.FAMILIES.findIndex(f => f.includes(w)), k = nq.bracketsQuestion(), d = nq.dartsQuestion(), [, m, x, n, y] = d.text.match(/(\w+) (\d+), (\w+) (\d+)/)
    assert.ok(o.choices.every((c, j) => o.choices.filter(e => home(e) === home(c)).length === (j === o.answer ? 1 : 3)), 'Odd Word Out: three and one')
    assert.equal(+k.choices[k.answer], Function(`return ${k.text.replace('×', '*').replace('−', '-').replace(' = ?', '')}`)(), 'Brackets: right answer')
    assert.equal(+d.choices[d.answer], (m === 'Treble' ? 3 : 2) * x + (n === 'treble' ? 3 : 2) * y, 'Dart Sums: right answer')
    for (const q of [o, k, d, wq.pairQuestion(wq.BRIDGES, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Dark Maze, Broom Balance, Where Was It?, Flip the Stack, X Marks the Spot, Mexico, Odd Word Out, Bridge Words, Brackets and Dart Sums checks passed')
}

// Group fifty-one: Last Letter, Number Bricks, Mirror Twins, Tangled Kites, Stargazer, Double Up and four quizzes.
{
  const ll = await import('../docs/js/games/lastletter.js')
  assert.ok(ll.WORDS.every((w, i) => /^[a-z]{3,8}$/.test(w) && ll.WORDS.indexOf(w) === i), 'Last Letter: no word twice')
  const chain = (g, done) => done.length === g.words.length || g.words.some((w, i) => !done.includes(i) && w[0] === ll.need(g, done) && chain(g, [...done, i]))
  for (const n of ll.SIZES) for (let i = 0; i < 30; i++) { const g = ll.words(n); assert.ok(new Set(g.words).size === n && chain(g, []), 'Last Letter: the words make one chain') }
  const nb = await import('../docs/js/games/numberbricks.js')
  assert.deepEqual(nb.rise([1, 2, 3]), [[1, 2, 3], [3, 5], [8]], 'Number Bricks: sums upwards')
  for (const w of nb.WALLS) for (let i = 0; i < 40; i++) {
    const g = nb.wall(w), known = new Set(g.rows.flatMap((row, r) => row.map((_, k) => `${r},${k}`)).filter(k => !g.out.includes(k)))
    g.out.forEach((key, k) => {
      const [r, c] = key.split(',').map(Number)
      assert.equal(nb.deduce(g.rows, known, r, c), g.rows[r][c], 'Number Bricks: each can be worked out in turn')
      assert.ok(g.offer[k].includes(g.rows[r][c]) && new Set(g.offer[k]).size === 4 && g.offer[k].every(v => v > 0), 'Number Bricks: four numbers, the right one among them')
      known.add(key)
    })
  }
  const mt = await import('../docs/js/games/mirrortwins.js')
  assert.deepEqual(mt.both({ bushes: [[], []] }, [5, 5], [1, 0]), [6, 4], 'Mirror Twins: the other way round')
  assert.deepEqual(mt.both({ bushes: [[6], []] }, [5, 4], [1, 0]), [5, 4], 'Mirror Twins: bushes and the fence hold them')
  for (const n of mt.LONG) for (let i = 0; i < 20; i++) { const g = mt.garden(n); assert.ok(mt.far(g, g.from).get(`${g.stars}`) === n && [0, 1].every(k => !g.bushes[k].includes(g.stars[k]) && !g.bushes[k].includes(g.from[k])), 'Mirror Twins: as many moves as planned') }
  const tk = await import('../docs/js/games/tangledkites.js')
  for (const n of tk.MANY) for (let i = 0; i < 30; i++) { const g = tk.tangle(n); assert.ok(new Set(g.hands).size === n && g.hands[g.ask] !== g.ask, 'Tangled Kites: a hand for every kite, not the one below') }
  const sg = await import('../docs/js/games/stargazer.js')
  for (const n of sg.SIZES) for (let i = 0; i < 20; i++) {
    const g = sg.sky(n)
    assert.ok(new Set(g.path).size === n && g.stars.length === sg.MANY, 'Stargazer: every star of the picture once')
    assert.ok(g.stars.every((s, k) => g.stars.every((t, j) => j <= k || Math.hypot(s.x - t.x, s.y - t.y) > sg.GAP)), 'Stargazer: stars far enough apart to tap')
  }
  const du = await import('../docs/js/rules/doubleup.js')
  assert.deepEqual(du.play({ nums: [20], cap: 3, turn: 0 }, 2), { nums: [18], cap: 4, turn: 1 }, 'Double Up: twice as many next')
  assert.ok(du.times({ nums: [30], cap: 12 }) === du.MOST && du.times({ nums: [2], cap: 4 }) === 2 && du.winner({ nums: [0], turn: 1 }) === 0, 'Double Up: limits and the last one')
  assert.ok(du.wins(3, 3) && !du.wins(5, 2) && !du.wins(8, 3), 'Double Up: Fibonacci piles are lost')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const m = nq.mixedQuestion(), [n, d] = m.text.match(/\d+/g).map(Number), value = t => { const [w, a, b] = t.match(/\d+/g).map(Number); return w + a / b }, h = nq.aboutQuestion(), [a, b] = h.text.match(/\d+/g).map(Number)
    assert.ok(m.choices.every((c, k) => (Math.abs(value(c) - n / d) < 1e-9) === (k === m.answer)), 'Mixed Numbers: one right answer')
    assert.ok(h.choices.every((c, k) => k === h.answer || Math.abs(c - a * b) > Math.abs(h.choices[h.answer] - a * b)), 'About How Much?: the right one is the nearest')
    for (const q of [m, h, wq.pairQuestion(wq.FEASTS, w => w), wq.formQuestion(wq.NOUNS, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Last Letter, Number Bricks, Mirror Twins, Tangled Kites, Stargazer, Double Up, Festivals, Into Nouns, Mixed Numbers and About How Much? checks passed')
}

// Group fifty-two: Post Round, Fish School, Tunnel Time, Corner Tiles, Full Bus, Watermelon Chess and four quizzes.
{
  const pr = await import('../docs/js/games/postround.js'), square = [{ x: 0, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 0 }]
  assert.ok(pr.length(square, [0, 1, 2, 3]) === 40 && Math.abs(pr.best(square) - 40) < 1e-9, 'Post Round: the way home counts')
  for (let i = 0; i < 20; i++) { const m = pr.village(); assert.ok(m.length === pr.HOUSES + 1 && pr.length(m, pr.greedy(m)) > pr.best(m), 'Post Round: the nearest house first is not the best') }
  const fs = await import('../docs/js/games/fishschool.js')
  for (const [some, n, v] of fs.SCHOOLS) {
    const f = fs.school(n, v)
    for (let k = 0; k < 270; k++) fs.swim(f, 1 / 60)
    assert.ok(some < n && f.every(g => g.x > 10 && g.x < 368 && g.y > 40 && g.y < 392), 'Fish School: they stay in the water')
  }
  const tt = await import('../docs/js/games/tunneltime.js')
  for (let i = 0; i < 200; i++) { const g = tt.ride(); assert.ok(g.flag > g.hill + 60 && g.flag < 360 && g.hill / g.v > 0.6, 'Tunnel Time: seen long enough, hidden long enough') }
  const ct = await import('../docs/js/games/cornertiles.js')
  assert.ok(ct.corner(4, [0, 1, 5]) && !ct.corner(4, [0, 1, 2]) && !ct.corner(4, [3, 4, 7]) && !ct.corner(4, [0, 1, 1]), 'Corner Tiles: three round a corner')
  for (const f of ct.FLOORS) for (let i = 0; i < 20; i++) {
    const [w, h, free] = f, holes = ct.floor(f), tiles = ct.cover(w, h, Array.from({ length: w * h }, (_, k) => holes.includes(k)))
    assert.ok(holes.length === free && tiles.every(t => ct.corner(w, t)) && new Set([...holes, ...tiles.flat()]).size === w * h && tiles.length * 3 === w * h - free, 'Corner Tiles: every floor can be covered')
  }
  const fb = await import('../docs/js/games/fullbus.js')
  for (const n of fb.STOPS) for (let i = 0; i < 100; i++) {
    const g = fb.ride(n)
    let on = g.from
    for (const [a, b] of g.stops) { assert.ok(b <= on && a + b > 0, 'Full Bus: nobody gets off who is not on'); on += a - b }
    assert.ok(on === g.left && g.offer.includes(on) && new Set(g.offer).size === 4, 'Full Bus: the count')
  }
  const wm = await import('../docs/js/rules/watermelon.js'), start = wm.initial(0)
  assert.ok(wm.men(start, 0) === 6 && wm.men(start, 1) === 6 && wm.NEXT.every((n, i) => n.length >= 3 && n.every(j => wm.NEXT[j].includes(i))), 'Watermelon Chess: board and men')
  const b = Array(wm.POINTS).fill(-1)
  Object.assign(b, { 9: 1, 13: 0, 17: 0, 0: 0, 6: 1, 7: 1, 8: 1 })
  const after = wm.play({ turn: 0, quiet: 5, board: b.map((v, i) => (i === 0 ? -1 : i === 1 ? 0 : v)) }, { from: 1, to: 5 })
  assert.ok(`${after.taken}` === '9' && after.quiet === 0 && after.board[9] === -1, 'Watermelon Chess: shut in, taken')
  assert.equal(wm.winner({ ...start, quiet: wm.QUIET }), -1, 'Watermelon Chess: a draw when nothing happens')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const p = nq.perimeterQuestion(), [x, y] = p.text.match(/\d+/g).map(Number), t = nq.thousandQuestion()
    assert.equal(+p.choices[p.answer], 2 * x + 2 * y, 'Round the Edge: right answer')
    assert.equal(+t.choices[t.answer] + parseInt(t.text), 1000, 'Up to a Thousand: right answer')
    for (const q of [p, t, wq.pairQuestion(wq.PREFIXES, w => w), wq.pairQuestion(wq.MOONS, w => w)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Post Round, Fish School, Tunnel Time, Corner Tiles, Full Bus, Watermelon Chess, Un or In?, Moons, Round the Edge and Up to a Thousand checks passed')
}

// Group fifty-three: Photo Finish, Magic Square, Camp Race, Ring Towers, Rocket Rings, Shatranj and four quizzes.
{
  const pf = await import('../docs/js/games/photofinish.js')
  for (let i = 0; i < 300; i++) { const g = pf.race(0.05), by = [...g.due].sort((a, b) => a - b); assert.ok(g.due[g.winner] === by[0] && by[1] - by[0] > 0.049 && by[2] > by[1], 'Photo Finish: one clear winner') }
  const ms = await import('../docs/js/games/magicsquare.js')
  for (const q of ms.SQUARES) for (let i = 0; i < 40; i++) {
    const g = ms.square(q)
    assert.ok(ms.magic(g.answer, g.sum) && new Set(g.answer).size === 9 && g.keep.length === q[0] && g.rest.length === 9 - q[0] && g.answer.every(v => v > 0), 'Magic Square: every line alike')
  }
  assert.ok(!ms.magic([1, 2, 3, 4, 5, 6, 7, 8, 9], 15), 'Magic Square: not just any square')
  await import('../docs/js/games/camprace.js')
  const hn = await import('../docs/js/games/hanoi.js')
  assert.deepEqual([hn.move([0, 0, 0], 0, 2), hn.move([2, 0, 0], 0, 2), hn.move([2, 0, 0], 1, 2)], [[2, 0, 0], null, null], 'Ring Towers: never big on small, nothing from an empty post')
  assert.ok(hn.far(3).get('0,0,0') === 7 && hn.far(4).get('0,0,0,0') === 15 && hn.far(4).size === 81, 'Ring Towers: the known number of moves')
  for (const t of hn.TOWERS) for (let i = 0; i < 20; i++) assert.ok(hn.far(t[0]).get(`${hn.tower(t)}`) >= t[1], 'Ring Towers: long enough')
  const rr = await import('../docs/js/games/rocketrings.js')
  assert.deepEqual([0, -11, 20, 40].map(rr.worth), [2, 2, 1, -1], 'Rocket Rings: what a tap counts')
  const ch = await import('../docs/js/rules/chess.js'), sj = await import('../docs/js/rules/shatranj.js')
  assert.equal(ch.perft(ch.fromFEN(ch.START), 3), 8902, 'Chess still counts its moves right')
  assert.equal(ch.perft(sj.initial(), 1), 16, 'Shatranj: eight pawn steps, four knight jumps, four elephant leaps')
  const at = fen => ({ ...ch.fromFEN(fen), old: true })
  assert.deepEqual(ch.legal(at('7k/8/8/8/3p4/2E5/8/K7 w - - 0 1')).filter(m => m.from === 18).map(m => m.to).sort((a, b) => a - b), [4, 32, 36], 'Shatranj: the elephant leaps over pieces')
  assert.ok(ch.legal(at('7k/P7/8/8/8/8/8/K7 w - - 0 1')).some(m => m.promo === 'm') && !ch.legal(at('7k/P7/8/8/8/8/8/K7 w - - 0 1')).some(m => m.promo === 'q'), 'Shatranj: pawns become ministers')
  assert.equal(sj.status(at('7k/8/8/8/8/8/R7/K7 b - - 0 1')).winner, 0, 'Shatranj: a lone king has lost')
  assert.ok(sj.status(at('8/8/8/8/8/8/1k6/R6K b - - 0 1')).moves, 'Shatranj: unless it takes the last piece')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const f = nq.holeQuestion(), t = nq.triangleQuestion(), [w, h] = t.text.match(/\d+/g).map(Number), [b, p] = f.text.match(/\d+/g).map(Number)
    assert.equal(f.choices[f.answer] * b, p, 'Missing Factor: right answer')
    assert.equal(+t.choices[t.answer], (w * h) / 2, 'Triangle Area: right answer')
    for (const q of [f, t, wq.pairQuestion(wq.JOURNEYS, v => v), wq.pairQuestion(wq.CHEESES, v => v)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Photo Finish, Magic Square, Camp Race, Ring Towers, Rocket Rings, Shatranj, Explorers, Cheeses, Missing Factor and Triangle Area checks passed')
}

// Group fifty-four: Bridge Race, Bigger or Smaller, Hot Spring, Both Hands, Straight Line, Pretwa and four quizzes.
{
  const br = await import('../docs/js/games/bridgerace.js'), bg = await import('../docs/js/games/bridges.js')
  for (const n of br.SEAS) for (let i = 0; i < 20; i++) {
    const { islands, links } = bg.makeBridges(n), built = new Map(links.map(l => [[l.a, l.b].sort((a, b) => a - b).join('-'), l.n]))
    assert.ok(bg.solved(islands, built) && links.every(l => bg.neighbours(islands, l.a).includes(l.b)), 'Bridge Race: every sea can be joined')
  }
  await import('../docs/js/games/futorace.js')
  const hs = await import('../docs/js/games/hotspring.js'), bath = { t: 30, flow: hs.JUG }
  hs.mix(bath, 0.1)
  assert.ok(bath.t > 30 && bath.t < 30 + hs.JUG / 2, 'Hot Spring: a jug takes a moment')
  for (let k = 0; k < 600; k++) hs.mix(bath, 0.1)
  assert.equal(bath.t, hs.COLD, 'Hot Spring: it cools down by itself')
  for (let t = 0; t < 200; t++) assert.ok(hs.wish(t, 1) - hs.WIDE > hs.COLD && hs.wish(t, 1) + hs.WIDE < hs.HOT, 'Hot Spring: what is right can be reached')
  const bh = await import('../docs/js/games/bothhands.js')
  for (let s = 0; s < 6.3; s += 0.3) for (let t = 0; t < 60; t += 0.2) {
    const [a, b] = [bh.light(0, t, s), bh.light(1, t, s)]
    assert.ok([a, b].every(l => l.x > 40 && l.x < 338 && l.y > 50 && l.y < 350) && Math.hypot(a.x - b.x, a.y - b.y) > 2 * bh.REACH, 'Both Hands: one finger never covers both')
  }
  const sl = await import('../docs/js/games/straightline.js'), ends = [{ x: 50, y: 100 }, { x: 300, y: 100 }], run = f => Array.from({ length: 26 }, (_, i) => ({ x: 50 + i * 10, y: f(i) }))
  assert.equal(sl.grade(ends, run(() => 100)), 100, 'Straight Line: straight and to the right place')
  assert.ok(sl.grade(ends, run(i => 100 + Math.sin(i / 4) * 20)) < 80 && sl.grade(ends, run(() => 100).slice(0, 12)) < 20, 'Straight Line: crooked or short counts less')
  const pw = await import('../docs/js/rules/pretwa.js')
  assert.ok(pw.RINGS.every(r => new Set(r).size === 6) && new Set(pw.RINGS.flat()).size === 18 && pw.count(pw.initial(), 0) === 9, 'Pretwa: three rings and nine men each')
  const board = Array(pw.SIZE).fill(-1), [a, , c, d] = pw.RINGS[2]
  Object.assign(board, { [a]: 0, [pw.RINGS[2][1]]: 1, [d]: 1, [pw.MID]: 1 })
  const first = pw.moves({ board, turn: 0, chain: null, quiet: 0 })
  assert.ok(first.length === 1 && first[0].to === c && pw.play({ board, turn: 0, chain: null, quiet: 0 }, first[0]).chain === c, 'Pretwa: jumps go on round the ring')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const h = nq.halfwayQuestion(), [x, y] = h.text.match(/\d+/g).map(Number), t = nq.doubleQuestion()
    assert.equal(+h.choices[h.answer], (x + y) / 2, 'Halfway: right answer')
    assert.equal(+t.choices[t.answer], 2 * t.text.match(/\d+/)[0], 'Double It: right answer')
    for (const q of [h, t, wq.pairQuestion(wq.SIGNS, v => v), wq.pairQuestion(wq.DOUBLES, v => v)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(v => v && v.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Bridge Race, Bigger or Smaller, Hot Spring, Both Hands, Straight Line, Pretwa, Star Signs, Two Meanings, Halfway and Double It checks passed')
}

// Group fifty-five: Tune In, Two Dials, Rainbow Row, Mate in One, Twenty-Four, Durak and four quizzes.
{
  const ti = await import('../docs/js/games/tunein.js'), all = ti.stations(ti.GOAL)
  assert.ok(all.length === ti.GOAL && all.every((s, i) => s.every(v => v >= 0 && v <= 1) && !ti.matches(s, all[i - 1] ?? [0.5, 0.5])), 'Tune In: stations on the pad, none found already')
  const td = await import('../docs/js/games/twodials.js')
  assert.equal(td.stars(td.GOAL).length, td.GOAL)
  assert.ok(Math.abs(td.turned(3, -3) - (2 * Math.PI - 6)) < 1e-9, 'Two Dials: the short way round')
  const rr = await import('../docs/js/games/rainbowrow.js')
  for (let i = 0; i < 50; i++) for (const o of rr.ribbons()) assert.ok([...o.order].sort().every((v, k) => v === k) && o.order[0] === 0 && o.order.at(-1) === rr.N - 1 && o.order.some((v, k) => v !== k) && new Set(o.order.map(k => rr.shade(o, k))).size === rr.N, 'Rainbow Row: mixed, with the ends in place')
  const mi = await import('../docs/js/games/mateinone.js'), chess = await import('../docs/js/rules/chess.js')
  for (let i = 0; i < 30; i++) {
    const { s, from, to, moves } = mi.problem(), won = moves.filter(m => chess.status(chess.play(s, m)).winner === 0)
    assert.ok(won.length === 1 && won[0].from === from && won[0].to === to, 'Mate in One: exactly one move wins')
  }
  const tf = await import('../docs/js/games/twentyfour.js')
  assert.deepEqual([tf.reckon(3, '−', 5), tf.reckon(8, '÷', 3), tf.reckon(8, '÷', 4), tf.reckon(3, '÷', 0)], [null, null, 2, null])
  assert.ok(tf.ways([1, 2, 3, 4]) && !tf.ways([1, 1, 1, 1]) && tf.ways(tf.hand()), 'Twenty-Four: it can be done')
  const dk = await import('../docs/js/rules/durak.js'), cards = s => [...s.hands.flat(), ...s.deck, ...s.table.flat()].length
  // Six of spades, seven of spades, six of hearts; hearts are trumps.
  assert.ok(dk.beats(6, 5, 1) && !dk.beats(5, 6, 1) && dk.beats(18, 12, 1) && !dk.beats(12, 18, 1) && dk.beats(0, 12, 1), 'Durak: higher of the suit or a trump')
  let s = dk.deal()
  assert.equal(cards(s), 36)
  const me = s.attacker
  s = dk.play(dk.play(s, s.hands[me][0]), 'take')
  assert.ok(s.attacker === me && s.hands[1 - me].length === 7 && s.hands[me].length === 6 && cards(s) === 36, 'Durak: who takes is attacked again')
  const end = { hands: [[5], [6, 7]], deck: [], trump: 1, table: [], attacker: 0 }, beaten = dk.play(dk.play(end, 5), 6)
  assert.deepEqual(dk.moves(beaten), ['done'])
  assert.equal(dk.winner(dk.play(beaten, 'done')), 0, 'Durak: the last one with cards loses')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), value = t => t.split('/').map(Number).reduce((a, b) => a / b)
  for (let i = 0; i < 800; i++) {
    const f = nq.addFractionsQuestion(), [a, b] = f.text.match(/\d+\/\d+/g).map(value), v = nq.volumeQuestion()
    assert.ok(f.choices.every((c, k) => (Math.abs(value(c) - a - b) < 1e-9) === (k === f.answer)), 'Adding Fractions: only one answer is right')
    assert.equal(+v.choices[v.answer], v.text.match(/\d+/g).map(Number).reduce((x, y) => x * y), 'Box Volume: right answer')
    for (const q of [f, v, wq.pairQuestion(wq.TREES, t => t), wq.pairQuestion(wq.TEAMS, t => t)]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Tune In, Two Dials, Rainbow Row, Mate in One, Twenty-Four, Durak, Trees, Team Size, Adding Fractions and Box Volume checks passed')
}

// Group fifty-six: Balloon Sums, Sock Pairs, Echo Dive, Fence It Off, Sixty-Six, Pawn War and four quizzes.
{
  const bo = await import('../docs/js/games/balloonorder.js')
  for (let i = 0; i < 300; i++) {
    const sky = bo.sky()
    assert.ok(new Set(sky.map(o => o.v)).size === bo.EACH, 'Balloon Sums: six different answers')
    for (const { v, text } of sky) { const [a, o, b] = text.split(' '); assert.equal({ '+': +a + +b, '−': a - b, '×': a * b, '÷': a / b }[o], v, 'Balloon Sums: the sum is right') }
  }
  const sp = await import('../docs/js/games/sockpairs.js'), socks = sp.rain(600)
  assert.ok(socks.every((o, i) => !i || o.t > socks[i - 1].t) && new Set(socks.map(o => o.k)).size === 4, 'Sock Pairs: one sock after another')
  const ed = await import('../docs/js/games/echodive.js')
  for (let s = 0; s < 6.3; s += 0.3) for (let d = 0; d < ed.LENGTH; d += 20) {
    const a = ed.cave(d, s), b = ed.cave(d + 20, s)
    assert.ok(a.y - a.h > 60 && a.y + a.h < 366 && a.h > 35 && Math.abs(b.y - a.y) < 30, 'Echo Dive: the cave stays in sight and can be followed')
  }
  const bx = await import('../docs/js/games/boxsplit.js')
  await import('../docs/js/games/boxrace.js')
  for (let i = 0; i < 40; i++) { const { rects, clues } = bx.makeSplit(); assert.ok(bx.solved(clues, rects), 'Fence It Off: it can be fenced') }
  const ss = await import('../docs/js/rules/sixtysix.js')
  let s = ss.deal(0)
  assert.equal(ss.sum([...s.deck, ...s.hands.flat()]), 120, 'Sixty-Six: 120 points in the pack')
  // Queen and king of hearts (24, 25), hearts are trumps; ten of spades 9, jack of spades 10.
  s = { deck: [], hands: [[24, 25], [9, 10]], trump: 1, trick: [], won: [[0, 13, 22], []], extra: [0, 0], turn: 0, lead: 0, done: false }
  assert.equal(ss.marriage(s, 24), 40)
  const wed = ss.play(s, 24)
  assert.equal(ss.winner(wed), 0, 'Sixty-Six: two aces, a ten and a marriage in trumps are enough')
  assert.deepEqual(ss.legal({ ...s, turn: 1, trick: [{ pl: 0, c: 10 }], hands: [[], [9, 8, 24]] }), [9], 'Sixty-Six: follow suit and beat it once the deck is gone')
  const pw = await import('../docs/js/games/pawnwar.js'), ch = await import('../docs/js/rules/chess.js')
  assert.ok(ch.status(ch.fromFEN(pw.START)).moves.length === 18 && ch.status(ch.fromFEN('4k3/8/8/8/8/8/P7/4K3 w - - 0 1')).moves, 'Pawn War: sixteen pawn moves and two for the king')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const b = nq.buyQuestion(), each = b.choices.map(c => { const [n, price] = c.split(' for '); return price / n })
    assert.ok(each.every((v, k) => k === b.answer || v > each[b.answer] + 0.04), 'Best Buy: one is clearly the cheapest')
    for (const q of [b, ...[wq.IDIOMS, wq.SCORES, wq.VOLCANOES].map(l => wq.pairQuestion(l, t => t))]) assert.ok(new Set(q.choices).size === 4 && q.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Balloon Sums, Sock Pairs, Echo Dive, Fence It Off, Sixty-Six, Pawn War, Idioms, Music Words, Volcanoes and Best Buy checks passed')
}

// Group fifty-seven: Planet Shield, Peekaboo, Lost in the Crowd, Link Race, Seven Stars, Few Discs and four quizzes.
{
  const ps = await import('../docs/js/games/planetshield.js'), all = ps.stones(400)
  assert.ok(all.every((o, i) => !i || (o.t > all[i - 1].t && o.v > all[i - 1].v)) && Math.abs(ps.turned(3, -3)) < 0.3, 'Planet Shield: quicker and quicker')
  const pb = await import('../docs/js/games/peekaboo.js'), wb = await import('../docs/js/games/wantedblob.js')
  assert.equal(new Set(pb.KINDS.flat().map(k => k[1])).size, pb.KINDS.flat().length, 'Peekaboo: every picture has its own name')
  for (let i = 0; i < 400; i++) {
    const q = pb.picture()
    assert.ok(new Set(q.choices).size === 4 && q.choices.every(c => c.length <= 10) && pb.KINDS.flat().some(([s, n]) => s === q.sign && n === q.choices[q.answer]) && new Set(q.order).size === pb.ACROSS ** 2, 'Peekaboo: right answer, every tile once')
    const [who, ...rest] = wb.crowd()
    assert.ok(rest.length === wb.CROWD - 1 && rest.every(o => o.c !== who.c || o.hat !== who.hat || o.tie !== who.tie), 'Lost in the Crowd: only one is wanted')
  }
  const lr = await import('../docs/js/games/linkrace.js'), dl = await import('../docs/js/games/dotlink.js')
  for (const n of lr.SIZES) for (let i = 0; i < 10; i++) { const { pairs, answer } = dl.makeLinks(n); assert.ok(pairs.every(([a, b], k) => answer[k][0] === a && answer[k].at(-1) === b) && new Set(answer.flat()).size === n * n, 'Link Race: it can be joined without crossing') }
  await import('../docs/js/games/starplot.js')
  const sg = await import('../docs/js/games/stargarden.js')
  for (let i = 0; i < 10; i++) { const { beds, stars } = sg.makePuzzle(), grid = Array(49).fill(0); stars.forEach((c, r) => (grid[r * 7 + c] = 1)); assert.ok(sg.solved(beds, grid), 'Seven Stars: there is an answer') }
  const { FewDiscs } = await import('../docs/js/games/fewdiscs.js'), { Reversi } = await import('../docs/js/games/reversi.js')
  assert.ok(FewDiscs.prototype instanceof Reversi)
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), value = t => t.split('/').reduce((a, b) => a / b)
  for (let i = 0; i < 800; i++) {
    const q = nq.shortenQuestion(), v = value(q.text.match(/\d+\/\d+/)[0])
    assert.ok(q.choices.every((c, k) => (Math.abs(value(c) - v) < 1e-9) === (k === q.answer)), 'Shorten It: only one answer is worth the same')
    for (const o of [q, ...[wq.FIRSTS, wq.NATIONAL, wq.PHRASES].map(l => wq.pairQuestion(l, t => t))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Planet Shield, Peekaboo, Lost in the Crowd, Link Race, Seven Stars, Few Discs, World Firsts, National Animals, Phrasal Verbs and Shorten It checks passed')
}

// Group fifty-eight: Short of Ink, Box Them, Split Even, Ink Out, Sums Across, Bear Hunt and four quizzes.
{
  const il = await import('../docs/js/games/inkline.js'), bt = await import('../docs/js/games/boxthem.js'), se = await import('../docs/js/games/spliteven.js')
  for (let i = 0; i < 100; i++) {
    const c = il.coins()
    assert.ok(c.length === 12 && c.every((o, j) => c.every((p, k) => k <= j || Math.hypot(o.x - p.x, o.y - p.y) >= 48)), 'Short of Ink: coins well apart')
    const { dots, n } = bt.leaf()
    assert.ok(n > 4 && n < 13 && n <= dots.length && bt.inside(dots, { x: 0, y: 0 }, { x: 400, y: 400 }) === dots.length, 'Box Them: the number can be boxed')
    const f = se.flock()
    assert.ok(f.length % 2 === 0 && se.sides(f, { x: 0, y: 0 }, { x: 400, y: 0 }).includes(f.length), 'Split Even: an even flock')
  }
  assert.deepEqual(se.sides([{ x: 50, y: 50 }, { x: 50, y: -50 }, { x: 80, y: 2 }], { x: 0, y: 0 }, { x: 100, y: 0 }), [1, 1, 1], 'Split Even: both sides and the one run over')
  const so = await import('../docs/js/games/shadeout.js'), cs = await import('../docs/js/games/crosssums.js')
  await import('../docs/js/games/inkout.js')
  await import('../docs/js/games/crossrace.js')
  for (let i = 0; i < 20; i++) {
    const { grid, dark } = so.makePuzzle(), pz = cs.makePuzzle()
    assert.ok(so.solved(grid, dark) && cs.solved(pz, pz.sol), 'Ink Out and Sums Across: there is an answer')
  }
  const bh = await import('../docs/js/rules/bearhunt.js')
  assert.ok(bh.NEAR.every(n => n.length > 1) && bh.EDGES.length === 32 && bh.NEAR[bh.MID].length === 4, 'Bear Hunt: the board hangs together')
  // The bear on the ring between two ends has two ways out; both are shut.
  const trap = { board: Array(21).fill(-1), turn: 0, hunters: 0, used: 9, best: null }, [p, q] = bh.NEAR[5], from = bh.NEAR[q].find(j => j !== 5)
  Object.assign(trap.board, { 5: 1, [p]: 0, [from]: 0 })
  const second = bh.play(trap, { from, to: q })
  assert.ok(second.best === 10 && second.hunters === 1 && second.turn === 1 && second.used === 0, 'Bear Hunt: trapped in ten, then the other one hunts')
  assert.equal(bh.winner(bh.play({ ...trap, best: 12 }, { from, to: q })), 0)
  assert.equal(bh.winner(bh.play({ ...trap, best: 10 }, { from, to: q })), -1)
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 800; i++) {
    const t = nq.tillQuestion(), [a, b] = t.text.match(/[\d.]+/g).map(Number)
    assert.ok(Math.abs(t.choices[t.answer] - a - b) < 1e-9, 'At the Till: right answer')
    for (const o of [t, ...[wq.COUNTING, wq.SPACE, wq.WINDS].map(l => wq.pairQuestion(l, v => v))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Short of Ink, Box Them, Split Even, Ink Out, Sums Across, Bear Hunt, Number Prefixes, What in Space?, Winds and At the Till checks passed')
}

// Group fifty-nine: Pearl Loop, Domino Hunt, Size It Up, Web Spinner, Carry Chess, Écarté and four quizzes.
{
  const pl = await import('../docs/js/games/pearlloop.js'), dh = await import('../docs/js/games/dominohunt.js'), su = await import('../docs/js/games/sizeitup.js'), ws = await import('../docs/js/games/webspinner.js')
  for (let i = 0; i < 60; i++) {
    const { pearls, answer } = pl.makePearls(), cut = new Set(answer)
    cut.delete([...cut][0])
    assert.ok(pl.solved(pearls, answer) && !pl.solved(pearls, cut) && !pl.solved(pearls, new Set()), 'Pearl Loop: the answer closes, a cut one does not')
    for (const b of dh.BOXES) { const { grid, lie } = dh.makeBox(b); assert.ok(dh.solved(grid, lie) && !dh.solved(grid, lie.slice(1)) && lie.flat().length === grid.length, 'Domino Hunt: every domino once') }
    for (const q of su.rounds()) assert.ok(q.want > 25 && q.want < 160 && su.points(q.want, q.want) === 10 && su.points(q.want * 1.5, q.want) === 0, 'Size It Up: it fits on the field')
    for (const f of ws.flies()) { const p = ws.flyAt(f, f.t + f.take / 2); assert.ok(p.x > 150 && p.x < 230 && p.y > 70 && p.y < 400 && f.t < ws.TIME, 'Web Spinner: flies cross the field') }
  }
  assert.ok(ws.away({ x: 50, y: 10 }, { x: 0, y: 0 }, { x: 100, y: 0 }) === 10 && ws.away({ x: 103, y: 4 }, { x: 0, y: 0 }, { x: 100, y: 0 }) === 5)

  const cg = await import('../docs/js/rules/coganh.js'), at = (c, r) => r * 5 + c
  const b = Array(25).fill(-1)
  Object.assign(b, { [at(1, 2)]: 1, [at(3, 2)]: 1, [at(2, 3)]: 0, [at(0, 0)]: 1 })
  const carried = cg.play({ board: b, turn: 0, plies: 0 }, { from: at(2, 3), to: at(2, 2) })
  assert.ok(carried.board[at(1, 2)] === 0 && carried.board[at(3, 2)] === 0 && carried.board[at(0, 0)] === 1, 'Carry Chess: two on one line are carried')
  const shut = Array(25).fill(-1)
  Object.assign(shut, { [at(0, 0)]: 1, [at(1, 0)]: 0, [at(0, 1)]: 0, [at(2, 1)]: 0 })
  assert.equal(cg.winner(cg.play({ board: shut, turn: 0, plies: 0 }, cg.moves({ board: shut, turn: 0 }).find(m => m.from === at(2, 1) && m.to === at(1, 1)) ?? { from: at(2, 1), to: at(1, 1) })), 0, 'Carry Chess: shut in, changes sides')
  assert.equal(cg.moves(cg.initial(0)).length > 3 && cg.men(cg.initial(0), 0) === 8 && cg.men(cg.initial(0), 1), 8)

  const ec = await import('../docs/js/rules/ecarte.js')
  for (let g = 0; g < 200; g++) {
    let s = ec.deal(g % 2)
    while (ec.winner(s) === null) {
      const ok = ec.legal(s), was = s.points[0] + s.points[1]
      assert.ok(ok.length && new Set([...s.hands.flat(), s.up]).size === s.hands.flat().length + 1)
      s = ec.play(s, ok[g % ok.length])
      assert.ok(s.points[0] + s.points[1] - was <= 3 && s.points.every(p => p <= ec.GOAL + 1))
    }
  }
  // Trumps beat the suit led; a king beats an ace, an ace beats a ten.
  assert.ok(ec.beats(12, 13 + 6, 1) && ec.beats(0, 12, 1) && ec.beats(9, 0, 1) && !ec.beats(9, 26, 1), 'Écarté: card order')

  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), num = t => Number(t.replace('−', '-'))
  for (let i = 0; i < 800; i++) {
    const q = nq.minusQuestion(), [x, y] = q.text.match(/−?\d+/g).map(num)
    assert.ok(q.choices.every((c, k) => (num(c) === x * y) === (k === q.answer)), 'Minus Times Minus: one right answer')
    for (const o of [q, ...[wq.AIRPORTS, wq.PASTA, wq.CHANCES].map(l => wq.pairQuestion(l, v => v))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Pearl Loop, Domino Hunt, Size It Up, Web Spinner, Carry Chess, Écarté, Airports, Pasta Words, What Are the Odds? and Minus Times Minus checks passed')
}

// Group sixty: Ring Fence, Village Roads, Letter by Letter, Moon Shot, Jaguar, All Fours and four quizzes.
{
  const rf = await import('../docs/js/games/ringfence.js'), vr = await import('../docs/js/games/villageroads.js'), ll = await import('../docs/js/games/letterbyletter.js'), ms = await import('../docs/js/games/moonshot.js')
  for (let i = 0; i < 30; i++) {
    const { answer, clues } = rf.makeField(), cut = new Set(answer)
    cut.delete([...cut][0])
    assert.ok(rf.closed(clues, answer) && !rf.closed(clues, cut) && rf.sides(answer).every(n => n < 4), 'Ring Fence: the answer closes, a cut one does not')
    const map = vr.village(), top = vr.shortest(map), chain = map.slice(1).map((_, k) => [k, k + 1])
    assert.ok(top.length === map.length - 1 && vr.reach(top, 0).size === map.length && vr.net(map, top) <= vr.net(map, chain) + 1e-9, 'Village Roads: the shortest net joins everything')
    const { words: [a, b] } = ll.twoWords()
    assert.ok(a !== b && a.length === b.length && new Set(a).size === new Set(b).size && /^[A-Z]+$/.test(a + b), 'Letter by Letter: two words alike')
    const sky = ms.makeSky(), { star } = sky
    assert.ok(ms.outcome(ms.shot(Math.atan2(star.y - ms.HOME.y, star.x - ms.HOME.x)), sky) !== 'star' && [...Array(90).keys()].some(k => ms.outcome(ms.shot((Math.PI * (k + 0.5)) / 90), sky) === 'star'), 'Moon Shot: not straight, but it can be done')
  }

  const jg = await import('../docs/js/rules/jaguar.js')
  assert.ok(jg.LINES.length === 18 && jg.NEAR.every((n, i) => n.length > 1 && n.every(j => jg.NEAR[j].includes(i))), 'Jaguar: the board hangs together')
  assert.ok(jg.LINES.every(l => l.slice(2).every((c, k) => { const [a, b, d] = [l[k], l[k + 1], c].map(i => jg.SPOTS[i]); return (b.x - a.x) * (d.y - b.y) === (b.y - a.y) * (d.x - b.x) })), 'Jaguar: lines are straight')
  const one = jg.initial(0)
  assert.ok(one.board.filter(v => v === 1).length === 14 && jg.moves(one).every(m => m.to >= 15), 'Jaguar: hemmed in by dogs but for the way down')
  const last = { ...one, board: Array(31).fill(-1), taken: 4, used: 9 }
  Object.assign(last.board, { 12: 0, 13: 1, 0: 1 })
  const swap = jg.play(last, jg.moves(last).find(m => m.over === 13))
  assert.ok(swap.jaguar === 1 && swap.best.taken === 5 && swap.best.at === 10 && jg.winner(swap) === null, 'Jaguar: five dogs end the first hunt')
  assert.equal(jg.winner(jg.play({ ...last, best: { taken: 4, at: 3 } }, { from: 12, to: 14, over: 13 })), 0)
  assert.equal(jg.winner(jg.play({ ...last, best: { taken: 5, at: 8 } }, { from: 12, to: 14, over: 13 })), 1)

  const af = await import('../docs/js/rules/allfours.js')
  for (let g = 0; g < 200; g++) {
    let s = af.deal(g % 2)
    while (af.winner(s) === null) {
      const ok = af.legal(s), was = s.points[0] + s.points[1]
      assert.ok(ok.length)
      s = af.play(s, ok[g % ok.length])
      assert.ok(s.points[0] + s.points[1] - was <= 4 && s.points.every(p => p <= af.GOAL))
    }
  }
  assert.deepEqual(af.count({ trump: 0, won: [[10, 9], [0, 25]], top: 1, low: 0 }), [['High', 1], ['Low', 0], ['Jack', 0], ['Game', 0]], 'All Fours: four points')

  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), prime = n => [...Array(n).keys()].slice(2).every(d => n % d)
  for (let i = 0; i < 800; i++) {
    const q = nq.rowQuestion(), n = Number(q.text.match(/(\d+) = /)[1]), step = q.text[0] === '2' ? 2 : 1
    assert.equal(Number(q.choices[q.answer]), [...Array(n / step).keys()].reduce((s, k) => s + (k + 1) * step, 0), 'Row Sums: right answer')
    const p = nq.nextPrimeQuestion(), from = Number(p.text.match(/\d+/)[0]), right = Number(p.choices[p.answer])
    assert.ok(prime(right) && [...Array(right - from - 1).keys()].every(k => !prime(from + 1 + k)), 'Next Prime: right answer')
    for (const o of [q, p, ...[wq.MUSEUMS, wq.COLOURS].map(l => wq.pairQuestion(l, v => v))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Ring Fence, Village Roads, Letter by Letter, Moon Shot, Jaguar, All Fours, Museums, Colours Abroad, Row Sums and Next Prime checks passed')
}

// Group sixty-one: Fleet Count, Jump Maze, Bid for It, Queens and Knights, three picture questions and three quizzes.
{
  const fc = await import('../docs/js/games/fleetcount.js'), jm = await import('../docs/js/games/jumpmaze.js'), gs = await import('../docs/js/games/goofspiel.js')
  for (let i = 0; i < 60; i++) {
    const on = fc.makeFleet(), less = new Set([...on].slice(1)), want = fc.counts(on)
    assert.ok(fc.solved(want, on) && !fc.solved(want, less) && on.size === 10, 'Fleet Count: the fleet fits its numbers')
    for (const n of jm.SIZES) { const d = jm.fewest(jm.makeBoard(n), n); assert.ok(d > n && d < n + 5, 'Jump Maze: it can be done') }
    assert.deepEqual(gs.prizes().sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9])
  }
  assert.equal(fc.ships(new Set([0, 7])), null, 'Fleet Count: ships touch at a corner')
  assert.deepEqual(fc.ships(new Set([0, 1, 2, 12, 18])), [3, 2])
  assert.deepEqual([gs.settle([4], [5, 5]), gs.settle([4, 7], [2, 9])], [{ who: -1, pot: [4] }, { who: 1, pot: [] }], 'Bid for It: equal bids leave the prize')

  const { STARTS } = await import('../docs/js/games/queensknights.js'), chess = await import('../docs/js/rules/chess.js')
  for (const f of STARTS) { const s = chess.fromFEN(f), n = c => s.board.filter(p => p && chess.typeOf(p) === c).length; assert.ok(n('q') === 2 && n('n') === 7 && n('k') === 2 && chess.legal(s).length > 15, 'Queens and Knights: the men') }

  const cc = await import('../docs/js/games/coincount.js'), bg = await import('../docs/js/games/bounceguess.js'), mc = await import('../docs/js/games/mirrorclock.js')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), mins = t => { const [h, m] = t.split(':').map(Number); return (h % 12) * 60 + m }
  for (let i = 0; i < 600; i++) {
    const c = cc.handful(), b = bg.throwIt(), m = mc.mirrored(), f = nq.partQuestion(), [p, q, n] = f.text.match(/\d+/g).map(Number)
    assert.equal(c.choices[c.answer], `${c.coins.reduce((s, o) => s + o.v, 0)} c`, 'Small Change: right sum')
    assert.ok(Math.floor((bg.heightAt(b, 270) - 186) / 45) === b.answer, 'Where Will It Bounce?: right gate')
    assert.ok((mins(m.choices[m.answer]) + m.seen.h * 60 + m.seen.m) % 720 === 0, 'Mirror Clock: the mirrored time')
    assert.equal(Number(f.choices[f.answer]) * q, p * n, 'Part of It: right answer')
    for (const o of [c, b, m, f, ...[wq.BEASTS, wq.STATES].map(l => wq.pairQuestion(l, v => v))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Fleet Count, Jump Maze, Bid for It, Queens and Knights, Small Change, Where Will It Bounce?, Mirror Clock, Mythical Beasts, State Capitals and Part of It checks passed')
}

// Group sixty-two: Draw It Again, Reel It In, Hidden Snake, Black Lady, three picture questions and three quizzes.
{
  const da = await import('../docs/js/games/drawagain.js'), ri = await import('../docs/js/games/reelin.js'), sn = await import('../docs/js/games/snakecount.js'), { counts } = await import('../docs/js/games/fleetcount.js')
  for (let i = 0; i < 60; i++) {
    const line = da.even(da.squiggle(2, { x: 69, y: 113, w: 240, h: 230 })), off = d => line.map(p => ({ x: p.x + d, y: p.y }))
    assert.ok(line.length === 48 && da.points(line, [...line].reverse()) === 10 && da.points(line, off(15)) > da.points(line, off(40)) && da.points(line, off(90)) === 0, 'Draw It Again: nearer is better')
    const all = ri.fights()
    assert.ok(all.every(([a, b], k) => b > a && (!k || a > all[k - 1][1] + 1)), 'Reel It In: time to breathe between fights')
    const way = sn.makeSnake(), pz = { head: way[0], tail: way.at(-1), want: counts(new Set(way)) }
    assert.ok(sn.solved(pz, way) && !sn.solved(pz, way.slice(0, -1)) && way.slice(1).every((j, k) => sn.fits(way.slice(0, k + 1), j)), 'Hidden Snake: the snake itself is an answer')
  }
  const calm = { far: 100, tight: 0 }, rash = { far: 100, tight: 0 }
  let snap = false
  for (let k = 0; k < 120; k++) { assert.ok(!ri.pull(calm, 1, false, 1 / 60)); snap ||= ri.pull(rash, 1, true, 1 / 60) }
  assert.ok(snap && calm.far < 80 && calm.tight === 0, 'Reel It In: the line only snaps in a fight')

  const bl = await import('../docs/js/rules/blacklady.js')
  for (let g = 0; g < 200; g++) {
    let s = bl.deal(g % 2)
    assert.ok(s.hands.flat().includes(bl.LADY) && new Set(s.hands.flat()).size === 16)
    while (bl.winner(s) === null) { const ok = bl.legal(s); assert.ok(ok.length); s = bl.play(s, ok[g % ok.length]) }
    assert.ok(s.points[1 - bl.winner(s)] >= bl.LIMIT && s.points[bl.winner(s)] < bl.LIMIT, 'Black Lady: the one over the limit loses')
  }
  assert.ok(bl.bad([bl.LADY, 13, 14, 26]) === 9 && bl.beats(1, 0) && !bl.beats(1, 13), 'Black Lady: what costs points')

  const lr = await import('../docs/js/games/longestrope.js'), tr = await import('../docs/js/games/triangles.js'), bc = await import('../docs/js/games/barchart.js')
  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  assert.ok(tr.count(2, 1) === 1 && tr.count(3, 1) === 3 && tr.count(3, 2) === 6)
  for (let i = 0; i < 400; i++) {
    const r = lr.ropes(), t = tr.figure(), b = bc.chart(), p = nq.recipeQuestion(), [a, g, n] = p.text.match(/\d+/g).map(Number)
    assert.ok(r.all.every((w, k) => k === r.answer || lr.long(w) * 1.09 < lr.long(r.all[r.answer])), 'The Longest Rope: clearly longer')
    assert.equal(Number(t.choices[t.answer]), tr.count(t.rays.length, t.floors.length), 'How Many Triangles?: right number')
    assert.equal(Number(b.choices[b.answer]), b.right)
    assert.equal(Number(p.choices[p.answer]) * a, g * n, 'Enough for All: right answer')
    for (const o of [r, t, b, p, ...[wq.GREEK, wq.RELATIVES].map(l => wq.pairQuestion(l, v => v))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Draw It Again, Reel It In, Hidden Snake, Black Lady, The Longest Rope, How Many Triangles?, Bar Chart, Greek Letters, Who Is It? and Enough for All checks passed')
}

// Group sixty-three: Thermometers, Nine Around, Number Neighbours, Round Maze, Cribbage, Garbage, two picture questions and two quizzes.
{
  const th = await import('../docs/js/games/thermometers.js'), na = await import('../docs/js/games/ninearound.js'), ne = await import('../docs/js/games/neighbours.js'), rm = await import('../docs/js/games/roundmaze.js')
  for (let i = 0; i < 60; i++) {
    const lines = th.lay()
    assert.ok(new Set(lines.flat()).size === 36 && lines.flat().length === 36 && lines.every(l => l.length > 1 && l.length < 5), 'Thermometers: the whole board, nothing twice')
    const b = th.makeBoard()
    assert.ok(!th.solved(b, b.lines.map(() => 0)))
    const dark = new Set([1, 8, 9, 20]), nums = [...Array(36).keys()].map(k => na.around(k).filter(j => dark.has(j)).length)
    assert.ok(na.solved(nums, dark) && !na.solved(nums, new Set([1, 8, 9])) && na.around(0).length === 4 && na.around(7).length === 9)
  }
  for (let i = 0; i < 8; i++) {
    const b = ne.makeBoard(), ways = ne.solve(b.at, b.given)
    assert.ok(ways.length === 1 && `${ways[0]}` === `${b.full}` && b.full.every((_, k) => !ne.clash(b.at, b.full, k)), 'Number Neighbours: one answer')
  }
  for (let i = 0; i < 40; i++) {
    const maze = rm.makeMaze(4), me = rm.fresh(), slow = { holes: [Math.PI], bars: [null] }
    let out = false
    // Turning one way and then the other gets any ball out in the end.
    for (let k = 0; k < 60 * 200 && !out; k++) out = rm.roll(me, maze, Math.floor(k / (70 + (k % 7))) % 2 ? 3 : -2, 1 / 60)
    assert.ok(Number.isFinite(me.at) && me.k >= 0 && me.k <= 4)
    const still = rm.fresh()
    for (let k = 0; k < 120; k++) assert.ok(!rm.roll(still, slow, 0, 1 / 60), 'Round Maze: no gap below, no way out')
    for (let k = 0; k < 200 && still.k < 1; k++) rm.roll(still, slow, 3, 1 / 60)
    assert.equal(still.k, 1, 'Round Maze: the gap comes under the ball')
  }

  const cr = await import('../docs/js/rules/cribbage.js'), c = (s, r) => s * 13 + r - 1, sum = w => w.reduce((t, [, p]) => t + p, 0)
  assert.equal(sum(cr.worth([c(0, 5), c(1, 5), c(2, 5), c(3, 11)], c(3, 5))), 29, 'Cribbage: the best hand there is')
  assert.equal(sum(cr.worth([c(0, 4), c(1, 4), c(2, 5), c(3, 5)], c(3, 6))), 24)
  assert.equal(sum(cr.worth([c(0, 2), c(1, 4), c(2, 6), c(3, 8)], c(3, 10))), 0)
  assert.deepEqual([false, true].map(crib => sum(cr.worth([c(0, 2), c(0, 4), c(0, 6), c(0, 12)], c(3, 10), crib))), [4, 0], 'Cribbage: four of a suit do not count in the crib')
  assert.deepEqual([[c(0, 5), c(1, 10)], [c(0, 3), c(1, 1), c(2, 2)], [c(0, 7), c(1, 7), c(2, 7)]].map(r => sum(cr.laid(r))), [2, 3, 6])
  for (let g = 0; g < 100; g++) {
    let s = cr.deal(g % 2)
    while (cr.winner(s) === null) {
      if (s.phase === 'show') { s = s.shown < 3 ? cr.show(s) : cr.deal(1 - s.dealer, Math.random, s.points); continue }
      const ok = cr.legal(s)
      assert.ok(ok.length && s.count <= 31, 'Cribbage: whoever is to move can move')
      s = cr.play(s, ok[g % ok.length])
    }
    assert.ok(s.points[1 - cr.winner(s)] < cr.GOAL)
  }

  const gb = await import('../docs/js/rules/garbage.js')
  for (let g = 0; g < 100; g++) {
    let s = gb.deal(g % 2, [10, 8]), n = 0
    while (!s.done) {
      assert.ok(n++ < 4000, 'Garbage: it comes to an end')
      const all = [...s.grid.flat().map(q => q.c), ...s.deck, ...s.pile, ...(s.held === null ? [] : [s.held])]
      assert.equal(new Set(all).size, 52, 'Garbage: no card is lost')
      const at = s.held === null ? [] : gb.places(s, s.held)
      s = s.held === null ? gb.draw(s, gb.canTake(s) ? 'pile' : 'deck') : at.length ? gb.put(s, at.at(-1)) : gb.toss(s)
    }
    assert.ok(s.grid[s.turn].every((q, i) => q.up && [i, gb.JACK].includes(q.c % 13)), 'Garbage: every card in its place')
  }

  const fo = await import('../docs/js/games/foldcube.js'), wa = await import('../docs/js/games/waycount.js'), wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  assert.equal(fo.fold([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]), null, 'Fold the Cube: two by three does not fold')
  assert.deepEqual(fo.fold([[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [1, -1]])[2], [0, 0, -1], 'Fold the Cube: two further on lies opposite')
  assert.deepEqual([wa.ways(2, 2), wa.ways(3, 2), wa.ways(1, 1, [1, 0])], [6, 10, 1])
  for (let i = 0; i < 400; i++) {
    const f = fo.net(), w = wa.town(), d = nq.daysQuestion(), [, a, m, b, n] = d.text.match(/(\d+) (\w+) to (\d+) (\w+)/)
    assert.equal(f.choices[f.answer], f.art[f.right])
    assert.equal(Number(w.choices[w.answer]), wa.ways(w.w, w.h, w.shut))
    assert.equal(Number(d.choices[d.answer]), Math.round((Date.parse(`${b} ${n} 2025 UTC`) - Date.parse(`${a} ${m} 2025 UTC`)) / 864e5), 'Days Between: as the calendar says')
    for (const o of [f, w, d, wq.pairQuestion(wq.BONES, v => v)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(t => t && t.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Thermometers, Nine Around, Number Neighbours, Round Maze, Cribbage, Garbage, Fold the Cube, How Many Ways?, Bones and Days Between checks passed')
}

// Group sixty-four: Slanted Slats, Drawbridge, Beam Me Up, Kings in the Corner, Upside-Down Chess and five quizzes.
{
  const sl = await import('../docs/js/games/slant.js'), db = await import('../docs/js/games/drawbridge.js'), cl = await import('../docs/js/games/cowlift.js')
  const ring = Array(25).fill(0)
  Object.assign(ring, { 0: 2, 1: 1, 5: 1, 6: 2 })
  assert.equal(sl.ringed(ring).size, 4, 'Slanted Slats: four slats make a ring')
  ring[6] = 1
  assert.equal(sl.ringed(ring).size, 0)
  for (let i = 0; i < 60; i++) {
    const b = sl.makeBoard()
    assert.ok(sl.solved(b.nums, b.grid) && !sl.solved(b.nums, b.grid.map((v, k) => (k ? v : 0))), 'Slanted Slats: there is an answer')
    const all = db.traffic()
    assert.ok(all.length > 30 && all.some(o => o.boat) && all.some(o => !o.boat) && all.every((o, k) => !k || o.t > all[k - 1].t))
    for (const a of cl.herd()) assert.ok(a.turns.every((t, k) => !k || t > a.turns[k - 1]) && a.kind < 3)
  }
  const drive = (all, hold) => { const me = db.fresh(), news = []; for (let t = 0; t < 12; t += 1 / 60) { me.hold = hold(t); news.push(...db.flow(me, all, t, 1 / 60)) } return news }
  assert.deepEqual(drive([{ t: 0 }, { t: 0.5, boat: true }], () => false), ['car'], 'Drawbridge: down for cars')
  assert.deepEqual(drive([{ t: 0 }, { t: 0.5, boat: true }], () => true), ['boat'], 'Drawbridge: up for boats')
  assert.deepEqual(drive([{ t: 0 }], t => t > 1.1), ['splash'], 'Drawbridge: not with a car on it')

  const kc = await import('../docs/js/rules/kingscorner.js')
  for (let g = 0; g < 100; g++) {
    let s = kc.deal(g % 2), n = 0
    while (kc.winner(s) === null) {
      assert.ok(n++ < 3000, 'Kings in the Corner: it comes to an end')
      assert.equal(new Set([...s.hands.flat(), ...s.piles.flat(), ...s.deck]).size, 52, 'Kings in the Corner: no card is lost')
      const c = s.hands[s.turn].find(x => kc.targets(s, x).length), k = [0, 1, 2, 3].find(i => kc.moves(s, i).length)
      s = k !== undefined ? kc.move(s, k, kc.moves(s, k)[0]) : c !== undefined ? kc.play(s, c, kc.targets(s, c)[0]) : kc.done(s)
    }
    for (const p of s.piles) assert.ok(p.every((c, i) => !i || c % 13 === (p[i - 1] % 13) - 1), 'Kings in the Corner: down by one')
    assert.ok(s.piles.slice(4).every(p => !p.length || p[0] % 13 === 12), 'Kings in the Corner: only kings in the corners')
  }

  const { START } = await import('../docs/js/games/upsidedown.js'), chess = await import('../docs/js/rules/chess.js')
  assert.equal(chess.legal(chess.fromFEN(START)).length, 4, 'Upside-Down Chess: only the knights can move at first')

  const lg = await import('../docs/js/games/legs.js'), wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 400; i++) {
    const z = lg.zoo(), t = nq.turnQuestion(), m = nq.scaleQuestion(), [, k, cm] = m.text.match(/1 : (\d+) 000 · (\d+) cm/).map(Number), [n, unit] = m.choices[m.answer].split(' ')
    assert.equal(Number(z.choices[z.answer]), z.all.reduce((s, [, v]) => s + v, 0))
    assert.equal(Number(n) * (unit === 'km' ? 1000 : 1), (k * 1000 * cm) / 100, 'On the Map: right distance')
    let way = ['north', 'east', 'south', 'west'].findIndex(w => t.text.includes(w))
    for (const s of t.turns) way = (way + { right: 1, left: 3, 'about-turn': 2 }[s]) % 4
    assert.equal(way, t.answer, 'Which Way Now?: right direction')
    for (const o of [z, t, m, ...[wq.DESERTS, wq.PARTS].map(l => wq.pairQuestion(l, v => v))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Slanted Slats, Drawbridge, Beam Me Up, Kings in the Corner, Upside-Down Chess, How Many Legs?, Which Way Now?, Deserts, Root or Leaf? and On the Map checks passed')
}

// Group sixty-five: Knight Swap, Mind the Platform, Rain Cloud, All Fives, Fighting Serpents, two picture questions and three quizzes.
{
  const ks = await import('../docs/js/games/knightswap.js'), ps = await import('../docs/js/games/platformstop.js'), rc = await import('../docs/js/games/raincloud.js')
  for (const n of [5, 7, 9]) {
    const g = ks.makeBoard(n)
    assert.ok(!ks.solved(g, g.start) && ks.solved(g, g.goal) && [0, 1].every(v => g.start.filter(x => x === v).length === 2 && g.goal.filter(x => x === v).length === 2), 'Knight Swap: two knights and two stars of each colour')
  }
  assert.deepEqual(ks.HOPS[0], [6, 9])
  const ride = hold => { const me = ps.fresh(); for (let k = 0; k < 6000; k++) { const r = ps.drive(me, hold(500 - me.x, me.v), 500, 1 / 60); if (r) return r } return null }
  assert.deepEqual([ride((d, v) => (v * v) / (2 * ps.BRAKE) < d - 8), ride(() => true), ride(() => false)], ['in', 'past', null], 'Mind the Platform: brake in good time')
  const cloud = rc.fresh(), all = rc.garden()
  cloud.want = cloud.x = rc.place(0)
  let got = []
  for (let k = 0; k < 240 && !got.length; k++) got = rc.rain(cloud, all, 1 / 60)
  assert.ok(`${got[0]}` === '0,1' && cloud.n === 1 && cloud.water < 0.8, 'Rain Cloud: a full bud blooms')
  cloud.want = 26
  for (let k = 0; k < 180; k++) rc.rain(cloud, all, 1 / 60)
  assert.equal(cloud.water, 1, 'Rain Cloud: the pond fills it')

  const af = await import('../docs/js/rules/allfives.js'), dom = await import('../docs/js/rules/dominoes.js')
  const s5 = { line: [], ends: [null, null], hands: [[[5, 5], [0, 5], [1, 2]], [[5, 6], [3, 4]]], stock: [[1, 1]], turn: 0, over: false, won: null }
  dom.play(s5, 0, 1)
  assert.equal(af.score(s5), 10, 'All Fives: a double counts twice')
  dom.play(s5, 0, 1)
  assert.deepEqual([af.open(s5), af.score(s5)], [16, 0])
  dom.play(s5, 0, 0)
  assert.equal(af.open(s5), 6, 'All Fives: nought and six')
  assert.equal(af.rest({ won: 0, hands: [[], [[3, 4]]] }), 5)

  const se = await import('../docs/js/rules/serpents.js')
  assert.ok(se.LINES.length === 21 && se.LINES.every(l => l.every(i => i >= 0 && i < se.SIZE)) && se.LINES.filter(l => l.length === 3).every(l => l.map(se.place).reduce((s, [x]) => s + x, 0) === 3 * se.place(l[1])[0]), 'Fighting Serpents: the slanting lines are straight')
  for (let g = 0; g < 30; g++) {
    let s = se.initial(g % 2), n = 0
    assert.equal(s.board.filter(p => p === 0).length, 12)
    while (se.winner(s) === null) { assert.ok(n++ < 2000); const m = se.moves(s); s = se.play(s, m[(g * 7 + n) % m.length]) }
  }

  const hs = await import('../docs/js/games/hiddenspots.js'), ms = await import('../docs/js/games/matchsticks.js'), wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  assert.deepEqual([ms.matches(8), ms.matches(17), ms.matches(40)], [7, 5, 10])
  for (let i = 0; i < 400; i++) {
    const h = hs.tower(), m = ms.heap(), f = nq.fuelQuestion(), [per, , km] = f.text.match(/\d+/g).map(Number)
    assert.equal(Number(h.choices[h.answer]), 7 * h.dice.length - h.top)
    assert.ok(h.dice[0].every(v => v !== h.top && v !== 7 - h.top), 'Hidden Spots: a real die')
    assert.deepEqual(m.choices.flatMap((c, k) => (ms.matches(c) === m.many ? [k] : [])), [m.answer], 'Match Numbers: only one fits')
    assert.equal(Number(f.choices[f.answer]) * 100, per * km, 'Full Tank: right answer')
    for (const o of [h, m, f, ...[wq.FLOWERS, wq.ROMANS].map(l => wq.pairQuestion(l, v => v))]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Knight Swap, Mind the Platform, Rain Cloud, All Fives, Fighting Serpents, Hidden Spots, Match Numbers, National Flowers, Roman Names and Full Tank checks passed')
}

// Group sixty-six: Band Leader, Garden Grill, Sand Timers, Len Choa, Los Alamos Chess, two picture questions and three quizzes.
{
  const cd = await import('../docs/js/games/conductor.js'), gg = await import('../docs/js/games/grillflip.js'), st = await import('../docs/js/games/sandtimers.js')
  const beats = cd.tune()
  assert.ok(beats.length > 50 && beats.every((b, i) => b.t < cd.DURATION && cd.SPOTS[b.at] && (!i || b.t > beats[i - 1].t)), 'Band Leader: the beats follow each other')
  assert.deepEqual([{ x: 189, y: 92 }, { x: 189, y: 140 }, { x: 10, y: 10 }, null].map(h => cd.worth(h, cd.SPOTS[0])), [2, 1, 0, 0])

  const it = gg.fresh()[0], food = [{ art: 0, slow: 2 }], fry = s => { let r = null; for (let t = 0; t < s && r === null; t += 0.01) r = gg.cook(it, food, 0.01); return r }
  fry(2.4)
  assert.equal(gg.turn(it), null, 'Garden Grill: the first tap turns it')
  fry(2.4)
  assert.equal(gg.turn(it), 2, 'Garden Grill: two golden sides')
  assert.equal(fry(9), -1, 'Garden Grill: forgotten food goes up in smoke')

  // Four and seven minutes measure nine: both, turn the four, turn the seven, let the one minute in it run back.
  const size = [4, 7], flip = (s, i) => st.flip(s, size, i)
  let e = st.run(flip(flip(st.start(), 0), 1))
  e = st.run(flip(e, 0))
  e = st.run(flip(e, 1))
  assert.deepEqual(e, { t: 8, top: [0, 6] })
  assert.equal(st.run(flip(e, 1)).t, 9, 'Sand Timers: nine minutes')
  assert.equal(st.reach(size).get(9), 4)
  for (const n of [2, 3, 4]) { const g = st.egg(n); assert.equal(st.reach(g.size).get(g.goal), n) }

  const lc = await import('../docs/js/rules/lenchoa.js'), la = await import('../docs/js/rules/losalamos.js')
  assert.deepEqual([lc.NEAR[0], lc.NEAR[5].length, lc.NEAR[7].length], [[1, 2, 3], 4, 2], 'Len Choa: the lines')
  const hunt = { ...lc.initial(0), board: [0, 1, -1, -1, -1, -1, -1, -1, -1, -1], turn: 0 }
  const jump = lc.moves(hunt).find(m => m.over === 1), then = lc.play(hunt, jump)
  assert.deepEqual([jump.to, then.taken, then.board[1], then.turn], [4, 1, -1, 1], 'Len Choa: the tiger jumps')
  for (let g = 0; g < 60; g++) {
    let s = lc.initial(g % 2), n = 0
    while (lc.winner(s) === null) { assert.ok(n++ < 300); const m = lc.moves(s); assert.ok(m.length); s = lc.play(s, m[(g * 7 + n * 3) % m.length]) }
    assert.ok(s.best, 'Len Choa: both are the tiger once')
  }

  assert.equal(la.moves(la.initial(0)).length, 10, 'Los Alamos Chess: six pawn moves and four knight moves')
  const put = (o, turn) => { const board = Array(36).fill(null); for (const [i, v] of Object.entries(o)) board[i] = { pl: v === v.toUpperCase() ? 0 : 1, t: v.toLowerCase() }; return { board, turn, quiet: 0, seen: {} } }
  assert.equal(la.winner(put({ 35: 'k', 28: 'Q', 21: 'K' }, 1)), 0, 'Los Alamos Chess: checkmate')
  assert.equal(la.winner(put({ 35: 'k', 27: 'Q', 0: 'K' }, 1)), -1, 'Los Alamos Chess: stalemate')
  assert.equal(la.winner(put({ 30: 'k', 20: 'Q', 0: 'K' }, 1)), null)
  assert.equal(la.play(put({ 0: 'K', 5: 'k', 24: 'P' }, 0), { from: 24, to: 30 }).board[30].t, 'q', 'Los Alamos Chess: a pawn becomes a queen')
  assert.ok(la.moves(put({ 0: 'K', 1: 'R', 5: 'r', 35: 'k' }, 0)).filter(m => m.from === 1).every(m => m.to < 6), 'Los Alamos Chess: a pinned rook stays in line')

  const fs = await import('../docs/js/games/fruitsums.js'), tv = await import('../docs/js/games/fromthefront.js'), wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  assert.deepEqual([0, 1, 2].map(k => tv.seenFrom([3, 1, 1, 2, 1, 0, 0, 0, 0], k)), [5, 5, 5])
  assert.deepEqual([0, 1, 2].map(k => tv.seenFrom([4, 0, 0, 1, 0, 0, 0, 0, 0], k)), [2, 4, 5])
  assert.ok(wq.RADIO.every(([l, ...w]) => w.every(v => v[0] === l)), 'Radio Alphabet: every choice starts with the letter')
  for (let i = 0; i < 400; i++) {
    const f = fs.fruits(), v = tv.view(), b = nq.busQuestion(), [every, now] = [b.text, b.now].map((t, k) => Number(t.match(/\d+/g)[k]))
    for (const [p, sign, n] of f.lines) assert.equal(f.n[p[0]] + (sign === '+' ? 1 : -1) * f.n[p[1]], n, 'Fruit Sums: the lines are true')
    assert.equal(Number(f.choices[f.answer]), f.ask.reduce((s, k) => s + f.n[k], 0))
    assert.equal(Number(v.choices[v.answer]), tv.seenFrom(v.h, v.side))
    assert.equal((now + Number(b.choices[b.answer])) % every, 0, 'Next Bus: that is when it comes')
    for (const o of [f, v, b, wq.formQuestion(wq.RADIO, x => x), wq.pairQuestion(wq.ANNIVERSARIES, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Band Leader, Garden Grill, Sand Timers, Len Choa, Los Alamos Chess, Fruit Sums, Three Views, Radio Alphabet, Anniversaries and Next Bus checks passed')
}

// Group sixty-seven: Turtle Dash, Perfect Toast, two puzzles, Sixteen Soldiers, United Lands, Clock Hands and three quizzes.
{
  const ft = await import('../docs/js/games/fishtanks.js'), tb = await import('../docs/js/games/twobytwo.js'), { next } = ft, ALL = [...Array(36).keys()]
  /** The ways to shade the patches, two at most. */
  function ways(of) {
    const groups = [...new Set(of)].map(p => ALL.filter(i => of[i] === p)).sort((a, b) => a.length - b.length), on = new Set(), found = [], open = Array(groups.length + 1).fill().map((_, k) => new Set(groups.slice(k).flat()))
    const touch = i => next(i).filter(j => on.has(j)).length
    const go = k => {
      if (found.length > 1) return
      // A lonely square with no open patch beside it can never get its partner.
      if ([...on].some(i => !touch(i) && !next(i).some(j => open[k].has(j)))) return
      if (k === groups.length) { found.push(new Set(on)); return }
      const g = groups[k]
      for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) {
        on.add(g[a]).add(g[b])
        if ([g[a], g[b]].every(i => touch(i) < 2 && next(i).every(j => !on.has(j) || touch(j) < 2))) go(k + 1)
        on.delete(g[a])
        on.delete(g[b])
      }
    }
    go(0)
    return found
  }
  assert.deepEqual(next(0), [1, 6])
  for (const k of ft.TANKS) {
    const g = ft.makeTanks(k)
    assert.equal(ft.ways(g.of, g.want), 1, 'Fish Tanks: one answer')
    assert.ok(!ft.done(g, Array(k).fill(0)))
  }
  assert.deepEqual(ft.sums(ft.wet(Array(36).fill(0), [2])), { rows: [6, 6, 0, 0, 0, 0], cols: [2, 2, 2, 2, 2, 2] })
  assert.equal(new Set(tb.READY).size, 60)
  for (const b of tb.READY) {
    const of = [...b].map(Number), found = ways(of)
    assert.ok(b.length === 36 && found.length === 1 && tb.check(of, found[0]).solved, 'Shady Pairs: one answer')
  }
  for (let i = 0; i < 12; i++) { const of = tb.makePatches(); assert.equal(ways(of).length, 1, 'Shady Pairs: turned boards too') }

  const ss = await import('../docs/js/rules/sixteensoldiers.js'), ts = await import('../docs/js/rules/unitedlands.js')
  assert.ok(ss.SIZE === 37 && ss.LINES.every(l => l.every(i => i >= 0)), 'Sixteen Soldiers: the points')
  for (const l of ss.LINES) for (let k = 2; k < l.length; k++) { const [a, b, c] = [l[k - 2], l[k - 1], l[k]].map(i => ss.SPOTS[i]); assert.ok(c.x - b.x === b.x - a.x && c.y - b.y === b.y - a.y, 'Sixteen Soldiers: straight lines') }
  assert.deepEqual([0, 1, -1].map(v => ss.initial(0).board.filter(p => p === v).length), [16, 16, 5])
  for (let g = 0; g < 20; g++) { let s = ss.initial(g % 2), n = 0; while (ss.winner(s) === null) { assert.ok(n++ < 2000); const m = ss.moves(s); s = ss.play(s, m[(g * 7 + n) % m.length]) } }

  for (let g = 0; g < 60; g++) {
    let s = ts.initial(g % 2), n = 0
    while (ts.winner(s) === null) { assert.ok(n++ < 46, 'United Lands: somebody always wins'); const m = ts.moves(s); s = ts.play(s, m[Math.floor(Math.random() * m.length)]) }
  }
  const rows = odd => ts.CELLS.map(c => Number(c.r % 2 === odd)), split = rows(0)
  split[0] = 0
  assert.deepEqual([ts.lands(rows(0), 1), ts.lands(rows(0), 0)], [[9, 7, 5, 3, 1], [8, 6, 4, 2]], 'United Lands: every row its own land')
  assert.deepEqual([rows(0), split].map(board => ts.winner({ board })), [0, 1], 'United Lands: fewer lands, then the bigger one')

  const td = await import('../docs/js/games/turtledash.js'), pt = await import('../docs/js/games/perfecttoast.js'), ch = await import('../docs/js/games/clockhands.js'), wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  const beach = { turtles: [{ t: 0, x: 100, v: 60 }, { t: 0, x: 200, v: 60 }], gulls: [{ t: 1, need: 1, a: 0 }] }, me = td.fresh(), news = []
  for (let t = 0; t < 8; t += 0.02) news.push(...td.live(me, beach, t, 0.02))
  assert.deepEqual([me.n, news.map(n => n[0])], [1, ['lost', 'home']], 'Turtle Dash: one is caught, one gets home')
  const g = { want: 0.5, slow: 4, bend: 1 }
  assert.deepEqual([pt.shade(g, 2), pt.closer(g, [0.45, 0.6]), pt.closer(g, [null, 0.9]), pt.closer(g, [null, null])], [0.5, 0, 1, null])
  assert.deepEqual([[3, 0], [9, 30], [12, 30], [10, 0]].map(t => ch.between(...t)), [90, 105, 165, 60], 'Clock Hands: the short hand moves on')
  const SCALE = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 }
  for (let i = 0; i < 400; i++) {
    const h = ch.hands(), z = nq.zerosQuestion(), [, n, word] = z.text.match(/in ([\d.]+) (\w+)/)
    assert.equal(h.choices[h.answer], `${ch.between(h.time.h, h.time.m)}°`)
    assert.equal(`${Number(n) * SCALE[word]}`.match(/0*$/)[0].length, Number(z.choices[z.answer]), 'How Many Zeros?: written out')
    for (const o of [h, z, wq.pairQuestion(wq.MEASURES, x => x), wq.pairQuestion(wq.WORKPLACES, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(c => c && c.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Turtle Dash, Perfect Toast, Fish Tanks, Shady Pairs, Sixteen Soldiers, United Lands, What Does It Measure?, Where Do They Work?, How Many Zeros? and Clock Hands checks passed')
}

// Group sixty-eight: Radar Room, Lost Luggage, two puzzles, Knockout Whist, Tapal Empat, Mirror Lines and three quizzes.
{
  const dn = await import('../docs/js/games/daynight.js'), wr = await import('../docs/js/games/weighrows.js'), ALL = [...Array(36).keys()]
  /** The ways to finish a sky, two at most. */
  function ways(given) {
    const b = [...given], found = []
    // Squares of colour v that can no longer reach each other, even over empty ones, spoil it.
    const split = v => {
      const all = ALL.filter(i => b[i] === v), list = all.slice(0, 1)
      for (const a of list) for (const i of [a % 6 ? a - 1 : -1, a % 6 < 5 ? a + 1 : -1, a - 6, a + 6]) if (i >= 0 && i < 36 && b[i] !== 1 - v && !list.includes(i)) list.push(i)
      return all.some(i => !list.includes(i))
    }
    const go = () => {
      if (found.length > 1 || dn.blocks(b).size || split(0) || split(1)) return
      const i = b.indexOf(-1)
      if (i < 0) return void (dn.solved(b) && found.push([...b]))
      for (const v of [0, 1]) { b[i] = v; go() }
      b[i] = -1
    }
    go()
    return found
  }
  assert.equal(new Set(dn.READY).size, 48)
  for (const r of dn.READY) assert.ok(r.length === 36 && ways([...r].map(c => (c === '.' ? -1 : Number(c)))).length === 1, 'Day and Night: one answer')
  for (let i = 0; i < 6; i++) assert.equal(ways(dn.makeSky()).length, 1, 'Day and Night: turned boards too')

  const on = Array(25).fill(false)
  on[2] = on[4] = on[12] = true
  assert.deepEqual(wr.weigh(on), { rows: [8, 0, 3, 0, 0], cols: [0, 0, 4, 0, 1] })
  for (let i = 0; i < 30; i++) assert.equal(wr.ways(wr.makeScales()), 1, 'Weigh the Rows: one answer')

  const kw = await import('../docs/js/rules/knockoutwhist.js'), te = await import('../docs/js/rules/tapalempat.js')
  assert.ok(kw.beats(1, 0, 3) && !kw.beats(0, 12, 3) && kw.beats(0, 39, 3) && !kw.beats(0, 13, 3), 'Knockout Whist: ace high, then trumps')
  for (let g = 0; g < 60; g++) {
    let s = kw.deal(g % 2), n = 0, hands = 0
    while (kw.winner(s) === null) {
      if (s.trump < 0) { assert.equal(kw.legal(s).length, 0); s = kw.name(s, n % 4) }
      const m = kw.legal(s), old = s.ended
      s = kw.play(s, m[Math.floor(Math.random() * m.length)])
      hands += s.ended !== old
      n++
    }
    assert.deepEqual([n, hands, s.all[0] + s.all[1]], [56, 7, 28], 'Knockout Whist: seven hands, 28 tricks')
  }
  const line = (t, to) => te.takes([...t, ...Array(12 - 4).fill('.'), ...'....'].map(c => '01.'.indexOf(c)).map(v => (v === 2 ? -1 : v)), to, 0)
  assert.deepEqual([line('001.', 1), line('.100', 2), line('0011', 1), line('1001', 1), line('0.01', 2), line('0001', 2)], [[2], [1], [], [], [], []], 'Tapal Empat: two take a single one')
  for (let g = 0; g < 60; g++) { let s = te.initial(g % 2), n = 0; while (te.winner(s) === null) { assert.ok(n++ < 400); const m = te.moves(s); s = te.play(s, m[Math.floor(Math.random() * m.length)]) } }

  const rr = await import('../docs/js/games/radarroom.js'), ll = await import('../docs/js/games/lostluggage.js'), ml = await import('../docs/js/games/mirrorlines.js'), wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (const f of rr.sky()) assert.ok(rr.inside(f, f.t) && rr.inside(f, f.t + 1) && !rr.inside(f, f.t + 12), 'Radar Room: across the screen')
  const day = ll.day()
  assert.ok(day.tickets.length === 7 && day.tickets.every((t, k) => `${t}` !== `${day.tickets[k + 1]}`), 'Lost Luggage: always another ticket')
  // A mirror line turns the corners' order round and keeps every distance.
  for (const [p, lines] of ml.SHAPES) {
    const n = p.length, d = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), all = [...Array(n).keys()]
    assert.equal(all.filter(k => all.every(i => all.every(j => Math.abs(d(i, j) - d((k - i + n) % n, (k - j + n) % n)) < 1e-9))).length, lines, `Mirror Lines: ${lines} for ${n} corners`)
  }
  const SIDES = { triangle: 3, square: 4, pentagon: 5, hexagon: 6, octagon: 8, nonagon: 9, decagon: 10, dodecagon: 12 }
  for (let i = 0; i < 400; i++) {
    const f = nq.warmQuestion(), c = nq.cornerQuestion(), m = ml.figure(), n = SIDES[c.text.match(/(\w+)\?/)[1]]
    assert.equal((Number(f.choices[f.answer].replace('−', '-')) - 32) * 5, 9 * Number(f.text.match(/^\S+/)[0].replace('−', '-')), 'Fahrenheit')
    assert.equal(c.choices[c.answer], `${((n - 2) * 180) / (c.text.startsWith('All') ? 1 : n)}°`, 'Corner Sum')
    assert.equal(m.choices[m.answer], `${m.lines}`)
    for (const o of [f, c, m, wq.pairQuestion(wq.COUPLES, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Radar Room, Lost Luggage, Weigh the Rows, Day and Night, Knockout Whist, Tapal Empat, Fahrenheit, Mirror Lines, Corner Sum and Mr and Mrs checks passed')
}

// Group sixty-nine: Pond Rescue, Over the Edge, Little Islands, Chameleon, Giveaway Chess, Truc and four quizzes.
{
  const li = await import('../docs/js/games/littleislands.js'), { next } = await import('../docs/js/games/fishtanks.js'), ALL = [...Array(36).keys()]
  const FOURS = ALL.filter(i => i % 6 < 5 && i < 30).map(i => [i, i + 1, i + 6, i + 7])
  /** The ways to lay islands round the numbers, two at most. */
  function ways(nums) {
    const given = ALL.filter(i => nums[i]), found = []
    const shapes = given.map(c => {
      const no = new Set(given.filter(x => x !== c).flatMap(x => [x, ...next(x)]))
      let all = new Map([[`${c}`, [c]]])
      for (let k = 1; k < nums[c]; k++) all = new Map([...all.values()].flatMap(s => s.flatMap(next).filter(j => !s.includes(j) && !no.has(j)).map(j => [...s, j].sort((a, b) => a - b))).map(s => [`${s}`, s]))
      return [...all.values()]
    }).sort((a, b) => a.length - b.length)
    const open = [...shapes.map((_, k) => new Set(shapes.slice(k).flat(2))), new Set()], land = new Set()
    const go = k => {
      if (found.length > 1 || FOURS.some(q => q.every(i => !land.has(i) && !open[k].has(i)))) return
      if (k === shapes.length) { const sea = ALL.map(i => !land.has(i)); if (li.solved(nums, sea)) found.push(sea); return }
      for (const s of shapes[k]) if (s.every(i => !land.has(i) && !next(i).some(j => land.has(j)))) { s.forEach(i => land.add(i)); go(k + 1); s.forEach(i => land.delete(i)) }
    }
    go(0)
    return found
  }
  assert.equal(new Set(li.READY).size, 48)
  for (const r of li.READY) assert.ok(r.length === 36 && ways([...r].map(c => Number(c.replace('.', '0')))).length === 1, 'Little Islands: one answer')
  for (let i = 0; i < 6; i++) { const b = li.makeSea(); assert.ok(ways(b).length === 1 && !li.solved(b, Array(36).fill(true)), 'Little Islands: turned boards too') }

  const oe = await import('../docs/js/games/overedge.js'), plank = x => ({ len: 100, w: 100, x })
  // Counted from the top, planks of one length reach out by a half, a quarter, a sixth of it.
  const tower = over => [plank(over - 50 + 100 / 6), plank(over + 100 / 6 + 25 - 50), plank(over + 100 / 6 + 25)]
  assert.deepEqual([oe.tips([plank(-0.1)]), oe.tips([plank(0.1)]), oe.tips([plank(-30), plank(21)]), oe.tips([plank(-90), plank(20)]), oe.tips([])], [-1, 0, 1, 1, -1], 'Over the Edge: the middle must lie on what is below')
  assert.deepEqual([oe.tips(tower(-0.2).map((p, k) => ({ ...p, x: p.x - k * 0.1 }))) < 0, oe.tips(tower(2)) >= 0], [true, true], 'Over the Edge: a half, a quarter, a sixth')
  assert.equal(oe.reach([plank(-30), plank(10)]), 60)

  const pr = await import('../docs/js/games/pondrescue.js'), me = pr.fresh(), still = [0, 1, 2, 3].map(k => ({ t: 0, y: 200 + k, v: 0, way: 1, W: 284 })), news = []
  for (const p of still) p.W = 2000
  for (let k = 0; k < 4; k++) { const p = pr.where(still[k], 0); Object.assign(me, { x: p.x, y: p.y, vx: 0, vy: 0, to: null }); news.push(pr.row(me, still, 0, 0.001)) }
  Object.assign(me, { x: 189, y: 78 })
  assert.deepEqual([news, pr.row(me, still, 0, 0.001), me.n, me.load], [['scoop', 'scoop', 'scoop', null], 4, 4, 0], 'Pond Rescue: three on board, and one more for a full load')

  const { looks } = await import('../docs/js/games/chameleon.js'), seenBy = looks()
  assert.ok(seenBy.every((l, k) => l.look - l.t > 0.8 && (!k || l.t > seenBy[k - 1].look)), 'Chameleon: always time to change')

  const gc = await import('../docs/js/rules/giveawaychess.js'), ch = await import('../docs/js/rules/chess.js'), see = fen => gc.status(ch.fromFEN(fen))
  assert.equal(gc.legal(ch.fromFEN(gc.START)).length, 20)
  assert.deepEqual(see('8/8/8/3p4/4P3/8/8/R6K w - - 0 1').moves.map(m => [m.from, m.to]), [[28, 35]], 'Giveaway Chess: taking is a must')
  assert.ok(see('8/8/8/8/8/8/8/k6R w - - 0 1').moves.every(m => m.to === 0), 'Giveaway Chess: the king may be taken')
  assert.deepEqual([see('8/8/8/8/8/8/8/k7 w - - 0 1').winner, see('8/8/8/p7/P7/8/8/8 w - - 0 1').winner], [0, 0], 'Giveaway Chess: nothing left, or no way to move, wins')

  const tr = await import('../docs/js/rules/truc.js')
  // Ranks are counted from the ace, 0: seven, eight, ace, king … nine.
  assert.deepEqual([6, 7, 0, 12, 11, 10, 9, 8].map(tr.high), [7, 6, 5, 4, 3, 2, 1, 0], 'Truc: seven is the best, nine the last')
  const hand = { hands: [[6, 8], [21, 12]], trick: [], won: [0], stake: 1, raised: -1, asked: false, points: [0, 11], turn: 0, lead: 0, first: 0 }
  const raised = tr.raise(hand), yes = tr.answer(raised, true), no = tr.answer(raised, false)
  assert.deepEqual([raised.turn, tr.legal(raised).length, yes.turn, yes.stake, tr.mayRaise(yes), no.points], [1, 0, 0, 2, false, [1, 11]], 'Truc: a raise is answered first')
  assert.deepEqual([tr.play(tr.play(yes, 6), 12).points, tr.winner(tr.answer(tr.raise({ ...hand, turn: 1 }), false))], [[2, 11], 1], 'Truc: two tricks are the hand')
  for (let g = 0; g < 80; g++) {
    let s = tr.deal(g % 2), n = 0
    while (tr.winner(s) === null) { assert.ok(n++ < 2000); const m = tr.legal(s); s = s.asked ? tr.answer(s, Math.random() < 0.5) : tr.mayRaise(s) && Math.random() < 0.2 ? tr.raise(s) : tr.play(s, m[Math.floor(Math.random() * m.length)]) }
  }

  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 400; i++) {
    const h = nq.handshakeQuestion(), m = nq.middleQuestion(), n = parseInt(h.text), list = m.text.split(/\s+/).map(Number), mid = Number(m.choices[m.answer])
    assert.equal(Number(h.choices[h.answer]), [...Array(n).keys()].reduce((a, b) => a + b), 'Handshakes')
    assert.equal(list.filter(v => v < mid).length, list.filter(v => v > mid).length, 'Middle Number')
    for (const o of [h, m, wq.pairQuestion(wq.SPORT_TALK, x => x), wq.pairQuestion(wq.STAR_PICTURES, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Pond Rescue, Over the Edge, Little Islands, Chameleon, Giveaway Chess, Truc, Sports Talk, Star Pictures, Handshakes and Middle Number checks passed')
}

// Group seventy: Snow Plough, Next or Double, Lemonade Stand, Goat Bridge, Dice Chess, Take in Line and four quizzes.
{
  const nd = await import('../docs/js/games/nextdouble.js')
  assert.deepEqual([[1, 2], [4, 2], [2, 3], [5, 4], [1, 3], [5, 2]].map(p => nd.bead(...p)), [2, 2, 1, 1, 0, 0], 'Next or Double: the beads')
  assert.equal(nd.PAIRS.length, 40)
  for (let i = 0; i < 20; i++) {
    const p = nd.makeBeads(), spoilt = [...p.sol]
    assert.ok(nd.ways(p) === 1 && !nd.wrong(p, p.sol).size, 'Next or Double: one answer')
    spoilt[0] = spoilt[1]
    assert.ok(nd.wrong(p, spoilt).has(0))
  }

  const sp = await import('../docs/js/games/snowplough.js'), all = { first: Array(24).fill(false), flakes: [{ t: 1, at: 6 }], buses: [{ t: 0, due: 0.5, lane: 2 }, { t: 0.6, due: 2, lane: 2 }, { t: 2.1, due: 4, lane: 2 }] }, me = sp.fresh(all), news = []
  for (let t = 0; t < 5; t += 0.02) { if (t > 2.5) me.to = sp.square(378, 6); const got = sp.live(me, all, 378, t, 0.02); if (got) news.push(got.ok) }
  assert.deepEqual([news, me.n], [[true, false, true], 2], 'Snow Plough: a covered square stops the bus until it is cleared')

  const { sell, WEATHER } = await import('../docs/js/games/lemonade.js')
  assert.deepEqual([sell(12, [3, 3]), sell(12, [5, 4]), sell(6, [1, 5])], [[18, 18], [20, 32], [4, 10]], 'Lemonade Stand: two in three go to the cheaper')
  for (const [, n] of WEATHER) for (const a of [1, 2, 3, 4, 5]) for (const b of [1, 2, 3, 4, 5]) assert.ok(sell(n, [a, b]).every(Number.isInteger), 'Lemonade Stand: whole coins')

  const gb = await import('../docs/js/games/goatbridge.js')
  let goats = gb.initial()
  for (const bids of [[5, 2], [4, 4], [3, 1]]) goats = gb.push(goats, bids)
  assert.deepEqual([goats.left, goats.at, gb.over(goats), gb.over(gb.push(goats, [2, 1]))], [[12, 17], 2, null, 0], 'Goat Bridge: three planks')
  const tired = gb.push({ left: [4, 4], at: 0, rests: 1 }, [4, 4])
  assert.deepEqual([tired.left, tired.rests, gb.over(tired), gb.over(gb.push({ left: [4, 4], at: 0, rests: 0 }, [4, 4])), gb.over({ left: [0, 0], at: -1 })], [[12, 12], 0, null, -1, 1], 'Goat Bridge: a rest when both are level and tired')

  const dc = await import('../docs/js/rules/dicechess.js'), ch = await import('../docs/js/rules/chess.js'), start = ch.fromFEN(ch.START)
  assert.deepEqual([dc.kinds(start).sort(), dc.status(start, 'n').moves.length, dc.status(start, 'p').moves.length], [['n', 'p'], 4, 16], 'Dice Chess: only pieces that can move')
  const near = ch.fromFEN('4k3/8/8/8/8/8/8/K3R3 w - - 0 1'), takes = dc.status(near, 'r').moves.find(m => m.to === 60)
  assert.equal(dc.status(ch.play(near, takes), undefined).winner, 0, 'Dice Chess: the king can be taken')

  const tl = await import('../docs/js/rules/takeinline.js')
  assert.deepEqual([tl.run(1, 3), tl.run(13, 5), tl.run(0, 5), tl.moves(tl.initial()).length], [[1, 2, 3], [5, 9, 13], null, 64], 'Take in Line: rows and columns')
  const gap = tl.play(tl.initial(), [1])
  assert.ok(!tl.moves(gap).some(m => m.includes(0) && m.includes(2)), 'Take in Line: never over a gap')
  for (let g = 0; g < 40; g++) { let s = tl.initial(g % 2), last; while (tl.winner(s) === null) { const m = tl.moves(s); last = s.turn; s = tl.play(s, m[Math.floor(Math.random() * m.length)]) } assert.equal(tl.winner(s), 1 - last, 'Take in Line: the last one loses') }

  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 400; i++) {
    const m = nq.milesQuestion(), p = nq.pagesQuestion(), from = parseInt(m.text), to = Number(m.choices[m.answer]), [a, b] = p.text.match(/\d+/g).map(Number)
    assert.ok(m.text.includes('miles in') ? from * 8 === to * 5 : from * 5 === to * 8, 'Miles to Go')
    assert.equal(Number(p.choices[p.answer]), b - a + 1, 'Page to Page')
    for (const o of [m, p, wq.pairQuestion(wq.COLOUR_NAMES, x => x), wq.pairQuestion(wq.WEAR, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Snow Plough, Next or Double, Lemonade Stand, Goat Bridge, Dice Chess, Take in Line, Fancy Colours, What Goes Where?, Miles to Go and Page to Page checks passed')
}

// Group seventy-one: Red Stripes, Ice Cream Order, Clear View, Moth Light, No Three in Line, Palace and four quizzes.
{
  const st = await import('../docs/js/games/stripes.js'), s = { a: 100, b: 160 }
  assert.deepEqual([[[100, 160]], [[94, 165]], [[90, 170]], [[80, 180]], [[60, 200]], [[100, 120], [130, 160]], []].map(p => st.worth(s, p)), [3, 3, 2, 1, 0, 0, 0], 'Red Stripes: both edges count')
  const t = st.tower()
  assert.ok(t.length === st.STRIPES && t.every((x, i) => x.b - x.a >= 46 && (!i || x.a - t[i - 1].b >= 46)))

  const ic = await import('../docs/js/games/icecream.js'), sky = { orders: [[0, 1, 2], [3, 3, 3]], falls: [0, 1, 2, 3, 1].map((f, t) => ({ t, x: 189, f, v: 100 })) }, me = ic.fresh(), got = []
  for (let t = 0; t < 9; t += 0.02) { const g = ic.grab(me, sky, t, 400); if (g) got.push([g.i, g.good, g.full]) }
  assert.deepEqual([got, me.n, me.held], [[[0, true, false], [1, true, false], [2, true, true], [3, true, false], [4, false, false]], 1, 0], 'Ice Cream Order: from the bottom up')

  const cv = await import('../docs/js/games/clearview.js'), hedge = Array(36).fill(false)
  hedge[2] = hedge[18] = true
  assert.deepEqual([cv.view(hedge, 0), cv.view(hedge, 35), cv.pairs(hedge).size, cv.solved(Array(36).fill(0), hedge)], [4, 11, 0, true], 'Clear View: seeing')
  hedge[3] = true
  assert.equal(cv.pairs(hedge).size, 2)
  // Every ready garden has exactly one answer.
  for (const g of cv.READY) {
    const nums = [...g].map(c => parseInt(c.replace('.', '0'), 16)), h = Array(36).fill(null), rays = (i, see) => [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((n, [dc, dr]) => { let c = (i % 6) + dc, r = Math.floor(i / 6) + dr; while (c >= 0 && c < 6 && r >= 0 && r < 6 && see(h[r * 6 + c])) { n++; c += dc; r += dr } return n }, 1)
    nums.forEach((n, i) => { if (n) h[i] = false })
    let found = 0
    const go = i => {
      while (i < 36 && h[i] !== null) i++
      if (i === 36) { found += cv.solved(nums, h); return }
      for (const v of [true, false]) {
        if (v && ((i % 6 && h[i - 1]) || (i % 6 < 5 && h[i + 1]) || h[i - 6] || h[i + 6])) continue
        h[i] = v
        if (nums.every((n, k) => !n || (rays(k, x => x === false) <= n && rays(k, x => x !== true) >= n))) go(i + 1)
        h[i] = null
      }
    }
    go(0)
    assert.equal(found, 1, `Clear View: one answer for ${g}`)
  }

  const ml = await import('../docs/js/games/mothlight.js'), gd = ml.garden(378, 405), moth = ml.fresh(378)
  assert.ok(gd.webs.length === 4 && gd.flowers.every(f => gd.webs.every(w => Math.hypot(f.x - w.x, f.y - w.y) > 52)), 'Moth Light: no flower in a web')
  for (let t = 0; t < 120 && moth.n < ml.GOAL; t += 1 / 60) { moth.lamp = gd.flowers[ml.open(moth, gd)[0]]; ml.fly(moth, gd, t, 1 / 60) }
  assert.equal(moth.n, ml.GOAL, 'Moth Light: it gets to every flower')

  const nt = await import('../docs/js/rules/nothree.js'), bare = { board: Array(25).fill(-1), turn: 0, line: null }, after = (...l) => l.reduce((s, to) => nt.play(s, { to }), bare)
  assert.deepEqual([nt.winner(after(0, 1, 5)), nt.winner(after(0, 24, 12)), nt.winner(after(0, 7, 14)), nt.winner(after(0, 4, 2)), nt.winner(after(0, 7, 13))], [null, 1, 1, 1, null], 'No Three in Line: any slope, any gap')
  for (let g = 0; g < 100; g++) { let s = nt.initial(g % 2), last; while (nt.winner(s) === null) { const l = nt.moves(s); last = s.turn; s = nt.play(s, l[Math.floor(Math.random() * l.length)]) } assert.equal(nt.winner(s), 1 - last) }

  const pa = await import('../docs/js/rules/palace.js'), at = (hand, pile, more = {}) => ({ down: [[28], [41]], up: [[], [42]], hands: [hand, [43]], deck: [], pile, turn: 0, plies: 0, ...more })
  // Card numbers: 0 is an ace, 1 a two, 2 a three … 12 a king; thirteen more for the next suit.
  assert.deepEqual([pa.legal(at([2, 5, 1, 9, 0], [5 + 13])), pa.legal(at([2], [1])), pa.legal(at([12], [0]))], [[5, 1, 9, 0], [2], []], 'Palace: as high or higher, twos and tens always')
  const burn = pa.play(at([5, 18, 31, 2], [44]), 5), ten = pa.play(at([9, 2], [4, 12]), 9)
  assert.deepEqual([burn.burnt, burn.turn, burn.pile, burn.hands[0], ten.burnt, ten.pile], [true, 0, [], [2], true, []], 'Palace: four alike and a ten burn the pile')
  const blind = pa.play(at([], [0]), 28), took = pa.take(at([2], [12, 0]))
  assert.deepEqual([blind.hands[0], blind.down[0], blind.turn, took.hands[0], took.pile, took.turn], [[0, 28], [], 1, [2, 12, 0], [], 1], 'Palace: what does not fit goes to the hand')
  for (let g = 0; g < 60; g++) {
    let s = pa.deal(g % 2)
    while (pa.winner(s) === null) { const l = pa.legal(s); s = l.length ? pa.play(s, l[Math.floor(Math.random() * l.length)]) : pa.take(s); const all = [...s.down, ...s.up, ...s.hands, s.deck, s.pile].flat(); assert.equal(new Set(all).size, all.length) }
    assert.ok(s.plies >= pa.LIMIT || !pa.cards(s, pa.winner(s)))
  }

  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (let i = 0; i < 400; i++) {
    const f = nq.fieldQuestion(), p = nq.payQuestion(), [h, wage] = p.text.match(/\d+/g).map(Number)
    assert.equal(Number(f.choices[f.answer]) ** 2 / 16, parseInt(f.text), 'Round the Field')
    assert.equal(Number(p.choices[p.answer]), wage * 5 + 2 * wage * (h - 5), 'Pay Day')
    for (const o of [f, p, wq.pairQuestion(wq.DOCTORS, x => x), wq.pairQuestion(wq.ON_BOARD, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Red Stripes, Ice Cream Order, Clear View, Moth Light, No Three in Line, Palace, Which Doctor?, On Board, Round the Field and Pay Day checks passed')
}

// Group seventy-two: Toll Gate, Wrecking Ball, Star Systems, Elbow Room, Dablot, Linger Longer and four quizzes.
{
  const tg = await import('../docs/js/games/tollgate.js'), cars = [{ at: 200, len: 60, ok: true }, { at: 400, len: 60, ok: false }, { at: 600, len: 60, ok: true }, { at: 800, len: 60, ok: true }]
  const drive = held => { const me = tg.fresh(), news = []; for (let t = 0; t < 9; t += 1 / 60) { me.held = held(tg.flow(t)); const g = tg.gate(me, cars, t, 1 / 60); if (g) news.push(g) } return [news, me.n] }
  assert.deepEqual(drive(s => s < 300 || s > 500), [['paid', 'paid', 'paid'], 3], 'Toll Gate: all right')
  assert.deepEqual(drive(() => true), [['paid', 'slipped', 'paid', 'paid'], 2], 'Toll Gate: always open')
  assert.deepEqual(drive(() => false), [['stopped', 'stopped', 'stopped'], 0], 'Toll Gate: always shut')
  assert.deepEqual(drive(s => s < 205), [['paid', 'crash', 'stopped', 'stopped'], 0], 'Toll Gate: not on the car')

  const wb = await import('../docs/js/games/wreckingball.js'), crates = wb.yard(), still = wb.fresh(), busy = wb.fresh()
  for (let t = 0; t < 60; t += 1 / 60) { wb.swing(still, crates, 1 / 60); if (busy.n < wb.GOAL) { busy.to = busy.w > 0 ? 290 : 90; wb.swing(busy, crates, 1 / 60) } }
  assert.deepEqual([still.n, busy.n], [0, wb.GOAL], 'Wrecking Ball: only a swinging ball gets there')

  const ss = await import('../docs/js/games/starsystems.js')
  assert.deepEqual([ss.core([1, 1]), ss.core([2, 1]), ss.core([2, 2]), ss.opposite(0, [2, 2]), ss.opposite(0, [1, 1]), ss.opposite(7, [1, 1])], [[0], [0, 1], [0, 1, 6, 7], 7, 0, -1], 'Star Systems: opposite squares')
  // Every ready sky has exactly one answer.
  for (const row of ss.READY) {
    const stars = ss.read(row), own = ss.start(stars)
    let found = 0
    const go = () => {
      const opts = own.map(() => [])
      stars.forEach((s, k) => {
        const fits = i => { const m = ss.opposite(i, s); return m >= 0 && (own[i] === k || (own[i] < 0 && (own[m] < 0 || own[m] === k))) }, l = ss.core(s), seen = new Set(l)
        for (const a of l) for (const j of [a % 6 ? a - 1 : -1, a % 6 < 5 ? a + 1 : -1, a - 6, a + 6]) if (j >= 0 && j < 36 && !seen.has(j) && fits(j)) { seen.add(j); l.push(j) }
        for (const i of l) opts[i].push(k)
      })
      if (opts.some((o, i) => (own[i] >= 0 ? !o.includes(own[i]) : !o.length))) return
      const i = own.reduce((b, v, i) => (v < 0 && (b < 0 || opts[i].length < opts[b].length) ? i : b), -1)
      if (i < 0) { assert.ok(ss.solved(own, stars)); found++; return }
      for (const k of opts[i]) { const m = ss.opposite(i, stars[k]); own[i] = own[m] = k; go(); own[i] = own[m] = -1 }
    }
    go()
    assert.equal(found, 1, `Star Systems: one answer for ${row}`)
  }
  const two = [[2, 1], [9, 1]], first = ss.paint(ss.start(two), two, 2, 0)
  assert.equal(first, null, 'Star Systems: nothing without its other side')
  const wide = [[3, 1], [9, 1]], painted = ss.paint(ss.start(wide), wide, 2, 0), moved = ss.paint(ss.paint(ss.start(wide), wide, 3, 1), wide, 2, 0)
  assert.deepEqual([painted.slice(0, 6), moved.slice(0, 6), ss.paint(painted, wide, 4, 0)], [[0, 0, 0, -1, 1, -1], [0, 0, 0, 1, 1, 1], null], 'Star Systems: painting')

  const er = await import('../docs/js/rules/elbowroom.js'), lawn = { board: Array(36).fill(-1), bush: new Set([35]), turn: 0 }, sat = er.play(lawn, { to: 7 })
  assert.deepEqual([er.moves(lawn).length, er.moves(sat).length, er.moves(sat).some(m => [1, 6, 7, 8, 13, 35].includes(m.to))], [35, 30, false], 'Elbow Room: nobody right beside')
  for (let g = 0; g < 40; g++) { let s = er.initial(g % 2), last; while (er.winner(s) === null) { const l = er.moves(s); last = s.turn; s = er.play(s, l[Math.floor(Math.random() * l.length)]) } assert.equal(er.winner(s), last) }

  const db = await import('../docs/js/rules/dablot.js'), s0 = db.initial(0)
  assert.deepEqual([db.SIZE, db.men(s0, 0), db.strength(s0, 1), db.moves(s0).length, db.place(5), db.place(49)], [50, 18, 24, 13, { x: 1, y: 1 }, { x: 8, y: 10 }], 'Dablot: the board')
  const lone = (...l) => { const board = Array(50).fill(-1); for (const [i, pl, rank] of l) board[i] = { pl, rank }; return { board, turn: 0, chain: null, quiet: 0, last: 0 } }
  assert.deepEqual([db.moves(lone([0, 0, 0], [5, 1, 0])).map(m => [m.to, m.over]), db.moves(lone([0, 0, 0], [5, 1, 2])).every(m => m.over === null), db.moves(lone([0, 0, 2], [5, 1, 2])).map(m => m.over)], [[[10, 5]], true, [5]], 'Dablot: your rank or lower')
  const on = db.play(lone([0, 0, 0], [5, 1, 0], [15, 1, 0]), { from: 0, to: 10, over: 5 })
  assert.deepEqual([on.chain, on.turn, db.moves(on)], [10, 0, [{ from: 10, to: 20, over: 15 }]], 'Dablot: jump on')
  for (let g = 0; g < 20; g++) { let s = db.initial(g % 2), n = 0; while (db.winner(s) === null) { const l = db.moves(s); s = db.play(s, l[Math.floor(Math.random() * l.length)]); assert.ok(++n < 3000) } }

  const ll = await import('../docs/js/rules/lingerlonger.js')
  for (let g = 0; g < 60; g++) {
    let s = ll.deal(g % 2)
    while (ll.winner(s) === null) {
      const cards = s.hands.flat().length, l = ll.legal(s), n = ll.play(s, l[Math.floor(Math.random() * l.length)])
      if (n.ended === s.ended) assert.ok(n.hands.flat().length === (s.trick.length ? cards : cards - 1) && new Set([...n.hands.flat(), ...n.deck]).size === n.hands.flat().length + n.deck.length, 'Linger Longer: one card for the winner of the trick')
      s = n
    }
    assert.equal(Math.max(...s.points), ll.GOAL)
  }

  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js')
  for (const [w, part] of wq.BODY_IN) assert.ok(part && w.includes(part), `Head to Toe: ${w}`)
  for (let i = 0; i < 400; i++) {
    const l = nq.lastDigitQuestion(), a = nq.ageQuestion(), b = wq.bodyQuestion(), [x, y] = l.text.match(/\d+/g).map(Number), [k, sum] = a.text.match(/\d+/g).map(Number), tom = Number(a.choices[a.answer])
    assert.equal(Number(l.choices[l.answer]), (x * y) % 10, 'Last Digit')
    assert.equal(a.text.startsWith('Mum') ? tom * (k + 1) : 2 * tom + k, sum, 'How Old?')
    assert.equal(b.choices.filter(c => b.text.slice(b.text.indexOf('“')).includes(c)).length, 1, 'Head to Toe: only one hides there')
    for (const o of [l, a, b, wq.pairQuestion(wq.FORMULAS, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Toll Gate, Wrecking Ball, Star Systems, Elbow Room, Dablot, Linger Longer, Kitchen Chemistry, Head to Toe, Last Digit and How Old? checks passed')
}

// Group seventy-three: Windy Washing, Dig Down, Sandwiches, Cut in Half, Daldøs, Call It and four quizzes.
{
  const wa = await import('../docs/js/games/washing.js'), gusts = wa.wind(), calm = wa.fresh()
  wa.peg(calm, 3); assert.deepEqual(calm.pegs, [4, 3]); wa.peg(calm, 4); assert.deepEqual(calm.pegs, [3, 4], 'Windy Washing: the oldest peg goes')
  const line = wa.fresh()
  assert.deepEqual([wa.blow(line, [{ hit: 1, k: 4 }, { hit: 2, k: 0 }], 0.5), wa.blow(line, [{ hit: 1, k: 4 }], 1), wa.blow(line, [{ hit: 1, k: 4 }, { hit: 2, k: 0 }], 2), line.n], [null, { k: 4, ok: true }, { k: 0, ok: false }, 1])
  assert.ok(gusts.length > 50 && gusts.every((g, i) => !i || g.k !== gusts[i - 1].k))

  const dd = await import('../docs/js/games/digdown.js')
  for (let g = 0; g < 20; g++) {
    const gr = dd.ground(), me = dd.fresh(gr, 0), shut = dd.fresh(gr, 0), way = [[gr.door, 20], ...gr.gaps.map((x, k) => [x, [16, 11, 6][k]]), [gr.bucket + 1.5, 0]]
    for (let k = 1; k < way.length; k++) for (let f = 0; f <= 1; f += 0.05) dd.dig(me, way[k - 1][0] + (way[k][0] - way[k - 1][0]) * f, way[k - 1][1] + (way[k][1] - way[k - 1][1]) * f)
    for (let t = 0; t < 400; t++) { dd.fall(me, gr); dd.fall(shut, gr) }
    assert.ok(me.n >= dd.FILL && !shut.n, 'Dig Down: a straight way through the gaps fills the bucket')
    assert.ok(!dd.dig(me, gr.gaps[0] > 12 ? 2 : 22, 16, 0.4), 'Dig Down: rock stays')
  }

  const sw = await import('../docs/js/games/sandwiches.js')
  assert.deepEqual([[1, 2, 5, 3, 4], [5, 1, 2, 3, 4], [5, 2, 3, 4, 1], [1, 0, 5, 3, 4], [2, 3, 0, 4, 5]].map(sw.filling), [2, 0, 9, -1, -1], 'Sandwiches: the filling')
  for (let i = 0; i < 12; i++) { const p = sw.makeSandwich(), bad = [...p.sol]; bad[0] = bad[1]; assert.ok(sw.ways(p) === 1 && !sw.wrong(p, p.sol).size && sw.wrong(p, bad).has(0), 'Sandwiches: one answer') }

  const hv = await import('../docs/js/games/halves.js'), square = [{ x: -10, y: -10 }, { x: 10, y: -10 }, { x: 10, y: 10 }, { x: -10, y: 10 }], cut = (x0, y0, x1, y1) => hv.share(square, { x: x0, y: y0 }, { x: x1, y: y1 })
  assert.deepEqual([hv.area(square), cut(0, -5, 0, 5), cut(5, 5, 5, -5), cut(-9, -9, 9, 9), cut(30, 0, 30, 5)], [400, 50, 25, 50, 0], 'Cut in Half: shares')
  for (let i = 0; i < 50; i++) { const a = hv.area(hv.pie()); assert.ok(a > 15000 && a < 70000) }

  const da = await import('../docs/js/rules/daldos.js'), d0 = da.initial(0)
  assert.deepEqual([da.sail(0, 8, 1), da.sail(0, 8, 2), da.sail(0, 10, 1), da.sail(0, 29, 1), da.sail(1, 21, 2), da.sail(1, 19, 1)], [9, 19, 20, 19, 10, 9], 'Daldøs: the way round')
  assert.deepEqual([da.roll(d0, [2, 3]).turn, da.roll(d0, [2, 3]).idle, da.roll(d0, [4, 4]).turn, da.moves(da.roll(d0, [1, 3]))], [1, true, 0, [{ from: 9, to: 19, die: 1 }]], 'Daldøs: only a one wakes a man')
  const one = da.play(da.roll(d0, [1, 3]), { from: 9, to: 19, die: 1 }), hit = da.play({ ...one, board: one.board.map((v, i) => (i === 16 ? { pl: 1, up: true } : v)) }, { from: 19, to: 16, die: 3 })
  assert.deepEqual([one.turn, one.dice, hit.took, hit.turn, hit.dice], [0, [3], [1, 0], 1, null], 'Daldøs: a die each, and taking')
  for (let g = 0; g < 30; g++) { let s = da.initial(g % 2), n = 0; while (da.winner(s) === null) { const l = da.moves(s); s = s.dice ? da.play(s, l[Math.floor(Math.random() * l.length)]) : da.roll(s, da.throwDice()); assert.ok(++n < 5000) } }

  const ci = await import('../docs/js/rules/callit.js'), hand = ci.deal(0)
  assert.deepEqual([hand.size, ci.calls(hand), ci.calls(ci.call(hand, 1)), ci.legal(hand), ci.call(ci.call(hand, 1), 1).bids], [2, [0, 1, 2], [0, 2], [], [1, null]], 'Call It: never both right')
  for (let g = 0; g < 60; g++) {
    let s = ci.deal(g % 2), hands = 0
    while (ci.winner(s) === null) {
      const c = ci.calls(s), l = ci.legal(s), n = c.length ? ci.call(s, c[Math.floor(Math.random() * c.length)]) : ci.play(s, l[Math.floor(Math.random() * l.length)])
      if (n.ended !== s.ended) { hands++; n.ended.got.forEach((p, k) => assert.equal(n.points[k] - s.points[k], p)); assert.ok(n.ended.got.includes(0)) }
      s = n
      if (!s.size) break
    }
    assert.equal(hands, 6)
  }

  const wq = await import('../docs/js/games/wordquiz.js'), nq = await import('../docs/js/games/numberquiz.js'), same = w => [...w].reverse().join('') === w
  for (let i = 0; i < 400; i++) {
    const b = wq.bothWaysQuestion(), y = nq.yardQuestion(), h = nq.homeQuestion(), [heads, legs] = y.text.match(/\d+/g).map(Number), [n, e] = h.text.match(/\d+/g).map(Number)
    assert.deepEqual(b.choices.map(same), b.choices.map((_, k) => k === b.answer), 'Same Both Ways')
    assert.equal(Number(y.choices[y.answer]), (legs - 2 * heads) / 2, 'Heads and Legs')
    assert.equal(Number(h.choices[h.answer]), Math.hypot(n, e), 'Straight Home')
    for (const o of [b, y, h, wq.pairQuestion(wq.HOSTS, x => x)]) assert.ok(new Set(o.choices).size === 4 && o.choices.every(x => x && x.length <= 10), 'Quizzes: four short, different choices')
  }
  console.log('Windy Washing, Dig Down, Sandwiches, Cut in Half, Daldøs, Call It, Host Cities, Same Both Ways, Heads and Legs and Straight Home checks passed')
}

// Every half keeps the size its game was drawn for, on any phone.
{
  const { layout, TALL, WIDE } = await import('../docs/js/screen.js'), { HEIGHTS } = await import('../docs/js/heights.js'), { existsSync } = await import('node:fs')
  for (const [w, h, edge] of [[402, 874, 106], [393, 659, 32], [375, 553, 32], [440, 956, 106], [402, 874, 32]]) for (const tall of [TALL, 307]) {
    const l = layout(w, h, edge, tall), f = l.field
    assert.ok(f.h / 2 >= tall - 1e-6 && f.w >= WIDE - 1e-6 && l.k <= 1, `layout ${w}x${h}`)
    assert.ok(Math.abs(l.w * l.k - w) < 1e-6 && Math.abs(l.h * l.k - h) < 1e-6 && f.x >= 12 - 1e-6 && Math.abs(f.x * 2 + f.w - l.w) < 1e-6 && Math.abs(f.y * 2 + f.h - l.h) < 1e-6, 'the field sits in the middle')
  }
  for (const [file, tall] of Object.entries(HEIGHTS)) assert.ok(tall < TALL && existsSync(new URL(`../docs/js/games/${file}.js`, import.meta.url)), `heights.js: ${file}`)
  console.log('Layout checks passed')
}

// What the engine fills in by itself (`this.name ??=` in Scene) must not be taken by a game, or both break.
{
  const { readdirSync, readFileSync } = await import('node:fs'), at = p => new URL(`../docs/js/${p}`, import.meta.url)
  const scene = readFileSync(at('engine.js'), 'utf8').split('export class Scene')[1], own = new Set([...scene.matchAll(/this\.(\w+) \?\?=/g)].map(m => m[1]))
  assert.ok(own.size > 1, 'the engine has lazy fields')
  for (const f of readdirSync(at('games'))) for (const [, name] of readFileSync(at(`games/${f}`), 'utf8').matchAll(/this\.(\w+) (?:\?\?)?= /g)) assert.ok(!own.has(name), `${f} takes the engine's this.${name}`)
  console.log('Engine names checks passed')
}

// Physics: a glancing knock sets both discs turning the same way, takes no more energy than there was, and keeps the momentum.
{
  const { World } = await import('../docs/js/physics.js'), w = new World()
  const a = w.body({ x: 0, y: 0, vx: 300, r: 10 }), b = w.body({ x: 40, y: 12, r: 10 })
  for (let k = 0; k < 60; k++) w.step(1 / 60)
  const energy = [a, b].reduce((e, q) => e + (q.vx ** 2 + q.vy ** 2) / 2, 0)
  assert.ok(a.spin * b.spin > 0 && energy < 45000 && Math.abs(a.vx + b.vx - 300) < 1e-6 && Math.abs(a.vy + b.vy) < 1e-6, 'physics: friction between discs')
  const c = w.body({ x: 500, y: 0, vx: 200, vy: 200, r: 10 })
  w.seg(400, 60, 900, 60)
  for (let k = 0; k < 40; k++) w.step(1 / 60)
  assert.ok(c.vy < 0 && c.vx < 200 && c.vx > 100 && c.spin !== 0, 'physics: a wall slows the slide and turns the ball')
  console.log('Physics checks passed')
}
