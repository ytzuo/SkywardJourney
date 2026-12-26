import { bogies } from './chapter2_train'
import * as T from 'three'
import { box, group, tube, rod, oval, bake, type Parent } from './shapes'
import { finish } from './surfaces'
import { junction, islandZ, railEnd, railY, railPoint, saltLoad, siding, terminal, trackZ, trainDistance, yardY, yardZ } from './chapter2_line'

const steel = 0x8a9391, iron = 0x293943, rust = 0xb5412f, stone = 0xcbb89b, cream = 0xf7e4c0, teal = 0x258b91
const cobalt = 0x1b5c88, sandWarm = 0xe9c792, gold = 0xe8ad42, wood = 0x6f4326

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
    const bakedSec = bake(section, arch)
    bakedSec.castShadow = bakedSec.receiveShadow = true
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
    // Middle Eastern Hejaz-style domed passenger platform, arched colonnade & turquoise-gold pavilion
    finish(box(yards, stone, cx, 5.9, yardZ - 10, 92, 2.2, 14), 'stone')
    box(yards, gold, cx, 7.03, yardZ - 3.7, 90, 0.1, 0.6)
    // Sandstone station hall behind platform with crenellated parapet, cobalt iwan & 3 glazed turquoise domes!
    finish(box(yards, cream, cx, 10.6, yardZ - 14.5, 44, 7.4, 6.2), 'plaster')
    finish(box(yards, sandWarm, cx, 14.55, yardZ - 14.5, 45.2, 0.55, 6.8), 'stone')
    for (let m = -8; m <= 8; m++) {
      box(yards, sandWarm, cx + m * 2.6, 15.1, yardZ - 11.4, 1.3, 0.85, 0.55)
    }
    // Central cobalt Pishtaq entrance portal + 3 glazed Persian domes
    finish(box(yards, cobalt, cx, 11.4, yardZ - 11.2, 9.4, 8.8, 0.45), 'stone')
    box(yards, iron, cx, 9.6, yardZ - 11.0, 5.0, 5.2, 0.35)
    oval(yards, iron, cx, 12.1, yardZ - 11.0, 2.5, 1.8, 0.32, 10)
    finish(box(yards, 0xffd268, cx, 9.4, yardZ - 10.85, 3.6, 4.0, 0.18), 'lit')
    for (const [dx, rad, h] of [
      [0, 4.4, 4.0],
      [-14.5, 2.8, 2.6],
      [14.5, 2.8, 2.6],
    ]) {
      finish(tube(yards, cobalt, cx + dx, 15.6, yardZ - 14.5, rad * 0.92, rad * 0.96, 1.6, 10), 'stone')
      oval(yards, dx === 0 ? teal : cobalt, cx + dx, 16.6 + h * 0.45, yardZ - 14.5, rad, h, rad, 14)
      oval(yards, gold, cx + dx, 16.8 + h * 1.45, yardZ - 14.5, 0.38, 0.95, 0.38, 6)
    }
    // Glowing arched waiting-hall windows along the platform facade
    for (const wx of [-17, -11, 11, 17]) {
      box(yards, cobalt, cx + wx, 10.6, yardZ - 11.3, 2.5, 3.1, 0.24)
      finish(box(yards, 0xffd268, cx + wx, 10.4, yardZ - 11.18, 1.8, 2.3, 0.14), 'lit')
    }
    // Turqoise & gold platform awning canopy + arches
    box(yards, teal, cx, 13.0, yardZ - 8.2, 64, 0.65, 8.8)
    box(yards, gold, cx, 13.42, yardZ - 3.9, 64.4, 0.24, 0.45)
    for (let k = -3; k <= 3; k++) {
      tube(yards, sandWarm, cx + 9 * k, 10.0, yardZ - 5.2, 0.28, 0.34, 6.0, 8)
      box(yards, cream, cx + 9 * k, 12.5, yardZ - 8.0, 0.4, 0.48, 8.2)
      box(yards, wood, cx + 9 * k, 7.6, yardZ - 8.8, 4.2, 1.1, 1.2)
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
    finish(box(stop, stone, x, 5, z, 1.35, 11, 1.35), 'stone')
  tube(stop, wood, 38, 14, -25, 6.3, 6.3, 8.2, 12)
  for (const y of [10.5, 14, 17.5]) tube(stop, gold, 38, y, -25, 6.45, 6.45, 0.5, 12)
  oval(stop, teal, 38, 19.6, -25, 6.7, 4.4, 6.7, 14)
  oval(stop, gold, 38, 24.4, -25, 0.52, 1.2, 0.52, 8)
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
  const bakedYards = bake(yards, arch)
  bakedYards.castShadow = bakedYards.receiveShadow = true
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
    box(car, iron, 0, 1.43, 0, 3.14, 0.54, 11.8)
    bogies(car, 3.9)
    box(car, iron, 0, 1.15, 0, 0.5, 0.44, 13.2)
    if (i === 0 || i === 5) {
      const cab = group(car)
      if (i === 0) cab.rotation.y = Math.PI
      box(cab, teal, 0, 1.91, 0, 4.04, 0.53, 11.79)
      box(cab, teal, 0, 3.05, 0, 2.87, 2.1, 10.41)
      box(cab, gold, 0, 2.59, 0, 2.94, 0.32, 10.52)
      box(cab, cream, 0, 4.26, 0, 3.82, 3.47, 4.23)
      box(cab, iron, 0, 4.87, 0, 3.96, 1.41, 4.36)
      box(cab, teal, 0, 6, 0, 4.25, 0.43, 4.89)
      box(cab, iron, 0, 6.25, 0, 2.05, 0.19, 2.55)
      tube(cab, iron, 0, 4.74, 3.13, 0.38, 0.48, 1.62, 8)
      tube(cab, steel, 0, 5.56, 3.13, 0.49, 0.49, 0.17, 8)
      for (const s of [-1, 1]) {
        box(cab, teal, s*1.92, 3.14, 0, 0.12, 1.95, 4.24)
        box(cab, gold, s*1.99, 2.59, 0, 0.09, 0.32, 4.29)
        for (let j=-1; j<=1; j++) {
          box(cab, 0x52838a, s*2, 4.86, j*1.35, 0.08, 1.12, 1.16)
          box(cab, cream, s*2.05, 5.31, j*1.35, 0.06, 0.13, 1.16)
        }
        for (const end of [-1, 1]) {
          box(cab, 0x52838a, s*0.89, 4.87, end*2.21, 1.53, 1.06, 0.09)
          box(cab, iron, s*1.46, 3.41, end*3.67, 0.12, 1.08, 2.43)
          for (let j=0; j<4; j++) box(cab, teal, s*1.54, 3.02+j*0.25, end*3.67, 0.12, 0.12, 2.27)
          for (const z of [2.34, 3.84, 5.47]) box(cab, gold, s*1.87, 2.77, z*end, 0.09, 1.29, 0.09)
          box(cab, gold, s*1.87, 3.39, 3.88*end, 0.11, 0.11, 3.27)
          box(cab, iron, s*0.96, 3.48, end*5.23, 0.79, 0.71, 0.28)
          oval(cab, end < 0 ? 0xffed9c : rust, s*0.96, 3.48, end*5.4, 0.27, 0.27, 0.12, 8)
          box(cab, steel, s*1.77, 1.27, end*5.48, 0.57, 0.16, 0.94)
        }
      }
      box(cab, iron, 0, 4.13, -3.7, 1.88, 0.14, 2.13)
      for (let j=-2; j<=2; j++) box(cab, steel, 0, 4.22, -3.7+j*0.36, 1.81, 0.08, 0.12)
    } else {
      box(car, wood, 0, 1.85, 0, 3.9, 0.5, 11.4)
      for (const s of [-1, 1]) {
        box(car, 0x8b4b32, s*1.83, 2.85, 0, 0.26, 2.5, 11.4)
        box(car, 0x8b4b32, 0, 2.85, s*5.55, 3.9, 2.5, 0.3)
        box(car, 0xc57a44, s*1.84, 4.12, 0, 0.46, 0.17, 11.53)
        box(car, 0xc57a44, 0, 4.12, s*5.56, 3.65, 0.17, 0.4)
        for (let k=-2; k<=2; k++) {
          box(car, wood, s*1.97, 2.9, k*2.68, 0.18, 2.65, 0.22)
          box(car, steel, s*2.08, 2, k*2.68, 0.1, 0.29, 0.38)
        }
        for (const end of [-1,1]) {
          rod(car, wood, 0.11, [s*2,1.85,end*2.68], [s*2,4.08,end*5.29])
          box(car, iron, s*1.97, 2.85, end*1.34, 0.12, 0.64, 1.18)
          box(car, cream, s*2.04, 2.85, end*1.34, 0.05, 0.16, 0.83)
        }
        box(car, steel, s*0.56, 2.81, 5.83, 0.1, 2.83, 0.1)
      }
      for (let k=0; k<5; k++) box(car, steel, 0, 1.8+k*0.52, 5.83, 1.15, 0.1, 0.1)
    }
    const bakedCar = bake(car)
    bakedCar.castShadow = bakedCar.receiveShadow = true
    if (i > 0 && i < 5) {
      const load = group(car, 0, 2.04, 0)
      box(load, 0xfffaf2, 0, 1.1, 0, 3.35, 2.2, 10.8)
      for (const z of [-2.6, 2.6]) tube(load, cream, 0, 2.7, z, 0.5, 1.8, 1.1, 6).scale.z = 1.4
      const bakedLoad = bake(load)
      bakedLoad.castShadow = bakedLoad.receiveShadow = true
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
