import SpriteKit

/// Air-hockey style soccer: drag your blob around your half and knock the ball into the far goal.
final class SoccerScene: GameScene, SKPhysicsContactDelegate {
    private enum Cat {
        static let wall: UInt32 = 1, ball: UInt32 = 2, striker: UInt32 = 4, fence: UInt32 = 8
    }
    private let goalsToWin = 5
    private let ballR: CGFloat = 14
    private let strikerR: CGFloat = 30
    private var ball: SKShapeNode!
    private var strikers: [BlobNode] = []
    private var drivers: [Player: (touch: ObjectIdentifier, target: CGPoint)] = [:]
    private var score = [0, 0]
    private var scoreLabels: [TextNode] = []
    private var ballLocked = true
    private var lastBump: TimeInterval = 0
    private var goalHalf: CGFloat { W * 0.19 }

    override var hint: String { "Drag your blob · first to \(goalsToWin) goals" }

    override func build() {
        backgroundColor = UIColor(hex: 0x2E9A57)
        drawPitch()
        buildWalls()

        ball = disc(ballR, fill: .white, line: 3)
        let patch = SKShapeNode(circleOfRadius: ballR * 0.38)
        patch.fillColor = Palette.ink
        patch.strokeColor = .clear
        ball.addChild(patch)
        for i in 0..<5 {
            let a = CGFloat(i) * 2 * .pi / 5 + .pi / 2
            let dot = SKShapeNode(circleOfRadius: ballR * 0.16)
            dot.fillColor = Palette.ink
            dot.strokeColor = .clear
            dot.position = CGPoint(x: cos(a) * ballR * 0.78, y: sin(a) * ballR * 0.78)
            ball.addChild(dot)
        }
        let b = SKPhysicsBody(circleOfRadius: ballR)
        b.mass = 0.4
        b.restitution = 0.88
        b.friction = 0
        b.linearDamping = 0.45
        b.allowsRotation = false
        b.categoryBitMask = Cat.ball
        b.collisionBitMask = Cat.wall | Cat.striker
        b.contactTestBitMask = Cat.striker
        b.usesPreciseCollisionDetection = true
        ball.physicsBody = b
        ball.position = CGPoint(x: field.midX, y: field.midY)
        ball.zPosition = 10
        addChild(ball)

        for pl in Player.allCases {
            let s = BlobNode(radius: strikerR, color: pl.color)
            s.position = scenePoint(CGPoint(x: W / 2, y: H * 0.35), pl)
            face(s.face, pl)
            let body = SKPhysicsBody(circleOfRadius: strikerR)
            body.mass = 4
            body.restitution = 0.2
            body.friction = 0
            body.linearDamping = 8
            body.allowsRotation = false
            body.categoryBitMask = Cat.striker
            body.collisionBitMask = Cat.wall | Cat.ball | Cat.fence
            body.usesPreciseCollisionDetection = true
            s.physicsBody = body
            s.zPosition = 20
            addChild(s)
            strikers.append(s)

            let label = TextNode("0", size: 56, fill: UIColor.white.withAlphaComponent(0.9))
            label.position = scenePoint(CGPoint(x: W - 34, y: H - 44), pl)
            face(label, pl)
            label.zPosition = 5
            addChild(label)
            scoreLabels.append(label)
        }
        physicsWorld.contactDelegate = self
    }

    override func begin() { ballLocked = false }

    private func drawPitch() {
        let stripes = 12
        for i in 0..<stripes where i % 2 == 0 {
            let h = size.height / CGFloat(stripes)
            addChild(rect(CGRect(x: 0, y: CGFloat(i) * h, width: size.width, height: h), fill: UIColor(hex: 0x36A862)))
        }
        let chalk = UIColor.white.withAlphaComponent(0.85)
        let border = rect(field, fill: .clear, stroke: chalk, line: 4, corner: 22)
        addChild(border)
        addChild(line(from: CGPoint(x: field.minX, y: field.midY), to: CGPoint(x: field.maxX, y: field.midY), color: chalk, width: 4))
        let circle = SKShapeNode(circleOfRadius: 58)
        circle.strokeColor = chalk
        circle.lineWidth = 4
        circle.position = CGPoint(x: field.midX, y: field.midY)
        addChild(circle)
        for pl in Player.allCases {
            let box = rect(sceneRect(CGRect(x: W * 0.2, y: 0, width: W * 0.6, height: H * 0.26), pl),
                           fill: .clear, stroke: chalk, line: 4, corner: 10)
            addChild(box)
            drawGoal(pl)
        }
    }

    /// Net behind the goal line, in the margin outside the field.
    private func drawGoal(_ pl: Player) {
        let depth = goalDepth
        let net = rect(sceneRect(CGRect(x: W / 2 - goalHalf, y: -depth, width: goalHalf * 2, height: depth), pl),
                       fill: UIColor.white.withAlphaComponent(0.25), stroke: .white, line: 3, corner: 6)
        net.zPosition = 2
        addChild(net)
        var x = W / 2 - goalHalf + 10
        while x < W / 2 + goalHalf {
            net.addChild(line(from: scenePoint(CGPoint(x: x, y: -depth), pl), to: scenePoint(CGPoint(x: x, y: 0), pl),
                              color: UIColor.white.withAlphaComponent(0.5), width: 1.5))
            x += 10
        }
        for side: CGFloat in [-1, 1] {
            let post = disc(6, fill: pl.color, line: 2.5, shadow: false)
            post.position = scenePoint(CGPoint(x: W / 2 + side * goalHalf, y: 0), pl)
            post.zPosition = 3
            addChild(post)
        }
    }

    private var goalDepth: CGFloat { max(min(field.minY - 10, 44), ballR * 2 + 6) }

    private func buildWalls() {
        let d = goalDepth
        for pl in Player.allCases {
            let gl = W / 2 - goalHalf, gr = W / 2 + goalHalf
            // Own end with the goal box, then own side wall up to the middle.
            let points = [CGPoint(x: 0, y: H), CGPoint(x: 0, y: 0), CGPoint(x: gl, y: 0), CGPoint(x: gl, y: -d),
                          CGPoint(x: gr, y: -d), CGPoint(x: gr, y: 0), CGPoint(x: W, y: 0), CGPoint(x: W, y: H)]
            for (a, b) in zip(points, points.dropFirst()) { wall(a, b, pl, category: Cat.wall) }
            // Strikers may not enter their own goal.
            wall(CGPoint(x: gl, y: 0), CGPoint(x: gr, y: 0), pl, category: Cat.fence)
        }
        sceneWall(CGPoint(x: field.minX, y: field.midY), CGPoint(x: field.maxX, y: field.midY), category: Cat.fence)
    }

    // MARK: Input

    override func touchDown(_ t: UITouch, at p: CGPoint, by pl: Player) {
        drivers[pl] = (ObjectIdentifier(t), target(p, pl))
    }

    override func touchMove(_ t: UITouch, at p: CGPoint, by pl: Player) {
        guard let d = drivers[pl], d.touch == ObjectIdentifier(t) else { return }
        drivers[pl] = (d.touch, target(p, pl))
    }

    override func touchUp(_ t: UITouch, at p: CGPoint, by pl: Player) {
        if drivers[pl]?.touch == ObjectIdentifier(t) { drivers[pl] = nil }
    }

    /// Finger position clamped to the player's own half.
    private func target(_ p: CGPoint, _ pl: Player) -> CGPoint {
        let l = localPoint(p, pl)
        return scenePoint(CGPoint(x: min(max(l.x, strikerR), W - strikerR),
                                  y: min(max(l.y, strikerR), H - strikerR)), pl)
    }

    // MARK: Loop

    override func tick(_ dt: CGFloat) {
        for pl in Player.allCases {
            let s = strikers[pl.rawValue]
            if let d = drivers[pl] {
                let v = CGVector(dx: d.target.x - s.position.x, dy: d.target.y - s.position.y)
                s.physicsBody?.velocity = v.scaled(18).clamped(max: 1800)
            }
            s.look(at: ball.position)
        }
        if let b = ball.physicsBody { b.velocity = b.velocity.clamped(max: 1500) }

        guard !ballLocked else { return }
        if ball.position.y < field.minY - ballR - 1 { goal(for: .red) }
        else if ball.position.y > field.maxY + ballR + 1 { goal(for: .blue) }
    }

    private func goal(for pl: Player) {
        ballLocked = true
        score[pl.rawValue] += 1
        let label = scoreLabels[pl.rawValue]
        label.string = "\(score[pl.rawValue])"
        label.run(.sequence([.scale(to: 1.5, duration: 0.12), .scale(to: 1, duration: 0.2)]))
        Haptics.success()
        confetti(at: ball.position, colors: [pl.color, .white, Palette.yellow], count: 40)
        pop("GOAL!", for: [pl], size: 60, color: Palette.yellow)
        pop("Oops!", for: [pl.other], size: 40)
        if score[pl.rawValue] >= goalsToWin {
            finish(pl)
            return
        }
        run(.wait(forDuration: 1.2)) { [weak self] in self?.resetBall() }
    }

    private func resetBall() {
        ball.physicsBody?.velocity = .zero
        ball.position = CGPoint(x: field.midX, y: field.midY)
        ball.setScale(0.1)
        ball.run(.scale(to: 1, duration: 0.25))
        ballLocked = false
    }

    func didBegin(_ contact: SKPhysicsContact) {
        let now = CACurrentMediaTime()
        guard contact.collisionImpulse > 20, now - lastBump > 0.08 else { return }
        lastBump = now
        Haptics.tap(.medium)
    }
}
