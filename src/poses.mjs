// Poses for figures on two legs, seen from the side and looking right.
// Units are pixels, y grows downward and (0, 0) is the ground below the figure.
// near and far are the hands measured from the shoulder. Angles are radians, negative turns a weapon upward.
const { PI, sin, cos } = Math
const stand = {
  hip: [0, -16], lean: 0.08, head: 0, nearFoot: [-5, 0], farFoot: [5, 0], near: [6, 7], far: [8, 5],
  weapon: -0.75, turn: 0, shift: [0, 0], pivot: [0, 0], wind: 0, hold: 'near', blink: false, fx: null, pull: null, ms: 100
}
const frames = (ms, list) => list.map(p => ({ ...stand, ms, ...p }))
const loop = (n, ms, make) => Array.from({ length: n }, (_, i) => ({ ...stand, ms, ...make(i / n, i) }))

const foot = (phase, stride, lift) => {
  const p = (phase + 1) % 1
  if (p < 0.45) return [stride - (p / 0.45) * stride * 2, 0]
  const t = (p - 0.45) / 0.55
  return [-stride * cos(t * PI), -lift * sin(t * PI)]
}

export const poses = {
  idle: loop(6, 140, (t, i) => {
    const down = [0, 0, 1, 1, 1, 0][i]
    return { hip: [0, -16 + down], far: [10, 9], near: [6, 7 - (i > 2 ? 1 : 0)], weapon: -0.75 + 0.05 * sin(t * 2 * PI), wind: 0.15 * sin(t * 2 * PI), blink: i === 4 }
  }),
  run: loop(8, 75, t => ({
    hip: [1, -16.5 + 1.5 * cos(t * 4 * PI)], lean: 0.32, head: -0.12,
    nearFoot: foot(t, 10, 7), farFoot: foot(t + 0.5, 10, 7),
    near: [-7 * cos(t * 2 * PI) + 1, 7], far: [8 * cos(t * 2 * PI) + 2, 6], weapon: 2.6 - 0.25 * cos(t * 2 * PI), wind: 1
  })),
  jump: frames(90, [
    { hip: [0, -11], lean: 0.35, near: [-4, 8], far: [2, 9], weapon: 2.6 },
    { hip: [1, -19], lean: 0.12, nearFoot: [-6, -1], farFoot: [3, -5], near: [4, 5], far: [7, -6], weapon: -0.3, wind: -0.6 },
    { hip: [1, -19], lean: 0.15, nearFoot: [-5, -7], farFoot: [6, -8], near: [6, 4], far: [8, -3], weapon: -0.5, wind: 0.1 },
    { hip: [0, -19], lean: 0.05, nearFoot: [-5, -4], farFoot: [5, -2], near: [5, -4], far: [6, -6], weapon: -1, wind: 1.6 }
  ]),
  slash: frames(70, [
    { hip: [-1, -15], lean: -0.05, near: [-5, 1], far: [9, 4], weapon: -2.3, ms: 90 },
    { hip: [-3, -14], lean: -0.22, near: [-7, -6], far: [10, 3], weapon: -2.9, nearFoot: [-8, 0], ms: 130 },
    { hip: [1, -15], lean: 0.1, near: [2, -11], far: [5, 6], weapon: -1.35, nearFoot: [-8, 0], farFoot: [8, -2], wind: 0.8, fx: { type: 'arc', from: -2.7, to: -0.9, fade: 0 }, ms: 40 },
    { hip: [5, -13], lean: 0.38, head: -0.15, near: [12, 1], far: [-4, 7], weapon: 0.12, nearFoot: [-8, 0], farFoot: [11, 0], wind: 1.2, fx: { type: 'arc', from: -1.9, to: 0.4, fade: 0 }, ms: 60 },
    { hip: [5, -13], lean: 0.42, head: -0.15, near: [8, 9], far: [-6, 6], weapon: 0.85, nearFoot: [-8, 0], farFoot: [11, 0], wind: 0.7, fx: { type: 'arc', from: -0.7, to: 1.0, fade: 1 }, ms: 90 },
    { hip: [4, -13], lean: 0.32, near: [7, 9], far: [-3, 7], weapon: 0.7, nearFoot: [-7, 0], farFoot: [10, 0], wind: 0.2, ms: 110 },
    { hip: [1, -15], lean: 0.15, near: [7, 8], far: [5, 6], weapon: -0.2, farFoot: [7, 0], ms: 80 }
  ]),
  shoot: frames(80, [
    { hold: 'far', lean: 0.02, near: [7, 4], far: [11, 3], weapon: 0, pull: 0 },
    { hold: 'far', hip: [0, -15], lean: -0.02, near: [9, 0], far: [13, 0], weapon: 0, pull: 0, nearFoot: [-7, 0], farFoot: [6, 0] },
    { hold: 'far', hip: [-1, -15], lean: -0.05, near: [3, -1], far: [14, 0], weapon: 0, pull: 1, nearFoot: [-7, 0], farFoot: [6, 0] },
    { hold: 'far', hip: [-1, -15], lean: -0.08, near: [-1, -1], far: [14, 0], weapon: 0, pull: 1, nearFoot: [-7, 0], farFoot: [6, 0], ms: 200 },
    { hold: 'far', hip: [-1, -15], lean: -0.12, near: [-6, -2], far: [14, 0], weapon: 0, pull: 0, nearFoot: [-7, 0], farFoot: [6, 0], wind: -0.6, fx: { type: 'puff' }, ms: 60 },
    { hold: 'far', hip: [0, -15], lean: -0.04, near: [-5, 4], far: [13, 1], weapon: 0.1, pull: 0, nearFoot: [-6, 0], ms: 120 }
  ]),
  cast: frames(90, [
    { hip: [0, -15], near: [7, 5], weapon: -1.4, far: [4, 7] },
    { hip: [-1, -14], lean: -0.05, near: [5, 1], weapon: -1.75, far: [7, 3], fx: { type: 'charge', size: 2 } },
    { hip: [-2, -14], lean: -0.15, head: -0.12, near: [3, -5], weapon: -1.9, far: [9, -2], wind: -0.4, fx: { type: 'charge', size: 4 }, ms: 120 },
    { hip: [-2, -14], lean: -0.18, head: -0.15, near: [2, -6], weapon: -1.95, far: [9, -4], wind: -0.8, fx: { type: 'charge', size: 6 }, ms: 160 },
    { hip: [3, -14], lean: 0.28, near: [11, 0], weapon: -0.55, far: [-4, 6], nearFoot: [-8, 0], farFoot: [8, 0], wind: 1.2, fx: { type: 'burst', size: 9 }, ms: 70 },
    { hip: [3, -14], lean: 0.25, near: [11, 2], weapon: -0.4, far: [-3, 7], nearFoot: [-8, 0], farFoot: [8, 0], wind: 0.6, fx: { type: 'burst', size: 12, fade: 1 }, ms: 110 },
    { hip: [1, -15], near: [8, 5], weapon: -1, far: [4, 7] }
  ]),
  block: frames(80, [
    { hip: [-1, -14], lean: -0.02, near: [8, 2], far: [8, 5], weapon: -1.3, nearFoot: [-7, 0], farFoot: [6, 0] },
    { hip: [-2, -13], lean: 0.12, near: [10, 1], far: [10, 4], weapon: -1.75, nearFoot: [-8, 0], farFoot: [6, 0], fx: { type: 'guard' }, ms: 140 },
    { hip: [-3, -13], lean: 0.02, head: 0.1, near: [9, 1], far: [9, 4], weapon: -1.85, nearFoot: [-9, 0], farFoot: [5, 0], fx: { type: 'guard', hit: 1 }, wind: -0.5, ms: 100 }
  ]),
  roll: loop(8, 55, t => ({
    hip: [-2, -7], lean: 0.95, head: 0.75, nearFoot: [3, -2], farFoot: [5, -3], near: [4, 7], far: [6, 7],
    turn: t * 2 * PI, pivot: [2, -10], hold: null, wind: 0.4, shift: [0, -4 * sin(t * PI)]
  })).map((p, i) => i === 0 ? { ...p, turn: 0.15, hip: [-1, -10], lean: 0.7, nearFoot: [-6, 0], farFoot: [4, 0], head: 0.3 }
    : i === 7 ? { ...p, turn: 0, hip: [-1, -11], lean: 0.45, nearFoot: [-6, 0], farFoot: [5, 0], head: 0 } : p),
  hurt: frames(80, [
    { hip: [-2, -15], lean: -0.35, head: -0.3, near: [-2, 7], far: [8, -2], weapon: 0.6, farFoot: [7, -2], wind: -1, eyes: 'shut', fx: { type: 'hit' }, ms: 70 },
    { hip: [-4, -14], lean: -0.42, head: -0.35, near: [-4, 7], far: [9, -4], weapon: 0.9, nearFoot: [-8, 0], farFoot: [6, -3], wind: -1.2, eyes: 'shut', fx: { type: 'hit', fade: 1 }, ms: 110 },
    { hip: [-3, -14], lean: -0.1, head: 0.05, near: [2, 8], far: [6, 5], weapon: 0.3, nearFoot: [-7, 0], eyes: 'shut' },
    { hip: [-1, -15], lean: 0.05, near: [5, 7], weapon: -0.4 }
  ]),
  die: frames(100, [
    { hip: [-2, -15], lean: -0.35, head: -0.3, near: [-2, 7], far: [8, -2], weapon: 0.6, wind: -1, eyes: 'shut', fx: { type: 'hit' } },
    { hip: [-2, -13], lean: 0.25, head: 0.35, near: [2, 10], far: [3, 7], weapon: 0.9, eyes: 'shut', ms: 140 },
    { hip: [-2, -9], lean: 0.1, head: 0.3, near: [2, 10], far: [3, 9], weapon: 0.5, nearFoot: [-10, 0], farFoot: [4, 0], eyes: 'shut', ms: 160 },
    { hip: [0, -11], lean: -0.1, head: -0.1, near: [-1, 10], far: [7, 3], weapon: 0.7, turn: -0.55, shift: [5, -2], eyes: 'shut', wind: -0.8, ms: 80 },
    { hip: [0, -14], lean: 0, near: [2, 10], far: [6, -5], weapon: 1.2, turn: -1.1, shift: [13, -2], nearFoot: [-2, 0], farFoot: [4, -1], eyes: 'shut', wind: -1, ms: 70 },
    { hip: [0, -16], lean: 0.03, near: [-3, 10], far: [2, -10], weapon: 1.5, turn: -PI / 2, shift: [20, -11.5], nearFoot: [-1, 0], farFoot: [2, -2], eyes: 'shut', ms: 70 },
    { hip: [0, -16], lean: 0.02, near: [-3, 10], far: [-2, -10], weapon: 1.5, turn: -PI / 2, shift: [20, -10.5], nearFoot: [-1, 0], farFoot: [1, 0], eyes: 'shut', ms: 200 },
    { hip: [0, -16], lean: 0.02, near: [-3, 10], far: [-3, -9], weapon: 1.5, turn: -PI / 2, shift: [20, -10.5], nearFoot: [-1, 0], farFoot: [1, 0], eyes: 'shut', ms: 600 }
  ])
}

export const looping = new Set(['idle', 'run'])

// The frames in which an attack reaches its target, or in which a shot leaves the weapon.
export const hits = { slash: [3, 4], shoot: [4, 4], cast: [4, 4] }
