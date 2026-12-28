// Stands in for an image model: paints another character over the cards and spoils the picture the way models do.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { drawCard } from '../src/cards.mjs'
import { png } from '../src/png.mjs'

export const paintAll = (dir, { shift = 0.3, blur = 1, noise = 10, tint = 14, wide = 2048, slip = 1, only } = {}) => {
  const job = JSON.parse(readFileSync(join(dir, 'job.json'), 'utf8')), key = { '#ff00ff': 'magenta', '#00ff00': 'green', '#00ffff': 'cyan' }[job.key]
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const [name, layout] of Object.entries(job.cards)) {
    if (only && !only.includes(name)) continue
    // Figures slip by whole pixels inside their place.
    const moved = { ...layout, slots: layout.slots.map((s, i) => ({ ...s, cellX: s.cellX + (i % 3 - 1) * slip, cellY: s.cellY - (i % 2) * slip })) }
    const small = drawCard(job.character, moved, key), zoom = small.width / layout.width, w = wide, h = Math.round(wide * layout.height / layout.width)
    const at = (x, y) => {
      const u = Math.max(0, Math.min(layout.width - 1, Math.floor(x / w * layout.width - shift))), v = Math.max(0, Math.min(layout.height - 1, Math.floor(y / h * layout.height - shift)))
      return parseInt(small.pixels[Math.floor(v * zoom) * small.width + Math.floor(u * zoom)].slice(1), 16)
    }
    const pixels = new Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sum = [0, 0, 0]
      for (const [dx, dy] of blur ? [[-blur, 0], [blur, 0], [0, -blur], [0, blur]] : [[0, 0]]) { const c = at(x + dx, y + dy); sum[0] += c >> 16; sum[1] += c >> 8 & 255; sum[2] += c & 255 }
      const n = blur ? 4 : 1
      pixels[y * w + x] = '#' + sum.map((v, k) => Math.max(0, Math.min(255, Math.round(v / n + (random() - 0.5) * noise + (k === 1 ? tint : -tint)))).toString(16).padStart(2, '0')).join('')
    }
    writeFileSync(join(dir, 'raw', `${name}.png`), png({ width: w, height: h, pixels }))
  }
}
