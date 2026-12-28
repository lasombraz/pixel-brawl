// Turns painted cards back into clean pixels: grid, background, place, palette, checks.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { rigs, render, validate } from './build.mjs'
import { mannequin, guideFrame } from './cards.mjs'
import { unpng } from './unpng.mjs'
import { image, enlarge, png } from './png.mjs'

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// The commonest colour in the middle of one block, and how mixed that block is.
const sample = (pic, x0, y0, x1, y1) => {
  const bins = new Map()
  let count = 0
  const stepX = Math.max(1, Math.floor((x1 - x0) / 6)), stepY = Math.max(1, Math.floor((y1 - y0) / 6))
  for (let y = Math.max(0, Math.round(y0)); y < Math.min(pic.height, Math.max(y1, y0 + 1)); y += stepY)
    for (let x = Math.max(0, Math.round(x0)); x < Math.min(pic.width, Math.max(x1, x0 + 1)); x += stepX) {
      const i = (y * pic.width + x) * 4, r = pic.data[i], g = pic.data[i + 1], b = pic.data[i + 2], key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
      const bin = bins.get(key) ?? [0, 0, 0, 0]
      bin[0] += r; bin[1] += g; bin[2] += b; bin[3]++
      bins.set(key, bin); count++
    }
  if (!count) return { color: null, mixed: 1 }
  const top = [...bins.values()].sort((a, b) => b[3] - a[3])[0]
  return { color: [top[0] / top[3], top[1] / top[3], top[2] / top[3]], mixed: 1 - top[3] / count }
}

// Painters move the grid by a part of a pixel. The best start is where blocks are least mixed.
const findGrid = (pic, layout) => {
  const w = pic.width / layout.width, h = pic.height / layout.height
  let best = { cost: Infinity }
  for (const oy of [0, -0.17, 0.17, -0.34, 0.34, 0.5]) for (const ox of [0, -0.17, 0.17, -0.34, 0.34, 0.5]) {
    let cost = Math.abs(ox) * 0.5 + Math.abs(oy) * 0.5
    for (let y = 1; y < layout.height - 1; y += 2) for (let x = 1; x < layout.width - 1; x += 3)
      cost += sample(pic, (x + ox + 0.1) * w, (y + oy + 0.1) * h, (x + ox + 0.9) * w, (y + oy + 0.9) * h).mixed
    if (cost < best.cost) best = { cost, ox, oy }
  }
  return best
}

export const readCard = (pic, layout, key) => {
  const { ox, oy } = findGrid(pic, layout), w = pic.width / layout.width, h = pic.height / layout.height, { width, height } = layout
  const colors = Array.from({ length: width * height }, (_, i) => {
    const x = (i % width) + ox, y = Math.floor(i / width) + oy
    return sample(pic, (x + 0.22) * w, (y + 0.22) * h, (x + 0.78) * w, (y + 0.78) * h).color
  })
  // The background is measured, because painters rarely return the exact colour.
  const edge = colors.filter((c, i) => c && (i % width < 2 || i % width >= width - 2 || i < width * 2 || i >= width * (height - 2)))
  const back = [0, 1, 2].map(k => edge.map(c => c[k]).sort((a, b) => a - b)[edge.length >> 1])
  const keyed = gap(back, rgb(key)) < 130
  const empty = colors.map(c => !c || gap(c, back) < 62)
  // A mixed edge pixel leans to the background. It takes the colour of its nearest clean neighbour.
  const lean = c => { const p = rgb(key).map(v => v > 127), high = Math.min(...c.filter((_, k) => p[k])), low = Math.max(...c.filter((_, k) => !p[k])); return high - low }
  const strong = lean(back)
  const out = colors.map((c, i) => {
    if (empty[i]) return null
    const x = i % width, y = Math.floor(i / width), around = []
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < width && ny < height) around.push(ny * width + nx)
    }
    if (!around.some(n => empty[n]) || lean(c) < strong * 0.3) return c
    const clean = around.filter(n => !empty[n] && lean(colors[n]) < strong * 0.3).sort((a, b) => gap(colors[a], c) - gap(colors[b], c))[0]
    return clean === undefined ? null : colors[clean]
  })
  return { colors: out, keyed, back: hex(back) }
}

// Specks that float beside the figure go away. The biggest piece and larger parts stay.
const clean = (pixels, width) => {
  const seen = new Uint8Array(pixels.length), parts = []
  pixels.forEach((c, start) => {
    if (!c || seen[start]) return
    const part = [start]
    seen[start] = 1
    for (let k = 0; k < part.length; k++) {
      const x = part[k] % width
      for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
        const n = part[k] + dy * width + dx
        if (x + dx >= 0 && x + dx < width && pixels[n] && !seen[n]) { seen[n] = 1; part.push(n) }
      }
    }
    parts.push(part)
  })
  const most = Math.max(0, ...parts.map(p => p.length))
  for (const part of parts) if (part.length < Math.max(4, most * 0.02)) for (const i of part) pixels[i] = null
  return pixels
}

// Moves a painted frame onto its guide, so that figures do not tremble and weapons meet the hand.
const settle = (frame, guide, reach = 7) => {
  const { width, height } = guide, mine = [], target = guide.pixels.map(Boolean), size = target.filter(Boolean).length
  frame.forEach((c, i) => c && mine.push([i % width, Math.floor(i / width)]))
  const score = (dx, dy) => {
    let same = 0
    for (const [x, y] of mine) if (x + dx >= 0 && y + dy >= 0 && x + dx < width && y + dy < height && target[(y + dy) * width + x + dx]) same++
    return same / (mine.length + size - same || 1)
  }
  let best = { dx: 0, dy: 0, match: score(0, 0) }
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const match = score(dx, dy)
    if (match > best.match + 0.004) best = { dx, dy, match }
  }
  const pixels = new Array(width * height).fill(null)
  let lost = 0
  for (const [x, y] of mine) {
    const nx = x + best.dx, ny = y + best.dy
    if (nx >= 0 && ny >= 0 && nx < width && ny < height) pixels[ny * width + nx] = frame[y * width + x]; else lost++
  }
  return { ...best, pixels, lost }
}

// One palette for all frames, so that colours do not flicker between cards.
export const palette = (colors, size) => {
  const counts = new Map()
  for (const c of colors) { const k = hex(c.map(v => Math.round(v / 6) * 6)); counts.set(k, (counts.get(k) ?? 0) + 1) }
  const points = [...counts].map(([k, n]) => ({ c: rgb(k), n: Math.sqrt(n) })).sort((a, b) => b.n - a.n)
  if (points.length <= size) return points.map(p => p.c)
  const centres = [points[0].c]
  while (centres.length < size) centres.push(points.reduce((best, p) => { const d = Math.min(...centres.map(c => gap(c, p.c))) * Math.sqrt(p.n); return d > best.d ? { d, c: p.c } : best }, { d: -1 }).c)
  for (let turn = 0; turn < 8; turn++) {
    const sums = centres.map(() => [0, 0, 0, 0])
    for (const p of points) { const k = nearest(p.c, centres); for (let i = 0; i < 3; i++) sums[k][i] += p.c[i] * p.n; sums[k][3] += p.n }
    sums.forEach((s, k) => { if (s[3]) centres[k] = s.slice(0, 3).map(v => v / s[3]) })
  }
  return centres
}
const nearest = (c, list) => { let best = 0, d = Infinity; list.forEach((p, i) => { const g = gap(c, p); if (g < d) { d = g; best = i } }); return best }

export const collect = (dir, { colors: size = 28 } = {}) => {
  const file = join(dir, 'job.json')
  if (!existsSync(file)) throw new Error(`${dir} holds no painting job. Make one with the paint command.`)
  const job = JSON.parse(readFileSync(file, 'utf8')), spec = job.character, errors = validate(spec), guide = mannequin(spec), rig = rigs[spec.rig]
  if (errors.length) throw new Error(errors.join('\n'))
  if (!(size >= 4 && size <= 256)) throw new Error('--colors: use a number from 4 to 256')
  const frames = {}, notes = [], missing = [], cells = rig.cell
  for (const [name, layout] of Object.entries(job.cards)) {
    const source = join(dir, 'raw', `${name}.png`)
    if (!existsSync(source)) { missing.push(name); continue }
    const pic = unpng(readFileSync(source), source)
    const shape = (pic.width / pic.height) / (layout.width / layout.height), block = pic.width / layout.width
    if (Math.abs(shape - 1) > 0.03) notes.push({ card: name, bad: true, text: `the picture is ${pic.width} × ${pic.height}, but the card has the shape ${layout.ratio}. Paint it again in that shape` })
    if (block < 4) notes.push({ card: name, bad: true, text: `the picture is too small: one pixel of the card has only ${block.toFixed(1)} pixels. Order at least ${Math.ceil(layout.width * 6)} wide` })
    const read = readCard(pic, layout, job.key)
    if (!read.keyed) notes.push({ card: name, bad: true, text: `the background is ${read.back} instead of ${job.key}. Paint it again on a flat background` })
    if (name === 'look') continue
    for (const slot of layout.slots) {
      const cell = new Array(cells.width * cells.height).fill(null)
      for (let y = 0; y < layout.step[1]; y++) for (let x = 0; x < layout.step[0]; x++) {
        const cx = x + slot.cellX, cy = y + slot.cellY, c = read.colors[(slot.y + y) * layout.width + slot.x + x]
        if (c && cx >= 0 && cy >= 0 && cx < cells.width && cy < cells.height) cell[cy * cells.width + cx] = c
      }
      const result = settle(clean(cell, cells.width), guideFrame(guide, slot.action, slot.frame)), at = `${slot.action} frame ${slot.frame}`
      if (!result.pixels.some(Boolean)) notes.push({ card: name, bad: true, text: `${at}: nothing was painted here` })
      else if (result.match < 0.5) notes.push({ card: name, bad: true, text: `${at}: the pose is wrong, only ${Math.round(result.match * 100)}% lies on the guide` })
      else if (result.match < 0.62) notes.push({ card: name, bad: false, text: `${at}: look at this one, ${Math.round(result.match * 100)}% lies on the guide` })
      if (result.lost > 3) notes.push({ card: name, bad: false, text: `${at}: ${result.lost} pixels did not fit in the cell` })
      ;(frames[slot.action] ??= [])[slot.frame] = result
    }
  }
  const actions = rig.actions(spec).filter(a => frames[a])
  if (!actions.length) return { spec, missing, notes, result: null }
  const every = actions.flatMap(a => frames[a]), tones = palette(every.flatMap(f => f.pixels.filter(Boolean)), size), names = tones.map(hex)
  for (const f of every) f.pixels = f.pixels.map(c => c && names[nearest(c, tones)])
  const painted = { ...spec, actions }, result = render(painted, (action, frame) => frames[action][frame].pixels)

  // Guide above, painted frame below: the quickest way to see a wrong pose.
  mkdirSync(join(dir, 'check'), { recursive: true })
  for (const action of actions) {
    const list = frames[action], sheet = image(cells.width * list.length, cells.height * 2, '#5b7083')
    list.forEach((f, i) => [guideFrame(guide, action, i).pixels, f.pixels].forEach((pixels, row) => pixels.forEach((c, k) => {
      if (c) sheet.pixels[(row * cells.height + Math.floor(k / cells.width)) * sheet.width + i * cells.width + (k % cells.width)] = c
    })))
    writeFileSync(join(dir, 'check', `${action}.png`), png(enlarge(sheet, 2)))
  }
  return { spec: painted, missing, notes, result, frames }
}
