import SwiftUI

@main
struct PlayWithMeApp: App {
    var body: some Scene {
        WindowGroup { RootView() }
    }
}

struct RootView: View {
    @State private var game: Game?
    /// Wins this session, indexed by `Player.rawValue`.
    @State private var wins = [0, 0]

    var body: some View {
        ZStack {
            if let game {
                GameView(game: game,
                         onResult: { winner in if let winner { wins[winner.rawValue] += 1 } },
                         onExit: { withAnimation(.snappy) { self.game = nil } })
                    .transition(.opacity)
            } else {
                MenuView(wins: wins) { picked in withAnimation(.snappy) { game = picked } }
                    .transition(.opacity)
            }
        }
        .statusBarHidden()
        .persistentSystemOverlays(.hidden)
        .defersSystemGestures(on: .all)
    }
}
