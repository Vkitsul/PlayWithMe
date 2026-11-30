import SpriteKit

/// Side-view shootout: each player has a hoop in their half and flicks the ball up into it.
/// Gravity pulls each ball towards its owner's edge. Most baskets in 45 seconds wins.
final class BasketballScene: GameScene {
    private enum Cat { static let wall: UInt32 = 1, ball: UInt32 = 2 }
    private let duration: CGFloat = 45
    private let ballR: CGFloat = 16
    private let rimHalf: CGFloat = 30
    private let gravity: CGFloat = 1150

    private final class Court {
        let player: Player
        var ball: SKShapeNode!
        var hoop = SKNode()
        var rimBodies: [SKNode] = []
        var board = SKNode()
        var rimX: CGFloat = 0
        var inFlight = false, scored = false, landed = false
        var lastY: CGFloat = 0
        var flightTime: CGFloat = 0
        var flick = Flick()
        var score = 0
        var label: TextNode!
        var clock: TextNode!
        init(player: Player) { self.player = player }
    }

    private var courts: [Court] = []
    private var timeLeft: CGFloat = 45
    private var doubleTime = false
    private var rimY: CGFloat { H * 0.6 }
    private let floorY: CGFloat = 20
    private var spawn: CGPoint { CGPoint(x: W * 0.24, y: floorY + ballR) }

    override var hint: String { "Flick up to shoot · \(Int(duration)) seconds" }

    override func build() {
        timeLeft = duration
        backgroundColor = UIColor(hex: 0xDE9A55)
        for pl in Player.allCases {
            let c = Court(player: pl)
            courts.append(c)
            drawCourt(c)
            buildHoop(c, at: W * 0.62)
            c.ball = makeBall()
            c.ball.position = scenePoint(spawn, pl)
            addChild(c.ball)
        }
        sceneWall(CGPoint(x: field.minX, y: field.midY), CGPoint(x: field.maxX, y: field.midY), category: Cat.wall)
        addChild(line(from: CGPoint(x: 0, y: field.midY), to: CGPoint(x: size.width, y: field.midY), color: Palette.ink, width: 6))
    }

    private func drawCourt(_ c: Court) {
        let pl = c.player
        let wallColor = pl == .blue ? UIColor(hex: 0xCFE2FF) : UIColor(hex: 0xFFD8DC)
        addChild(rect(sceneRect(CGRect(x: -field.minX, y: floorY, width: size.width, height: H - floorY), pl), fill: wallColor))
        // Gym wall panels.
        for i in 1..<5 {
            let y = floorY + (H - floorY) * CGFloat(i) / 5
            addChild(line(from: scenePoint(CGPoint(x: -field.minX, y: y), pl), to: scenePoint(CGPoint(x: size.width, y: y), pl),
                          color: UIColor.white.withAlphaComponent(0.6), width: 3))
        }
        // Wooden floor from the screen edge to the court floor.
        let floor = rect(sceneRect(CGRect(x: -field.minX, y: -field.minY, width: size.width, height: field.minY + floorY), pl),
                         fill: UIColor(hex: 0xE6A764))
        addChild(floor)
        addChild(line(from: scenePoint(CGPoint(x: -field.minX, y: floorY), pl), to: scenePoint(CGPoint(x: size.width, y: floorY), pl),
                      color: Palette.ink, width: 4))
        var x: CGFloat = 30
        while x < W {
            addChild(line(from: scenePoint(CGPoint(x: x, y: -field.minY), pl), to: scenePoint(CGPoint(x: x, y: floorY - 3), pl),
                          color: UIColor(hex: 0xC98546), width: 2))
            x += 46
        }
        wall(CGPoint(x: 0, y: floorY), CGPoint(x: W, y: floorY), pl, category: Cat.wall)
        wall(CGPoint(x: 0, y: floorY), CGPoint(x: 0, y: H), pl, category: Cat.wall)
        wall(CGPoint(x: W, y: floorY), CGPoint(x: W, y: H), pl, category: Cat.wall)

        c.label = TextNode("0", size: 60, fill: pl.color)
        c.label.position = scenePoint(CGPoint(x: W * 0.2, y: H * 0.72), pl)
        face(c.label, pl)
        addChild(c.label)
        c.clock = TextNode("\(Int(duration))", size: 22)
        c.clock.position = scenePoint(CGPoint(x: W / 2, y: H - 20), pl)
        face(c.clock, pl)
        c.clock.zPosition = 30
        addChild(c.clock)
    }

    private func buildHoop(_ c: Court, at x: CGFloat) {
        let pl = c.player
        c.rimX = x
        let hoop = c.hoop
        hoop.position = scenePoint(CGPoint(x: x, y: rimY), pl)
        face(hoop, pl)
        hoop.zPosition = 8
        addChild(hoop)

        let boardX = rimHalf + 8
        let pole = rect(CGRect(x: boardX + 2, y: floorY - rimY, width: 9, height: rimY - floorY - 10),
                        fill: UIColor(hex: 0x8E95A8), stroke: Palette.ink, line: 3)
        pole.zPosition = -2
        hoop.addChild(pole)
        let board = rect(CGRect(x: boardX - 2, y: -18, width: 10, height: 104), fill: .white, stroke: Palette.ink, line: 3, corner: 3)
        board.zPosition = -1
        hoop.addChild(board)
        let target = rect(CGRect(x: boardX - 2, y: 6, width: 10, height: 30), fill: pl.color, stroke: Palette.ink, line: 2)
        target.zPosition = -1
        hoop.addChild(target)
        hoop.addChild(line(from: CGPoint(x: rimHalf, y: 0), to: CGPoint(x: boardX, y: 0), color: Palette.ink, width: 4))
        // Net and rim are drawn in front of the ball.
        let net = CGMutablePath()
        for i in 0...4 {
            let t = CGFloat(i) / 4
            net.move(to: CGPoint(x: -rimHalf + t * rimHalf * 2, y: 0))
            net.addLine(to: CGPoint(x: -rimHalf * 0.6 + t * rimHalf * 1.2, y: -36))
        }
        net.move(to: CGPoint(x: -rimHalf * 0.8, y: -12)); net.addLine(to: CGPoint(x: rimHalf * 0.8, y: -12))
        net.move(to: CGPoint(x: -rimHalf * 0.7, y: -24)); net.addLine(to: CGPoint(x: rimHalf * 0.7, y: -24))
        let netNode = SKShapeNode(path: net)
        netNode.strokeColor = .white
        netNode.lineWidth = 2.5
        netNode.zPosition = 20
        netNode.name = "net"
        hoop.addChild(netNode)
        let rim = line(from: CGPoint(x: -rimHalf, y: 0), to: CGPoint(x: rimHalf, y: 0), color: Palette.orange, width: 6)
        rim.zPosition = 21
        hoop.addChild(rim)

        // Physics lives in scene space: the two rim tips and the board face.
        for _ in 0..<2 {
            let tip = SKNode()
            tip.physicsBody = SKPhysicsBody(circleOfRadius: 3.5)
            tip.physicsBody?.isDynamic = false
            tip.physicsBody?.categoryBitMask = Cat.wall
            tip.physicsBody?.restitution = 0.5
            addChild(tip)
            c.rimBodies.append(tip)
        }
        let up = sceneVector(CGVector(dx: 0, dy: 1), pl)
        c.board.physicsBody = SKPhysicsBody(edgeFrom: CGPoint(x: 0, y: up.dy * -18), to: CGPoint(x: 0, y: up.dy * 86))
        c.board.physicsBody?.categoryBitMask = Cat.wall
        addChild(c.board)
        placeHoopBodies(c)
    }

    private func placeHoopBodies(_ c: Court) {
        c.rimBodies[0].position = scenePoint(CGPoint(x: c.rimX - rimHalf, y: rimY), c.player)
        c.rimBodies[1].position = scenePoint(CGPoint(x: c.rimX + rimHalf, y: rimY), c.player)
        c.board.position = scenePoint(CGPoint(x: c.rimX + rimHalf + 6, y: rimY), c.player)
    }

    private func makeBall() -> SKShapeNode {
        let b = disc(ballR, fill: Palette.orange, line: 3, shadow: false)
        let seams = CGMutablePath()
        seams.move(to: CGPoint(x: -ballR, y: 0)); seams.addLine(to: CGPoint(x: ballR, y: 0))
        seams.move(to: CGPoint(x: 0, y: -ballR)); seams.addLine(to: CGPoint(x: 0, y: ballR))
        for side: CGFloat in [-1, 1] {
            seams.move(to: CGPoint(x: side * ballR * 0.55, y: ballR * 0.83))
            seams.addQuadCurve(to: CGPoint(x: side * ballR * 0.55, y: -ballR * 0.83), control: CGPoint(x: side * ballR * 0.05, y: 0))
        }
        let s = SKShapeNode(path: seams)
        s.strokeColor = Palette.ink
        s.lineWidth = 2
        b.addChild(s)
        let body = SKPhysicsBody(circleOfRadius: ballR)
        body.mass = 0.6
        body.restitution = 0.55
        body.friction = 0.3
        body.linearDamping = 0.05
        body.angularDamping = 0.8
        body.categoryBitMask = Cat.ball
        body.collisionBitMask = Cat.wall
        body.usesPreciseCollisionDetection = true
        b.physicsBody = body
        b.zPosition = 10
        return b
    }

    // MARK: Input

    override func touchDown(_ t: UITouch, at p: CGPoint, by pl: Player) {
        courts[pl.rawValue].flick.reset()
        courts[pl.rawValue].flick.add(localPoint(p, pl), at: t.timestamp)
    }

    override func touchMove(_ t: UITouch, at p: CGPoint, by pl: Player) {
        courts[pl.rawValue].flick.add(localPoint(p, pl), at: t.timestamp)
    }

    override func touchUp(_ t: UITouch, at p: CGPoint, by pl: Player) {
        let c = courts[pl.rawValue]
        c.flick.add(localPoint(p, pl), at: t.timestamp)
        let v = c.flick.velocity
        guard !c.inFlight, v.dy > 250 else { return }
        var shot = CGVector(dx: v.dx * 0.5, dy: v.dy * 0.5).clamped(max: 1350)
        if shot.length < 420 { shot = shot.scaled(420 / shot.length) }
        c.ball.physicsBody?.velocity = sceneVector(shot, pl)
        c.ball.physicsBody?.angularVelocity = -shot.dx * 0.02
        c.inFlight = true
        c.scored = false
        c.landed = false
        c.flightTime = 0
        c.lastY = localPoint(c.ball.position, pl).y
        Haptics.tap(.light)
    }

    // MARK: Loop

    override func tick(_ dt: CGFloat) {
        timeLeft -= dt
        if !doubleTime && timeLeft <= 10 {
            doubleTime = true
            pop("x2 POINTS!", size: 40, color: Palette.yellow, hold: 0.8)
            courts.forEach { $0.clock.fill = Palette.yellow }
        }
        for c in courts {
            c.clock.string = "\(max(0, Int(timeLeft.rounded(.up))))"
            guard c.inFlight, let body = c.ball.physicsBody else { continue }
            let pl = c.player
            let g = sceneVector(CGVector(dx: 0, dy: -gravity * dt), pl)
            body.velocity.dx += g.dx
            body.velocity.dy += g.dy
            c.flightTime += dt
            let p = localPoint(c.ball.position, pl)
            if !c.scored && c.lastY > rimY && p.y <= rimY && abs(p.x - c.rimX) < rimHalf - 3 {
                basket(c)
            }
            c.lastY = p.y
            if !c.landed && c.flightTime > 0.25 && p.y <= floorY + ballR + 2 {
                c.landed = true
                c.ball.run(.wait(forDuration: 0.5)) { [weak self] in self?.respawn(c) }
            }
            if c.flightTime > 6 && !c.landed { c.landed = true; respawn(c) }
        }
        if timeLeft <= 0 { finish(Player.leader(courts.map(\.score))) }
    }

    private func basket(_ c: Court) {
        c.scored = true
        let points = doubleTime ? 2 : 1
        c.score += points
        c.label.string = "\(c.score)"
        c.label.run(.sequence([.scale(to: 1.4, duration: 0.1), .scale(to: 1, duration: 0.18)]))
        c.hoop.childNode(withName: "net")?.run(.sequence([.scaleY(to: 1.35, duration: 0.08), .scaleY(to: 1, duration: 0.2)]))
        confetti(at: scenePoint(CGPoint(x: c.rimX, y: rimY), c.player), colors: [c.player.color, .white, Palette.yellow])
        pop(["SWISH!", "NICE!", "BUCKET!", "+\(points)"].randomElement()!, for: [c.player],
            at: CGPoint(x: W / 2, y: H * 0.86), size: 34, color: Palette.yellow, hold: 0.35)
        Haptics.success()
    }

    private func respawn(_ c: Court) {
        guard !isOver else { return }
        if c.scored {
            // The hoop moves after every basket so no two shots are the same.
            var x = c.rimX
            while abs(x - c.rimX) < 30 { x = .random(in: (W * 0.42)...(W - rimHalf - 30)) }
            c.rimX = x
            placeHoopBodies(c)
            let move = SKAction.move(to: scenePoint(CGPoint(x: x, y: rimY), c.player), duration: 0.3)
            move.timingMode = .easeInEaseOut
            c.hoop.run(move)
        }
        c.ball.physicsBody?.velocity = .zero
        c.ball.physicsBody?.angularVelocity = 0
        c.ball.zRotation = 0
        c.ball.position = scenePoint(spawn, c.player)
        c.ball.setScale(0.2)
        c.ball.run(.scale(to: 1, duration: 0.18))
        c.inFlight = false
    }
}
