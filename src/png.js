import { deflateSync, crc32 as zlibCrc } from 'node:zlib'

const table = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
const crc = zlibCrc ?? (buf => {
  let c = 0xffffffff
  for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
})
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc(body), body.length + 4)
  return out
}
const u32 = (...values) => { const b = Buffer.alloc(values.length * 4); values.forEach((v, i) => b.writeUInt32BE(v, i * 4)); return b }
const raw = image => {
  const { width, height, pixels } = image, rows = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const c = pixels[y * width + x]
      if (!c) continue
      const at = y * (width * 4 + 1) + 1 + x * 4
      rows.writeUInt32BE(parseInt(c.slice(1).padEnd(8, 'f'), 16), at)
    }
  return deflateSync(rows, { level: 9 })
}
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const header = (w, h) => chunk('IHDR', Buffer.concat([u32(w, h), Buffer.from([8, 6, 0, 0, 0])]))

export const image = (width, height, fill = null) => ({ width, height, pixels: new Array(width * height).fill(fill) })

export const paste = (to, from, left, top) => {
  for (let y = 0; y < from.height; y++)
    for (let x = 0; x < from.width; x++) {
      const c = from.pixels[y * from.width + x], tx = x + left, ty = y + top
      if (c && tx >= 0 && ty >= 0 && tx < to.width && ty < to.height) to.pixels[ty * to.width + tx] = c
    }
  return to
}

export const enlarge = (from, n) => {
  const to = image(from.width * n, from.height * n)
  for (let y = 0; y < to.height; y++)
    for (let x = 0; x < to.width; x++) to.pixels[y * to.width + x] = from.pixels[Math.floor(y / n) * from.width + Math.floor(x / n)]
  return to
}

export const png = img => Buffer.concat([signature, header(img.width, img.height), chunk('IDAT', raw(img)), chunk('IEND', Buffer.alloc(0))])

// Animated PNG. Each frame is { image, ms } and all frames share one size.
export const apng = frames => {
  const { width, height } = frames[0].image
  let seq = 0
  const parts = [signature, header(width, height), chunk('acTL', u32(frames.length, 0))]
  frames.forEach(({ image: img, ms }, i) => {
    const timing = Buffer.alloc(6)
    timing.writeUInt16BE(ms, 0)
    timing.writeUInt16BE(1000, 2)
    parts.push(chunk('fcTL', Buffer.concat([u32(seq++, width, height, 0, 0), timing])))
    parts.push(i ? chunk('fdAT', Buffer.concat([u32(seq++), raw(img)])) : chunk('IDAT', raw(img)))
  })
  return Buffer.concat([...parts, chunk('IEND', Buffer.alloc(0))])
}
