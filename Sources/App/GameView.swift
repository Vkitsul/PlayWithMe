import SpriteKit
import SwiftUI

/// Hosts one mini-game, with pause and the end-of-game screen. Every overlay is drawn twice:
/// once for Blue, and once upside down for Red across the table.
struct GameView: View {
    let game: Game
    let onResult: (Player?) -> Void
    let onExit: () -> Void

    private enum Outcome: Equatable { case winner(Player), draw }

    @State private var scene: GameScene?
    @State private var round = 0
    @State private var outcome: Outcome?
    @State private var paused = false
    @State private var edge: CGFloat = 32

    var body: some View {
        ZStack {
            Color.ink.ignoresSafeArea()
            if let scene {
                SpriteView(scene: scene, isPaused: paused, preferredFramesPerSecond: 120)
                    .id(round)
                    .ignoresSafeArea()
            }
            if outcome == nil && !paused {
                pauseButtons
            }
            if paused {
                split { _ in
                    VStack(spacing: 22) {
                        title("PAUSED")
                        HStack(spacing: 14) {
                            PillButton(title: "Resume") { paused = false }
                            PillButton(title: "Menu", color: .white, action: onExit)
                        }
                    }
                }
                .transition(.opacity)
            }
            if let outcome {
                split { pl in
                    VStack(spacing: 16) {
                        BlobView(color: pl.color, mood: outcome == .winner(pl.other) ? .sad : .happy)
                            .frame(width: 96)
                        title(headline(outcome, for: pl))
                        HStack(spacing: 14) {
                            PillButton(title: "Rematch", action: start)
                            PillButton(title: "Menu", color: .white, action: onExit)
                        }
                    }
                }
                .transition(.opacity.combined(with: .scale(scale: 1.1)))
            }
        }
        .onAppear(perform: start)
        .onDisappear { scene?.onFinish = nil }
    }

    private func headline(_ o: Outcome, for pl: Player) -> String {
        switch o {
        case .draw: "DRAW!"
        case .winner(let w): w == pl ? "YOU WIN!" : "SO CLOSE!"
        }
    }

    private func title(_ text: String) -> some View {
        Text(text)
            .font(.system(size: 46, weight: .black, design: .rounded))
            .foregroundStyle(.white)
            .shadow(color: .ink, radius: 0, x: 0, y: 4)
    }

    /// Dimmed screen with the same content in each half, each facing its player.
    private func split<Content: View>(@ViewBuilder _ content: @escaping (Player) -> Content) -> some View {
        ZStack {
            Color.black.opacity(0.5).ignoresSafeArea()
            VStack(spacing: 0) {
                content(.red).frame(maxHeight: .infinity).rotationEffect(.degrees(180))
                Rectangle().fill(Color.white.opacity(0.25)).frame(height: 3)
                content(.blue).frame(maxHeight: .infinity)
            }
            .ignoresSafeArea()
        }
    }

    /// One pause button in each player's bottom-left corner, outside the playing field.
    private var pauseButtons: some View {
        GeometryReader { g in
            ForEach(Player.allCases, id: \.self) { pl in
                Button { withAnimation(.snappy) { paused = true } } label: {
                    Image(systemName: "pause.fill")
                        .font(.system(size: 15, weight: .black))
                        .foregroundStyle(.white)
                        .frame(width: 36, height: 36)
                        .background(Circle().fill(Color.ink.opacity(0.75)))
                        .overlay(Circle().stroke(.white.opacity(0.6), lineWidth: 2))
                }
                .rotationEffect(.degrees(pl == .red ? 180 : 0))
                .position(pl == .blue ? CGPoint(x: 32, y: g.size.height - edge / 2)
                                      : CGPoint(x: g.size.width - 32, y: edge / 2))
            }
        }
        .ignoresSafeArea()
    }

    private func start() {
        let window = UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.keyWindow }
            .first
        let insets = window?.safeAreaInsets ?? .zero
        let s = game.makeScene(size: window?.bounds.size ?? CGSize(width: 402, height: 874), insets: insets)
        edge = s.field.minY
        // The closure captures this view's state, which holds the scene: break the cycle on rematch.
        scene?.onFinish = nil
        s.onFinish = { winner in
            onResult(winner)
            withAnimation(.spring(duration: 0.4)) { outcome = winner.map(Outcome.winner) ?? .draw }
        }
        withAnimation(.snappy) {
            outcome = nil
            paused = false
        }
        scene = s
        round += 1
    }
}
