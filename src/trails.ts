import * as T from 'three'
import type { Road } from './roads'
import { group, mesh, oval, rod, tube, box, type Parent } from './shapes'
import { finish } from './surfaces'

export type TrailStyle = 'country' | 'desert' | 'moon' | 'basalt'

interface TrailPalette {
  bed: number
  rut: number
  edge: number
  post: number
  accent: number
}

const palettes: Record<TrailStyle, TrailPalette> = {
  country: {
    bed: 0xc8a878,
    rut: 0xa48254,
    edge: 0xb19162,
    post: 0x7a4e32,
    accent: 0xc44430,
  },
  desert: {
    bed: 0xc9925c,
    rut: 0xa16c3c,
    edge: 0xdead76,
    post: 0x7b4c2e,
    accent: 0xd1442c,
  },
  moon: {
    bed: 0xe3b57e,
    rut: 0xd4a26d,
    edge: 0xc38a58,
    post: 0x946038,
    accent: 0x286d69,
  },
  basalt: {
    bed: 0x6c737d,
    rut: 0x9198a1,
    edge: 0x555c65,
    post: 0x4b535c,
    accent: 0xc9422a,
  },
}

export interface TrailOptions {
  width?: number
  step?: number
  style?: TrailStyle
  props?: boolean
  propEvery?: number
  minHeight?: number
}

function pushQuad(
  arr: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  d: [number, number, number],
) {
  arr.push(
    a[0], a[1], a[2],
    b[0], b[1], b[2],
    c[0], c[1], c[2],
    a[0], a[1], a[2],
    c[0], c[1], c[2],
    d[0], d[1], d[2],
  )
}

function emitRibbon(parent: Parent, verts: number[], color: number) {
  if (!verts.length) return
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  mesh(parent, geo, color, 0, 0, 0)
}

/**
 * Builds a seamless, continuous, terrain-hugging 3D dirt / gravel ribbon road along a
 * Catmull-Rom spline with deeply skirted shoulders, twin wheel-rut ribbons, and
 * biome-matched roadside wayfinding markers. Bakes into the parent static mesh (0 extra draw calls).
 */
export function addTerrainTrail(
  parent: Parent,
  height: (x: number, z: number) => number,
  points: [number, number][] | Road,
  opts: TrailOptions = {},
) {
  const road = Array.isArray(points) ? undefined : points
  const width = road?.width ?? opts.width ?? 6.2
  const style = road?.style ?? opts.style ?? 'country'
  const props = opts.props ?? true
  const propEvery = opts.propEvery ?? 8
  const minHeight = opts.minHeight ?? 0.45
  const pal = palettes[style]
  function followTerrain(path: [number, number][]) {
    if (path.length < 2) return []
    const curve = new T.CatmullRomCurve3(path.map(([x, z]) => new T.Vector3(x, 0, z)))
    return curve.getSpacedPoints(Math.max(2, Math.ceil(curve.getLength() / (opts.step ?? 4.5))))
  }
  const samples = Array.isArray(points) ? followTerrain(points) : points.stations

  const hw = width * 0.5
  const rutIn = width * 0.14
  const rutOut = width * 0.30
  const edgeOut = hw + 0.72

  interface Station {
    valid: boolean
    x: number
    z: number
    fx: number
    fz: number
    rx: number
    rz: number
    bedL: [number, number, number]
    bedM: [number, number, number]
    bedR: [number, number, number]
    edgeL: [number, number, number]
    edgeR: [number, number, number]
    skirtL: [number, number, number]
    skirtR: [number, number, number]
    rutLL: [number, number, number]
    rutLR: [number, number, number]
    rutRL: [number, number, number]
    rutRR: [number, number, number]
  }

  const stations: Station[] = []
  const samplePt = (cx: number, cz: number, rx: number, rz: number, off: number, lift: number): [number, number, number] => {
    const wx = cx + rx * off
    const wz = cz + rz * off
    return [wx, height(wx, wz) + lift, wz]
  }

  for (let i = 0; i < samples.length; i++) {
    const p = samples[i]
    const prev = samples[Math.max(0, i - 1)]
    const next = samples[Math.min(samples.length - 1, i + 1)]
    const dx = next.x - prev.x
    const dz = next.z - prev.z
    const d = Math.hypot(dx, dz) || 1
    const fx = dx / d
    const fz = dz / d
    const rx = fz
    const rz = -fx

    // Lift slightly above the terrain mesh (and above the straight chord across 10m terrain grid cells!)
    const bedLift = 0.36
    const rutLift = style === 'moon' ? 0.39 : 0.43
    const edgeLift = 0.18
    const skirtDrop = style === 'moon' ? -0.35 : -1.65

    // Surveyed roads already specify the finished grade. Only their skirts
    // and roadside props need the natural ground height.
    const crossSection = (off: number, lift: number, drop: number): [number, number, number] =>
      road ? [p.x + rx * off, p.y - drop, p.z + rz * off] : samplePt(p.x, p.z, rx, rz, off, lift)
    const bedL = crossSection(-hw, bedLift, 0.06)
    const bedR = crossSection(hw, bedLift, 0.06)
    const edgeL = crossSection(-edgeOut, edgeLift, 0.15)
    const edgeR = crossSection(edgeOut, edgeLift, 0.15)
    const hm = road ? p.y : height(p.x, p.z)
    const valid = !!road || (hm >= minHeight && Math.max(bedL[1], bedR[1]) >= minHeight + bedLift)
    const midY = road ? p.y : Math.max(hm + bedLift, (bedL[1] + bedR[1]) * 0.5) + 0.06
    const bedM: [number, number, number] = [p.x, midY, p.z]

    const interpY = (off: number, extra: number) => {
      const t = Math.abs(off) / hw
      const surface = off < 0 ? midY * (1 - t) + bedL[1] * t : midY * (1 - t) + bedR[1] * t
      return (road ? surface : Math.max(surface, height(p.x + rx * off, p.z + rz * off) + bedLift)) + extra
    }
    const rutPt = (off: number): [number, number, number] => [
      p.x + rx * off,
      interpY(off, rutLift - bedLift),
      p.z + rz * off,
    ]

    const toe = style === 'moon' ? 2.3 : 0.15
    stations.push({
      valid,
      x: p.x,
      z: p.z,
      fx,
      fz,
      rx,
      rz,
      bedL,
      bedM,
      bedR,
      edgeL,
      edgeR,
      skirtL: samplePt(p.x, p.z, rx, rz, -edgeOut - toe, skirtDrop),
      skirtR: samplePt(p.x, p.z, rx, rz, edgeOut + toe, skirtDrop),
      rutLL: rutPt(-rutOut),
      rutLR: rutPt(-rutIn),
      rutRL: rutPt(rutIn),
      rutRR: rutPt(rutOut),
    })
  }

  const bedVerts: number[] = []
  const edgeVerts: number[] = []
  const rutVerts: number[] = []

  function guardPost([x, y, z]: Station['edgeL']) {
    box(parent, pal.post, x, y+0.5, z, 0.26, 1.3, 0.26)
    box(parent, 0xffdd94, x, y+1.2, z, 0.3, 0.24, 0.3)
  }
  let lastPost: Station['edgeL'] | undefined
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i]
    const b = stations[i + 1]
    if (!a.valid || !b.valid) continue

    // Crowned two-strip road surface (left half + right half) for smooth hill conformity
    pushQuad(bedVerts, a.bedL, b.bedL, b.bedM, a.bedM)
    pushQuad(bedVerts, a.bedM, b.bedM, b.bedR, a.bedR)
    // Soft beveled shoulders + deeply grounded skirts on both sides
    pushQuad(edgeVerts, a.edgeL, b.edgeL, b.bedL, a.bedL)
    pushQuad(edgeVerts, a.bedR, b.bedR, b.edgeR, a.edgeR)
    if (!road?.stations[i].bridge) {
      pushQuad(edgeVerts, a.skirtL, b.skirtL, b.edgeL, a.edgeL)
      pushQuad(edgeVerts, a.edgeR, b.edgeR, b.skirtR, a.skirtR)
    } else if (!road.stations[i - 1]?.bridge) {
      let end = i + 1
      while (road.stations[end].bridge) end++
      addViaduct(parent, height, edgeOut, road.stations[i], road.stations[end])
    }
    if (style !== 'moon') {
      pushQuad(rutVerts, a.rutLL, b.rutLL, b.rutLR, a.rutLR)
      pushQuad(rutVerts, a.rutRL, b.rutRL, b.rutRR, a.rutRR)
    }

    // Biome-tailored roadside guideposts, cairns, fences & lanterns
    if (road?.stations[i].bridge) continue
    if (style === 'moon' && (i < 5 || i > stations.length - 6)) continue
    if (props && road && i > 0 && i + 2 < stations.length) {
      const before = stations[i - 1], after = stations[i + 2]
      const turn = before.fx * after.fz - before.fz * after.fx
      if (style === 'moon') {
        // Low sandstone parapets follow exposed shoulders, never cut across the fork.
        for (const side of [-1, 1]) {
          const e = side > 0 ? a.edgeR : a.edgeL
          const f = side > 0 ? b.edgeR : b.edgeL
          if (e[1] - height(a.x + a.rx * side * 19, a.z + a.rz * side * 19) < 3) continue
          const wall = group(parent, (e[0]+f[0])/2, (e[1]+f[1])/2, (e[2]+f[2])/2)
          const dx = f[0]-e[0], dz = f[2]-e[2], len = Math.hypot(dx,dz)
          wall.rotation.order = 'YXZ'
          wall.rotation.y = Math.atan2(dx,dz)
          wall.rotation.x = -Math.atan2(f[1]-e[1],len)
          const span = Math.hypot(len, f[1]-e[1])
          box(wall,0xb67748,0,0.33,0,0.56,0.88,span+0.13)
          box(wall,0xf3ce91,0,0.84,0,0.66,0.19,span+0.12)
        }
      } else if (Math.abs(turn) > 0.13) {
        const e = turn > 0 ? a.edgeR : a.edgeL
        const f = turn > 0 ? b.edgeR : b.edgeL
        rod(parent, 0x68452c, 0.12, [e[0],e[1]+1,e[2]], [f[0],f[1]+1,f[2]])
        if (lastPost !== e) guardPost(e)
        guardPost(f)
        lastPost = f
        continue
      }
    }
    if (props && i > 1 && i < stations.length - 2 && i % propEvery === 0) {
      const side = (i / propEvery) % 2 === 0 ? 1 : -1
      const px = a.x + a.rx * side * (hw + 1.55)
      const pz = a.z + a.rz * side * (hw + 1.55)
      const py = height(px, pz)
      if (py < minHeight) continue

      if (style === 'moon') {
        if (i % (propEvery * 3)) continue
        tube(parent, pal.post, px, py + 1.26, pz, 0.13, 0.27, 2.72, 6)
        finish(tube(parent,0xffc96e,px,py+3,pz,0.46,0.38,0.96,6),'lit')
        tube(parent,pal.accent,px,py+3.7,pz,0.06,0.63,0.54,6)
      } else if (style === 'desert') {
        oval(parent, 0xc78952, px, py + 0.5, pz, 0.95, 0.7, 0.9, 6)
        oval(parent, 0xb27342, px, py + 1.1, pz, 0.62, 0.48, 0.6, 6)
        tube(parent, pal.post, px + 0.55, py + 2.3, pz, 0.12, 0.16, 5.2, 6)
        box(parent, (i / propEvery) % 2 === 0 ? pal.accent : 0xe9b044, px + 1.45, py + 4.25, pz, 1.75, 0.95, 0.12)
      } else if (style === 'basalt') {
        tube(parent, 0x454d58, px, py + 0.9, pz, 0.55, 0.85, 2.2, 6)
        tube(parent, 0x2c3642, px + 0.4, py + 2.4, pz, 0.11, 0.14, 5.4, 6)
        box(parent, pal.accent, px + 1.15, py + 4.5, pz, 1.5, 0.72, 0.12)
      } else {
        tube(parent, pal.post, px, py + 0.9, pz, 0.16, 0.2, 2.2, 6)
        const px2 = px + a.fx * 3.6
        const pz2 = pz + a.fz * 3.6
        const py2 = height(px2, pz2)
        if (py2 > minHeight) {
          tube(parent, pal.post, px2, py2 + 0.9, pz2, 0.16, 0.2, 2.2, 6)
          rod(parent, pal.post, 0.1, [px, py + 1.45, pz], [px2, py2 + 1.45, pz2])
          rod(parent, pal.post, 0.1, [px, py + 0.85, pz], [px2, py2 + 0.85, pz2])
        }
      }
    }
  }

  emitRibbon(parent, bedVerts, pal.bed)
  emitRibbon(parent, edgeVerts, pal.edge)
  emitRibbon(parent, rutVerts, pal.rut)
}

// The road ribbon continues over a deck of painted plate girders on masonry piers.
function addViaduct(parent: Parent, height: (x: number, z: number) => number, half: number,
  a: Road['stations'][number], b: Road['stations'][number]) {
  const dx = b.x - a.x, dz = b.z - a.z
  const length = Math.hypot(dx, dz)
  const count = Math.ceil(length / 29)
  const base = group(parent, a.x, a.y, a.z)
  base.rotation.y = -Math.atan2(dz, dx)
  const deck = group(base)
  const span = Math.hypot(length, b.y - a.y)
  deck.rotation.z = Math.atan2(b.y - a.y, length)
  const red = 0x9b3b2a, stone = 0xbfae94, pale = 0xe7d6b8, iron = 0x384449
  box(deck, stone, span/2, -0.55, 0, span, 0.76, half * 2)
  for (const side of [-1, 1]) {
    const z = side * (half - 0.38)
    box(deck, red, span/2, -1.68, z, span, 1.62, 0.42)
    box(deck, iron, span/2, -2.53, z, span, 0.24, 0.78)
    box(deck, pale, span/2, 0.04, z, span, 0.35, 0.64)
    for (const y of [0.72, 1.44]) box(deck, red, span/2, y, z, span, 0.18, 0.2)
    for (let i = 0; i <= count * 6; i++) {
      const x = span * i / (count * 6)
      box(deck, iron, x, 0.82, z, 0.25, 1.62, 0.28)
      box(deck, red, x, -1.68, z, 0.26, 1.6, 0.68)
      if (i % 6 === 0) {
        box(deck, stone, x, 0.95, z, 0.82, 2.1, 0.82)
        finish(box(deck, 0xffc962, x, 2.28, z, 0.58, 0.64, 0.58), 'lit')
        box(deck, iron, x, 2.67, z, 0.94, 0.18, 0.94)
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const x = length * t, y = (b.y - a.y) * t
    const pier = group(base, x, y, 0)
    if (i === 0 || i === count) {
      finish(box(pier, stone, 0, -3.15, 0, 5, 6, 2 * half + 1), 'stone')
      continue
    }
    const bed = height(a.x + dx*t, a.z + dz*t)
    const foot = Math.min(-4, bed - a.y - y - 3)
    finish(box(pier, stone, 0, (foot - 3) / 2, 0, 3.5, -foot - 3, half * 1.45), 'stone')
    finish(box(pier, pale, 0, -3.2, 0, 5.4, 1.3, 2 * half + 0.6), 'stone')
    finish(box(pier, iron, 0, foot + 2, 0, 5.6, 4.4, 2 * half), 'stone')
    for (const s of [-1, 1]) {
      box(pier, iron, 0, -2, s * (half - 0.5), 1.7, 1.24, 1.1)
      if (foot < -12) rod(pier, red, 0.45, [0,-8,s*half*0.52], [0,-3.7,s*half])
    }
  }
}
