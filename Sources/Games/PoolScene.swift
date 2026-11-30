import SpriteKit

/// Turn-based 8-ball on one table that fills the screen. Blue owns the blue balls, Red the red ones.
/// The shooter drags back anywhere in their own half and lets go, like a slingshot.
final class PoolScene: GameScene {
    private enum Cat { static let wall: UInt32 = 1, ball: UInt32 = 2 }

    private final class Ball {
        let node: SKShapeNode
        let kind: PoolBall
        var onTable = true
        init(node: SKShapeNode, kind: PoolBall) { self.node = node; self.kind = kind }
    }

    private var balls: [Ball] = []
    private var cue: Ball!
    private var turn: Player = Player.allCases.randomElement()!
    private var moving = false
    private var potted: [PoolBall] = []
    private var ownLeftBefore = 0
    private var aim: (touch: ObjectIdentifier, start: CGPoint)?
    private var shotDir = CGVector.zero
    private var shotPower: CGFloat = 0
    private var stick = SKNode()
    private var guide = SKShapeNode()
    private var ghost = SKShapeNode()
    private var table = CGRect.zero
    private var pockets: [CGPoint] = []
    private var r: CGFloat = 10
    private var turnBars: [SKShapeNode] = []
    private var counters: [[SKShapeNode]] = [[], []]

    override var hint: String { "Pull back and let go · pot your color, then the black" }

    override func build() {
        backgroundColor = UIColor(hex: 0x1D1F38)
        table = field.insetBy(dx: 18, dy: 18)
        r = min(table.width / 24, 11)

        let rail = rect(field, fill: UIColor(hex: 0x9C5B35), stroke: Palette.ink, line: 4, corner: 24)
        addChild(rail)
        addChild(rect(table, fill: UIColor(hex: 0x1B9C77), stroke: Palette.ink, line: 3, corner: 4))
        addChild(line(from: CGPoint(x: table.minX, y: table.midY), to: CGPoint(x: table.maxX, y: table.midY),
                      color: UIColor.white.withAlphaComponent(0.12), width: 2))
        // Diamonds on the rails.
        for i in 1..<8 where i != 4 {
            let y = table.minY + table.height * CGFloat(i) / 8
            for x in [field.minX + 9, field.maxX - 9] { addChild(dot(at: CGPoint(x: x, y: y))) }
        }
        for i in 1..<4 {
            let x = table.minX + table.width * CGFloat(i) / 4
            for y in [field.minY + 9, field.maxY - 9] { addChild(dot(at: CGPoint(x: x, y: y))) }
        }

        // Cushions leave gaps at the six pockets; a ball whose center leaves the table is potted.
        let g = r * 1.7, s = r * 1.2
        let corners = [CGPoint(x: table.minX, y: table.minY), CGPoint(x: table.maxX, y: table.minY),
                       CGPoint(x: table.minX, y: table.maxY), CGPoint(x: table.maxX, y: table.maxY)]
        pockets = corners + [CGPoint(x: table.minX, y: table.midY), CGPoint(x: table.maxX, y: table.midY)]
        for p in pockets {
            let hole = SKShapeNode(circleOfRadius: r * 1.6)
            hole.fillColor = UIColor(hex: 0x0E0F1C)
            hole.strokeColor = Palette.ink
            hole.lineWidth = 3
            hole.position = p
            addChild(hole)
        }
        let cushions: [(CGPoint, CGPoint)] = [
            (CGPoint(x: table.minX + g, y: table.minY), CGPoint(x: table.maxX - g, y: table.minY)),
            (CGPoint(x: table.minX + g, y: table.maxY), CGPoint(x: table.maxX - g, y: table.maxY)),
            (CGPoint(x: table.minX, y: table.minY + g), CGPoint(x: table.minX, y: table.midY - s)),
            (CGPoint(x: table.minX, y: table.midY + s), CGPoint(x: table.minX, y: table.maxY - g)),
            (CGPoint(x: table.maxX, y: table.minY + g), CGPoint(x: table.maxX, y: table.midY - s)),
            (CGPoint(x: table.maxX, y: table.midY + s), CGPoint(x: table.maxX, y: table.maxY - g)),
        ]
        for (a, b) in cushions { sceneWall(a, b, category: Cat.wall) }
        let outer = SKNode()
        outer.physicsBody = SKPhysicsBody(edgeLoopFrom: field)
        outer.physicsBody?.categoryBitMask = Cat.wall
        addChild(outer)

        for pl in Player.allCases {
            let bar = rect(sceneRect(CGRect(x: W * 0.25, y: 3, width: W * 0.5, height: 10), pl),
                           fill: pl.color, stroke: Palette.ink, line: 2, corner: 5)
            bar.zPosition = 5
            addChild(bar)
            turnBars.append(bar)
            for i in 0..<7 {
                let c = disc(5, fill: pl.color, line: 2, shadow: false)
                c.position = scenePoint(CGPoint(x: W - 10 - CGFloat(i) * 15, y: -field.minY / 2), pl)
                addChild(c)
                counters[pl.rawValue].append(c)
            }
        }

        rack()

        let shaft = rect(CGRect(x: -3.5, y: -230, width: 7, height: 230), fill: UIColor(hex: 0xEDC27E), stroke: Palette.ink, line: 2, corner: 3.5)
        stick.addChild(shaft)
        stick.addChild(rect(CGRect(x: -3.5, y: -8, width: 7, height: 8), fill: UIColor(hex: 0x7FB2FF), stroke: Palette.ink, line: 2, corner: 2))
        stick.addChild(rect(CGRect(x: -4.5, y: -230, width: 9, height: 70), fill: UIColor(hex: 0x5B3A29), stroke: Palette.ink, line: 2, corner: 4))
        stick.zPosition = 40
        stick.isHidden = true
        addChild(stick)
        guide.strokeColor = UIColor.white.withAlphaComponent(0.8)
        guide.lineWidth = 2.5
        guide.zPosition = 30
        addChild(guide)
        ghost = SKShapeNode(circleOfRadius: r)
        ghost.strokeColor = UIColor.white.withAlphaComponent(0.8)
        ghost.lineWidth = 2
        ghost.zPosition = 30
        ghost.isHidden = true
        addChild(ghost)
        showTurn(announce: false)
    }

    override func begin() { pop("Break!", for: [turn], size: 40, color: Palette.yellow) }

    private func dot(at p: CGPoint) -> SKShapeNode {
        let d = SKShapeNode(circleOfRadius: 2.5)
        d.fillColor = UIColor(hex: 0xFFE9C7)
        d.strokeColor = .clear
        d.position = p
        return d
    }

    /// Triangle on the far side from the breaker, apex pointing at them, black in the middle.
    private func rack() {
        let b = PoolBall.colored(.blue), rd = PoolBall.colored(.red)
        let rows: [[PoolBall]] = [[b], [rd, b], [b, .eight, rd], [rd, b, rd, b], [b, rd, b, rd, rd]]
        let d = r * 2 + 0.5
        for (i, row) in rows.enumerated() {
            for (j, kind) in row.enumerated() {
                let local = CGPoint(x: W / 2 + (CGFloat(j) - CGFloat(i) / 2) * d,
                                    y: field.height * 0.7 + CGFloat(i) * d * 0.866)
                addBall(kind, at: scenePoint(local, turn))
            }
        }
        cue = addBall(.cue, at: scenePoint(CGPoint(x: W / 2, y: field.height * 0.24), turn))
    }

    @discardableResult
    private func addBall(_ kind: PoolBall, at p: CGPoint) -> Ball {
        let fill: UIColor
        switch kind {
        case .cue: fill = UIColor(hex: 0xFFFBF0)
        case .eight: fill = UIColor(hex: 0x2A2840)
        case .colored(let pl): fill = pl.color
        }
        let node = disc(r, fill: fill, line: 2.5)
        if kind == .eight {
            let badge = SKShapeNode(circleOfRadius: r * 0.5)
            badge.fillColor = .white
            badge.strokeColor = .clear
            badge.addChild(TextNode("8", size: r * 0.8, fill: Palette.ink, outline: nil))
            node.addChild(badge)
        }
        addShine(to: node, radius: r)
        let body = SKPhysicsBody(circleOfRadius: r)
        body.mass = 1
        body.restitution = 0.93
        body.friction = 0
        body.linearDamping = 1.1
        body.allowsRotation = false
        body.categoryBitMask = Cat.ball
        body.collisionBitMask = Cat.wall | Cat.ball
        body.usesPreciseCollisionDetection = true
        node.physicsBody = body
        node.position = p
        node.zPosition = 10
        addChild(node)
        let ball = Ball(node: node, kind: kind)
        balls.append(ball)
        return ball
    }

    // MARK: Aiming

    override func touchDown(_ t: UITouch, at p: CGPoint, by pl: Player) {
        guard pl == turn, !moving, aim == nil, cue.onTable else { return }
        aim = (ObjectIdentifier(t), p)
        shotPower = 0
    }

    override func touchMove(_ t: UITouch, at p: CGPoint, by pl: Player) {
        guard let aim, aim.touch == ObjectIdentifier(t) else { return }
        let pull = CGVector(dx: aim.start.x - p.x, dy: aim.start.y - p.y)
        let len = pull.length
        guard len > 10 else {
            shotPower = 0
            hideAim()
            return
        }
        shotDir = pull.scaled(1 / len)
        shotPower = min(len, 170) / 170
        drawAim()
    }

    override func touchUp(_ t: UITouch, at p: CGPoint, by pl: Player) {
        guard let aim, aim.touch == ObjectIdentifier(t) else { return }
        self.aim = nil
        hideAim()
        guard shotPower > 0.04 else { return }
        cue.node.physicsBody?.velocity = shotDir.scaled(80 + shotPower * 1550)
        moving = true
        potted = []
        ownLeftBefore = balls.filter { $0.onTable && $0.kind == .colored(turn) }.count
        Haptics.tap(shotPower > 0.6 ? .heavy : .medium)
    }

    private func drawAim() {
        let o = cue.node.position
        stick.isHidden = false
        stick.position = CGPoint(x: o.x - shotDir.dx * (r + 4 + shotPower * 50), y: o.y - shotDir.dy * (r + 4 + shotPower * 50))
        stick.zRotation = atan2(shotDir.dy, shotDir.dx) - .pi / 2
        let len = aimLength(from: o, dir: shotDir)
        let end = CGPoint(x: o.x + shotDir.dx * len, y: o.y + shotDir.dy * len)
        let path = CGMutablePath()
        path.move(to: CGPoint(x: o.x + shotDir.dx * r, y: o.y + shotDir.dy * r))
        path.addLine(to: end)
        guide.path = path.copy(dashingWithPhase: 0, lengths: [7, 6])
        ghost.position = end
        ghost.isHidden = false
    }

    private func hideAim() {
        stick.isHidden = true
        guide.path = nil
        ghost.isHidden = true
    }

    /// How far the cue ball travels along `d` before touching a ball or a cushion.
    private func aimLength(from o: CGPoint, dir d: CGVector) -> CGFloat {
        let inner = table.insetBy(dx: r, dy: r)
        var best = CGFloat.greatestFiniteMagnitude
        if d.dx > 0 { best = min(best, (inner.maxX - o.x) / d.dx) } else if d.dx < 0 { best = min(best, (inner.minX - o.x) / d.dx) }
        if d.dy > 0 { best = min(best, (inner.maxY - o.y) / d.dy) } else if d.dy < 0 { best = min(best, (inner.minY - o.y) / d.dy) }
        for b in balls where b.onTable && b !== cue {
            let c = b.node.position
            let along = (c.x - o.x) * d.dx + (c.y - o.y) * d.dy
            guard along > 0 else { continue }
            let perp2 = (c.x - o.x) * (c.x - o.x) + (c.y - o.y) * (c.y - o.y) - along * along
            let reach = 4 * r * r
            if perp2 < reach { best = min(best, along - (reach - perp2).squareRoot()) }
        }
        return max(best, 0)
    }

    // MARK: Shot

    override func tick(_ dt: CGFloat) {
        guard moving else { return }
        var still = true
        for b in balls where b.onTable {
            let p = b.node.position
            if p.x < table.minX || p.x > table.maxX || p.y < table.minY || p.y > table.maxY {
                pot(b)
                continue
            }
            guard let body = b.node.physicsBody else { continue }
            if body.velocity.length < 14 { body.velocity = .zero } else { still = false }
        }
        if still {
            moving = false
            resolveShot()
        }
    }

    private func pot(_ b: Ball) {
        b.onTable = false
        let p = b.node.position
        let pocket = pockets.min { $0.distance(to: p) < $1.distance(to: p) }!
        if let body = b.node.physicsBody {
            body.velocity = .zero
            body.categoryBitMask = 0
            body.collisionBitMask = 0
            body.isDynamic = false
        }
        b.node.run(.group([.move(to: pocket, duration: 0.15), .scale(to: 0.4, duration: 0.2), .fadeOut(withDuration: 0.2)]))
        potted.append(b.kind)
        Haptics.tap(.rigid)
        if case .colored(let owner) = b.kind {
            let left = balls.filter { $0.onTable && $0.kind == b.kind }.count
            counters[owner.rawValue][left].run(.fadeAlpha(to: 0.2, duration: 0.2))
        }
    }

    private func resolveShot() {
        switch PoolRules.resolve(shooter: turn, potted: potted, ownLeftBefore: ownLeftBefore) {
        case .win(let winner):
            pop(winner == turn ? "8-BALL!" : "Black too soon!", size: 40, color: Palette.yellow, hold: 0.9)
            confetti(at: CGPoint(x: field.midX, y: field.midY), colors: [winner.color, .white, Palette.yellow], count: 50)
            finish(winner)
        case .keepTurn:
            pop("Again!", for: [turn], size: 38, color: Palette.yellow)
        case .passTurn(let foul):
            if foul {
                pop("Foul!", for: [turn], size: 40)
                Haptics.error()
            }
            turn = turn.other
            showTurn(announce: true)
        }
        if !cue.onTable && !isOver { respotCue() }
    }

    private func showTurn(announce: Bool) {
        for pl in Player.allCases {
            let bar = turnBars[pl.rawValue]
            bar.removeAllActions()
            bar.alpha = pl == turn ? 1 : 0.15
            if pl == turn {
                bar.run(.repeatForever(.sequence([.fadeAlpha(to: 0.5, duration: 0.6), .fadeAlpha(to: 1, duration: 0.6)])))
            }
        }
        if announce { pop("Your turn", for: [turn], size: 34) }
    }

    /// After a scratch the cue ball comes back on the next shooter's side, in the first free spot.
    private func respotCue() {
        var local = CGPoint(x: W / 2, y: field.height * 0.24)
        var spot = scenePoint(local, turn)
        while balls.contains(where: { $0.onTable && $0 !== cue && $0.node.position.distance(to: spot) < r * 2.2 }) {
            local.x += r * 2.4
            if local.x > W - 30 { local.x = 30; local.y += r * 2.4 }
            spot = scenePoint(local, turn)
        }
        cue.onTable = true
        cue.node.removeAllActions()
        cue.node.position = spot
        cue.node.alpha = 1
        cue.node.setScale(1)
        if let body = cue.node.physicsBody {
            body.isDynamic = true
            body.categoryBitMask = Cat.ball
            body.collisionBitMask = Cat.wall | Cat.ball
            body.velocity = .zero
        }
    }
}
