/// The two people sharing the phone: Blue sits at the bottom edge, Red at the top.
enum Player: Int, CaseIterable {
    case blue, red

    var other: Player { self == .blue ? .red : .blue }
    var name: String { self == .blue ? "Blue" : "Red" }

    /// Higher score wins; equal scores are a draw (nil).
    static func leader(_ scores: [Int]) -> Player? {
        scores[0] == scores[1] ? nil : (scores[0] > scores[1] ? .blue : .red)
    }
}
