export const beat = 60 / 173
export const duration = 260 * beat
export const solo = [42, 44.5, 47, 50, 52.5, 55]
export const ports = [60, 64, 68, 72, 76, 80, 84]
export const rings = [95, 102, 109, 116, 122.5, 129.5, 136.5, 144.5]
export const locks = [158, 166, 174, 182]
export const melody = [
  187.5, 190, 193, 195.5, 198, 202, 205.5, 209, 211.5, 215, 218, 221, 225, 227.5, 230, 233, 236.5, 239,
]
export const answers = [...solo, ...melody].map((q) => q * beat)
export const phaseAt = (q) => {
  if (q < 24) return 'intro'
  if (q < 31) return 'evade'
  if (q < 41.15) return 'hold'
  if (q < 56) return 'echo'
  if (q < 88) return 'hull'
  if (q < 150) return 'rings'
  if (q < 184) return 'doors'
  if (q < 240) return 'core'
  if (q < 249.3) return 'finish'
  return 'escape'
}
function group(type, beats, window) {
  return beats.map((q, index) => ({ type, q, index, at: q * beat, window }))
}
export const chart = [
  ...group('intro', [4, 8, 12, 16, 20], 0.34),
  ...group('hold', [40], 0.39),
  ...group('echo', solo, 0.26),
  ...group('hull', ports, 0.31),
  ...group('rings', rings, 0.08),
  ...group('doors', locks, 0.39),
  ...group('core', melody, 0.25),
  ...group('finish', [248], 0.4),
]
// The interlude has two free choices. Later the red field blocks one side.
const safeSide = [0, 0, -1, 1, 1, -1, 1, -1]
export function gateSide(index, turrets) {
  if ((index === 4 && turrets >= 3) || (index === 6 && turrets >= 5)) return 0
  return safeSide[index]
}
export const isHold = (type) => ['hold', 'doors', 'finish'].includes(type)
export const coreGoal = 10
