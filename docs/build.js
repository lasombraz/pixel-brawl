// Draws the moving pictures of the README from the drawing engine and from the painted example.
import { readFileSync, writeFileSync } from 'node:fs'
import { unpng } from '../src/unpng.mjs'
import { readSpec, render, flat } from '../src/build.mjs'
import { drawCard, layOut, mannequin } from '../src/cards.mjs'
import { image, paste, enlarge, apng, png } from '../src/png.mjs'

const spec = name => readSpec(new URL(`../characters/${name}.json`, import.meta.url))
const save = (name, data) => { writeFileSync(new URL(name, import.meta.url), data); console.log(`docs/${name} ${Math.round(data.length / 1024)} KB`) }
const only = process.argv[2]
const picture = (name, make) => { if (!only || only === name) save(`${name}.png`, make()) }

const actor = (result, weapon, actions, offset = 0) => {
  const play = actions.flatMap(a => result.actions[a].ms.map((ms, col) => ({ a, col, ms }))), total = play.reduce((s, p) => s + p.ms, 0)
  return { total, at: ms => {
    let t = (ms + offset) % total, k = 0
    while (t >= play[k].ms) t -= play[k++].ms
    return flat(result, play[k].a, play[k].col, weapon)
  }, origin: result.origin }
}
const film = (width, height, step, count, zoom, back, actors) => apng(Array.from({ length: count }, (_, n) => {
  const sheet = image(width, height)
  back.pixels.forEach((c, i) => { sheet.pixels[i] = c })
  for (const { who, x, y } of actors) paste(sheet, who.at(n * step), x - who.origin.x, y - who.origin.y)
  return { image: enlarge(sheet, zoom), ms: step }
}))
const box = (img, x, y, w, h, c) => { for (let j = Math.max(0, y); j < Math.min(img.height, y + h); j++) for (let i = Math.max(0, x); i < Math.min(img.width, x + w); i++) img.pixels[j * img.width + i] = c }
const stage = (width, height, ground, sky = '#2b2645') => {
  const img = image(width, height, sky)
  box(img, 0, ground, width, 2, '#6fa362'); box(img, 0, ground + 2, width, 2, '#4c7a55'); box(img, 0, ground + 4, width, height, '#3a2b3f')
  return img
}

// The painted samurai, read back from its finished sheets.
let painted
const ronin = () => painted ??= (() => {
  const file = name => new URL(`../examples/ronin/${name}`, import.meta.url), info = JSON.parse(readFileSync(file('ronin.json'), 'utf8'))
  const sheet = name => { const p = unpng(readFileSync(file(name))); return { width: p.width, height: p.height, pixels: Array.from({ length: p.width * p.height }, (_, i) => p.data[i * 4 + 3] ? '#' + p.data.toString('hex', i * 4, i * 4 + 3) : null) } }
  const drawn = render(spec('hero'))
  return { ...drawn, sheets: { body: sheet('ronin.png'), fx: sheet('ronin_fx.png'), weapons: Object.fromEntries(['sword', 'bow', 'staff'].map(k => [k, sheet(`ronin_${k}.png`)])) }, origin: info.origin ?? drawn.origin }
})()

const letters = {
  P: '11110 10001 10001 11110 10000 10000 10000', I: '111 010 010 010 010 010 111', X: '10001 10001 01010 00100 01010 10001 10001', E: '11111 10000 10000 11110 10000 10000 11111',
  L: '10000 10000 10000 10000 10000 10000 11111', B: '11110 10001 10001 11110 10001 10001 11110', R: '11110 10001 10001 11110 10100 10010 10001', A: '01110 10001 10001 11111 10001 10001 10001',
  W: '10001 10001 10001 10101 10101 11011 10001', ' ': '000 000 000 000 000 000 000'
}
const title = (img, text, y, size) => {
  const rows = [...text].map(l => letters[l].split(' ')), wide = rows.reduce((s, r) => s + (r[0].length + 1) * size, -size)
  for (const [dx, dy, color] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 3], [0, 3], [-1, 3]].map(d => [...d, '#120e20']).concat([[0, 1, '#b8562f'], [0, 0, null]])) {
    let x = Math.round((img.width - wide) / 2)
    for (const r of rows) {
      r.forEach((line, j) => [...line].forEach((on, i) => on === '1' && box(img, x + i * size + dx, y + j * size + dy, size, size, color ?? (j < 3 ? '#ffe08a' : '#f5b84a'))))
      x += (r[0].length + 1) * size
    }
  }
}

picture('banner', () => {
  const w = 420, h = 190, ground = 172, img = stage(w, h, ground, '#1c1835')
  ;['#241e42', '#2f2650', '#40305e', '#583c69', '#744b70'].forEach((c, i) => box(img, 0, 50 + i * 22, w, h, c))
  let seed = 5
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 60; i++) box(img, Math.floor(random() * w), Math.floor(random() * 80), 1, 1, '#d9d3ee')
  for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) if (x * x + y * y < 250) box(img, 394 + x, 26 + y, 1, 1, '#f3ecd0')
  for (let x = 0; x < w; x++) { const top = Math.round(122 + Math.sin(x / 31) * 9 + Math.sin(x / 13) * 4); box(img, x, top, 1, ground - top, '#392d57') }
  for (let i = 0; i < 24; i++) { const x = i * 18 + Math.floor(random() * 9), t = 26 + Math.floor(random() * 26); for (let r = 0; r < t; r++) { const half = Math.floor((r % 13) / 2 + r / 9); box(img, x - half, ground - t - 5 + r, half * 2 + 1, 1, '#231d3c') } box(img, x, ground - 5, 2, 5, '#231d3c') }
  box(img, 0, ground, w, 2, '#6fa362'); box(img, 0, ground + 2, w, 2, '#4c7a55'); box(img, 0, ground + 4, w, h, '#3a2b3f')
  title(img, 'PIXEL BRAWL', 24, 5)
  const cast = [['slime', null, ['idle', 'bite', 'idle']], ['ronin', 'sword', ['idle', 'slash', 'idle']], ['archer', 'bow', ['idle', 'shoot', 'idle']], ['mage', 'staff', ['idle', 'cast', 'idle']], ['knight', 'axe', ['idle', 'slash', 'idle']], ['skeleton', 'sword', ['idle', 'slash', 'idle']]]
  return film(w, h, 80, 36, 3, img, cast.map(([n, weapon, acts], i) => ({ who: actor(n === 'ronin' ? ronin() : render(spec(n)), weapon, acts, i * 370), x: 38 + i * 66, y: ground })))
})

// One picture for each wish in the README. The specs are what an agent writes after reading the wish.
const wishes = {
  ninja: [{ ...spec('archer'), name: 'ninja', head: 'hood', weapons: ['bow', 'sword'], colors: { ...spec('archer').colors, cloth: '#2f4170', legs: '#2c3352', boots: '#3a3550', hair: '#2f4170', scarf: '#d8433f' }, effect: '#ff8a7a' }, 'sword', ['idle', 'slash', 'roll']],
  frost: [{ ...spec('mage'), name: 'frost', colors: { ...spec('mage').colors, hair: '#dfe9f5', cloth: '#4aa3c9', trim: '#e8f6ff', scarf: null }, effect: '#8fe6ff', weaponColors: { orb: '#8fe6ff' } }, 'staff', ['idle', 'cast', 'idle']],
  guard: [{ ...spec('knight'), name: 'guard', colors: { ...spec('knight').colors, metal: '#d9a441', cloth: '#8f2f3a', trim: '#f7e3a1' }, effect: '#ffd36b' }, 'axe', ['idle', 'slash', 'block']],
  lava: [{ ...spec('slime'), name: 'lava', build: 1.2, colors: { ...spec('slime').colors, body: '#e2562f' } }, null, ['idle', 'bite', 'hurt']]
}
for (const [name, [s, weapon, actions]] of Object.entries(wishes)) picture(`wish-${name}`, () => {
  const who = actor(render(s), weapon, actions), step = 80
  return film(116, 84, step, Math.min(40, Math.round(who.total / step)), 3, stage(116, 84, 74), [{ who, x: 50, y: 74 }])
})

const moves = [['idle', 'sword'], ['run', 'sword'], ['jump', 'sword'], ['slash', 'sword'], ['shoot', 'bow'], ['cast', 'staff'], ['block', 'sword'], ['roll', 'sword'], ['hurt', 'sword'], ['die', 'sword']]
let hero
for (const [move, weapon] of moves) picture(`move-${move}`, () => {
  hero ??= render(spec('hero'))
  const who = actor(hero, weapon, [move]), step = 50
  return film(104, 80, step, Math.max(1, Math.round(who.total / step)), 2, stage(104, 80, 70), [{ who, x: 46, y: 70 }])
})

picture('weapons', () => {
  const all = render({ ...spec('hero'), weapons: ['sword', 'axe', 'bow', 'staff'] })
  const sets = [['sword', 'slash'], ['axe', 'slash'], ['bow', 'shoot'], ['staff', 'cast']]
  return film(440, 84, 80, 34, 2, stage(440, 84, 74), sets.map(([weapon, a], i) => ({ who: actor(all, weapon, ['idle', a, 'idle']), x: 48 + i * 110, y: 74 })))
})

picture('layers', () => {
  hero ??= render(spec('hero'))
  const img = stage(440, 84, 74), col = 3, { width, height } = hero.cell ?? { width: 112, height: 80 }
  const row = Object.keys(hero.actions).indexOf('slash')
  const cut = sheet => { const c = image(width, height); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) c.pixels[y * width + x] = sheet.pixels[(row * height + y) * sheet.width + col * width + x]; return c }
  ;[cut(hero.sheets.body), cut(hero.sheets.weapons.sword), cut(hero.sheets.fx), flat(hero, 'slash', col, 'sword')].forEach((c, i) => paste(img, c, 48 + i * 110 - hero.origin.x, 74 - hero.origin.y))
  return png(enlarge(img, 2))
})

picture('guide', () => {
  const guide = mannequin(spec('hero')), frames = render(spec('hero')).actions.run.ms.map((_, frame) => ({ action: 'run', frame }))
  const card = drawCard(guide, layOut(guide, frames, 4), 'magenta'), out = image(Math.floor(card.width / 2), Math.floor(card.height / 2))
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) out.pixels[y * out.width + x] = card.pixels[y * 2 * card.width + x * 2]
  return png(out)
})

picture('ronin', () => {
  const sets = [['sword', ['run']], ['sword', ['idle', 'slash', 'idle']], ['bow', ['idle', 'shoot', 'idle']], ['staff', ['idle', 'cast', 'idle']]]
  return film(440, 90, 80, 34, 2, stage(440, 90, 80), sets.map(([weapon, a], i) => ({ who: actor(ronin(), weapon, a), x: 48 + i * 110, y: 80 })))
})

picture('painted', () => {
  const guide = mannequin(spec('hero')), rows = [render(guide), ronin()], out = image(440, 156, '#2b2645')
  rows.forEach((result, row) => [1, 2, 3, 4].forEach((col, i) => paste(out, flat({ ...result, sheets: { ...result.sheets, fx: image(result.sheets.fx.width, result.sheets.fx.height) } }, 'slash', col), i * 110, row * 76)))
  return png(enlarge(out, 2))
})

// The demo: a wish is typed, poses appear, the painter fills them in, weapons and effects follow.
const small = Object.fromEntries('A010101111101101 B110101110101110 C011100100100011 D110101101101110 E111100110100111 F111100110100100 G011100101101011 H101101111101101 I111010010010111 J001001001101010 K101101110101101 L100100100100111 M1000111011101011000110001 N10011101101110011001 O010101101101010 P110101110100100 Q010101101110011 R110101110101101 S011100010001110 T111010010010010 U101101101101111 V101101101101010 W1000110001101011101110001 X101101010101101 Y101101010010010 Z111001010100111 1010110010010111 2110001010100111 3110001010001110 .000000000000010 ,000000000010100 >100010001010100'.split(' ').map(g => [g[0], g.slice(1)]))
const write = (img, text, x, y, color, size = 2) => {
  for (const l of text) {
    const dots = small[l] ?? '000000000000000', wide = dots.length / 5
    ;[...dots].forEach((on, i) => on === '1' && box(img, x + (i % wide) * size, y + Math.floor(i / wide) * size, size, size, color))
    x += (wide + 1) * size
  }
  return x
}

if (!only || only === 'demo') {
  const { gif } = await import('./gif.js')
  const w = 320, h = 150, ground = 132, frames = [], wish = ['> A YOUNG SAMURAI, BLACK TOPKNOT,', '  CRIMSON KIMONO, NAVY HAKAMA'], total = wish.join('').length
  const drawn = render(mannequin(spec('hero'))), bare = r => ({ ...r, sheets: { ...r.sheets, fx: image(r.sheets.fx.width, r.sheets.fx.height) } })
  const sets = [['sword', ['run']], ['sword', ['idle', 'slash', 'idle']], ['bow', ['idle', 'shoot', 'idle']], ['staff', ['idle', 'cast', 'idle']]]
  const cast = (result, armed) => sets.map(([weapon, a], i) => ({ who: actor(armed ? result : bare(result), armed ? weapon : undefined, a), x: 38 + i * 78, y: ground }))
  const grey = cast(drawn), painted = cast(ronin()), armed = cast(ronin(), true)
  const scene = (label, typed, ms, step, layers) => {
    const img = stage(w, h, ground)
    box(img, 0, 0, w, 42, '#16132a'); box(img, 0, 42, w, 1, '#544a7a')
    let left = typed
    wish.forEach((line, i) => { const part = line.slice(0, Math.max(0, left)); const end = write(img, part, 10, 9 + i * 14, '#f3ecd0'); if (left >= 0 && left <= line.length && typed < total) box(img, end, 9 + i * 14, 5, 10, '#f5b84a'); left -= line.length })
    if (label) write(img, label, 10, 52, '#f5b84a')
    for (const { list, from, to } of layers) for (const { who, x, y } of list) {
      const p = who.at(ms), cut = { ...p, pixels: p.pixels.map((c, i) => { const px = i % p.width + x - who.origin.x; return px >= from && px < to ? c : null }) }
      paste(img, cut, x - who.origin.x, y - who.origin.y)
    }
    frames.push({ image: enlarge(img, 3), ms: step })
  }
  for (let n = 0; n <= total; n += 3) scene('', n, 0, 60, [])
  scene('', total, 0, 500, [])
  let ms = 0
  const go = (count, label, layers) => { for (let i = 0; i < count; i++) { scene(label, total, ms, 80, layers(i / count)); ms += 80 } }
  go(18, '1. POSES', () => [{ list: grey, from: 0, to: w }])
  go(18, '2. PAINT', t => { const edge = Math.round(t * w); return [{ list: painted, from: 0, to: edge }, { list: grey, from: edge, to: w }] })
  go(44, '3. WEAPONS AND EFFECTS', () => [{ list: armed, from: 0, to: w }])
  save('demo.gif', gif(frames))
}
