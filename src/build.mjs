import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { humanoid, weaponKinds } from './humanoid.mjs'
import { slime } from './slime.mjs'
import { heads } from './stamps.mjs'
import { image, paste, enlarge, png, apng } from './png.mjs'
import { phaserAtlas, phaserAnims, godotFrames } from './engines.mjs'

export const rigs = { humanoid, slime }

export const readSpec = file => {
  const spec = JSON.parse(readFileSync(file, 'utf8'))
  const errors = validate(spec)
  if (errors.length) throw new Error(`${file}\n  ${errors.join('\n  ')}`)
  return spec
}

export const validate = spec => {
  const errors = [], oneOf = (field, value, options) => {
    if (!options.includes(value)) errors.push(`${field}: "${value}" is not known. Use one of: ${options.join(', ')}`)
  }
  if (!/^[a-z0-9_-]+$/.test(spec.name ?? '')) errors.push('name: use small letters, digits, - and _ only')
  oneOf('rig', spec.rig, Object.keys(rigs))
  if (spec.head) oneOf('head', spec.head, Object.keys(heads))
  if (spec.outfit) oneOf('outfit', spec.outfit, ['tunic', 'armor', 'robe', 'plain'])
  if (spec.body) oneOf('body', spec.body, ['flesh', 'bones'])
  if (spec.build !== undefined && !(spec.build >= 0.8 && spec.build <= 1.2)) errors.push('build: use a number from 0.8 to 1.2')
  if (spec.rig === 'humanoid') for (const w of spec.weapons ?? []) oneOf('weapons', w, Object.keys(weaponKinds))
  if (spec.rig === 'slime' && spec.weapons?.length) errors.push('weapons: a slime cannot hold weapons')
  const known = rigs[spec.rig] && !errors.some(e => e.startsWith('weapons')) ? rigs[spec.rig].actions({ ...spec, actions: undefined }) : []
  if (known.length) for (const a of spec.actions ?? []) oneOf('actions', a, known)
  const colors = { ...spec.colors, ...Object.fromEntries(Object.entries(spec.weaponColors ?? {}).map(([k, v]) => ['weaponColors.' + k, v])), ...(spec.effect && { effect: spec.effect }) }
  for (const [key, value] of Object.entries(colors))
    if (!(value === null && key === 'scarf') && !/^#[0-9a-f]{6}$/i.test(value)) errors.push(`${key}: "${value}" is not a colour like #3f7fc4`)
  return errors
}

const ownerOf = (spec, action) => (spec.weapons ?? []).find(w => weaponKinds[w].attack === action) ?? spec.weapons?.[0] ?? null
const attackOf = (spec, weapon) => weaponKinds[weapon]?.attack
const allAttacks = new Set(Object.values(weaponKinds).map(w => w.attack))

// Draws every frame of a character and lays the layers out on equal sheets.
// body replaces the drawn body with painted frames: body(action, frame) gives the pixels of one cell.
export const render = (spec, body) => {
  const rig = rigs[spec.rig], { width: w, height: h, originX, originY } = rig.cell, actions = rig.actions(spec)
  const columns = Math.max(...actions.map(a => rig.frames(a).length)), blank = () => image(w * columns, h * actions.length)
  const sheets = { body: blank(), fx: blank(), weapons: Object.fromEntries((spec.weapons ?? []).map(k => [k, blank()])) }
  const warnings = [], info = {}
  const put = (sheet, pixels, col, row) => pixels && paste(sheet, { width: w, height: h, pixels }, col * w, row * h)

  actions.forEach((action, row) => {
    const poses = rig.frames(action), owner = ownerOf(spec, action)
    info[action] = { row, loop: rig.loops.has(action), ms: poses.map(p => p.ms), ...(rig.hits[action] && { hit: rig.hits[action] }) }
    if (allAttacks.has(action)) info[action].weapons = (spec.weapons ?? []).filter(k => attackOf(spec, k) === action)
    poses.forEach((_, col) => {
      const drawn = rig.draw(spec, action, col, owner)
      if (body) drawn.body = body(action, col)
      put(sheets.body, drawn.body, col, row)
      put(sheets.fx, drawn.fx, col, row)
      if (drawn.clipped) warnings.push(`${action} frame ${col}: ${drawn.clipped} pixels do not fit in the cell`)
      const filled = drawn.body.flatMap((c, i) => c ? [i] : [])
      if (!filled.length) warnings.push(`${action} frame ${col}: empty`)
      const low = Math.floor(filled.at(-1) / w)
      if (!['jump', 'roll', 'run', 'bite'].includes(action) && Math.abs(low - originY) > 2) warnings.push(`${action} frame ${col}: lowest pixel is ${low - originY} from the ground`)
      for (const kind of spec.weapons ?? []) {
        if (allAttacks.has(action) && attackOf(spec, kind) !== action) continue
        const held = kind === owner ? drawn : rig.draw(spec, action, col, kind)
        put(sheets.weapons[kind], held.weapon, col, row)
        if (held.clipped && kind !== owner) warnings.push(`${action} frame ${col} with ${kind}: ${held.clipped} pixels do not fit in the cell`)
        const point = p => p && [Math.round(p.x + originX), Math.round(p.y + originY)]
        ;((info[action].grip ??= {})[kind] ??= []).push(held.grip && { at: point(held.grip), tip: point(held.tip), angle: +held.angle.toFixed(2) })
      }
    })
  })
  const used = new Set(sheets.body.pixels.filter(Boolean))
  return { spec, cell: { width: w, height: h }, origin: { x: originX, y: originY }, columns, actions: info, sheets, warnings, colors: used.size }
}

// One finished frame: body, weapon and effect on top of each other.
export const flat = (result, action, col, weapon) => {
  const { width: w, height: h } = result.cell, out = image(w, h), { row } = result.actions[action]
  for (const sheet of [result.sheets.body, result.sheets.weapons[weapon], result.sheets.fx])
    if (sheet) paste(out, sheet, -col * w, -row * h)
  return out
}

export const preview = (result, scale = 3, background = '#5b7083') => {
  const frames = Object.entries(result.actions).flatMap(([action, { ms, loop, weapons }]) => {
    const weapon = weapons?.[0] ?? result.spec.weapons?.[0]
    return Array.from({ length: loop ? 2 : 1 }, () => ms.map((time, col) => {
      const { width, height } = result.cell
      return { image: enlarge(paste(image(width, height, background), flat(result, action, col, weapon), 0, 0), scale), ms: time }
    })).flat()
  })
  return apng(frames)
}

export const write = (result, out) => {
  const { spec, sheets } = result, { name } = spec, dir = join(out, name), files = []
  mkdirSync(dir, { recursive: true })
  const save = (file, data) => { writeFileSync(join(dir, file), data); files.push(file) }
  const json = value => JSON.stringify(value, null, 1) + '\n'
  const layers = { body: [name, sheets.body], ...Object.fromEntries(Object.entries(sheets.weapons).map(([k, s]) => [k, [`${name}_${k}`, s]])), fx: [`${name}_fx`, sheets.fx] }
  for (const [layer, [file, sheet]] of Object.entries(layers)) {
    save(`${file}.png`, png(sheet))
    save(`${file}.tres`, godotFrames(result, `${file}.png`, layer))
  }
  for (const [kind, sheet] of Object.entries(sheets.weapons)) {
    const whole = image(sheet.width, sheet.height)
    for (const s of [sheets.body, sheet, sheets.fx]) paste(whole, s, 0, 0)
    save(`${name}_${kind}_flat.png`, png(whole))
  }
  save(`${name}.atlas.json`, json(phaserAtlas(result, `${name}.png`)))
  save(`${name}.anims.json`, json(phaserAnims(result, Object.entries(layers).map(([layer, [file]]) => [layer, file]))))
  save(`${name}.json`, json({
    name, cell: result.cell, origin: result.origin, facing: 'right',
    layers: Object.fromEntries(Object.entries(layers).map(([k, [file]]) => [k, `${file}.png`])), actions: result.actions
  }))
  save(`${name}_preview.png`, preview(result))
  return { dir, files }
}
