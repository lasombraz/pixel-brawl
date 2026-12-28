import { Canvas, ramp, mix } from './canvas.mjs'
import { heads, weaponStamps } from './stamps.mjs'
import { poses, looping, hits } from './poses.mjs'

export const cell = { width: 112, height: 80, originX: 52, originY: 68 }
const { sin, cos, hypot, atan2, acos, max, min, PI } = Math
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y })
const polar = (at, angle, length) => ({ x: at.x + cos(angle) * length, y: at.y + sin(angle) * length })

// The middle joint of an arm or a leg. bend picks the side it points to.
const joint = (a, b, l1, l2, bend) => {
  const d = max(0.01, min(l1 + l2 - 0.01, hypot(b.x - a.x, b.y - a.y))), base = atan2(b.y - a.y, b.x - a.x)
  const end = polar(a, base, d)
  return [polar(a, base + bend * acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), l1), end]
}

const defaults = {
  skin: '#f0b48a', hair: '#8a4a2f', cloth: '#3f7fc4', trim: '#f2d27a', legs: '#4b4a68', boots: '#6b4430',
  metal: '#b9c4d8', scarf: '#d8433f', eyes: '#2a2140', head: 'spiky', outfit: 'tunic', build: 1, body: 'flesh'
}

export const weaponKinds = {
  sword: { attack: 'slash', stamp: 'sword' },
  axe: { attack: 'slash', stamp: 'axe' },
  bow: { attack: 'shoot', stamp: 'bow' },
  staff: { attack: 'cast', stamp: 'staff' }
}

const drawFigure = (spec, pose, kind) => {
  const s = { ...defaults, ...spec.colors, ...spec }
  const mats = Object.fromEntries(['skin', 'hair', 'cloth', 'trim', 'legs', 'boots', 'metal'].map(k => [k, ramp(s[k])]))
  if (s.scarf) mats.scarf = ramp(s.scarf)
  const bones = s.body === 'bones', b = s.build
  const canvas = new Canvas(cell.width, cell.height, cell.originX, cell.originY)
  const c = cos(pose.turn), n = sin(pose.turn), [px, py] = pose.pivot, [sx, sy] = pose.shift
  const place = p => ({ x: (p.x - px) * c - (p.y - py) * n + px + sx, y: (p.x - px) * n + (p.y - py) * c + py + sy })

  const hip = { x: pose.hip[0], y: pose.hip[1] }
  const up = pose.lean - PI / 2
  const chest = polar(hip, up, 10), neck = polar(hip, up, 13)
  const nearShoulder = add(chest, { x: -2.5, y: 0 }), farShoulder = add(chest, { x: 3, y: 0 })
  const headAngle = pose.lean * 0.5 + pose.head
  const headAt = add(neck, { x: sin(headAngle) * 1 + 0.5, y: 2 })
  const arm = (from, [x, y]) => joint(from, add(from, { x, y }), 7.5, 7.5, 1)
  const leg = (from, [x, y]) => joint(from, { x, y: y - 3 }, 7.5, 7.5, -1)
  const [nearElbow, nearHand] = arm(nearShoulder, pose.near), [farElbow, farHand] = arm(farShoulder, pose.far)
  const nearHip = add(hip, { x: -1.5, y: 0 }), farHip = add(hip, { x: 2, y: 0 })
  const [nearKnee, nearAnkle] = leg(nearHip, pose.nearFoot), [farKnee, farAnkle] = leg(farHip, pose.farFoot)

  const far = m => ({ ink: m.ink, dark: mix(m.dark, m.ink, 0.35), mid: m.dark, light: mix(m.dark, m.mid, 0.5) })
  const limb = (a, ra, z1, rz, mat, z) => canvas.limb(place(a), ra * b, place(z1), rz * b, mat, z)
  const boot = (ankle, mat, z, lifted) => {
    const tilt = lifted < -2 ? 0.6 : 0
    limb(add(ankle, { x: -0.5, y: 0.5 }), 2, polar(add(ankle, { x: 0, y: 1.3 }), tilt, 3.2), 1.7, mat, z)
  }

  const drawLeg = (from, knee, ankle, lifted, shade, z) => {
    if (bones) {
      limb(from, 1.6, knee, 1.2, shade(mats.skin), z)
      limb(knee, 1.7, ankle, 1.1, shade(mats.skin), z)
      limb(ankle, 1.5, add(ankle, { x: 3, y: 1.7 }), 1.2, shade(mats.skin), z + 0.1)
      return
    }
    limb(from, 3.4, knee, 2.7, shade(mats.legs), z)
    limb(knee, 2.7, ankle, 2.2, shade(mats.legs), z)
    limb(polar(ankle, atan2(knee.y - ankle.y, knee.x - ankle.x), 3.5), 2.7, ankle, 2.3, shade(mats.boots), z + 0.1)
    boot(ankle, shade(mats.boots), z + 0.2, lifted)
  }
  const drawArm = (from, elbow, hand, shade, z) => {
    if (bones) {
      limb(from, 1.7, elbow, 1.1, shade(mats.skin), z)
      limb(elbow, 1.5, hand, 1.1, shade(mats.skin), z)
      limb(hand, 1.8, hand, 1.8, shade(mats.skin), z + 2)
      return
    }
    const sleeve = s.outfit === 'armor' ? mats.metal : mats.cloth
    limb(from, 2.8, elbow, 2.3, shade(sleeve), z)
    limb(elbow, 2.2, hand, 1.9, shade(s.outfit === 'tunic' ? mats.skin : sleeve), z)
    limb(polar(hand, atan2(elbow.y - hand.y, elbow.x - hand.x), 2.5), 2.2, hand, 2.1, shade(mats.boots), z + 2)
  }

  drawArm(farShoulder, farElbow, farHand, far, 10)
  drawLeg(farHip, farKnee, farAnkle, pose.farFoot[1], far, 20)
  drawLeg(nearHip, nearKnee, nearAnkle, pose.nearFoot[1], m => m, 30)

  if (bones) {
    limb(hip, 2.6, add(hip, { x: 0.8, y: -1 }), 2.4, mats.skin, 40)
    limb(hip, 1.2, chest, 1.2, mats.skin, 39)
    for (let i = 0; i < 3; i++) {
      const rib = polar(hip, up, 5 + i * 2.7)
      limb(add(rib, { x: -2.4 - i * 0.4, y: 0 }), 0.9, add(rib, { x: 3.2 + i * 0.5, y: 0.6 }), 0.9, mats.skin, 41 + i)
    }
  } else {
    const suit = s.outfit === 'armor' ? mats.metal : mats.cloth
    limb(add(hip, { x: 0, y: -1 }), 4.6, chest, 5.4, suit, 40)
    if (s.outfit !== 'plain') {
    const flow = -pose.wind * 1.5, hem = s.outfit === 'robe' ? 9 : 4.5
    const local = (x, y) => place(add(hip, { x: x * cos(pose.lean) - y * sin(pose.lean * 0.4), y }))
    canvas.poly([local(-4.8, -2), local(5.2, -2), local(6.2 + flow * 0.3, hem), local(-6 + flow, hem)].map(p => ({ x: p.x, y: p.y })),
      (x, y) => { const d = place(hip); return (x - d.x) * c + (y - d.y) * n > 2 ? mats.cloth.dark : mats.cloth.mid }, mats.cloth.ink, 41)
    const belt = [polar(add(hip, { x: -4.4, y: 0 }), up, 1.5), polar(add(hip, { x: 4.8, y: 0 }), up, 1.5)]
    canvas.line(place(belt[0]), place(belt[1]), mats.boots.mid, mats.boots.ink, 41.2)
    canvas.line(place(add(belt[1], { x: -2, y: 0 })), place(add(belt[1], { x: -1, y: 0 })), mats.trim.light, mats.trim.ink, 41.3)
    if (s.outfit !== 'armor') canvas.line(place(polar(add(hip, { x: 3, y: 0 }), up, 4)), place(polar(add(hip, { x: 3.4, y: 0 }), up, 10)), mats.trim.mid, mats.trim.ink, 40.2)
    }
  }

  if (mats.scarf) {
    let at = add(neck, { x: -3, y: 1.5 }), angle = PI * 0.62 + pose.wind * 0.42
    for (let i = 0; i < 4; i++) {
      const next = polar(at, angle + (i % 2 ? 0.18 : -0.12) * (1 + pose.wind), 4)
      limb(at, 2.1 - i * 0.2, next, 1.9 - i * 0.2, mats.scarf, 38 - i * 0.1)
      at = next
      angle += 0.06
    }
    limb(add(neck, { x: -2.5, y: 1.2 }), 2.3, add(neck, { x: 3.5, y: 1.6 }), 2.1, mats.scarf, 50)
  }

  const two = m => [[m.mid, m.ink], [m.light, m.ink], [m.dark, m.ink]]
  const [skin, skinLight, skinDark] = two(mats.skin), [hair, hairLight, hairDark] = two(mats.hair)
  const [shell, shellLight, shellDark] = two(bones ? mats.skin : s.head === 'hood' ? mats.cloth : mats.metal)
  const eye = [s.eyes, mats.skin.ink], shut = pose.blink || pose.eyes === 'shut'
  const [plume, plumeLight] = two(mats.scarf ?? mats.trim)
  canvas.stamp(heads[s.head], place(headAt), headAngle + pose.turn, 60, {
    s: skin, S: skinLight, d: skinDark, h: hair, H: hairLight, g: hairDark, a: shell, A: shellLight, b: shellDark, r: plume, R: plumeLight,
    e: shut ? (bones || s.head === 'helm' ? ['#1c1426', '#0d0a14'] : skinDark) : eye,
    w: shut ? (s.head === 'helm' ? ['#1c1426', '#0d0a14'] : skinDark) : ['#ffffff', mats.skin.ink],
    m: [mats.skin.dark, mats.skin.ink], k: ['#1c1426', '#0d0a14']
  })

  drawArm(nearShoulder, nearElbow, nearHand, m => m, 70)
  if (s.outfit === 'armor') limb(add(nearShoulder, { x: -0.5, y: -0.5 }), 3.8, add(nearShoulder, { x: 0.3, y: 1 }), 3.5, mats.metal, 72)

  // The weapon has its own canvas. A pixel shows only where no nearer body part covers it.
  const weapon = new Canvas(cell.width, cell.height, cell.originX, cell.originY)
  let grip = null, tip = null, angle = 0
  if (kind && pose.hold) {
    const w = spec.weaponColors ?? {}, blade = ramp(w.blade ?? '#c3d3e8'), wood = ramp(w.wood ?? '#8a5a36'), gold = ramp(w.gold ?? '#e3b04b'), orb = ramp(w.orb ?? '#58c7e8')
    const inFar = kind === 'bow' || pose.hold === 'far'
    grip = place(inFar ? farHand : nearHand)
    angle = (kind === 'bow' && pose.hold !== 'far' ? 0.5 : pose.weapon) + pose.turn
    const z = inFar ? 11 : 71
    weapon.stamp(weaponStamps[weaponKinds[kind].stamp], grip, angle, z, {
      a: [blade.mid, blade.ink], A: ['#f4fbff', blade.ink], b: [blade.dark, blade.ink], l: [wood.light, wood.ink], t: [wood.dark, wood.ink],
      g: [gold.mid, gold.ink], G: [gold.light, gold.ink], o: [orb.mid, orb.ink], O: [orb.light, orb.ink], W: ['#ffffff', orb.ink]
    })
    if (kind === 'bow') {
      const end = side => { const u = -6, v = side * 10; return { x: grip.x + u * cos(angle) - v * sin(angle), y: grip.y + u * sin(angle) + v * cos(angle) } }
      const mid = pose.pull ? place(nearHand) : { x: (end(-1).x + end(1).x) / 2, y: (end(-1).y + end(1).y) / 2 }
      weapon.line(end(-1), mid, '#efe6d0', '#3a3040', 69)
      weapon.line(mid, end(1), '#efe6d0', '#3a3040', 69)
      if (pose.pull) {
        weapon.line(mid, add(grip, { x: 6, y: 0 }), wood.light, wood.ink, 69.5)
        weapon.line(add(grip, { x: 6, y: 0 }), add(grip, { x: 9, y: 0 }), '#f4fbff', blade.ink, 69.6)
      }
    }
    tip = polar(grip, angle, { sword: 24, axe: 19, staff: 17, bow: 0 }[kind])
  }

  const bodyPixels = canvas.finish()
  const weaponPixels = weapon.finish({ seams: false }).map((color, i) => {
    const z = weapon.color[i] ? weapon.depth[i] : (kind === 'bow' ? 10.5 : 70.5)
    return color && !(canvas.color[i] && canvas.depth[i] > z) ? color : null
  })
  return { body: bodyPixels, weapon: weaponPixels, grip, tip, angle, clipped: canvas.clipped + weapon.clipped, chest: place(chest) }
}

const drawEffect = (pose, figure, kind, tint) => {
  const canvas = new Canvas(cell.width, cell.height, cell.originX, cell.originY), fx = pose.fx
  const glow = ramp(tint)
  const spot = (at, r, color, z) => canvas.limb(at, r, at, r, { light: color, mid: color, dark: color, ink: color }, z)
  if (fx?.type === 'arc') {
    const at = add(figure.chest, { x: 1, y: 0 })
    canvas.area(-50, -66, 58, 10, (x, y, ix, iy) => {
      const a = atan2(y - at.y, x - at.x), d = hypot(x - at.x, y - at.y), t = (a - fx.from) / (fx.to - fx.from)
      if (t < 0 || t > 1) return
      const outer = 35, inner = outer - (fx.fade ? 5 : 13) * t ** 1.4
      if (d > outer || d < inner) return
      canvas.put(ix, iy, 1, d > outer - 2 ? glow.light : d > inner + (outer - inner) * 0.45 ? '#ffffff' : glow.mid)
    })
  }
  if (fx?.type === 'charge' && figure.tip) {
    for (let i = 0; i < 6; i++) spot(polar(figure.tip, i * 1.05 + fx.size * 0.4, 13 - fx.size), i % 2 ? 0.8 : 1.3, i % 2 ? '#ffffff' : glow.light, 1)
    spot(figure.tip, fx.size * 0.75, glow.light, 2)
    spot(figure.tip, fx.size * 0.45, '#ffffff', 3)
  }
  if (fx?.type === 'burst' && figure.tip) for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.2, near = fx.fade ? fx.size * 0.75 : 3, long = fx.size * (i % 2 ? 0.7 : 1)
    canvas.line(polar(figure.tip, a, near), polar(figure.tip, a, long), i % 2 ? '#ffffff' : glow.light, glow.mid, 1)
  }
  if (fx?.type === 'puff' && figure.grip) for (const [x, y] of [[11, -5], [14, 0], [11, 5]]) canvas.line(add(figure.grip, { x, y: y * 0.7 }), add(figure.grip, { x: x + 4, y }), '#ffffff', glow.mid, 1)
  if (fx?.type === 'guard') {
    const at = add(figure.chest, { x: 2, y: 0 })
    canvas.area(at.x, at.y - 26, at.x + 28, at.y + 26, (x, y, ix, iy) => {
      const d = hypot((x - at.x) * 1.05, y - at.y), a = Math.abs(atan2(y - at.y, x - at.x))
      if (a < 0.95 && d < 24 && d > 24 - (fx.hit ? 4 : 2.4) * (1 - a)) canvas.put(ix, iy, 1, d > 22.8 ? '#ffffff' : glow.light)
    })
    if (fx.hit) for (const a of [-0.6, -0.1, 0.4]) canvas.line(polar(at, a, 26), polar(at, a, 31), '#fff3b0', '#ffffff', 2)
  }
  if (fx?.type === 'hit') {
    const at = add(figure.chest, { x: 7, y: 2 })
    for (let i = 0; i < 8; i++) canvas.line(polar(at, i * 0.785 + 0.3, fx.fade ? 9 : 3), polar(at, i * 0.785 + 0.3, i % 2 ? 9 : 13), i % 2 ? '#ffd75e' : '#ffffff', '#ff8a3c', 2)
    if (!fx.fade) spot(at, 4, '#ffffff', 3)
  }
  return { pixels: canvas.finish({ outline: false, seams: false }), clipped: canvas.clipped }
}

export const humanoid = {
  cell,
  loops: looping,
  // A figure only gets the attacks of the weapons it owns.
  actions(spec) {
    const attacks = new Set(Object.values(weaponKinds).map(w => w.attack)), own = new Set((spec.weapons ?? []).map(w => weaponKinds[w].attack))
    return spec.actions ?? Object.keys(poses).filter(a => !attacks.has(a) || own.has(a))
  },
  frames: action => poses[action],
  hits,
  draw(spec, action, index, kind) {
    const pose = poses[action][index], figure = drawFigure(spec, pose, kind)
    const effect = drawEffect(pose, figure, kind, spec.effect ?? '#58c7e8')
    return { body: figure.body, weapon: figure.weapon, fx: effect.pixels, clipped: figure.clipped, ms: pose.ms, grip: figure.grip, angle: figure.angle, tip: figure.tip }
  }
}
