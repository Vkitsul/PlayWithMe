import SpriteKit

/// Chunky rounded text with an ink outline.
final class TextNode: SKLabelNode {
    var string: String { didSet { render() } }
    var fill: UIColor { didSet { render() } }
    private let size: CGFloat
    private let outline: UIColor?

    init(_ string: String, size: CGFloat, fill: UIColor = .white, outline: UIColor? = Palette.ink) {
        self.string = string
        self.size = size
        self.fill = fill
        self.outline = outline
        super.init()
        verticalAlignmentMode = .center
        horizontalAlignmentMode = .center
        render()
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    private func render() {
        var attrs: [NSAttributedString.Key: Any] = [.font: UIFont.rounded(size), .foregroundColor: fill]
        if let outline {
            attrs[.strokeColor] = outline
            attrs[.strokeWidth] = -7
        }
        attributedText = NSAttributedString(string: string, attributes: attrs)
    }
}

/// A flat disc with an ink outline and a hard drop shadow.
func disc(_ r: CGFloat, fill: UIColor, line: CGFloat = 3, shadow: Bool = true) -> SKShapeNode {
    let node = SKShapeNode(circleOfRadius: r)
    node.fillColor = fill
    node.strokeColor = Palette.ink
    node.lineWidth = line
    if shadow {
        let s = SKShapeNode(circleOfRadius: r)
        s.fillColor = Palette.ink.withAlphaComponent(0.3)
        s.strokeColor = .clear
        s.position = CGPoint(x: 1.5, y: -3)
        s.zPosition = -1
        node.addChild(s)
    }
    return node
}

/// A white highlight in the top-left, so flat discs read as shiny balls.
func addShine(to node: SKNode, radius r: CGFloat) {
    let shine = SKShapeNode(ellipseOf: CGSize(width: r * 0.7, height: r * 0.42))
    shine.fillColor = UIColor.white.withAlphaComponent(0.55)
    shine.strokeColor = .clear
    shine.position = CGPoint(x: -r * 0.32, y: r * 0.4)
    shine.zRotation = 0.5
    node.addChild(shine)
}

func rect(_ r: CGRect, fill: UIColor, stroke: UIColor = .clear, line: CGFloat = 0, corner: CGFloat = 0) -> SKShapeNode {
    let node = SKShapeNode(rect: r, cornerRadius: corner)
    node.fillColor = fill
    node.strokeColor = stroke
    node.lineWidth = line
    return node
}

func line(from a: CGPoint, to b: CGPoint, color: UIColor, width: CGFloat) -> SKShapeNode {
    let path = CGMutablePath()
    path.move(to: a)
    path.addLine(to: b)
    let node = SKShapeNode(path: path)
    node.strokeColor = color
    node.lineWidth = width
    node.lineCap = .round
    return node
}

/// The round mascot each player controls or cheers with. Eyes follow a target and blink.
final class BlobNode: SKNode {
    let radius: CGFloat
    /// Holds eyes and mouth; rotate this (not the blob) so the shadow keeps falling the same way.
    let face = SKNode()
    private var pupils: [SKShapeNode] = []
    private var eyes: [SKShapeNode] = []

    init(radius r: CGFloat, color: UIColor) {
        radius = r
        super.init()
        let body = disc(r, fill: color, line: max(3, r * 0.11))
        addChild(body)
        addShine(to: body, radius: r)
        addChild(face)
        for side: CGFloat in [-1, 1] {
            let eye = SKShapeNode(circleOfRadius: r * 0.27)
            eye.fillColor = .white
            eye.strokeColor = Palette.ink
            eye.lineWidth = max(2, r * 0.08)
            eye.position = CGPoint(x: side * r * 0.34, y: r * 0.14)
            let pupil = SKShapeNode(circleOfRadius: r * 0.13)
            pupil.fillColor = Palette.ink
            pupil.strokeColor = .clear
            eye.addChild(pupil)
            face.addChild(eye)
            eyes.append(eye)
            pupils.append(pupil)

            let cheek = SKShapeNode(ellipseOf: CGSize(width: r * 0.32, height: r * 0.18))
            cheek.fillColor = Palette.pink.withAlphaComponent(0.8)
            cheek.strokeColor = .clear
            cheek.position = CGPoint(x: side * r * 0.6, y: -r * 0.2)
            face.addChild(cheek)
        }
        let mouth = CGMutablePath()
        mouth.addArc(center: CGPoint(x: 0, y: -r * 0.12), radius: r * 0.2,
                     startAngle: .pi * 1.2, endAngle: .pi * 1.8, clockwise: false)
        let smile = SKShapeNode(path: mouth)
        smile.strokeColor = Palette.ink
        smile.lineWidth = max(2, r * 0.08)
        smile.lineCap = .round
        face.addChild(smile)

        let blink = SKAction.sequence([
            .wait(forDuration: 3, withRange: 3),
            .run { [weak self] in
                self?.eyes.forEach { $0.run(.sequence([.scaleY(to: 0.1, duration: 0.06), .scaleY(to: 1, duration: 0.08)])) }
            },
        ])
        run(.repeatForever(blink))
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    func look(at scenePoint: CGPoint) {
        guard let scene else { return }
        let p = face.convert(scenePoint, from: scene)
        for (eye, pupil) in zip(eyes, pupils) {
            let d = CGVector(dx: p.x - eye.position.x, dy: p.y - eye.position.y)
            let l = max(d.length, 0.001)
            pupil.position = CGPoint(x: d.dx / l * radius * 0.11, y: d.dy / l * radius * 0.11)
        }
    }
}
