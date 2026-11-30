import Foundation

// Run with Tools/check.sh: compiles the rule files on their own, no simulator needed.

var failures = 0
func expect(_ ok: Bool, _ what: String) {
    if !ok { failures += 1; print("FAIL: \(what)") }
}

let r = PoolRules.self
expect(r.resolve(shooter: .blue, potted: [], ownLeftBefore: 7) == .passTurn(foul: false), "a miss passes the turn")
expect(r.resolve(shooter: .blue, potted: [.colored(.blue)], ownLeftBefore: 7) == .keepTurn, "potting your own ball keeps the turn")
expect(r.resolve(shooter: .red, potted: [.colored(.blue)], ownLeftBefore: 7) == .passTurn(foul: false), "potting only the opponent's ball passes")
expect(r.resolve(shooter: .blue, potted: [.colored(.blue), .cue], ownLeftBefore: 7) == .passTurn(foul: true), "a scratch is a foul even after potting")
expect(r.resolve(shooter: .blue, potted: [.eight], ownLeftBefore: 3) == .win(.red), "the black too early loses")
expect(r.resolve(shooter: .red, potted: [.eight], ownLeftBefore: 0) == .win(.red), "the black at the end wins")
expect(r.resolve(shooter: .blue, potted: [.eight, .cue], ownLeftBefore: 0) == .win(.red), "the black with a scratch loses")
expect(r.resolve(shooter: .blue, potted: [.colored(.blue), .eight], ownLeftBefore: 1) == .win(.red), "last ball and black together loses")

expect(BowlingRules.frameScore(first: 10, second: 0) == 20, "strike")
expect(BowlingRules.frameScore(first: 6, second: 4) == 15, "spare")
expect(BowlingRules.frameScore(first: 3, second: 4) == 7, "open frame")
expect(BowlingRules.mark(first: 0, second: 10) == "/", "ten on the second ball is a spare")

expect(Player.leader([3, 1]) == .blue && Player.leader([0, 2]) == .red && Player.leader([4, 4]) == nil, "leader")

if failures > 0 { exit(1) }
print("All rules checks passed")
