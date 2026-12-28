import { inflateSync } from 'node:zlib'

// Reads an 8-bit PNG into { width, height, data }, four bytes a pixel.
export const unpng = (file, name = 'picture') => {
  if (file.length < 33 || file.readUInt32BE(0) !== 0x89504e47) {
    const kind = file[0] === 0xff && file[1] === 0xd8 ? 'a JPEG' : file.subarray(8, 12).toString() === 'WEBP' ? 'a WebP' : 'not a PNG'
    throw new Error(`${name} is ${kind}. Convert it to PNG without changing its size, then try again.`)
  }
  let at = 8, head, colors, alphas
  const data = []
  while (at + 8 <= file.length) {
    const length = file.readUInt32BE(at), type = file.toString('latin1', at + 4, at + 8), body = file.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') head = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], color: body[9], interlace: body[12] }
    if (type === 'PLTE') colors = body
    if (type === 'tRNS') alphas = body
    if (type === 'IDAT') data.push(body)
    at += length + 12
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[head.color]
  if (head.depth !== 8 || head.interlace || !channels) throw new Error(`${name} is a PNG of a rare kind. Save it as a plain 8-bit PNG, then try again.`)
  const { width, height } = head, raw = inflateSync(Buffer.concat(data)), stride = width * channels
  const rows = Buffer.alloc(stride * height), out = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], from = y * (stride + 1) + 1, to = y * stride
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? rows[to + x - channels] : 0, b = y ? rows[to + x - stride] : 0, c = x >= channels && y ? rows[to + x - stride - channels] : 0
      let add = 0
      if (filter === 1) add = a
      else if (filter === 2) add = b
      else if (filter === 3) add = (a + b) >> 1
      else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
      rows[to + x] = raw[from + x] + add
    }
  }
  for (let i = 0; i < width * height; i++) {
    const p = i * channels, o = i * 4
    if (head.color === 3) { const k = rows[p]; colors.copy(out, o, k * 3, k * 3 + 3); out[o + 3] = alphas?.[k] ?? 255 }
    else if (channels < 3) { out.fill(rows[p], o, o + 3); out[o + 3] = channels === 2 ? rows[p + 1] : 255 }
    else { rows.copy(out, o, p, p + 3); out[o + 3] = channels === 4 ? rows[p + 3] : 255 }
  }
  return { width, height, data: out }
}
