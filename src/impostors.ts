import * as T from 'three'
import type { BakedImpostorEntry } from './bakedWorld'

const QUAD = 96
const ATLAS = QUAD * 2

let captureHook: ((key: string, entry: BakedImpostorEntry) => void) | undefined

export function setImpostorCapture(fn?: (key: string, entry: BakedImpostorEntry) => void) {
  captureHook = fn
}

function linearToSRGBByte(v: number): number {
  const c = v <= 0 ? 0 : v >= 1 ? 1 : v
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
  return Math.max(0, Math.min(255, Math.round(s * 255)))
}

function rasterizeQuadrant(
  rgba: Uint8Array,
  ox: number,
  oy: number,
  pos: T.BufferAttribute | T.InterleavedBufferAttribute,
  col: T.BufferAttribute | T.InterleavedBufferAttribute,
  index: T.BufferAttribute | null,
  uAxis: 0 | 1 | 2,
  uMin: number,
  uSpan: number,
  vAxis: 0 | 1 | 2,
  vMin: number,
  vSpan: number,
  dAxis: 0 | 1 | 2,
  dSign: 1 | -1,
) {
  const zbuf = new Float32Array(QUAD * QUAD).fill(-Infinity)
  const triCount = (index ? index.count : pos.count) / 3
  const scaleU = (QUAD - 2) / uSpan
  const scaleV = (QUAD - 2) / vSpan

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2

    const x0 = 1 + (pos.getComponent(i0, uAxis) - uMin) * scaleU
    const y0 = 1 + (pos.getComponent(i0, vAxis) - vMin) * scaleV
    const z0 = pos.getComponent(i0, dAxis) * dSign

    const x1 = 1 + (pos.getComponent(i1, uAxis) - uMin) * scaleU
    const y1 = 1 + (pos.getComponent(i1, vAxis) - vMin) * scaleV
    const z1 = pos.getComponent(i1, dAxis) * dSign

    const x2 = 1 + (pos.getComponent(i2, uAxis) - uMin) * scaleU
    const y2 = 1 + (pos.getComponent(i2, vAxis) - vMin) * scaleV
    const z2 = pos.getComponent(i2, dAxis) * dSign

    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (Math.abs(area) < 1e-4) continue
    const invArea = 1 / area

    const bx = pos.getX(i1) - pos.getX(i0)
    const by = pos.getY(i1) - pos.getY(i0)
    const bz = pos.getZ(i1) - pos.getZ(i0)
    const cx = pos.getX(i2) - pos.getX(i0)
    const cy = pos.getY(i2) - pos.getY(i0)
    const cz = pos.getZ(i2) - pos.getZ(i0)
    const nx = by * cz - bz * cy
    const ny = bz * cx - bx * cz
    const nz = bx * cy - by * cx
    const nLen = Math.hypot(nx, ny, nz) || 1
    const shade = 0.85 + 0.25 * Math.abs(ny / nLen)

    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)))
    const maxX = Math.min(QUAD - 1, Math.ceil(Math.max(x0, x1, x2)))
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)))
    const maxY = Math.min(QUAD - 1, Math.ceil(Math.max(y0, y1, y2)))

    const r0 = col.getX(i0), g0 = col.getY(i0), b0 = col.getZ(i0)
    const r1 = col.getX(i1), g1 = col.getY(i1), b1 = col.getZ(i1)
    const r2 = col.getX(i2), g2 = col.getY(i2), b2 = col.getZ(i2)

    for (let py = minY; py <= maxY; py++) {
      const cyP = py + 0.5
      for (let px = minX; px <= maxX; px++) {
        const cxP = px + 0.5
        const w0 = ((x1 - cxP) * (y2 - cyP) - (x2 - cxP) * (y1 - cyP)) * invArea
        const w1 = ((x2 - cxP) * (y0 - cyP) - (x0 - cxP) * (y2 - cyP)) * invArea
        const w2 = 1 - w0 - w1
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue
        const z = w0 * z0 + w1 * z1 + w2 * z2
        const zi = py * QUAD + px
        if (z <= zbuf[zi]) continue
        zbuf[zi] = z
        const r = (w0 * r0 + w1 * r1 + w2 * r2) * shade
        const g = (w0 * g0 + w1 * g1 + w2 * g2) * shade
        const b = (w0 * b0 + w1 * b1 + w2 * b2) * shade
        const o = ((oy + py) * ATLAS + (ox + px)) * 4
        rgba[o] = linearToSRGBByte(r)
        rgba[o + 1] = linearToSRGBByte(g)
        rgba[o + 2] = linearToSRGBByte(b)
        rgba[o + 3] = 255
      }
    }
  }

  // Two passes of 4-neighbor RGB dilation into transparent texels so bilinear
  // filtering and mipmaps never bleed black fringes around foliage silhouettes.
  const copy = new Uint8Array(QUAD * QUAD * 4)
  for (let pass = 0; pass < 2; pass++) {
    for (let py = 0; py < QUAD; py++) {
      const srcRow = (oy + py) * ATLAS + ox
      copy.set(rgba.subarray(srcRow * 4, (srcRow + QUAD) * 4), py * QUAD * 4)
    }
    for (let py = 0; py < QUAD; py++) {
      for (let px = 0; px < QUAD; px++) {
        const ci = (py * QUAD + px) * 4
        if (copy[ci + 3] > 0) continue
        let rs = 0, gs = 0, bs = 0, cnt = 0
        if (px > 0 && copy[ci - 1] > 0) { rs += copy[ci - 4]; gs += copy[ci - 3]; bs += copy[ci - 2]; cnt++ }
        if (px + 1 < QUAD && copy[ci + 7] > 0) { rs += copy[ci + 4]; gs += copy[ci + 5]; bs += copy[ci + 6]; cnt++ }
        if (py > 0 && copy[ci - QUAD * 4 + 3] > 0) {
          const n = ci - QUAD * 4
          rs += copy[n]; gs += copy[n + 1]; bs += copy[n + 2]; cnt++
        }
        if (py + 1 < QUAD && copy[ci + QUAD * 4 + 3] > 0) {
          const n = ci + QUAD * 4
          rs += copy[n]; gs += copy[n + 1]; bs += copy[n + 2]; cnt++
        }
        if (cnt > 0) {
          const o = ((oy + py) * ATLAS + (ox + px)) * 4
          rgba[o] = Math.round(rs / cnt)
          rgba[o + 1] = Math.round(gs / cnt)
          rgba[o + 2] = Math.round(bs / cnt)
          rgba[o + 3] = pass === 0 ? 128 : 64
        }
      }
    }
  }
  for (let py = 0; py < QUAD; py++) {
    for (let px = 0; px < QUAD; px++) {
      if (zbuf[py * QUAD + px] === -Infinity) {
        rgba[((oy + py) * ATLAS + (ox + px)) * 4 + 3] = 0
      }
    }
  }
}

export function impostorKey(source: T.BufferGeometry): string {
  const pos = source.getAttribute('position')
  if (!source.boundingBox) source.computeBoundingBox()
  const bb = source.boundingBox!
  return (
    `${pos.count}_${bb.min.x.toFixed(2)}_${bb.min.y.toFixed(2)}_${bb.min.z.toFixed(2)}` +
    `_${bb.max.x.toFixed(2)}_${bb.max.y.toFixed(2)}_${bb.max.z.toFixed(2)}`
  )
}

export function bakeImpostorEntry(source: T.BufferGeometry): BakedImpostorEntry | null {
  const pos = source.getAttribute('position')
  const col = source.getAttribute('color')
  if (!pos || !col || pos.count < 12) return null

  source.computeBoundingBox()
  const bb = source.boundingBox
  if (!bb) return null
  const sx = bb.max.x - bb.min.x
  const sy = bb.max.y - bb.min.y
  const sz = bb.max.z - bb.min.z
  if (sx < 0.05 || sy < 0.05 || sz < 0.05) return null

  const idx = source.index
  const rgba = new Uint8Array(ATLAS * ATLAS * 4)

  // Top-left (0, 0): Front view (+Z looking at XY plane)
  rasterizeQuadrant(rgba, 0, 0, pos, col, idx, 0, bb.min.x, sx, 1, bb.min.y, sy, 2, 1)
  // Top-right (QUAD, 0): Side view (+X looking at ZY plane)
  rasterizeQuadrant(rgba, QUAD, 0, pos, col, idx, 2, bb.min.z, sz, 1, bb.min.y, sy, 0, 1)
  // Bottom-left (0, QUAD): Top-down crown cap (+Y looking at XZ plane)
  rasterizeQuadrant(rgba, 0, QUAD, pos, col, idx, 0, bb.min.x, sx, 2, bb.min.z, sz, 1, 1)

  return {
    width: ATLAS,
    height: ATLAS,
    bounds: [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z],
    rgba,
  }
}

export function buildImpostorFromEntry(
  entry: BakedImpostorEntry,
): { geometry: T.BufferGeometry; material: T.MeshLambertMaterial } {
  const [minX, minY, minZ, maxX, maxY, maxZ] = entry.bounds
  const sy = maxY - minY
  const cx = (minX + maxX) * 0.5
  const cz = (minZ + maxZ) * 0.5
  const capY = minY + sy * 0.62

  const texture = new T.DataTexture(entry.rgba, entry.width, entry.height, T.RGBAFormat)
  texture.colorSpace = T.SRGBColorSpace
  texture.flipY = false
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  texture.needsUpdate = true

  const material = new T.MeshLambertMaterial({
    map: texture,
    alphaTest: 0.42,
    side: T.DoubleSide,
  })

  const positions = new Float32Array([
    minX, minY, cz,
    maxX, minY, cz,
    maxX, maxY, cz,
    minX, maxY, cz,
    cx, minY, minZ,
    cx, minY, maxZ,
    cx, maxY, maxZ,
    cx, maxY, minZ,
    minX, capY, minZ,
    maxX, capY, minZ,
    maxX, capY, maxZ,
    minX, capY, maxZ,
  ])
  const normals = new Float32Array([
    0, 0.5, 0.866,  0, 0.5, 0.866,  0, 0.5, 0.866,  0, 0.5, 0.866,
    0.866, 0.5, 0,  0.866, 0.5, 0,  0.866, 0.5, 0,  0.866, 0.5, 0,
    0, 1, 0,        0, 1, 0,        0, 1, 0,        0, 1, 0,
  ])
  const uvs = new Float32Array([
    0.002, 0.002,  0.498, 0.002,  0.498, 0.498,  0.002, 0.498,
    0.502, 0.002,  0.998, 0.002,  0.998, 0.498,  0.502, 0.498,
    0.002, 0.502,  0.498, 0.502,  0.498, 0.998,  0.002, 0.998,
  ])
  const indices = new Uint16Array([
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    8, 10, 9, 8, 11, 10,
  ])

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(uvs, 2))
  geometry.setIndex(new T.BufferAttribute(indices, 1))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()

  return { geometry, material }
}

/**
 * Pure-TS 3-card crossed tree impostor baker (front + side + top-down cap).
 * Reduces distant trees from hundreds/thousands of triangles to 6 triangles.
 */
export function createTreeImpostor(
  source: T.BufferGeometry,
): { geometry: T.BufferGeometry; material: T.MeshLambertMaterial } | null {
  const entry = bakeImpostorEntry(source)
  if (!entry) return null
  captureHook?.(impostorKey(source), entry)
  return buildImpostorFromEntry(entry)
}
