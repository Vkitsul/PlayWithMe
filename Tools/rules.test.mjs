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
