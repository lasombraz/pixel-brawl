// A small pixel canvas with depth. Every pixel remembers its part, so edges between parts can be inked.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')

export const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)]
  return hex(x.map((v, i) => v + (y[i] - v) * t))
}

// One base colour becomes ink, shade, base and light. Shades lean blue and lights lean warm.
export const ramp = base => ({
  ink: mix(mix(base, '#1a1030', 0.72), '#000000', 0.15),
  dark: mix(base, '#2a1a4a', 0.38),
  mid: base,
  light: mix(base, '#fff3c4', 0.38)
})

export class Canvas {
  constructor(width, height, originX, originY) {
    Object.assign(this, { width, height, originX, originY, part: 0 })
    this.color = new Array(width * height).fill(null)
    this.ink = new Array(width * height).fill(null)
    this.depth = new Float32Array(width * height).fill(-Infinity)
    this.parts = new Int32Array(width * height)
    this.clipped = 0
  }

  put(x, y, z, color, ink) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) { this.clipped++; return }
    const i = y * this.width + x
    if (z < this.depth[i]) return
    this.color[i] = color
    this.ink[i] = ink
    this.depth[i] = z
    this.parts[i] = this.part
  }

  // Visits every pixel in a box given in scene units, where (0, 0) is the ground under the figure.
  area(x0, y0, x1, y1, visit) {
    this.part++
    for (let y = Math.floor(y0 + this.originY); y <= Math.ceil(y1 + this.originY); y++)
      for (let x = Math.floor(x0 + this.originX); x <= Math.ceil(x1 + this.originX); x++)
        visit(x + 0.5 - this.originX, y + 0.5 - this.originY, x, y)
  }

  limb(a, ra, b, rb, mat, z) {
    const r = Math.max(ra, rb), dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy || 1e-6
    this.area(Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r, (px, py, x, y) => {
      const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len))
      const radius = ra + (rb - ra) * t
      const nx = (px - a.x - dx * t) / radius, ny = (py - a.y - dy * t) / radius
      if (nx * nx + ny * ny > 1) return
      const light = -ny * 0.75 - nx * 0.5
      this.put(x, y, z, light > 0.5 ? mat.light : light < -0.3 ? mat.dark : mat.mid, mat.ink)
    })
  }

  poly(points, color, ink, z) {
    const xs = points.map(p => p.x), ys = points.map(p => p.y)
    this.area(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (px, py, x, y) => {
      let inside = false
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const p = points[i], q = points[j]
        if (p.y > py !== q.y > py && px < ((q.x - p.x) * (py - p.y)) / (q.y - p.y) + p.x) inside = !inside
      }
      if (inside) this.put(x, y, z, typeof color === 'function' ? color(px, py) : color, ink)
    })
  }

  line(a, b, color, ink, z) {
    this.part++
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))))
    for (let i = 0; i <= steps; i++)
      this.put(Math.floor(a.x + ((b.x - a.x) * i) / steps + this.originX), Math.floor(a.y + ((b.y - a.y) * i) / steps + this.originY), z, color, ink)
  }

  // Draws a letter stamp turned around its anchor. The stamp is enlarged first, so turned edges stay clean.
  stamp(stamp, at, angle, z, colors) {
    const { big, scale, w, h, ax, ay } = stamp
    const cos = Math.cos(angle), sin = Math.sin(angle), reach = Math.hypot(w, h)
    this.area(at.x - reach, at.y - reach, at.x + reach, at.y + reach, (px, py, x, y) => {
      const dx = px - at.x, dy = py - at.y
      const u = Math.floor((dx * cos + dy * sin + ax) * scale), v = Math.floor((-dx * sin + dy * cos + ay) * scale)
      const key = big[v]?.[u]
      if (!key || key === '.') return
      const [color, ink] = colors[key] ?? [null]
      if (color) this.put(x, y, z, color, ink)
    })
  }

  // Inks the seams between parts, then the outline around the figure.
  finish({ outline = true, seams = true } = {}) {
    const { width, height, color, ink, depth, parts } = this
    const out = color.slice()
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        const near = [x && i - 1, x < width - 1 && i + 1, y && i - width, y < height - 1 && i + width].filter(n => n !== false && n !== 0)
        if (color[i]) {
          if (seams && near.some(n => color[n] && parts[n] !== parts[i] && depth[n] > depth[i] + 0.5)) out[i] = ink[i]
        } else if (outline) {
          const n = near.filter(n => color[n]).sort((a, b) => depth[b] - depth[a])[0]
          if (n !== undefined) {
            out[i] = ink[n]
            if (!x || !y || x === width - 1 || y === height - 1) this.clipped++
          }
        }
      }
    return out
  }
}

const epx = rows => {
  const at = (y, x) => rows[y]?.[x] ?? '.'
  return rows.flatMap((row, y) => {
    let top = '', bottom = ''
    for (let x = 0; x < row.length; x++) {
      const p = row[x], a = at(y - 1, x), b = at(y, x + 1), c = at(y, x - 1), d = at(y + 1, x)
      top += (c === a && c !== d && a !== b ? a : p) + (a === b && a !== c && b !== d ? b : p)
      bottom += (d === c && d !== b && c !== a ? c : p) + (b === d && b !== a && d !== c ? d : p)
    }
    return [top, bottom]
  })
}

export const stamp = (art, ax, ay) => {
  const lines = art.replace(/^\n|\n\s*$/g, '').split('\n').map(l => l.trim())
  const w = Math.max(...lines.map(l => l.length)), rows = lines.map(l => l.padEnd(w, '.'))
  return { big: epx(epx(epx(rows))), scale: 8, w, h: rows.length, ax, ay }
}
