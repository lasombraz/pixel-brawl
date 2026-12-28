import { Canvas, ramp } from './canvas.mjs'

const canvas = (w, h) => new Canvas(w, h, w / 2, h / 2)
const picture = (c, options) => ({ width: c.width, height: c.height, pixels: c.finish(options) })

export const arrow = () => {
  const c = canvas(20, 7), wood = ramp('#8a5a36'), steel = ramp('#c3d3e8'), feather = ramp('#d8433f')
  c.line({ x: -7, y: 0 }, { x: 5, y: 0 }, wood.light, wood.ink, 1)
  c.line({ x: 5, y: 0 }, { x: 8, y: 0 }, '#f4fbff', steel.ink, 3)
  c.line({ x: 5, y: -1 }, { x: 6, y: -1 }, steel.mid, steel.ink, 2)
  c.line({ x: 5, y: 1 }, { x: 6, y: 1 }, steel.mid, steel.ink, 2)
  c.line({ x: -8, y: -1 }, { x: -6, y: -1 }, feather.mid, feather.ink, 2)
  c.line({ x: -8, y: 1 }, { x: -6, y: 1 }, feather.mid, feather.ink, 2)
  return picture(c, { seams: false })
}

export const bolt = (tint = '#58c7e8') => {
  const c = canvas(22, 14), m = ramp(tint), ball = (x, r, color, z) => c.limb({ x, y: 0 }, r, { x, y: 0 }, r, { light: color, mid: color, dark: color, ink: m.dark }, z)
  c.limb({ x: -8, y: 0 }, 0.8, { x: 3, y: 0 }, 5, { light: m.mid, mid: m.mid, dark: m.mid, ink: m.dark }, 1)
  ball(4, 3.8, m.light, 2)
  ball(5, 2.2, '#ffffff', 3)
  return picture(c, { seams: false })
}
