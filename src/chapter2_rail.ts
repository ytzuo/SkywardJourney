import * as T from 'three'
import { box, group, tube, rod, bake, type Parent } from './shapes'
import { finish } from './surfaces'
import { junction, islandZ, railEnd, railY, railPoint, saltLoad, siding, terminal, trackZ, trainDistance, yardY, yardZ } from './chapter2_line'

const iron = 0x293943, rust = 0xb5412f, stone = 0xbab3a1, cream = 0xfff1d1, teal = 0x25716b
const gold = 0xe5a240, wood = 0x795236

export function buildRailway(root: T.Group, arch: T.MeshStandardMaterial, height: (x: number, z: number) => number) {
  // Bake sections independently so the far shore needn't be drawn on a low pass.
  for (let start = -railEnd; start < railEnd; start += 340) {
    const section = group(root)
    for (let d = start; d < Math.min(railEnd, start + 340); d += 5) {
      const x = junction + d
      for (const freight of [false, true]) {
        const z = trackZ(x, freight), next = trackZ(x + 5, freight)
        const gap = trackZ(x + 2.5, true) - trackZ(x + 2.5)
        if (freight && gap === 0) continue
        const len = Math.hypot(5, next - z)
        const span = group(section, x + 2.5, railY, (z + next) / 2)
        span.rotation.y = -Math.atan2(next - z, 5)
        const bridge = height(x + 2.5, (z + next) / 2) < yardY - 0.1
        if (!freight || gap > 1.5) {
          box(span, bridge ? iron : 0x847c70, 0, -0.68 - (freight ? 0.025 : 0), 0, len + 0.12, 0.92, 5.2)
          for (const s of [-1, 1]) {
            box(span, wood, s * len / 4, -0.23, 0, 0.56, 0.22, 4.4)
            if (bridge) box(span, rust, 0, -1.15, s * 2.25, len + 0.12, 1.65, 0.38)
          }
        }
        for (const s of [-1, 1])
          box(span, 0xd6d7d1, 0, -0.05 + (freight ? 0.012 : 0), s * 1.55, len + 0.08, 0.2, 0.27)
        if (!bridge) continue
        if (d % 20 === 0 && (!freight || gap > 1.5)) {
          const pier = group(section, x, 0, z)
          pier.rotation.y = span.rotation.y
          box(pier, stone, 0, -1.35, 0, 2.6, 10.6, 4.8)
          box(pier, cream, 0, 3.7, 0, 3.5, 0.8, 5.5)
          box(pier, iron, 0, 0.35, 0, 3, 0.68, 5.2)
        }
        // Two through-truss spans bracket the island station. No overhead
        // members, so the chimney clears the structure on both tracks.
        if (!freight && Math.abs(d + 2.5) > 180 && Math.abs(d + 2.5) < 300) {
          for (const s of [-3, 3]) {
            box(span, rust, 0, 6.8, s, len + 0.18, 0.48, 0.48)
            box(span, rust, -len / 2, 3.1, s, 0.36, 7.3, 0.36)
            box(span, rust, 0, 3.1, s, Math.hypot(len, 7.2), 0.33, 0.33).rotation.z =
              (d % 10 ? -1 : 1) * Math.atan2(7.2, len)
          }
        }
      }
    }
    bake(section, arch).castShadow = true
  }
  const yards = group(root)
  for (const sign of [-1, 1]) {
    const cx = junction + sign * terminal
    for (const z of [yardZ, yardZ + siding]) {
      const end = junction + sign * (railEnd - 2)
      for (const side of [-1.55, 1.55]) {
        rod(yards, iron, 0.25, [end - sign * 2.5, railY, z + side], [end, railY + 1.6, z + side])
        box(yards, cream, end, railY + 1.6, z + side, 0.54, 0.8, 0.82)
      }
      box(yards, rust, end, railY + 1.5, z, 0.46, 1, 4.6)
    }
    // Passenger platform, canopy, shelter and a service lane behind it.
    box(yards, stone, cx, 5.9, yardZ - 10, 92, 2.2, 14)
    box(yards, gold, cx, 7.03, yardZ - 3.7, 90, 0.1, 0.6)
    box(yards, teal, cx, 13, yardZ - 9, 62, 0.7, 12)
    for (let k = -3; k <= 3; k++) {
      tube(yards, iron, cx + 9 * k, 10, yardZ - 11, 0.25, 0.32, 6, 6)
      box(yards, cream, cx + 9 * k, 12.5, yardZ - 9, 0.4, 0.5, 11)
      box(yards, wood, cx + 9 * k, 7.6, yardZ - 10, 4.2, 1.1, 1.2)
    }
    box(yards, stone, cx, 4.96, yardZ - 38, 135, 0.2, 8)
    for (const d of [180, 745]) {
      const x = junction + sign * d
      const z = trackZ(x)
      // Signal masts on the outside of the points.
      box(yards, stone, x, 0, z - 4, 1.6, 12, 1.6)
      tube(yards, iron, x, 9, z - 4, 0.14, 0.21, 7, 6)
      box(yards, iron, x, 12, z - 4, 0.8, 2.2, 1.2)
      finish(box(yards, gold, x, 12.4, z - 4, 0.86, 0.68, 0.7), 'lit')
      const leverX = x + sign * (d === 180 ? -9 : 9)
      box(yards, iron, leverX, railY - 0.54, z + 3, 2.6, 0.8, 3.4)
      box(yards, rust, leverX, railY + 0.3, z + 4, 1.6, 0.9, 0.8)
    }
  }
  box(yards, stone, junction, 5.85, islandZ - 10, 116, 2.2, 14)
  box(yards, gold, junction, 7, islandZ - 3.8, 116, 0.14, 0.65)
  // Tank, water column, platform lamps and the landing for lake ferries.
  const stop = group(yards, junction, yardY, islandZ)
  for (const x of [-52, -36, -23, 23, 36, 52]) {
    tube(stop, iron, x, 5, -7, 0.14, 0.24, 6, 6)
    finish(box(stop, 0xffcf61, x, 8.2, -7, 1.1, 1.6, 1.1), 'lit')
    tube(stop, teal, x, 9.3, -7, 0.18, 1, 0.8, 6)
    box(stop, wood, x, 2.7, -12, 5, 1.2, 1.6)
  }
  for (const x of [34, 42]) for (const z of [-21, -29])
    box(stop, iron, x, 5, z, 1, 11, 1)
  tube(stop, wood, 38, 14, -25, 6.3, 6.3, 8.2, 12)
  for (const y of [10.5, 14, 17.5]) tube(stop, iron, 38, y, -25, 6.45, 6.45, 0.5, 12)
  tube(stop, teal, 38, 20, -25, 0.4, 7.5, 4, 12)
  tube(stop, iron, 27, 5, -4, 0.34, 0.48, 10, 7)
  rod(stop, iron, 0.31, [27, 10, -4], [32, 10, -4])
  box(stop, stone, -28, 0, -26, 6.2, 0.4, 21)
  for (let i = 0; i < 10; i++) {
    box(stop, cream, -28, -0.2 - i * 0.28, -36 - i, 6.2, 0.7, 1.1)
    if (i < 7) box(stop, cream, -28, 1.8 - i * 0.3, -17.5 - i, 6.2, 0.6, 1.1)
  }
  box(stop, wood, -28, -3, -64, 6.4, 0.9, 38)
  box(stop, wood, -28, -3, -83, 30, 0.9, 5.4)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) tube(stop, wood, -28 + s * 2.8, -5, -47 - i * 7, 0.37, 0.46, 8, 6)
    tube(stop, wood, -28 + s * 13, -5, -83, 0.4, 0.5, 8, 6)
  }
  bake(yards, arch).castShadow = true
}

// The cab at the opposite end controls the return leg. Longitudinal offsets
// are measured from the centre of the consist, positive towards the harbour.
export function placeCar(car: Parent, distance: number, freight: boolean) {
  const a = railPoint(distance - 4, freight), b = railPoint(distance + 4, freight)
  car.position.set((a.x + b.x) / 2, railY, (a.z + b.z) / 2)
  car.rotation.y = Math.atan2(a.x - b.x, a.z - b.z)
}

export function saltFreight(root: T.Group) {
  const loads: T.Group[] = []
  const cars = Array.from({ length: 6 }, (_, i) => {
    const car = group(root)
    car.name = 'salt-freight'
    box(car, iron, 0, 1.25, 0, 3.65, 0.85, 11.8)
    for (const z of [-3.9, 3.9]) for (const s of [-1.55, 1.55])
      tube(car, iron, s, 0.75, z, 0.72, 0.72, 0.42, 10).rotation.z = Math.PI / 2
    box(car, iron, 0, 1.15, 0, 0.5, 0.44, 13.2)
    if (i === 0 || i === 5) {
      box(car, teal, 0, 2.8, 0, 3.5, 2.6, 11)
      box(car, gold, 0, 3, 0, 3.6, 0.46, 11.1)
      box(car, cream, 0, 4.6, 0, 3.9, 2.4, 4.5)
      box(car, iron, 0, 4.9, 0, 4, 1.2, 4.6)
      box(car, teal, 0, 6, 0, 4.25, 0.48, 5)
      tube(car, iron, 0, 4.6, 3.6, 0.44, 0.5, 2, 8)
    } else {
      box(car, wood, 0, 1.85, 0, 3.9, 0.5, 11.4)
      for (const s of [-1, 1]) {
        box(car, 0x8b4b32, s * 1.83, 2.85, 0, 0.26, 2.5, 11.4)
        box(car, 0x8b4b32, 0, 2.85, s * 5.55, 3.9, 2.5, 0.3)
        for (let k = -2; k <= 2; k++) box(car, wood, s * 1.97, 2.9, k * 2.6, 0.15, 2.65, 0.24)
      }
    }
    bake(car).castShadow = true
    if (i > 0 && i < 5) {
      const load = group(car, 0, 2.04, 0)
      box(load, 0xfffaf2, 0, 1.1, 0, 3.35, 2.2, 10.8)
      for (const z of [-2.6, 2.6]) tube(load, cream, 0, 2.7, z, 0.5, 1.8, 1.1, 6).scale.z = 1.4
      bake(load)
      loads.push(load)
    }
    return car
  })
  return (t: number) => {
    loads.forEach((load, i) => { load.scale.y = Math.max(0.01, saltLoad(t, i + 1)) })
    const distance = trainDistance(t, true)
    cars.forEach((car, i) => placeCar(car, distance + (i - 2.5) * 13, true))
  }
}
