// Lays frames out on cards that an image model paints over. A card is small and is enlarged by a whole number.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { rigs } from './build.mjs'
import { image, enlarge, png } from './png.mjs'

const keys = { magenta: '#ff00ff', green: '#00ff00', cyan: '#00ffff' }
const ratios = [[1, 1], [5, 4], [4, 3], [3, 2], [16, 9]]
const slots = 8, margin = 5
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))

// The background colour must be far from every colour of the figure.
export const chooseKey = spec => {
  const used = [...Object.values(spec.colors ?? {}), ...Object.values(spec.weaponColors ?? {})].filter(Boolean)
  const room = key => Math.min(...used.map(c => apart(c, keys[key])), 999)
  return Object.keys(keys).sort((a, b) => room(b) - room(a) + (a === 'magenta' ? -40 : 0) + (b === 'magenta' ? 40 : 0))[0]
}

// A bare grey figure shows the pose and leaves hair, clothes and style to the painter.
export const mannequin = spec => spec.rig !== 'humanoid' ? spec : {
  ...spec, head: 'plain', outfit: 'plain', body: spec.body, effect: undefined,
  colors: { skin: '#b9b4ac', cloth: '#9aa0ab', legs: '#8a8f9c', boots: '#6f7482', metal: '#9aa0ab', scarf: null, eyes: '#20222c' }
}

export const guideFrame = (spec, action, frame) => {
  const rig = rigs[spec.rig], { width, height } = rig.cell
  return { width, height, pixels: rig.draw(spec, action, frame, null).body }
}

const bounds = frames => {
  const box = { left: Infinity, top: Infinity, right: -1, bottom: -1 }
  for (const { width, pixels } of frames) pixels.forEach((c, i) => {
    if (!c) return
    const x = i % width, y = Math.floor(i / width)
    box.left = Math.min(box.left, x); box.right = Math.max(box.right, x); box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y)
  })
  return box
}

// Whole actions share a card when they fit. That keeps the number of paid pictures low.
export const planCards = (spec, actions) => {
  const rig = rigs[spec.rig], cards = []
  for (const action of [...actions].sort((a, b) => rig.frames(b).length - rig.frames(a).length)) {
    const count = rig.frames(action).length, home = cards.find(c => c.reduce((n, a) => n + rig.frames(a).length, 0) + count <= slots)
    home ? home.push(action) : cards.push([action])
  }
  return cards
}

export const layOut = (spec, frames, columns) => {
  const pictures = frames.map(f => guideFrame(spec, f.action, f.frame)), box = bounds(pictures)
  const w = box.right - box.left + 1 + margin * 2, h = box.bottom - box.top + 1 + margin * 2, rows = Math.ceil(frames.length / columns)
  // The card grows to the nearest usual shape, because image models only make certain shapes.
  const fits = ratios.flatMap(([a, b]) => a === b ? [[a, b]] : [[a, b], [b, a]]).map(([a, b]) => {
    const unit = Math.ceil(Math.max((w * columns) / a, (h * rows) / b))
    return { ratio: `${a}:${b}`, width: unit * a, height: unit * b }
  }).sort((p, q) => p.width * p.height - q.width * q.height)[0]
  const stepX = Math.floor(fits.width / columns), stepY = Math.floor(fits.height / rows)
  const padX = Math.floor((stepX - w) / 2) + margin, padY = Math.floor((stepY - h) / 2) + margin
  return {
    ...fits, step: [stepX, stepY],
    slots: frames.map((f, i) => ({ ...f, x: (i % columns) * stepX, y: Math.floor(i / columns) * stepY, cellX: box.left - padX, cellY: box.top - padY }))
  }
}

export const drawCard = (spec, layout, key) => {
  const card = image(layout.width, layout.height, keys[key])
  for (const slot of layout.slots) {
    const { width, height, pixels } = guideFrame(spec, slot.action, slot.frame)
    for (let y = 0; y < layout.step[1]; y++) for (let x = 0; x < layout.step[0]; x++) {
      const cx = x + slot.cellX, cy = y + slot.cellY
      const c = cx >= 0 && cy >= 0 && cx < width && cy < height && pixels[cy * width + cx]
      if (c) card.pixels[(slot.y + y) * card.width + slot.x + x] = c
    }
  }
  return enlarge(card, Math.max(1, Math.floor(2048 / Math.max(card.width, card.height))))
}

const describe = {
  idle: 'stands ready and breathes', run: 'runs to the right', jump: 'crouches, rises, hangs in the air and falls', slash: 'winds up and swings one hand down in front',
  shoot: 'holds a bow arm forward, pulls the string hand back and lets go', cast: 'lifts one hand high, then thrusts it forward', block: 'guards with both hands in front',
  roll: 'rolls forward over the shoulder', hurt: 'is struck and leans back', die: 'is struck, sinks to the knees and falls on the back', bite: 'crouches, leaps forward and bites'
}
const background = key => `Keep the background one flat ${key} (${keys[key]}), without shadow, ground, frame, text or numbers.`
const pixelRules = grid => `Real pixel art on a grid of ${grid}: every pixel is one flat square of the same size, exactly as in the guide. No blur, no gradients, no half pixels. Dark one-pixel outline, light from above left, about 24 colours.`

export const lookPrompt = (spec, layout, key, look, photo) => `The attached picture${photo ? ' 1' : ''} is a pose guide: a ${spec.rig === 'humanoid' ? 'grey figure' : 'figure'} seen from the side, looking right.${photo ? ' Picture 2 shows who the character is. Take the person, hair, clothes and colours from it.' : ''}
Paint this character over the guide: ${look}
Keep the pose, the size, the place and the direction of the guide. Hands are empty, because weapons are added later. Hair, hood or cape may stand out a little from the outline.
${pixelRules(`${layout.width} × ${layout.height}`)}
${background(key)}`

export const cardPrompt = (layout, cardActions, key, look) => {
  const columns = Math.max(...layout.slots.map(s => s.x)) / layout.step[0] + 1, rows = Math.max(...layout.slots.map(s => s.y)) / layout.step[1] + 1
  let n = 0
  const lines = cardActions.map(a => { const count = layout.slots.filter(s => s.action === a).length; n += count; return `Figures ${n - count + 1} to ${n}: the character ${describe[a] ?? a}.` })
  return `Picture 1 is the finished character: ${look}
Picture 2 is a pose sheet with ${layout.slots.length} grey figures, ${columns} in a row and ${rows} ${rows === 1 ? 'row' : 'rows'}, read from left to right and from top to bottom.
Paint the character of picture 1 over every figure of picture 2. ${lines.join(' ')}
Each figure keeps its own pose, size and place. The lighter arm and leg are near, the darker ones are far. Face, hair, clothes and colours are the same in all figures and the same as in picture 1. Hands are empty. Do not add, remove, join or move figures. Leave free places empty.
${pixelRules(`${layout.width} × ${layout.height}`)}
${background(key)}`
}

export const prepare = (spec, dir, { look, key, photo }) => {
  const guide = mannequin(spec), rig = rigs[spec.rig], actions = rig.actions(spec), chosen = key ?? chooseKey(spec)
  if (!keys[chosen]) throw new Error(`--key: "${chosen}" is not known. Use one of: ${Object.keys(keys).join(', ')}`)
  if (existsSync(join(dir, 'job.json'))) throw new Error(`${dir} already holds a painting job. Choose another folder with --dir.`)
  for (const d of ['cards', 'prompts', 'raw']) mkdirSync(join(dir, d), { recursive: true })
  const cards = {}
  const save = (name, layout, prompt) => {
    cards[name] = layout
    writeFileSync(join(dir, 'cards', `${name}.png`), png(drawCard(guide, layout, chosen)))
    writeFileSync(join(dir, 'prompts', `${name}.txt`), prompt + '\n')
  }
  const first = layOut(guide, [{ action: 'idle', frame: 0 }], 1)
  save('look', first, lookPrompt(spec, first, chosen, look, photo))
  for (const group of planCards(spec, actions)) {
    const frames = group.flatMap(action => rig.frames(action).map((_, frame) => ({ action, frame })))
    const layout = layOut(guide, frames, frames.length > 3 ? Math.ceil(frames.length / 2) : frames.length)
    save(group.join('-'), layout, cardPrompt(layout, group, chosen, look))
  }
  writeFileSync(join(dir, 'job.json'), JSON.stringify({ version: 1, look, key: keys[chosen], character: spec, cards }, null, 1) + '\n')
  return cards
}
