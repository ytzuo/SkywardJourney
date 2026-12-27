import { MathUtils } from 'three'

const { sin, cos, hypot, abs, max } = Math
const { smoothstep, lerp } = MathUtils

export const sandCircuit = { x: -310, z: -1660, rx: 215, rz: 140 }
export const duneGate = { z: -1420, floor: 33 }

// A lower bound on distance to the elliptical track, including its tight turns.
export function trackDistance(x: number, z: number) {
  const c = sandCircuit
  return abs(hypot((x - c.x) / c.rx, (z - c.z) / c.rz) - 1) * c.rz
}

// Keep the wings inside the narrower, bevelled inner arch and above the pennants.
export function insideDuneGate(x: number, y: number) {
  const wing = abs(x) + 5.6
  return wing < 33 && y > duneGate.floor + 8 && y < duneGate.floor + 40 * Math.sqrt(1 - (wing / 33) ** 2)
}

export function villageDistance(x: number, z: number) {
  return max(abs(x - 250) - 58, abs(z + 1965) - 56)
}

export function duneHeight(x: number, z: number) {
  // Asymmetric ridges with a long windward ramp and a steeper slip face.
  const phase = x * .014 + z * .022 + 2.1 * sin(.005 * x + .004 * z) + .45 * cos(.017 * x)
  const crest = .5 + .5 * cos(phase + .55 * cos(phase))
  const swell = .5 + .5 * sin(.019 * z - .011 * x + sin(.006 * x))
  let h = 23 + (25 + 17 * swell) * crest + 14 * swell + 23 * smoothstep(-z, 1150, 2250)
  for (const [cx, cz, width, rise] of buttresses) {
    const d = hypot(x - cx, z - cz) / width
    h += rise * (1 - smoothstep(d, .25, 1.6))
  }
  // Grade the whole runner footprint, retaining a rolling profile along the circuit.
  const bed = 45 + 9 * sin(.013 * x + .008 * z) + 5 * cos(.019 * z - .004 * x)
  // A continuous low pass keeps the arch visible from the northern departure.
  const wadi = max(abs(x) - 30, abs(z + 1320) - 290)
  h = lerp(duneGate.floor + 9 * smoothstep(z, -1300, -1000), h, smoothstep(wadi, 0, 100))

  const dx = x - 60, dz = z + 1940
  const shore = hypot(dx, dz * 1.13) + 6 * sin(.043 * dz) + 4 * cos(.06 * dx)
  const bank = lerp(-6, 4, smoothstep(shore, 61, 94))
  h = lerp(bank, h, smoothstep(shore, 103, 201))
  h = lerp(5, h, smoothstep(hypot(x - 150, z + 1965), 49, 74))
  h = lerp(5 + .105 * (x - 192), h, smoothstep(villageDistance(x, z), 0, 65))
  return lerp(bed, h, smoothstep(trackDistance(x, z), 20, 84))
}

const buttresses = [
  [-165, -1420, 92, 60], [165, -1420, 92, 62],
  [-480, -1860, 118, 72], [460, -2040, 112, 68],
]
