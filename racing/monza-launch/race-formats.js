import { clamp, mix } from './track.js'

export const spaSectors = [995, 2285]

export function spaPaceCar(at, length, target) {
  const count = Math.ceil(length / 5)
  const stride = length / count
  const speed = Array.from({ length: count + 1 }, (_, i) => {
    const curvature = Math.abs(at(i * stride).k)
    return Math.min(69, Math.sqrt(14 / Math.max(.001, curvature)))
  })
  for (let i = count - 1; i >= 0; i--)
    speed[i] = Math.min(speed[i], Math.sqrt(speed[i + 1] ** 2 + 2 * 15 * stride))
  speed[0] = Math.min(speed[0], 23)
  const times = [0]
  for (let i = 1; i <= count; i++) {
    speed[i] = Math.min(speed[i], Math.sqrt(speed[i - 1] ** 2 + 2 * 10 * stride))
    times[i] = times[i - 1] + 2 * stride / (speed[i - 1] + speed[i])
  }
  const scale = target / times[count]
  function timeAt(distance) {
    const step = clamp(distance / stride, 0, count)
    const index = Math.min(Math.floor(step), count - 1)
    return mix(times[index], times[index + 1], step - index) * scale
  }
  function sample(time) {
    const t = clamp(time / scale, 0, times[count])
    let lo = 0, hi = count
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2)
      if (times[mid] <= t) lo = mid
      else hi = mid
    }
    const s = stride * (lo + (t - times[lo]) / (times[hi] - times[lo]))
    const lane = distance => -2.5 * (1 - clamp(distance / 60, 0, 1))
      + clamp(at(distance + 10).k * 138, -2.1, 2.1)
    return {s, x:lane(s), yaw:Math.atan2(lane(s + 3) - lane(s - 3), 6), v:speed[lo] / scale}
  }
  return {timeAt, sample}
}

export const serviceLanes = [
  {from:348, to:425, change:'wet'},
  {from:1130, to:1239, change:'wet'},
  {from:1570, to:1688, change:'slick'},
]
export const serviceSpeed = 27
export const rainDamageLimit = .34
export const driftClipGoal = 2
export const shiftGoal = 3
export function rainAt(s) {
  return .14 + .86 * Math.min(clamp((s - 375) / 190, 0, 1), clamp((1760 - s) / 215, 0, 1))
}

export const driftZones = [
  {from:417, to:558, outside:-1},
  {from:871, to:1072, outside:1},
  {from:1210, to:1387, outside:1},
  {from:1418, to:1568, outside:-1},
  {from:1980, to:2100, outside:-1},
  {from:2213, to:2310, outside:-1},
]
export const clipEdge = 2.05
