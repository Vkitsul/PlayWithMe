import UIKit

extension UIColor {
    convenience init(hex: UInt32, alpha: CGFloat = 1) {
        self.init(red: CGFloat((hex >> 16) & 0xFF) / 255,
                  green: CGFloat((hex >> 8) & 0xFF) / 255,
                  blue: CGFloat(hex & 0xFF) / 255,
                  alpha: alpha)
    }
}

/// Flat toy colors with one dark ink for every outline.
enum Palette {
    static let ink = UIColor(hex: 0x24213B)
    static let cream = UIColor(hex: 0xFFF3DE)
    static let blue = UIColor(hex: 0x3E8BFF)
    static let red = UIColor(hex: 0xFF5A6B)
    static let yellow = UIColor(hex: 0xFFC93D)
    static let orange = UIColor(hex: 0xFF8F3A)
    static let green = UIColor(hex: 0x37B26C)
    static let teal = UIColor(hex: 0x16A085)
    static let pink = UIColor(hex: 0xFF9EB8)
    static let wood = UIColor(hex: 0xF2C88E)
}

extension Player {
    var color: UIColor { self == .blue ? Palette.blue : Palette.red }
}

extension UIFont {
    static func rounded(_ size: CGFloat, weight: Weight = .black) -> UIFont {
        let base = systemFont(ofSize: size, weight: weight)
        guard let rounded = base.fontDescriptor.withDesign(.rounded) else { return base }
        return UIFont(descriptor: rounded, size: size)
    }
}

enum Haptics {
    static func tap(_ style: UIImpactFeedbackGenerator.FeedbackStyle = .light) {
        UIImpactFeedbackGenerator(style: style).impactOccurred()
    }
    static func success() { UINotificationFeedbackGenerator().notificationOccurred(.success) }
    static func error() { UINotificationFeedbackGenerator().notificationOccurred(.error) }
}

extension CGVector {
    var length: CGFloat { hypot(dx, dy) }
    func scaled(_ k: CGFloat) -> CGVector { CGVector(dx: dx * k, dy: dy * k) }
    func clamped(max m: CGFloat) -> CGVector {
        let l = length
        return l > m ? scaled(m / l) : self
    }
}

extension CGPoint {
    func distance(to p: CGPoint) -> CGFloat { hypot(p.x - x, p.y - y) }
}

/// Finger speed over the last tenth of a second, for flick controls.
struct Flick {
    private var samples: [(point: CGPoint, time: TimeInterval)] = []

    mutating func reset() { samples.removeAll() }

    mutating func add(_ p: CGPoint, at t: TimeInterval) {
        samples.append((p, t))
        samples.removeAll { t - $0.time > 0.1 }
    }

    var velocity: CGVector {
        guard let a = samples.first, let b = samples.last, b.time > a.time else { return .zero }
        let dt = CGFloat(b.time - a.time)
        return CGVector(dx: (b.point.x - a.point.x) / dt, dy: (b.point.y - a.point.y) / dt)
    }
}
