import { MathUtils, Vector3, type Camera } from 'three'
import { gorge } from './frontier'

const { smoothstep } = MathUtils
export type Flocks = { gulls: Vector3[]; woodland: Vector3[] }

// Blend across both the valley rim and diagonal borders between outer regions.
export function regions(x: number, z: number) {
  const a = Math.abs(x), b = Math.abs(z)
  const outer = smoothstep(Math.max(a, b), 650, 815)
  const vertical = smoothstep(b - a, -90, 90)
  return {
    valley: 1 - outer,
    snow: z < 0 ? outer * vertical : 0,
    islands: z > 0 ? outer * vertical : 0,
    canyon: x > 0 ? outer * (1 - vertical) : 0,
    forest: x < 0 ? outer * (1 - vertical) : 0,
  }
}

export function ambience(pos: Vector3, ground: number, daylight: number, rain: number) {
  const area = regions(pos.x, pos.z)
  const low = 1 - smoothstep(pos.y - Math.max(0, ground), 20, 210)
  const calm = 1 - rain * 0.75
  const natural = (0.34 + low * 0.66) * calm
  return {
    meadow: area.valley * natural * (0.16 + 0.42 * daylight),
    snow: area.snow * (0.75 + 0.2 * rain),
    ocean: area.islands * (0.08 + 0.18 * low),
    river: area.canyon * (0.73 - 0.22 * rain),
    pines: area.forest * (0.42 + 0.54 * low),
    crickets: (area.valley + area.forest) * natural * (1 - daylight) * 0.85,
    birds: daylight * calm,
  }
}

// Web Audio's default listener looks down -Z, as does the Three.js camera.
// Transform each source into camera space, retaining world distances in metres.
export function relativePosition(point: Vector3, camera: Camera, result = new Vector3()) {
  return result.copy(point).applyMatrix4(camera.matrixWorldInverse)
}

export class Emitter {
  private readonly panner: PannerNode
  private readonly local = new Vector3()
  constructor(destination: AudioNode, radius: number) {
    const p = this.panner = destination.context.createPanner()
    p.panningModel = 'HRTF'
    p.distanceModel = 'linear'
    p.refDistance = 24
    p.maxDistance = radius
    p.rolloffFactor = 1
    p.connect(destination)
  }
  attach(node: AudioNode) {
    node.connect(this.panner)
  }
  move(point: Vector3, camera: Camera) {
    const p = this.panner
    const v = relativePosition(point, camera, this.local)
    const now = p.context.currentTime
    p.positionX.setTargetAtTime(v.x, now, 0.04)
    p.positionY.setTargetAtTime(v.y, now, 0.04)
    p.positionZ.setTargetAtTime(v.z, now, 0.04)
  }
}

export function riverPoint(x: number, point: Vector3) {
  const along = Math.max(815, x)
  return point.set(along, 1, gorge(along))
}

export class BirdCalls {
  private next = 0
  private current?: Vector3
  private source?: AudioBufferSourceNode
  private readonly emitter: Emitter
  private readonly gain: GainNode
  constructor(private buffer: AudioBuffer, destination: AudioNode) {
    this.gain = destination.context.createGain()
    this.gain.connect(destination)
    this.emitter = new Emitter(this.gain, 310)
  }

  reset() {
    if (this.source) {
      this.source.onended = null
      this.source.stop()
    }
    this.source = undefined
    this.current = undefined
    this.next = 0
  }

  update(points: Vector3[], camera: Camera, strength: number) {
    const ctx = this.gain.context
    const now = ctx.currentTime
    this.gain.gain.setTargetAtTime(strength, now, 0.2)
    if (this.current) {
      this.emitter.move(this.current, camera)
      return
    }
    if (!points.length || now < this.next || strength < 0.18 || ctx.state !== 'running') return
    const nearest = points.reduce((a, b) =>
      a.distanceToSquared(camera.position) < b.distanceToSquared(camera.position) ? a : b)
    if (nearest.distanceTo(camera.position) > 230) return
    // Keep tracking this flock for the entire call, even if another flies closer.
    this.current = nearest
    this.emitter.move(nearest, camera)
    const call = ctx.createBufferSource()
    call.buffer = this.buffer
    call.playbackRate.value = 0.95 + Math.random() * 0.1
    this.emitter.attach(call)
    this.source = call
    call.onended = () => {
      this.current = undefined
      this.source = undefined
    }
    call.start()
    this.next = now + this.buffer.duration + 6 + Math.random() * 10
  }
}
