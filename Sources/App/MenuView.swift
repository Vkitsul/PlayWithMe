import SwiftUI

struct MenuView: View {
    let wins: [Int]
    let onPick: (Game) -> Void
    @State private var bob = false

    var body: some View {
        ZStack {
            Color(uiColor: Palette.cream).ignoresSafeArea()
            Confetti().ignoresSafeArea()
            VStack(spacing: 18) {
                header
                VStack(spacing: 2) {
                    Text("PLAY WITH ME")
                        .font(.system(size: 42, weight: .black, design: .rounded))
                        .foregroundStyle(Color.ink)
                    Text("Two players · one phone")
                        .font(.system(size: 16, weight: .bold, design: .rounded))
                        .foregroundStyle(Color.ink.opacity(0.6))
                }
                tally
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 16), GridItem(.flexible(), spacing: 16)], spacing: 20) {
                    ForEach(Array(Game.allCases.enumerated()), id: \.element) { i, game in
                        GameTile(game: game, tilt: i % 2 == 0 ? -2 : 2) { onPick(game) }
                    }
                }
                .padding(.top, 6)
                Spacer(minLength: 0)
                Text("Lay the phone flat between you")
                    .font(.system(size: 14, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.ink.opacity(0.5))
            }
            .padding(.horizontal, 22)
            .padding(.top, 12)
        }
        .onAppear { bob = true }
    }

    private var header: some View {
        HStack(spacing: 18) {
            BlobView(color: Palette.blue, look: 1)
                .frame(width: 84)
                .offset(y: bob ? -6 : 4)
            Text("VS")
                .font(.system(size: 28, weight: .black, design: .rounded))
                .foregroundStyle(Color(uiColor: Palette.yellow))
                .shadow(color: .ink, radius: 0, x: 0, y: 3)
            BlobView(color: Palette.red, look: -1)
                .frame(width: 84)
                .offset(y: bob ? 4 : -6)
        }
        .animation(.easeInOut(duration: 0.9).repeatForever(autoreverses: true), value: bob)
        .frame(height: 100)
    }

    private var tally: some View {
        HStack(spacing: 10) {
            scoreChip(wins[0], Palette.blue)
            Image(systemName: "crown.fill")
                .font(.system(size: 20, weight: .bold))
                .foregroundStyle(Color(uiColor: Palette.yellow))
                .shadow(color: .ink, radius: 0, x: 0, y: 2)
            scoreChip(wins[1], Palette.red)
        }
    }

    private func scoreChip(_ n: Int, _ color: UIColor) -> some View {
        Text("\(n)")
            .font(.system(size: 22, weight: .black, design: .rounded))
            .foregroundStyle(.white)
            .frame(width: 56, height: 36)
            .background(Capsule().fill(Color(uiColor: color)))
            .overlay(Capsule().stroke(Color.ink, lineWidth: 3))
            .contentTransition(.numericText())
    }
}

private struct GameTile: View {
    let game: Game
    let tilt: Double
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 8) {
                Image(systemName: game.symbol)
                    .font(.system(size: 50, weight: .bold))
                    .foregroundStyle(.white)
                    .shadow(color: .ink, radius: 0, x: 0, y: 3)
                    .frame(height: 64)
                Text(game.title)
                    .font(.system(size: 23, weight: .black, design: .rounded))
                    .foregroundStyle(.white)
                    .shadow(color: .ink, radius: 0, x: 0, y: 2)
                Text(game.blurb)
                    .font(.system(size: 13, weight: .bold, design: .rounded))
                    .foregroundStyle(.white.opacity(0.9))
            }
            .frame(maxWidth: .infinity)
            .frame(height: 176)
            .background(RoundedRectangle(cornerRadius: 28, style: .continuous).fill(Color(uiColor: game.tint)))
            .overlay(RoundedRectangle(cornerRadius: 28, style: .continuous).stroke(Color.ink, lineWidth: 3.5))
            .background(RoundedRectangle(cornerRadius: 28, style: .continuous).fill(Color.ink).offset(y: 6))
            .rotationEffect(.degrees(tilt))
        }
        .buttonStyle(SquishStyle())
    }
}

/// A sprinkle of soft shapes behind the menu.
private struct Confetti: View {
    var body: some View {
        Canvas { ctx, size in
            let colors = [Palette.blue, Palette.red, Palette.yellow, Palette.green, Palette.pink]
            for i in 0..<46 {
                // Fixed pseudo-random layout so it doesn't jump between renders.
                let x = CGFloat((i * 73) % 100) / 100 * size.width
                let y = CGFloat((i * 37 + 11) % 100) / 100 * size.height
                let r = CGFloat(4 + (i * 7) % 6)
                let shape = Path(ellipseIn: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2))
                ctx.fill(shape, with: .color(Color(uiColor: colors[i % colors.count]).opacity(0.28)))
            }
        }
    }
}
