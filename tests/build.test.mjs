import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readSpec, render, validate, write } from '../src/build.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const specs = readdirSync(join(root, 'characters')).map(f => readSpec(join(root, 'characters', f)))
const results = Object.fromEntries(specs.map(s => [s.name, render(s)]))
const temp = t => { const dir = mkdtempSync(join(tmpdir(), 'pixel-brawl-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir }
const run = (args, cwd = root) => spawnSync(process.execPath, [join(root, 'src/cli.mjs'), ...args], { cwd, encoding: 'utf8' })

for (const [name, result] of Object.entries(results)) test(`${name} has no clipped, empty or floating frames`, () => assert.deepEqual(result.warnings, []))

test('drawing twice gives the same pixels', () => {
  const again = render(specs.find(s => s.name === 'hero'))
  assert.deepEqual(again.sheets.body.pixels, results.hero.sheets.body.pixels)
})

test('a weapon does not change the body sheet', () => {
  const hero = specs.find(s => s.name === 'hero'), sword = render({ ...hero, weapons: ['sword'] }), axe = render({ ...hero, weapons: ['axe'] })
  assert.deepEqual(sword.sheets.body.pixels, axe.sheets.body.pixels)
  assert.notDeepEqual(sword.sheets.weapons.sword.pixels, axe.sheets.weapons.axe.pixels)
})

test('a figure only gets the attacks of its weapons', () => {
  assert.ok(results.mage.actions.cast)
  assert.equal(results.mage.actions.slash, undefined)
  assert.ok(results.hero.actions.shoot)
})

test('hit frames lie inside their action', () => {
  for (const { actions } of Object.values(results)) for (const { hit, ms } of Object.values(actions)) if (hit) assert.ok(hit[0] <= hit[1] && hit[1] < ms.length)
})

test('a wrong character file is explained', () => {
  const errors = validate({ name: 'Bad Name', rig: 'humanoid', head: 'bald', weapons: ['laser'], colors: { cloth: 'blue' } }).join('\n')
  for (const word of ['name', 'bald', 'laser', 'blue']) assert.match(errors, new RegExp(word))
  assert.match(validate({ name: 'a', rig: 'slime', weapons: ['sword'] }).join(), /slime cannot hold/)
})

test('written files fit together', t => {
  const { dir, files } = write(results.hero, temp(t)), read = f => JSON.parse(readFileSync(join(dir, f), 'utf8'))
  const info = read('hero.json'), atlas = read('hero.atlas.json'), anims = read('hero.anims.json')
  for (const file of Object.values(info.layers)) assert.ok(existsSync(join(dir, file)), file)
  const picture = readFileSync(join(dir, 'hero.png')), width = picture.readUInt32BE(16), height = picture.readUInt32BE(20)
  assert.deepEqual([width, height], [atlas.meta.size.w, atlas.meta.size.h])
  const length = picture.readUInt32BE(33)
  assert.equal(inflateSync(picture.subarray(41, 41 + length)).length, (width * 4 + 1) * height)
  for (const { frame: f } of Object.values(atlas.frames)) assert.ok(f.x + f.w <= width && f.y + f.h <= height)
  for (const a of anims.anims) for (const f of a.frames) assert.ok(atlas.frames[f.frame], f.frame)
  assert.ok(!anims.anims.some(a => a.key === 'hero_bow/slash'))
  const godot = readFileSync(join(dir, 'hero_sword.tres'), 'utf8')
  const defined = new Set([...godot.matchAll(/sub_resource type="AtlasTexture" id="(\w+)"/g)].map(m => m[1]))
  const used = [...godot.matchAll(/SubResource\("(\w+)"\)/g)].map(m => m[1])
  assert.ok(used.length && used.every(id => defined.has(id)))
  assert.equal(+godot.match(/load_steps=(\d+)/)[1], defined.size + 2)
  assert.ok(files.includes('hero_preview.png'))
})

test('the command line makes, checks and refuses', t => {
  const dir = temp(t)
  assert.equal(run(['new', 'ninja', '--from', 'archer'], dir).status, 0)
  assert.equal(run(['check', 'ninja.json'], dir).status, 0)
  assert.equal(run(['new', 'ninja'], dir).status, 1)
  assert.equal(run(['build', 'missing.json'], dir).status, 1)
  assert.equal(run(['build', '--wrong'], dir).status, 1)
  assert.equal(run(['build', 'ninja.json', '--out', 'art'], dir).status, 0)
  assert.ok(existsSync(join(dir, 'art/ninja/ninja_bow.png')))
})
