import SpriteKit

/// Each player bowls on their own lane at the same time. Touch to place the ball, flick towards the pins.
final class BowlingScene: GameScene {
    private enum Cat { static let wall: UInt32 = 1, ball: UInt32 = 2, pin: UInt32 = 4 }
    private let ballR: CGFloat = 15
    private let pinR: CGFloat = 8.5
    private let gutter: CGFloat = 16
    private let spawnY: CGFloat = 46

    private final class Lane {
        let player: Player
        var ball: SKShapeNode!
        var pins: [SKShapeNode] = []
        var standing = Set(0..<10)
        var frame = 0, roll = 0, first = 0
        var rolling = false, waiting = false, done = false, needsRack = false, inGutter = false, ballGone = false
        var rollTime: CGFloat = 0
        var flick = Flick()
        var total = 0
        var totalLabel: TextNode!
        var marks: [TextNode] = []
        init(player: Player) { self.player = player }
    }

    private var lanes: [Lane] = []
    private var laneW: CGFloat { min(W * 0.56, 230) }
    private var cx: CGFloat { W / 2 }

    override var hint: String { "Touch to aim · flick to bowl · \(BowlingRules.frames) frames" }

    /// Rows of 1, 2, 3, 4 pins with the head pin nearest the bowler.
    private func pinHome(_ i: Int) -> CGPoint {
        let row = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3][i], col = [0, 0, 1, 0, 1, 2, 0, 1, 2, 3][i]
        let spacing = pinR * 2.9
        return CGPoint(x: cx + (CGFloat(col) - CGFloat(row) / 2) * spacing,
                       y: H - 28 - CGFloat(3 - row) * spacing * 0.87)
    }

    override func build() {
        backgroundColor = UIColor(hex: 0x2B2D4F)
        for pl in Player.allCases {
            let l = Lane(player: pl)
            lanes.append(l)
            drawLane(l)
            for i in 0..<10 {
                let pin = disc(pinR, fill: .white, line: 2.5)
                let ring = SKShapeNode(circleOfRadius: pinR * 0.45)
                ring.strokeColor = Palette.red
                ring.lineWidth = 2.5
                pin.addChild(ring)
                let body = SKPhysicsBody(circleOfRadius: pinR)
                body.mass = 1
                body.restitution = 0.55
                body.friction = 0.1
                body.linearDamping = 2.4
                body.allowsRotation = false
                body.categoryBitMask = Cat.pin
                body.collisionBitMask = Cat.wall | Cat.ball | Cat.pin
                pin.physicsBody = body
                pin.position = scenePoint(pinHome(i), pl)
                pin.zPosition = 10
                addChild(pin)
                l.pins.append(pin)
            }
            l.ball = disc(ballR, fill: pl.color, line: 3)
            addShine(to: l.ball, radius: ballR)
            for (x, y) in [(-4.5, 4.0), (4.5, 4.0), (0.0, -3.5)] {
                let hole = SKShapeNode(circleOfRadius: 2.4)
                hole.fillColor = Palette.ink
                hole.strokeColor = .clear
                hole.position = CGPoint(x: x, y: y)
                l.ball.addChild(hole)
            }
            let body = SKPhysicsBody(circleOfRadius: ballR)
            body.mass = 7
            body.restitution = 0.2
            body.friction = 0
            body.linearDamping = 0.12
            body.allowsRotation = false
            body.categoryBitMask = Cat.ball
            body.collisionBitMask = Cat.wall | Cat.pin
            body.usesPreciseCollisionDetection = true
            l.ball.physicsBody = body
            l.ball.zPosition = 12
            addChild(l.ball)
            resetBall(l)
        }
        sceneWall(CGPoint(x: field.minX, y: field.midY), CGPoint(x: field.maxX, y: field.midY), category: Cat.wall)
    }

    private func drawLane(_ l: Lane) {
        let pl = l.player
        let left = cx - laneW / 2
        let bottom = -field.minY
        // Gutters, lane, boards, arrows, foul line, pin deck, pit.
        addChild(rect(sceneRect(CGRect(x: left - gutter, y: bottom, width: laneW + gutter * 2, height: H - bottom), pl),
                      fill: UIColor(hex: 0x7C86A2), stroke: Palette.ink, line: 3))
        addChild(rect(sceneRect(CGRect(x: left, y: bottom, width: laneW, height: H - bottom), pl),
                      fill: Palette.wood, stroke: Palette.ink, line: 3))
        var x = left + 14
        while x < left + laneW - 4 {
            addChild(line(from: scenePoint(CGPoint(x: x, y: bottom), pl), to: scenePoint(CGPoint(x: x, y: H), pl),
                          color: UIColor(hex: 0xD9A866, alpha: 0.6), width: 1.5))
            x += 14
        }
        addChild(rect(sceneRect(CGRect(x: left, y: H - 118, width: laneW, height: 118), pl), fill: UIColor(hex: 0xF8DDB0)))
        addChild(rect(sceneRect(CGRect(x: left - gutter, y: H - 12, width: laneW + gutter * 2, height: 12), pl), fill: Palette.ink))
        addChild(line(from: scenePoint(CGPoint(x: left, y: 76), pl), to: scenePoint(CGPoint(x: left + laneW, y: 76), pl),
                      color: pl.color, width: 4))
        for i in 0..<5 {
            let ax = left + laneW * CGFloat(i + 1) / 6, ay: CGFloat = 130 + CGFloat(abs(i - 2)) * 10
            let tri = CGMutablePath()
            tri.move(to: scenePoint(CGPoint(x: ax, y: ay + 9), pl))
            tri.addLine(to: scenePoint(CGPoint(x: ax - 6, y: ay - 5), pl))
            tri.addLine(to: scenePoint(CGPoint(x: ax + 6, y: ay - 5), pl))
            tri.closeSubpath()
            let arrow = SKShapeNode(path: tri)
            arrow.fillColor = pl.color.withAlphaComponent(0.8)
            arrow.strokeColor = .clear
            addChild(arrow)
        }
        // Outer gutter walls keep pins and ball in the lane area.
        wall(CGPoint(x: left - gutter, y: bottom), CGPoint(x: left - gutter, y: H), pl, category: Cat.wall)
        wall(CGPoint(x: left + laneW + gutter, y: bottom), CGPoint(x: left + laneW + gutter, y: H), pl, category: Cat.wall)

        // Score: total on the left, one box per frame on the right.
        let sideW = left - gutter
        l.totalLabel = TextNode("0", size: 40, fill: pl.color)
        l.totalLabel.position = scenePoint(CGPoint(x: sideW / 2, y: 70), pl)
        face(l.totalLabel, pl)
        addChild(l.totalLabel)
        let caption = TextNode("SCORE", size: 13, fill: .white, outline: nil)
        caption.position = scenePoint(CGPoint(x: sideW / 2, y: 104), pl)
        face(caption, pl)
        addChild(caption)
        let boxX = left + laneW + gutter + sideW / 2
        for f in 0..<BowlingRules.frames {
            let y = 40 + CGFloat(f) * 40
            let box = rect(sceneRect(CGRect(x: boxX - 20, y: y - 16, width: 40, height: 32), pl),
                           fill: UIColor.white.withAlphaComponent(0.12), stroke: UIColor.white.withAlphaComponent(0.5), line: 2, corner: 8)
            addChild(box)
            let mark = TextNode("", size: 20)
            mark.position = scenePoint(CGPoint(x: boxX, y: y), pl)
            face(mark, pl)
            addChild(mark)
            l.marks.append(mark)
        }
    }

    // MARK: Input

    override func touchDown(_ t: UITouch, at p: CGPoint, by pl: Player) {
        let l = lanes[pl.rawValue]
        guard !l.rolling, !l.waiting, !l.done else { return }
        let local = localPoint(p, pl)
        let half = laneW / 2 - ballR
        l.ball.position = scenePoint(CGPoint(x: min(max(local.x, cx - half), cx + half), y: spawnY), pl)
        l.flick.reset()
        l.flick.add(local, at: t.timestamp)
    }

    override func touchMove(_ t: UITouch, at p: CGPoint, by pl: Player) {
        lanes[pl.rawValue].flick.add(localPoint(p, pl), at: t.timestamp)
    }

    override func touchUp(_ t: UITouch, at p: CGPoint, by pl: Player) {
        let l = lanes[pl.rawValue]
        guard !l.rolling, !l.waiting, !l.done else { return }
        l.flick.add(localPoint(p, pl), at: t.timestamp)
        let v = l.flick.velocity
        guard v.dy > 150 else { return }
        var shot = CGVector(dx: max(min(v.dx, v.dy * 0.45), -v.dy * 0.45), dy: v.dy).scaled(0.75).clamped(max: 1100)
        if shot.length < 450 { shot = shot.scaled(450 / shot.length) }
        l.ball.physicsBody?.velocity = sceneVector(shot, pl)
        l.rolling = true
        l.rollTime = 0
        Haptics.tap(.medium)
    }

    // MARK: Loop

    override func tick(_ dt: CGFloat) {
        for l in lanes where l.rolling {
            l.rollTime += dt
            let pl = l.player
            let p = localPoint(l.ball.position, pl)
            if !l.inGutter && abs(p.x - cx) > laneW / 2 {
                l.inGutter = true
                l.ball.physicsBody?.collisionBitMask = 0
                l.ball.run(.scale(to: 0.85, duration: 0.1))
            }
            if l.inGutter, let body = l.ball.physicsBody {
                let side: CGFloat = p.x < cx ? -1 : 1
                l.ball.position = scenePoint(CGPoint(x: cx + side * (laneW / 2 + gutter / 2), y: p.y), pl)
                let forward = max(abs(body.velocity.dy), 300)
                body.velocity = sceneVector(CGVector(dx: 0, dy: forward), pl)
            }
            if !l.ballGone && p.y > H - 14 - ballR {
                l.ballGone = true
                l.ball.physicsBody?.velocity = .zero
                l.ball.physicsBody?.collisionBitMask = 0
                l.ball.run(.fadeOut(withDuration: 0.15))
            }
            for i in l.standing where knocked(l, i) { l.pins[i].alpha = 0.75 }

            let ballStopped = l.ballGone || (l.ball.physicsBody?.velocity.length ?? 0) < 20
            let pinsStill = l.standing.allSatisfy { (l.pins[$0].physicsBody?.velocity.length ?? 0) < 8 }
            if (ballStopped && pinsStill && l.rollTime > 0.6) || l.rollTime > 5 { settle(l) }
        }
    }

    private func knocked(_ l: Lane, _ i: Int) -> Bool {
        localPoint(l.pins[i].position, l.player).distance(to: pinHome(i)) > pinR * 0.7
    }

    private func settle(_ l: Lane) {
        l.rolling = false
        l.waiting = true
        let down = l.standing.filter { knocked(l, $0) }
        for i in down {
            let pin = l.pins[i]
            pin.physicsBody?.velocity = .zero
            pin.physicsBody?.categoryBitMask = 0
            pin.physicsBody?.collisionBitMask = 0
            pin.run(.group([.scale(to: 0.2, duration: 0.3), .fadeOut(withDuration: 0.3), .rotate(byAngle: 2, duration: 0.3)]))
        }
        l.standing.subtract(down)
        for i in l.standing {
            l.pins[i].physicsBody?.velocity = .zero
            l.pins[i].position = scenePoint(pinHome(i), l.player)
            l.pins[i].alpha = 1
        }
        let count = down.count
        if l.roll == 0 {
            l.first = count
            if count == 10 {
                endFrame(l, second: 0)
            } else {
                l.roll = 1
                pop(count == 0 ? "Gutter!" : "\(count)", for: [l.player], size: 42)
            }
        } else {
            endFrame(l, second: count)
        }
        run(.wait(forDuration: l.needsRack ? 0.8 : 0.4)) { [weak self] in
            guard let self else { return }
            if l.needsRack { resetPins(l) }
            resetBall(l)
        }
    }

    private func endFrame(_ l: Lane, second: Int) {
        let pl = l.player
        let points = BowlingRules.frameScore(first: l.first, second: second)
        let mark = BowlingRules.mark(first: l.first, second: second)
        l.total += points
        l.totalLabel.string = "\(l.total)"
        l.marks[l.frame].string = mark
        switch mark {
        case "X":
            pop("STRIKE!", for: [pl], size: 50, color: Palette.yellow)
            confetti(at: scenePoint(CGPoint(x: cx, y: H - 70), pl), colors: [pl.color, .white, Palette.yellow], count: 44)
            Haptics.success()
        case "/":
            pop("SPARE!", for: [pl], size: 46, color: Palette.yellow)
            confetti(at: scenePoint(CGPoint(x: cx, y: H - 70), pl), colors: [pl.color, .white])
            Haptics.success()
        default:
            pop("+\(points)", for: [pl], size: 42)
        }
        l.frame += 1
        l.roll = 0
        if l.frame == BowlingRules.frames {
            l.done = true
            if lanes.allSatisfy(\.done) {
                finish(Player.leader(lanes.map(\.total)))
            } else {
                pop("Done! Waiting…", for: [pl], at: CGPoint(x: W / 2, y: H * 0.3), size: 26, hold: 1.5)
            }
            return
        }
        l.needsRack = true
    }

    private func resetPins(_ l: Lane) {
        l.needsRack = false
        l.standing = Set(0..<10)
        for (i, pin) in l.pins.enumerated() {
            pin.removeAllActions()
            pin.physicsBody?.velocity = .zero
            pin.physicsBody?.categoryBitMask = Cat.pin
            pin.physicsBody?.collisionBitMask = Cat.wall | Cat.ball | Cat.pin
            pin.position = scenePoint(pinHome(i), l.player)
            pin.zRotation = 0
            pin.alpha = 0
            pin.setScale(1)
            pin.run(.fadeIn(withDuration: 0.2))
        }
    }

    private func resetBall(_ l: Lane) {
        guard !l.done else { return }
        l.waiting = false
        l.inGutter = false
        l.ballGone = false
        l.ball.removeAllActions()
        l.ball.physicsBody?.velocity = .zero
        l.ball.physicsBody?.collisionBitMask = Cat.wall | Cat.pin
        l.ball.position = scenePoint(CGPoint(x: cx, y: spawnY), l.player)
        l.ball.alpha = 1
        l.ball.setScale(1)
    }
}
