import { MathUtils } from 'three'

const { smoothstep, lerp } = MathUtils
export const junction = 205
export const terminal = 960 // Distance in x from the island to either platform centre.
export const railEnd = 1010
export const railY = 5.8
export const yardY = 4.9
export const yardZ = -110
export const islandZ = 150
export const siding = 22
export const loopGap = 16

// Both shores have a straight approach and a distinct freight lead. The single
// line skirts the windmill on two broad reverse curves, tangent at both ends.
export function trackZ(x: number, freight = false) {
  const d = Math.abs(x - junction)
  const z = lerp(islandZ, yardZ, smoothstep(d, 215, 715))
  if (!freight) return z
  return z + loopGap * (1 - smoothstep(d, 80, 180)) + siding * smoothstep(d, 745, 865)
}

export const railDistance = (x: number, z: number) =>
  Math.hypot(Math.max(0, Math.abs(x - junction) - railEnd), Math.min(
    Math.abs(z - trackZ(x)), Math.abs(z - trackZ(x, true)),
  ))

// Measure half the symmetric route once. Each vehicle uses its own distance
// along the rails, including through the turnouts, instead of a rigid consist.
function measure(freight: boolean) {
  const lengths = [0]
  for (let d = 1; d <= railEnd; d++) {
    const x = junction + d
    lengths.push(lengths[d - 1] + Math.hypot(1, trackZ(x, freight) - trackZ(x - 1, freight)))
  }
  return lengths
}
const passenger = measure(false)
const goods = measure(true)

export function railPoint(distance: number, freight: boolean) {
  const lengths = freight ? goods : passenger
  const s = Math.min(Math.abs(distance), lengths[railEnd])
  let a = 0, b = railEnd
  while (b - a > 1) {
    const mid = (a + b) >> 1
    if (lengths[mid] < s) a = mid
    else b = mid
  }
  const x = junction + Math.sign(distance) * (a + (s - lengths[a]) / (lengths[b] - lengths[a]))
  return { x, z: trackZ(x, freight) }
}

// A common timetable keeps the single-track blocks exclusive. The freight
// waits on the south loop while the passenger stops at the clock platform.
export const timetable = 224
const servicePhase = (t: number) => ((t + 42) % timetable + timetable) % timetable

// Fill and discharge hoppers in sequence, only during the 12s terminal dwell.
export function saltLoad(t: number, wagon: number) {
  // Put the wrap halfway across the lake, away from both operations.
  const phase = servicePhase(t - 56) + 56
  const delay = (wagon - 1) * 2
  return smoothstep(phase, 107 + delay, 111 + delay) - smoothstep(phase, 219 + delay, 223 + delay)
}

export function trainDistance(t: number, freight: boolean) {
  const phase = servicePhase(t)
  const u = Math.min(phase, timetable - phase)
  const travel = freight ? 42 : 46
  const ramp = 8
  function run(elapsed: number) {
    const s = MathUtils.clamp(elapsed, 0, travel)
    const ease = (v: number) => v * v / (2 * ramp)
    const total = travel - ramp
    if (s < ramp) return ease(s) / total
    if (s > travel - ramp) return 1 - ease(travel - s) / total
    return (s - ramp / 2) / total
  }
  const progress = run(u - 6) + run(u - (106 - travel)) - 1
  return progress * (freight ? -goods[terminal] : passenger[terminal])
}

export function linePath(freight: boolean) {
  const pts = []
  for (let x = junction - railEnd; x <= junction + railEnd; x += 10)
    pts.push(x + ',' + trackZ(x, freight).toFixed(1))
  return 'M' + pts.join('L')
}
