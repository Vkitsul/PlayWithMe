import UIKit

enum Game: String, CaseIterable, Identifiable {
    case soccer, basketball, bowling, pool

    var id: Self { self }

    var title: String {
        switch self {
        case .soccer: "Soccer"
        case .basketball: "Basketball"
        case .bowling: "Bowling"
        case .pool: "Pool"
        }
    }

    var blurb: String {
        switch self {
        case .soccer: "First to 5 goals"
        case .basketball: "45 second shootout"
        case .bowling: "5 frames, same time"
        case .pool: "8-ball, take turns"
        }
    }

    var symbol: String {
        switch self {
        case .soccer: "soccerball"
        case .basketball: "basketball.fill"
        case .bowling: "figure.bowling"
        case .pool: "8.circle.fill"
        }
    }

    var tint: UIColor {
        switch self {
        case .soccer: Palette.green
        case .basketball: Palette.orange
        case .bowling: UIColor(hex: 0xA86BF0)
        case .pool: Palette.teal
        }
    }

    func makeScene(size: CGSize, insets: UIEdgeInsets) -> GameScene {
        switch self {
        case .soccer: SoccerScene(size: size, insets: insets)
        case .basketball: BasketballScene(size: size, insets: insets)
        case .bowling: BowlingScene(size: size, insets: insets)
        case .pool: PoolScene(size: size, insets: insets)
        }
    }
}
