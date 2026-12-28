import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readSpec, render } from '../src/build.mjs'
import { prepare, chooseKey, planCards } from '../src/cards.mjs'
import { collect } from '../src/collect.mjs'
import { unpng } from '../src/unpng.mjs'
import { png } from '../src/png.mjs'
import { paintAll } from './fake-painter.mjs'

const spec = name => readSpec(new URL(`../characters/${name}.json`, import.meta.url))
const temp = t => { const d = mkdtempSync(join(tmpdir(), 'pixel-brawl-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d }
const compare = (truth, got) => {
  let holes = 0, extra = 0, both = 0
  truth.forEach((c, i) => { if (c && got[i]) both++; else if (c) holes++; else if (got[i]) extra++ })
  return { holes, extra, both }
}

test('png files survive reading', () => {
  const back = unpng(png({ width: 2, height: 1, pixels: ['#102030', null] }))
  assert.deepEqual([...back.data.subarray(0, 4)], [16, 32, 48, 255])
  assert.equal(back.data[7], 0)
  assert.throws(() => unpng(Buffer.from([0xff, 0xd8, ...new Array(40).fill(0)])), /JPEG/)
})

test('every frame has one place on the cards', t => {
  const dir = temp(t), hero = spec('hero'), cards = prepare(hero, dir, { look: 'x' })
  const places = Object.entries(cards).filter(([n]) => n !== 'look').flatMap(([, c]) => c.slots.map(s => `${s.action} ${s.frame}`))
  const all = Object.entries(render(hero).actions).flatMap(([a, v]) => v.ms.map((_, i) => `${a} ${i}`))
  assert.deepEqual(places.sort(), all.sort())
  for (const name of Object.keys(cards)) assert.ok(existsSync(join(dir, 'prompts', `${name}.txt`)))
  assert.throws(() => prepare(hero, dir, { look: 'x' }), /already holds/)
})

test('the background stays away from the colours of the figure', () => {
  assert.equal(chooseKey({ colors: { cloth: '#ff20f0' } }) === 'magenta', false)
  assert.equal(chooseKey({ colors: { body: '#20e030' } }) === 'green', false)
})

test('a spoiled slime comes back whole', t => {
  const dir = temp(t), slime = spec('slime')
  prepare(slime, dir, { look: 'x' })
  paintAll(dir, { wide: 1000 })
  const { result, missing, notes } = collect(dir), { holes, extra, both } = compare(render(slime).sheets.body.pixels, result.sheets.body.pixels)
  assert.deepEqual(missing, [])
  assert.deepEqual(notes.filter(n => n.bad), [])
  assert.ok(both > 5000 && holes + extra < both * 0.01, `${holes} holes, ${extra} extra`)
  assert.ok(result.colors <= 28)
})

test('missing and wrong pictures are reported', t => {
  const dir = temp(t), slime = spec('slime')
  const cards = prepare(slime, dir, { look: 'x' }), [first] = planCards(slime, ['idle', 'run', 'bite', 'hurt', 'die']), name = first.join('-')
  assert.equal(collect(dir).result, null)
  const { width, height } = cards[name]
  writeFileSync(join(dir, 'raw', `${name}.png`), png({ width: width * 5, height: height * 5, pixels: new Array(width * height * 25).fill('#808080') }))
  const { notes, missing } = collect(dir)
  assert.ok(missing.includes('look') && notes.some(n => n.bad && /background/.test(n.text)) && notes.some(n => /nothing was painted/.test(n.text)))
})
