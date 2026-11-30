# Play With Me

A two-player party game for iPhone. Lay the phone flat between you: Blue plays from the bottom half,
Red from the top half (everything on Red's side is drawn upside down so it faces them).

## Games

| Game | How it plays | Win |
|---|---|---|
| Soccer | Air-hockey style: drag your blob around your half, knock the ball into the far goal | First to 5 goals |
| Basketball | Side view, gravity pulls towards your edge. Flick up to shoot; the hoop moves after each basket. Last 10 s are worth double | Most points in 45 s |
| Bowling | Both bowl at once on their own lane. Touch to place the ball, flick towards the pins | Best total after 5 frames (strike +10, spare +5) |
| Pool | Simplified 8-ball, taking turns on one table. Pull back anywhere in your half and let go | Pot your 7 balls, then the black |

## Build

Open `PlayWithMe.xcodeproj` in Xcode and run on an iPhone, or build without a simulator:

```sh
xcodebuild -project PlayWithMe.xcodeproj -scheme PlayWithMe -destination 'generic/platform=iOS Simulator' build
```

Rules check (pool turns, bowling scoring), no Xcode needed:

```sh
Tools/check.sh
```

## Code map

- `Sources/App` – SwiftUI: menu, game host with pause and result screens, blob mascot.
- `Sources/Kit/GameScene.swift` – base SpriteKit scene: split field, touch routing per half, countdown, pop-up text, confetti.
  Each half has *local* coordinates (x from the player's left, y from their edge); `scenePoint` mirrors them for Red.
- `Sources/Games` – one scene per game. All graphics are drawn in code with `SKShapeNode`.
- `Sources/Model` – rules with no UI, compiled on their own by `Tools/check.sh`.

The app icon was generated in Figma.
