// 144 quarter notes at 96 bpm. Each entry is both an audible accent and a playable cue.
export const length = 144
export const parts = ['Trombone Solo', 'Drum Gallery', 'Starlight Harp', 'Grand Finale']
export const partAt = (b) => (b < 32 ? 0 : b < 64 ? 1 : b < 96 ? 2 : 3)
export const chart = []
function add(part, rows) {
  for (const [beat, lane, duration = 0] of rows) chart.push({ part, beat, lane, duration })
}
// Left = resonant low drum, right = snare, centre = suspended cymbal.
add(1, [
  [35, 0],
  [37, 1],
  [39, 0],
  [40, 0],
  [42, 1],
  [43, 1],
  [44, 2],
  [46, 0],
  [47, 1],
  [48, 0],
  [49.5, 1],
  [51, 0],
  [52, 2],
  [54, 1],
  [55, 1],
  [56, 0],
  [57.5, 1],
  [59, 0],
  [60, 0],
  [61, 1],
  [62, 2],
])
// Direction is encoded by the pitch contour of the pickup notes.
add(2, [
  [67, 0],
  [69, 1],
  [71, 0],
  [73, 1],
  [75, 1],
  [77, 0],
  [79, 1],
  [81, 0],
  [82.5, 1],
  [84, 0],
  [86, 0],
  [87.5, 1],
  [89, 0],
  [91, 1],
  [93, 0],
])
// The solo section enters on the attack, the player sustains the light through the phrase.
// Lane 3 is an open orchestration. Lane 4 is the final tutti.
add(3, [
  [99, 0, 2],
  [102, 1, 2],
  [105, 2, 1],
  [107, 0, 2],
  [110, 3, 3],
  [114, 1, 1],
  [116, 2, 1],
  [118, 0, 2],
  [121, 1, 1],
  [123, 0, 1],
  [125, 3, 2],
  [128, 2, 1],
  [130, 1, 1],
  [132, 0, 1],
  [134, 2, 1],
  [136, 3, 2],
  [140, 4, 2.8],
])
export const total = 29 + chart.length
export const passMark = Math.ceil(total * 0.63)
export const instruments = ['Strings', 'Brass', 'Drums']
export const drums = ['Bass', 'Snare', 'Crash']
export const centres = [
  [0.235, 0.62],
  [0.765, 0.62],
  [0.5, 0.36],
]
export function project(lane, part) {
  const [x, y] = centres[lane]
  // Keep the triangle within thumb reach on wide screens as well.
  const stretch = Math.min(1, (0.62 * innerHeight) / innerWidth)
  return [0.5 + (x - 0.5) * stretch, part === 1 ? y + 0.023 : y]
}
export function nearest(x, y, part) {
  let best = Infinity,
    id = -1
  for (let lane = 0; lane < 3; lane++) {
    const [cx, cy] = project(lane, part)
    const d = Math.hypot(((x - cx) * innerWidth) / innerHeight, y - cy)
    if (d < best) {
      best = d
      id = lane
    }
  }
  return id
}
export function harpWidth() {
  return Math.min(innerWidth * 0.67, innerHeight * 0.375)
}
export function actionName(n) {
  return n.part === 1
    ? drums[n.lane]
    : n.part === 2
      ? n.lane
        ? 'Strum left'
        : 'Strum right'
      : n.lane === 3
        ? 'Pick a lead'
        : n.lane === 4
          ? 'Full orchestra'
          : instruments[n.lane]
}
