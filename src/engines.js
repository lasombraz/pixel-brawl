const cells = result => Object.entries(result.actions).flatMap(([action, { row, ms }]) =>
  ms.map((time, col) => ({ action, col, ms: time, x: col * result.cell.width, y: row * result.cell.height })))

// Attack rows of other weapons are empty on a weapon sheet, so they are left out there.
const rowsOf = (result, layer) => Object.entries(result.actions).filter(([, a]) => layer === 'body' || layer === 'fx' || !a.weapons || a.weapons.includes(layer))

// All layers share one layout, so one atlas file serves every sheet of a character.
export const phaserAtlas = (result, file) => {
  const { width: w, height: h } = result.cell, { width, height } = result.sheets.body
  return {
    frames: Object.fromEntries(cells(result).map(c => [`${c.action}/${c.col}`, {
      frame: { x: c.x, y: c.y, w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }
    }])),
    meta: { app: 'pixel-brawl', image: file, format: 'RGBA8888', size: { w: width, h: height }, scale: '1' }
  }
}

// Phaser adds the duration of a frame to the time given by frameRate. At 1000 frames a second that time is 1 ms.
export const phaserAnims = (result, layers) => ({
  anims: layers.flatMap(([layer, texture]) => rowsOf(result, layer).map(([action, { ms, loop }]) => ({
    key: `${texture}/${action}`, type: 'frame', frameRate: 1000, repeat: loop ? -1 : 0,
    frames: ms.map((time, i) => ({ key: texture, frame: `${action}/${i}`, duration: time - 1 }))
  }))),
  globalTimeScale: 1
})

// A SpriteFrames resource for Godot 4. The picture is looked for beside this file.
export const godotFrames = (result, file, layer) => {
  const { width: w, height: h } = result.cell, rows = rowsOf(result, layer), names = new Set(rows.map(([a]) => a))
  const used = cells(result).filter(c => names.has(c.action))
  const animations = rows.map(([action, { ms, loop }]) => `{
"frames": [${ms.map((time, i) => `{
"duration": ${(time / 100).toFixed(2)},
"texture": SubResource("${action}_${i}")
}`).join(', ')}],
"loop": ${loop},
"name": &"${action}",
"speed": 10.0
}`)
  return `[gd_resource type="SpriteFrames" load_steps=${used.length + 2} format=3]

[ext_resource type="Texture2D" path="${file}" id="1"]

${used.map(c => `[sub_resource type="AtlasTexture" id="${c.action}_${c.col}"]
atlas = ExtResource("1")
region = Rect2(${c.x}, ${c.y}, ${w}, ${h})
`).join('\n')}
[resource]
animations = [${animations.join(', ')}]
`
}
