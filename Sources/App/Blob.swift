import SwiftUI

extension Color {
    static let ink = Color(uiColor: Palette.ink)
}

/// SwiftUI twin of `BlobNode`, for menus and results.
struct BlobView: View {
    enum Mood { case happy, sad }
    var color: UIColor
    var mood: Mood = .happy
    /// Pupil direction, -1 (left) to 1 (right).
    var look: CGFloat = 0

    var body: some View {
        GeometryReader { g in
            let s = min(g.size.width, g.size.height)
            ZStack {
                Circle().fill(Color.ink.opacity(0.3)).offset(x: s * 0.02, y: s * 0.05)
                Circle().fill(Color(uiColor: color))
                    .overlay(Circle().stroke(Color.ink, lineWidth: s * 0.055))
                Ellipse().fill(.white.opacity(0.5))
                    .frame(width: s * 0.26, height: s * 0.15)
                    .rotationEffect(.degrees(-30))
                    .offset(x: -s * 0.2, y: -s * 0.27)
                HStack(spacing: s * 0.1) { eye(s); eye(s) }
                    .offset(y: -s * 0.07)
                HStack(spacing: s * 0.42) { cheek(s); cheek(s) }
                    .offset(y: s * 0.1)
                Mouth(curve: mood == .happy ? 1 : -1)
                    .stroke(Color.ink, style: StrokeStyle(lineWidth: s * 0.045, lineCap: .round))
                    .frame(width: s * 0.2, height: s * 0.08)
                    .offset(y: s * (mood == .happy ? 0.12 : 0.16))
            }
            .frame(width: s, height: s)
        }
        .aspectRatio(1, contentMode: .fit)
    }

    private func eye(_ s: CGFloat) -> some View {
        Circle().fill(.white)
            .overlay(Circle().stroke(Color.ink, lineWidth: s * 0.04))
            .overlay(Circle().fill(Color.ink).frame(width: s * 0.13).offset(x: look * s * 0.055, y: mood == .sad ? s * 0.03 : 0))
            .frame(width: s * 0.27)
    }

    private func cheek(_ s: CGFloat) -> some View {
        Ellipse().fill(Color(uiColor: Palette.pink).opacity(0.85)).frame(width: s * 0.16, height: s * 0.09)
    }
}

/// A smile (curve 1) or a frown (curve -1).
struct Mouth: Shape {
    var curve: CGFloat

    func path(in rect: CGRect) -> Path {
        var p = Path()
        let y = curve > 0 ? rect.minY : rect.maxY
        p.move(to: CGPoint(x: rect.minX, y: y))
        p.addQuadCurve(to: CGPoint(x: rect.maxX, y: y),
                       control: CGPoint(x: rect.midX, y: curve > 0 ? rect.maxY * 2 : rect.minY - rect.height))
        return p
    }
}

/// Buttons sink a little when pressed, like a toy.
struct SquishStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.93 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.5), value: configuration.isPressed)
    }
}

/// A chunky pill button with a hard ink shadow.
struct PillButton: View {
    let title: String
    var color: UIColor = Palette.yellow
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: 22, weight: .black, design: .rounded))
                .foregroundStyle(Color.ink)
                .padding(.horizontal, 26)
                .frame(height: 54)
                .background(Capsule().fill(Color(uiColor: color)))
                .overlay(Capsule().stroke(Color.ink, lineWidth: 3.5))
                .background(Capsule().fill(Color.ink).offset(y: 5))
        }
        .buttonStyle(SquishStyle())
    }
}
