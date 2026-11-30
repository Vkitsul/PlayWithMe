import SpriteKit

/// Base for every mini-game. The screen is split at the middle: Blue owns the bottom half, Red the top.
///
/// Each half has *local* coordinates as seen by its owner: x from their left, y from their end of the
/// field towards the middle. Games lay out one half in local terms and mirror it with `scenePoint`.
class GameScene: SKScene {
    var onFinish: ((Player?) -> Void)?
    /// Playing area, symmetric so neither player gets a bigger half.
    let field: CGRect
    private(set) var live = false
    private(set) var isOver = false
    private var started = false
    private var owners: [ObjectIdentifier: Player] = [:]
    private var lastTime: TimeInterval = 0

    var W: CGFloat { field.width }
    /// Height of one half.
    var H: CGFloat { field.height / 2 }
    /// Shown to both players during the countdown.
    var hint: String { "" }

    init(size: CGSize, insets: UIEdgeInsets) {
        let edge = max(insets.top, insets.bottom, 24) + 8
        field = CGRect(x: 12, y: edge, width: size.width - 24, height: size.height - 2 * edge)
        super.init(size: size)
        scaleMode = .aspectFill
        anchorPoint = .zero
        backgroundColor = Palette.ink
        physicsWorld.gravity = .zero
        build()
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    // MARK: Hooks for subclasses

    func build() {}
    /// Called once, when the countdown ends.
    func begin() {}
    /// Called every frame while the game is live.
    func tick(_ dt: CGFloat) {}
    func touchDown(_ t: UITouch, at p: CGPoint, by pl: Player) {}
    func touchMove(_ t: UITouch, at p: CGPoint, by pl: Player) {}
    func touchUp(_ t: UITouch, at p: CGPoint, by pl: Player) {}

    // MARK: Halves

    func scenePoint(_ p: CGPoint, _ pl: Player) -> CGPoint {
        pl == .blue ? CGPoint(x: field.minX + p.x, y: field.minY + p.y)
                    : CGPoint(x: field.maxX - p.x, y: field.maxY - p.y)
    }

    /// The same point reflection in reverse.
    func localPoint(_ p: CGPoint, _ pl: Player) -> CGPoint {
        pl == .blue ? CGPoint(x: p.x - field.minX, y: p.y - field.minY)
                    : CGPoint(x: field.maxX - p.x, y: field.maxY - p.y)
    }

    func sceneVector(_ v: CGVector, _ pl: Player) -> CGVector {
        pl == .blue ? v : CGVector(dx: -v.dx, dy: -v.dy)
    }

    func face(_ node: SKNode, _ pl: Player) { node.zRotation = pl == .blue ? 0 : .pi }

    /// A rectangle in local coordinates, as a scene rectangle.
    func sceneRect(_ r: CGRect, _ pl: Player) -> CGRect {
        let a = scenePoint(r.origin, pl), b = scenePoint(CGPoint(x: r.maxX, y: r.maxY), pl)
        return CGRect(x: min(a.x, b.x), y: min(a.y, b.y), width: abs(b.x - a.x), height: abs(b.y - a.y))
    }

    /// A static edge between two local points.
    @discardableResult
    func wall(_ a: CGPoint, _ b: CGPoint, _ pl: Player, category: UInt32) -> SKNode {
        sceneWall(scenePoint(a, pl), scenePoint(b, pl), category: category)
    }

    @discardableResult
    func sceneWall(_ a: CGPoint, _ b: CGPoint, category: UInt32) -> SKNode {
        let node = SKNode()
        node.physicsBody = SKPhysicsBody(edgeFrom: a, to: b)
        node.physicsBody?.categoryBitMask = category
        addChild(node)
        return node
    }

    // MARK: Loop

    override func didMove(to view: SKView) {
        view.isMultipleTouchEnabled = true
        guard !started else { return }
        started = true
        countdown()
    }

    override func update(_ currentTime: TimeInterval) {
        let dt = lastTime == 0 ? 1.0 / 60 : min(currentTime - lastTime, 1.0 / 30)
        lastTime = currentTime
        if live { tick(CGFloat(dt)) }
    }

    func finish(_ winner: Player?) {
        guard !isOver else { return }
        isOver = true
        live = false
        Haptics.success()
        run(.wait(forDuration: 1.2)) { [weak self] in self?.onFinish?(winner) }
    }

    private func countdown() {
        var hints: [SKNode] = []
        if !hint.isEmpty {
            for pl in Player.allCases {
                let text = TextNode(hint, size: 19)
                text.numberOfLines = 0
                text.preferredMaxLayoutWidth = W - 60
                let pill = rect(text.frame.insetBy(dx: -16, dy: -10), fill: Palette.ink.withAlphaComponent(0.7), corner: 16)
                pill.addChild(text)
                pill.position = scenePoint(CGPoint(x: W / 2, y: H * 0.22), pl)
                pill.zPosition = 90
                face(pill, pl)
                addChild(pill)
                hints.append(pill)
            }
        }
        var steps: [SKAction] = [.wait(forDuration: 0.3)]
        for word in ["3", "2", "1"] {
            steps += [.run { [weak self] in self?.pop(word, size: 64, hold: 0.35); Haptics.tap(.soft) }, .wait(forDuration: 0.7)]
        }
        steps.append(.run { [weak self] in
            guard let self else { return }
            pop("GO!", size: 72, color: Palette.yellow, hold: 0.3)
            Haptics.tap(.heavy)
            hints.forEach { $0.run(.sequence([.fadeOut(withDuration: 0.3), .removeFromParent()])) }
            live = true
            begin()
        })
        run(.sequence(steps))
    }

    // MARK: Touches, routed to whoever's half the finger landed in

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        for t in touches {
            let p = t.location(in: self)
            let pl: Player = p.y < field.midY ? .blue : .red
            owners[ObjectIdentifier(t)] = pl
            if live { touchDown(t, at: p, by: pl) }
        }
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
        for t in touches {
            guard live, let pl = owners[ObjectIdentifier(t)] else { continue }
            touchMove(t, at: t.location(in: self), by: pl)
        }
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
        for t in touches {
            guard let pl = owners.removeValue(forKey: ObjectIdentifier(t)), live else { continue }
            touchUp(t, at: t.location(in: self), by: pl)
        }
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
        touchesEnded(touches, with: event)
    }

    // MARK: Effects

    /// Big text that pops in, in the middle of each listed half (both by default).
    func pop(_ text: String, for players: [Player] = Player.allCases, at local: CGPoint? = nil,
             size: CGFloat = 46, color: UIColor = .white, hold: TimeInterval = 0.6) {
        for pl in players {
            let label = TextNode(text, size: size, fill: color)
            label.position = scenePoint(local ?? CGPoint(x: W / 2, y: H * 0.5), pl)
            label.zPosition = 100
            label.setScale(0.3)
            face(label, pl)
            addChild(label)
            let grow = SKAction.scale(to: 1.15, duration: 0.14)
            grow.timingMode = .easeOut
            let settle = SKAction.scale(to: 1, duration: 0.1)
            label.run(.sequence([grow, settle, .wait(forDuration: hold),
                                 .group([.fadeOut(withDuration: 0.25), .scale(to: 1.3, duration: 0.25)]),
                                 .removeFromParent()]))
        }
    }

    func confetti(at p: CGPoint, colors: [UIColor], count: Int = 26) {
        for _ in 0..<count {
            let piece = SKShapeNode(rectOf: CGSize(width: 8, height: 5), cornerRadius: 1.5)
            piece.fillColor = colors.randomElement() ?? .white
            piece.strokeColor = .clear
            piece.position = p
            piece.zPosition = 80
            piece.zRotation = .random(in: 0..<(.pi))
            addChild(piece)
            let angle = CGFloat.random(in: 0..<(2 * .pi)), dist = CGFloat.random(in: 40...140)
            let move = SKAction.moveBy(x: cos(angle) * dist, y: sin(angle) * dist, duration: 0.7)
            move.timingMode = .easeOut
            piece.run(.sequence([
                .group([move, .rotate(byAngle: .random(in: -8...8), duration: 0.7),
                        .sequence([.wait(forDuration: 0.4), .fadeOut(withDuration: 0.3)])]),
                .removeFromParent(),
            ]))
        }
    }
}
