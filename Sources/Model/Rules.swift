// Game rules with no UI, checked by Tools/check.sh.

enum PoolBall: Equatable {
    case cue, eight
    case colored(Player)
}

enum PoolOutcome: Equatable {
    case win(Player)
    case keepTurn
    case passTurn(foul: Bool)
}

/// Simplified 8-ball: each player owns one color from the start.
enum PoolRules {
    /// - Parameter ownLeftBefore: the shooter's balls on the table before this shot.
    static func resolve(shooter: Player, potted: [PoolBall], ownLeftBefore: Int) -> PoolOutcome {
        let scratched = potted.contains(.cue)
        if potted.contains(.eight) {
            return ownLeftBefore == 0 && !scratched ? .win(shooter) : .win(shooter.other)
        }
        if scratched { return .passTurn(foul: true) }
        return potted.contains(.colored(shooter)) ? .keepTurn : .passTurn(foul: false)
    }
}

/// Short bowling: flat bonuses instead of look-ahead scoring, so every frame is final at once.
enum BowlingRules {
    static let frames = 5
    static let strikeBonus = 10
    static let spareBonus = 5

    static func frameScore(first: Int, second: Int) -> Int {
        if first == 10 { return 10 + strikeBonus }
        if first + second == 10 { return 10 + spareBonus }
        return first + second
    }

    /// What the scoreboard shows for a frame.
    static func mark(first: Int, second: Int) -> String {
        if first == 10 { return "X" }
        if first + second == 10 { return "/" }
        return "\(first + second)"
    }
}
