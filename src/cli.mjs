#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readSpec, render, rigs, write } from './build.mjs'
import { weaponKinds } from './humanoid.mjs'
import { heads } from './stamps.mjs'
import { arrow, bolt } from './projectiles.mjs'
import { png } from './png.mjs'
import { prepare } from './cards.mjs'
import { collect } from './collect.mjs'

const examples = join(dirname(fileURLToPath(import.meta.url)), '..', 'characters')
const help = `pixel-brawl: combat-ready pixel characters, painted by an image model or drawn by code

  paint <character.json> --look "words" [--dir folder] [--key magenta|green|cyan] [--photo]
                                              make pose cards and prompts for an image model
  collect <folder> [--out folder] [--colors 28]
                                              turn the painted cards into sheets and engine files
  build <character.json ...> [--out folder]   draw sheets, engine files and a moving preview
  build --all [--out folder]                  draw every example character
  check <character.json ...>                  draw in memory and report problems
  new <name> [--from example]                 write <name>.json, ready to edit
  list                                        show heads, outfits, weapons, actions and examples`

const args = process.argv.slice(2), command = args.shift(), files = []
const options = { out: 'out', from: 'hero' }, valued = ['out', 'from', 'look', 'dir', 'key', 'colors']
const stop = message => { console.error(message); process.exit(1) }
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--all') files.push(...readdirSync(examples).filter(f => f.endsWith('.json')).map(f => join(examples, f)))
  else if (args[i] === '--photo') options.photo = true
  else if (valued.includes(args[i].replace(/^--/, '')) && args[i].startsWith('--')) options[args[i].slice(2)] = args[++i] ?? stop(`${args[i - 1]} needs a value`)
  else if (args[i].startsWith('--')) stop(`Unknown option ${args[i]}\n\n${help}`)
  else files.push(args[i])
}

const addShots = (dir, spec) => {
  if (spec.weapons?.includes('bow')) writeFileSync(join(dir, 'arrow.png'), png(arrow()))
  if (spec.weapons?.includes('staff')) writeFileSync(join(dir, 'bolt.png'), png(bolt(spec.effect)))
}

try {
  if (command === 'build' || command === 'check') {
    if (!files.length) stop(`Name at least one character file.\n\n${help}`)
    let bad = 0
    for (const file of files) {
      const result = render(readSpec(file)), frames = Object.values(result.actions).reduce((n, a) => n + a.ms.length, 0)
      bad += result.warnings.length
      console.log(`${result.spec.name}: ${Object.keys(result.actions).length} actions, ${frames} frames, ${result.colors} colours`)
      for (const w of result.warnings) console.log(`  ! ${w}`)
      if (command === 'build') {
        const { dir } = write(result, options.out)
        addShots(dir, result.spec)
        console.log(`  → ${resolve(dir)}`)
      }
    }
    if (command === 'check' && bad) process.exit(1)
  } else if (command === 'paint') {
    if (files.length !== 1 || !options.look) stop(`Give one character file and describe the figure with --look.

${help}`)
    const spec = readSpec(files[0]), dir = options.dir ?? `${spec.name}-paint`, cards = prepare(spec, dir, options), names = Object.keys(cards)
    console.log(`${resolve(dir)}
${names.length} pictures to paint, in this order:`)
    for (const [name, c] of Object.entries(cards)) {
      const sources = name === 'look' ? 'cards/look.png' + (options.photo ? ' + the photo' : '') : `raw/look.png + cards/${name}.png`
      console.log(`  ${name.padEnd(12)} shape ${c.ratio}, at least ${Math.max(1024, c.width * 8)} wide
               pictures: ${sources}
               words:    prompts/${name}.txt
               save as:  raw/${name}.png`)
    }
  } else if (command === 'collect') {
    if (files.length !== 1) stop(`Name the folder of one painting job.

${help}`)
    const { spec, missing, notes, result } = collect(files[0], { colors: options.colors ? +options.colors : undefined })
    for (const n of notes) console.log(`  ${n.bad ? '!' : '?'} ${n.card}: ${n.text}`)
    if (missing.length) console.log(`Not painted yet: ${missing.join(', ')}`)
    if (result) {
      for (const w of result.warnings) console.log(`  ? ${w}`)
      const { dir } = write(result, options.out)
      addShots(dir, spec)
      console.log(`${spec.name}: ${Object.keys(result.actions).join(', ')}, ${result.colors} colours
  → ${resolve(dir)}
  compare with the guide: ${resolve(files[0], 'check')}`)
    }
    if (notes.some(n => n.bad)) process.exit(1)
  } else if (command === 'new') {
    const [name] = files, target = `${name}.json`
    if (!name) stop('Give the new character a name.')
    if (existsSync(target)) stop(`${target} exists already.`)
    const from = join(examples, `${options.from}.json`)
    if (!existsSync(from)) stop(`There is no example called ${options.from}.`)
    const { label, ...spec } = readSpec(from)
    mkdirSync(dirname(resolve(target)), { recursive: true })
    writeFileSync(target, JSON.stringify({ ...spec, name: name.split(/[\\/]/).pop() }, null, 2) + '\n')
    readSpec(target)
    console.log(`Wrote ${resolve(target)}`)
  } else if (command === 'list') {
    console.log(`examples  ${readdirSync(examples).map(f => f.replace('.json', '')).join(', ')}
heads     ${Object.keys(heads).join(', ')}
outfits   tunic, armor, robe, plain
weapons   ${Object.entries(weaponKinds).map(([k, w]) => `${k} (${w.attack})`).join(', ')}
humanoid  ${rigs.humanoid.actions({ weapons: Object.keys(weaponKinds) }).join(', ')}
slime     ${rigs.slime.actions({}).join(', ')}`)
  } else stop(help)
} catch (error) {
  stop(error.message)
}
