// A small GIF writer. Only the part that changed is stored for each frame.
const lzw = (data, bits) => {
  const clear = 1 << bits, out = []
  let size = bits + 1, next = clear + 2, table = new Map(), hold = 0, held = 0
  const put = code => { hold |= code << held; held += size; while (held >= 8) { out.push(hold & 255); hold >>>= 8; held -= 8 } }
  put(clear)
  let run = data[0]
  for (let i = 1; i < data.length; i++) {
    const key = run * 256 + data[i], known = table.get(key)
    if (known !== undefined) { run = known; continue }
    put(run)
    if (next < 4096) { table.set(key, next); if (next === 1 << size && size < 12) size++; next++ }
    else { put(clear); table = new Map(); size = bits + 1; next = clear + 2 }
    run = data[i]
  }
  put(run); put(clear + 1)
  if (held) out.push(hold & 255)
  return out
}

export const gif = frames => {
  const { width, height } = frames[0].image, index = new Map()
  for (const f of frames) for (const c of f.image.pixels) if (!index.has(c)) index.set(c, index.size)
  if (index.size > 255) throw new Error(`${index.size} colours are too many for a GIF`)
  const none = index.size, bits = Math.max(2, Math.ceil(Math.log2(none + 1))), table = Buffer.alloc(3 << bits)
  for (const [c, i] of index) table.writeUIntBE(parseInt(c.slice(1), 16), i * 3, 3)
  const word = n => [n & 255, n >> 8]
  const parts = [Buffer.from('GIF89a'), Buffer.from([...word(width), ...word(height), 0xf0 | (bits - 1), 0, 0]), table, Buffer.from([0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0])]
  let before
  for (const { image: { pixels }, ms } of frames) {
    let l = width, t = height, r = -1, b = -1
    pixels.forEach((c, i) => { if (before && before[i] === c) return; const x = i % width, y = (i - x) / width; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) })
    if (r < 0) l = t = r = b = 0
    const data = []
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) { const i = y * width + x; data.push(before && before[i] === pixels[i] ? none : index.get(pixels[i])) }
    parts.push(Buffer.from([0x21, 0xf9, 4, 5, ...word(Math.round(ms / 10)), none, 0, 0x2c, ...word(l), ...word(t), ...word(r - l + 1), ...word(b - t + 1), 0, bits]))
    const packed = lzw(data, bits)
    for (let i = 0; i < packed.length; i += 255) { const piece = packed.slice(i, i + 255); parts.push(Buffer.from([piece.length, ...piece])) }
    parts.push(Buffer.from([0]))
    before = pixels
  }
  return Buffer.concat([...parts, Buffer.from([0x3b])])
}
