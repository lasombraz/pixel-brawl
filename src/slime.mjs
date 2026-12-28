import { Canvas, ramp } from './canvas.mjs'

export const cell = { width: 64, height: 56, originX: 32, originY: 48 }
const { PI, sin, cos, hypot } = Math

// w and h are the size of the body, y lifts it, lean pushes the top forward.
const base = { w: 26, h: 18, y: 0, lean: 0, look: 'open', mouth: 'smile', drops: null, spikes: 0, ms: 100 }
const list = (ms, poses) => poses.map(p => ({ ...base, ms, ...p }))
const poses = {
  idle: Array.from({ length: 6 }, (_, i) => ({ ...base, w: 26 + 1.6 * sin(i / 6 * 2 * PI), h: 18 - 1.6 * sin(i / 6 * 2 * PI), look: i === 4 ? 'shut' : 'open', ms: 130 })),
  run: list(80, [
    { w: 30, h: 14, lean: 1 }, { w: 23, h: 21, y: -2, lean: 4 }, { w: 22, h: 21, y: -9, lean: 3 }, { w: 24, h: 19, y: -11, lean: 0 }, { w: 23, h: 20, y: -6, lean: -2 }, { w: 31, h: 13, lean: -1 }
  ]),
  bite: list(80, [
    { w: 28, h: 16, lean: -4, look: 'angry' }, { w: 31, h: 13, lean: -6, look: 'angry', ms: 180 }, { w: 24, h: 21, y: -4, lean: 8, look: 'angry', mouth: 'open', ms: 60 },
    { w: 32, h: 17, y: -2, lean: 9, look: 'angry', mouth: 'open', spikes: 1, ms: 110 }, { w: 30, h: 14, lean: 3, look: 'angry' }, { w: 25, h: 19 }
  ]),
  hurt: list(80, [{ w: 20, h: 22, lean: -7, look: 'pain', mouth: 'open', drops: 0.3 }, { w: 30, h: 14, lean: -5, look: 'pain', drops: 0.7 }, { w: 24, h: 20, lean: 1, look: 'pain' }]),
  die: list(100, [
    { w: 20, h: 22, lean: -7, look: 'pain', mouth: 'open', drops: 0.2 }, { w: 30, h: 15, lean: -3, look: 'pain', mouth: 'open', drops: 0.45 }, { w: 36, h: 10, look: 'pain', drops: 0.7 },
    { w: 41, h: 6, look: 'none', mouth: 'none', drops: 0.9 }, { w: 44, h: 4, look: 'none', mouth: 'none' }, { w: 44, h: 3, look: 'none', mouth: 'none', ms: 600 }
  ])
}

export const slime = {
  cell,
  loops: new Set(['idle', 'run']),
  actions: spec => spec.actions ?? Object.keys(poses),
  frames: action => poses[action],
  hits: { bite: [2, 3] },
  draw(spec, action, index) {
    const p = poses[action][index], size = spec.build ?? 1, mat = ramp(spec.colors?.body ?? '#5fc65a')
    const w = p.w * size, h = p.h * size, canvas = new Canvas(cell.width, cell.height, cell.originX, cell.originY)
    const slant = y => p.lean * Math.max(0, -y / h) ** 1.3
    const glow = { ...mat, bright: ramp(mat.light).light }
    canvas.area(-w / 2 - 12, -h - 2 + p.y, w / 2 + 12, p.y, (px, py, x, y) => {
      const ly = py - p.y, nx = (px - slant(ly)) / (w / 2), up = -ly / h
      if (up < 0 || up > 1) return
      const wide = up < 0.35 ? 0.88 + 0.12 * sin(up / 0.35 * PI / 2) : Math.sqrt(Math.max(0, 1 - ((up - 0.35) / 0.65) ** 2.3))
      if (Math.abs(nx) > wide) return
      const ring = hypot(nx, (up - 0.45) * 1.7), rim = up * 0.9 - nx * 0.45
      const color = up < 0.14 ? mat.dark : ring > 0.72 && rim > 0.75 ? glow.light : nx - (up - 0.4) * 0.45 > 0.66 || up < 0.24 ? mat.dark : mat.mid
      canvas.put(x, y, 10, color, mat.ink)
    })
    const dot = (cx, cy, r, color, z) => canvas.limb({ x: cx, y: cy }, r, { x: cx, y: cy }, r, { light: color, mid: color, dark: color, ink: mat.ink }, z)
    if (h > 9) {
      const top = p.y - h * 0.72
      dot(slant(-h * 0.72) - w * 0.22, top, 1.7, glow.bright, 10.2)
      dot(slant(-h * 0.5) - w * 0.32, p.y - h * 0.52, 0.8, glow.bright, 10.2)
    }
    const eyeY = p.y - h * 0.46, face = slant(-h * 0.46) + w * 0.13, dark = '#1d1830'
    const block = (x, y, bw, bh, color, z = 10.4) => { canvas.part++; for (let i = 0; i < bw; i++) for (let j = 0; j < bh; j++) canvas.put(Math.round(x + cell.originX) + i, Math.round(y + cell.originY) + j, z, color, color) }
    for (const side of [-4.5, 3.5]) {
      if (p.look === 'open' || p.look === 'angry') { block(face + side, eyeY - 2, 2, 4, dark); block(face + side, eyeY - 2, 1, 1, '#ffffff', 10.5) }
      if (p.look === 'angry') { block(face + side - (side < 0 ? 1 : 0), eyeY - 4 + (side < 0 ? 0 : 1), 2, 1, dark); block(face + side + (side < 0 ? 1 : -1), eyeY - 3 - (side < 0 ? 0 : 0), 2, 1, dark) }
      if (p.look === 'shut') block(face + side, eyeY, 2, 1, dark)
      if (p.look === 'pain') { block(face + side - 1, eyeY - 1, 1, 1, dark); block(face + side, eyeY, 1, 1, dark); block(face + side + 1, eyeY + 1, 1, 1, dark); block(face + side + 1, eyeY - 1, 1, 1, dark); block(face + side - 1, eyeY + 1, 1, 1, dark) }
    }
    if (p.mouth === 'smile') block(face - 1, eyeY + 3, 3, 1, dark)
    if (p.mouth === 'open') { block(face - 2, eyeY + 2, 5, 4, dark); block(face - 2, eyeY + 2, 1, 1, '#ffffff', 10.5); block(face + 2, eyeY + 2, 1, 1, '#ffffff', 10.5); block(face - 1, eyeY + 5, 3, 1, '#d8557a', 10.5) }
    if (p.drops !== null) for (let i = 0; i < 6; i++) {
      const a = -0.35 - i * 0.49, d = 10 + 15 * p.drops
      dot(cos(a) * d * 1.1, Math.min(-2, -8 + sin(a) * d + 22 * p.drops ** 2), 1.9 - p.drops, i % 2 ? mat.light : mat.mid, 8)
    }
    const fx = new Canvas(cell.width, cell.height, cell.originX, cell.originY)
    if (p.spikes) for (const a of [-0.7, -0.2, 0.3]) fx.line({ x: 23 + 1 * cos(a), y: -9 + 8 * sin(a) }, { x: 23 + 6 * cos(a), y: -9 + 13 * sin(a) }, '#ffffff', '#ffffff', 1)
    return { body: canvas.finish({ seams: false }), weapon: null, fx: fx.finish({ outline: false, seams: false }), clipped: canvas.clipped + fx.clipped, ms: p.ms, grip: null, angle: 0, tip: null }
  }
}
