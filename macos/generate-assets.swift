import AppKit

// Generates, at build time (no binary assets in git):
//   <out>/RefReady.iconset/*.png   Clearpath teal rounded square, white check
//   <out>/dmg-background.png       1320x840 installer backdrop (660x420 @2x)
// Usage: swift generate-assets.swift <out-dir>

let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "."
let fm = FileManager.default
try! fm.createDirectory(atPath: "\(out)/RefReady.iconset", withIntermediateDirectories: true)

let teal = NSColor(red: 0x0E/255, green: 0x74/255, blue: 0x90/255, alpha: 1)
let deepTeal = NSColor(red: 0x0B/255, green: 0x3B/255, blue: 0x4A/255, alpha: 1)
let mint = NSColor(red: 0x2D/255, green: 0xD4/255, blue: 0xBF/255, alpha: 1)
let pale = NSColor(red: 0xE6/255, green: 0xF4/255, blue: 0xF7/255, alpha: 1)

func savePNG(_ image: NSImage, _ path: String) {
    guard let tiff = image.tiffRepresentation,
          let rep = NSBitmapImageRep(data: tiff),
          let png = rep.representation(using: .png, properties: [:]) else {
        fatalError("PNG encode failed for \(path)")
    }
    try! png.write(to: URL(fileURLWithPath: path))
    print("wrote \(path)")
}

func drawCheck(in rect: NSRect, lineWidth: CGFloat, color: NSColor) {
    let p = NSBezierPath()
    p.move(to: NSPoint(x: rect.minX + rect.width * 0.22, y: rect.minY + rect.height * 0.48))
    p.line(to: NSPoint(x: rect.minX + rect.width * 0.42, y: rect.minY + rect.height * 0.28))
    p.line(to: NSPoint(x: rect.minX + rect.width * 0.78, y: rect.minY + rect.height * 0.72))
    p.lineWidth = lineWidth
    p.lineCapStyle = .round
    p.lineJoinStyle = .round
    color.setStroke()
    p.stroke()
}

func icon(size: CGFloat) -> NSImage {
    let img = NSImage(size: NSSize(width: size, height: size))
    img.lockFocus()
    let inset = size * 0.06
    let rect = NSRect(x: inset, y: inset, width: size - inset * 2, height: size - inset * 2)
    let path = NSBezierPath(roundedRect: rect, xRadius: size * 0.22, yRadius: size * 0.22)
    teal.setFill(); path.fill()
    // subtle mint corner accent
    NSGraphicsContext.saveGraphicsState()
    path.addClip()
    mint.withAlphaComponent(0.35).setFill()
    NSBezierPath(ovalIn: NSRect(x: size * 0.55, y: size * 0.62, width: size * 0.6, height: size * 0.6)).fill()
    NSGraphicsContext.restoreGraphicsState()
    drawCheck(in: rect, lineWidth: size * 0.11, color: .white)
    img.unlockFocus()
    return img
}

for (name, px) in [("icon_16x16", 16), ("icon_16x16@2x", 32), ("icon_32x32", 32),
                   ("icon_32x32@2x", 64), ("icon_128x128", 128), ("icon_128x128@2x", 256),
                   ("icon_256x256", 256), ("icon_256x256@2x", 512),
                   ("icon_512x512", 512), ("icon_512x512@2x", 1024)] {
    savePNG(icon(size: CGFloat(px)), "\(out)/RefReady.iconset/\(name).png")
}
savePNG(icon(size: 512), "\(out)/icon-512.png")

// DMG background 1320x840 (window 660x420 points)
let W: CGFloat = 1320, H: CGFloat = 840
let bg = NSImage(size: NSSize(width: W, height: H))
bg.lockFocus()
pale.setFill(); NSRect(x: 0, y: 0, width: W, height: H).fill()
mint.withAlphaComponent(0.18).setFill()
NSBezierPath(ovalIn: NSRect(x: -260, y: H - 420, width: 560, height: 560)).fill()
teal.withAlphaComponent(0.10).setFill()
NSBezierPath(ovalIn: NSRect(x: W - 340, y: -260, width: 560, height: 560)).fill()
// dot grid
teal.withAlphaComponent(0.16).setFill()
for gx in stride(from: 60.0, to: W - 40, by: 56) {
    for gy in stride(from: 60.0, to: H - 40, by: 56) {
        NSBezierPath(ovalIn: NSRect(x: gx, y: gy, width: 5, height: 5)).fill()
    }
}
func text(_ s: String, size: CGFloat, weight: NSFont.Weight, color: NSColor, y: CGFloat) {
    let attrs: [NSAttributedString.Key: Any] = [
        .font: NSFont.systemFont(ofSize: size, weight: weight), .foregroundColor: color]
    let str = NSAttributedString(string: s, attributes: attrs)
    let sz = str.size()
    str.draw(at: NSPoint(x: (W - sz.width) / 2, y: y))
}
text("RefReady", size: 64, weight: .bold, color: deepTeal, y: H - 130)
text("References, ready before they ask.", size: 30, weight: .regular,
     color: teal, y: H - 182)
// dashed drag arrow between icon slots (app left ~x330, Applications right ~x990 in px)
let arrow = NSBezierPath()
arrow.move(to: NSPoint(x: 500, y: 430)); arrow.line(to: NSPoint(x: 800, y: 430))
arrow.lineWidth = 7; arrow.lineCapStyle = .round
arrow.setLineDash([2, 18], count: 2, phase: 0)
teal.setStroke(); arrow.stroke()
let head = NSBezierPath()
head.move(to: NSPoint(x: 782, y: 398)); head.line(to: NSPoint(x: 830, y: 430)); head.line(to: NSPoint(x: 782, y: 462))
head.lineWidth = 7; head.lineCapStyle = .round; head.lineJoinStyle = .round
head.stroke()
text("Drag RefReady to Applications", size: 32, weight: .semibold, color: deepTeal, y: 210)
text("First launch: right-click RefReady \u{2192} Open (unsigned beta build)",
     size: 26, weight: .regular, color: teal, y: 158)
text("Free while in beta \u{00B7} Not a background check \u{00B7} Built by StarterDev",
     size: 24, weight: .regular, color: deepTeal.withAlphaComponent(0.65), y: 92)
bg.unlockFocus()
savePNG(bg, "\(out)/dmg-background.png")
