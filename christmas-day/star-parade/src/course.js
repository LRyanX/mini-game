import { Vector3 } from 'three'

export const up = new Vector3(0, 1, 0)
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n))

// The angles describe points on a globe, in radians east and north from its front equator.
export function normal(east, north) {
  return new Vector3(Math.sin(east) * Math.cos(north), Math.sin(north), Math.cos(east) * Math.cos(north))
}

export function site(east, north, h = 0) {
  return { n: normal(east, north), h }
}

export function position(world, site) {
  return world.center.clone().addScaledVector(site.n, world.r + site.h)
}

export function upper(n) {
  return up.clone().addScaledVector(n, -up.dot(n)).normalize()
}

export const worlds = [
  {
    id: 0, name: 'Snow Village', center: new Vector3(0, 0, 0), r: 11.7, tint: 0xb8e8ff,
    spawn: site(-.26, .32), tree: site(-.90, .79),
    star: site(.00, .72, 1.20), gate: site(1.24, .57), landing: site(1.27, .70),
  },
  {
    id: 1, name: 'Gingerbread World', center: new Vector3(40, 55, -13), r: 10.4, tint: 0xffd4b2,
    spawn: site(-.52, .19), star: site(.52, .64, 5.2), gate: site(.84, .95),
    pads: [site(-.18, .53), site(.83, .29)], ramps: [site(-.61, .75), site(.35, .25)],
  },
  {
    id: 2, name: 'Jingle Bell World', center: new Vector3(5, 44, -11), r: 11.4, tint: 0xb6f9ec,
    spawn: site(-.45, .56), gate: site(.28, .92), pads: [site(-.17, .85), site(.73, .49)],
  },
]

export function bellStar(time) {
  return site(.42 + Math.sin(time * .76) * .57, .65 + Math.cos(time * .76) * .16, 3.6)
}

export function bellThreat(time, index) {
  const phase = time * (index ? -.79 : 1.07) + index * 2.6
  return site(.34 + Math.sin(phase) * .82, .52 + index * .24 + Math.cos(phase) * .14, .66 + .22 * Math.sin(phase * 2))
}

export function steering(n, f, x, y) {
  return new Vector3().crossVectors(f, n).multiplyScalar(x).addScaledVector(f, y)
}

export function followTangent(f, n) {
  f.addScaledVector(n, -f.dot(n))
  if (f.lengthSq() < 1e-5) f.copy(upper(n))
  return f.normalize()
}

export function terrainHeight(world, n) {
  const hills = world.id === 1 ? world.ramps : []
  let height = 0
  for (const hill of hills) {
    const distance = Math.acos(clamp(n.dot(hill.n), -1, 1)) * world.r
    if (distance < 2.5) height = Math.max(height, 1.2 * (.5 + .5 * Math.cos(distance / 2.5 * Math.PI)))
  }
  return height
}

export function flightPath(start, mid, end, t) {
  return start.clone().multiplyScalar((1 - t) ** 2).addScaledVector(mid, 2 * (1 - t) * t).addScaledVector(end, t ** 2)
}
