import * as T from 'three'
import type { BakedTerrainChunk } from './bakedWorld'

export type TerrainLodOptions = {
  terrain: T.Group
  heights: Float32Array
  extent: number
  material: T.Material
  vertexColor: (x: number, y: number, z: number, out: T.Color) => T.Color
  shadeTerrain: (geo: T.BufferGeometry) => void
  chunkCells?: number
  skirtDepth?: number
  detailed?: {
    isDetailedCell: (x: number, z: number) => boolean
    sampleHeight: (x: number, z: number) => number
    farmBounds?: { minX: number; maxX: number; minZ: number; maxZ: number }
    farmMaterial?: T.Material
    farmAttrs?: (x: number, z: number) => [number, number, number] | null
  }
}

export type TerrainLodHandle = {
  terrain: T.Group
  update: (eye: T.Vector3) => void
  forReflection: (active: boolean) => void
}

type ChunkEntry = {
  mesh: T.Mesh
  bounds: T.Box3
  level: 0 | 1 | 2
  sharedGeo?: T.BufferGeometry
  indices?: [T.BufferAttribute, T.BufferAttribute, T.BufferAttribute]
  geos?: [T.BufferGeometry, T.BufferGeometry, T.BufferGeometry]
  savedLevel?: 0 | 1 | 2
}

let captureHook: ((info: { extent: number; chunkCells: number; heights: Float32Array; chunks: BakedTerrainChunk[] }) => void) | undefined

export function setTerrainCapture(
  fn?: (info: { extent: number; chunkCells: number; heights: Float32Array; chunks: BakedTerrainChunk[] }) => void,
) {
  captureHook = fn
}

const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)))
const toInt8 = (v: number) => Math.max(-127, Math.min(127, Math.round(v * 127)))

const sharedIndexCache = new Map<string, [T.BufferAttribute, T.BufferAttribute, T.BufferAttribute]>()

function buildChunkIndices(
  nx: number,
  nz: number,
  step: number,
  skirtStart: number,
): T.Uint16BufferAttribute {
  const stride = nx + 1
  const idx: number[] = []

  for (let iz = 0; iz < nz; iz += step) {
    const iz1 = Math.min(nz, iz + step)
    for (let ix = 0; ix < nx; ix += step) {
      const ix1 = Math.min(nx, ix + step)
      const a = iz * stride + ix
      const b = iz * stride + ix1
      const c = iz1 * stride + ix1
      const d = iz1 * stride + ix
      idx.push(a, d, b, d, c, b)
    }
  }

  if (step > 1) {
    const northBase = skirtStart
    const southBase = northBase + (nx + 1)
    const westBase = southBase + (nx + 1)
    const eastBase = westBase + Math.max(0, nz - 1)

    const westSkirt = (iz: number) =>
      iz === 0 ? northBase : iz === nz ? southBase : westBase + (iz - 1)
    const eastSkirt = (iz: number) =>
      iz === 0 ? northBase + nx : iz === nz ? southBase + nx : eastBase + (iz - 1)

    for (let ix = 0; ix < nx; ix += step) {
      const ix1 = Math.min(nx, ix + step)
      const a = ix, b = ix1
      const sa = northBase + ix, sb = northBase + ix1
      idx.push(a, b, sa, b, sb, sa)
    }
    for (let ix = 0; ix < nx; ix += step) {
      const ix1 = Math.min(nx, ix + step)
      const a = nz * stride + ix, b = nz * stride + ix1
      const sa = southBase + ix, sb = southBase + ix1
      idx.push(a, sa, b, b, sa, sb)
    }
    for (let iz = 0; iz < nz; iz += step) {
      const iz1 = Math.min(nz, iz + step)
      const a = iz * stride, b = iz1 * stride
      const sa = westSkirt(iz), sb = westSkirt(iz1)
      idx.push(a, sa, b, b, sa, sb)
    }
    for (let iz = 0; iz < nz; iz += step) {
      const iz1 = Math.min(nz, iz + step)
      const a = iz * stride + nx, b = iz1 * stride + nx
      const sa = eastSkirt(iz), sb = eastSkirt(iz1)
      idx.push(a, b, sa, b, sb, sa)
    }
  }

  return new T.Uint16BufferAttribute(idx, 1)
}

function getSharedIndices(nx: number, nz: number) {
  const key = `${nx}x${nz}`
  let cached = sharedIndexCache.get(key)
  if (!cached) {
    const skirtStart = (nx + 1) * (nz + 1)
    cached = [
      buildChunkIndices(nx, nz, 1, skirtStart),
      buildChunkIndices(nx, nz, 2, skirtStart),
      buildChunkIndices(nx, nz, 4, skirtStart),
    ]
    sharedIndexCache.set(key, cached)
  }
  return cached
}

function buildStandardChunkArrays(
  heights: Float32Array,
  cells: number,
  extent: number,
  cx0: number,
  cz0: number,
  nx: number,
  nz: number,
  skirtDepth: number,
  vertexColor: (x: number, y: number, z: number, out: T.Color) => T.Color,
): { pos: Float32Array; nrm: Int8Array; col: Uint8Array; bounds: [number, number, number, number, number, number] } {
  const rowStride = cells + 1
  const gridCount = (nx + 1) * (nz + 1)
  const skirtCount = 2 * (nx + 1) + 2 * Math.max(0, nz - 1)
  const totalCount = gridCount + skirtCount

  const pos = new Float32Array(totalCount * 3)
  const nrm = new Int8Array(totalCount * 3)
  const col = new Uint8Array(totalCount * 3)
  const tmpColor = new T.Color()

  let minX = Infinity, minY = Infinity, minZ = Infinity
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity

  let v = 0
  for (let iz = 0; iz <= nz; iz++) {
    const gz = cz0 + iz
    const z = gz * 10 - extent
    for (let ix = 0; ix <= nx; ix++) {
      const gx = cx0 + ix
      const x = gx * 10 - extent
      const k = gz * rowStride + gx
      const y = heights[k]
      pos[v * 3] = x
      pos[v * 3 + 1] = y
      pos[v * 3 + 2] = z
      if (x < minX) minX = x; if (x > maxX) maxX = x
      if (y < minY) minY = y; if (y > maxY) maxY = y
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z

      const west = heights[gx > 0 ? k - 1 : k]
      const east = heights[gx + 1 < rowStride ? k + 1 : k]
      const north = heights[gz > 0 ? k - rowStride : k]
      const south = heights[gz + 1 < rowStride ? k + rowStride : k]
      const nxv = west - east
      const nyv = 20
      const nzv = north - south
      const invLen = 1 / Math.hypot(nxv, nyv, nzv)
      nrm[v * 3] = toInt8(nxv * invLen)
      nrm[v * 3 + 1] = toInt8(nyv * invLen)
      nrm[v * 3 + 2] = toInt8(nzv * invLen)

      vertexColor(x, y, z, tmpColor)
      col[v * 3] = toByte(tmpColor.r)
      col[v * 3 + 1] = toByte(tmpColor.g)
      col[v * 3 + 2] = toByte(tmpColor.b)
      v++
    }
  }

  const copySkirt = (srcIdx: number) => {
    const sx = pos[srcIdx * 3], sy = pos[srcIdx * 3 + 1] - skirtDepth, sz = pos[srcIdx * 3 + 2]
    pos[v * 3] = sx; pos[v * 3 + 1] = sy; pos[v * 3 + 2] = sz
    if (sy < minY) minY = sy
    nrm[v * 3] = nrm[srcIdx * 3]
    nrm[v * 3 + 1] = nrm[srcIdx * 3 + 1]
    nrm[v * 3 + 2] = nrm[srcIdx * 3 + 2]
    col[v * 3] = col[srcIdx * 3]
    col[v * 3 + 1] = col[srcIdx * 3 + 1]
    col[v * 3 + 2] = col[srcIdx * 3 + 2]
    v++
  }

  const stride = nx + 1
  for (let ix = 0; ix <= nx; ix++) copySkirt(ix)
  for (let ix = 0; ix <= nx; ix++) copySkirt(nz * stride + ix)
  for (let iz = 1; iz < nz; iz++) copySkirt(iz * stride)
  for (let iz = 1; iz < nz; iz++) copySkirt(iz * stride + nx)

  return { pos, nrm, col, bounds: [minX, minY, minZ, maxX, maxY, maxZ] }
}

export function extractTerrainLodChunks(opts: Omit<TerrainLodOptions, 'terrain'>): BakedTerrainChunk[] {
  const {
    heights,
    extent,
    vertexColor,
    shadeTerrain,
    chunkCells = 48,
    skirtDepth = 4.0,
    detailed,
  } = opts

  const cells = Math.round((extent * 2) / 10)
  const rowStride = cells + 1
  const out: BakedTerrainChunk[] = []
  const tmpColor = new T.Color()

  for (let cz0 = 0; cz0 < cells; cz0 += chunkCells) {
    const nz = Math.min(chunkCells, cells - cz0)
    const zMin = cz0 * 10 - extent
    const zMax = (cz0 + nz) * 10 - extent

    for (let cx0 = 0; cx0 < cells; cx0 += chunkCells) {
      const nx = Math.min(chunkCells, cells - cx0)
      const xMin = cx0 * 10 - extent
      const xMax = (cx0 + nx) * 10 - extent

      let hasDetailed = false
      if (detailed) {
        for (let iz = 0; iz < nz && !hasDetailed; iz++) {
          const z = zMin + iz * 10
          for (let ix = 0; ix < nx; ix++) {
            if (detailed.isDetailedCell(xMin + ix * 10, z)) {
              hasDetailed = true
              break
            }
          }
        }
      }

      if (!hasDetailed || !detailed) {
        const { pos, nrm, col, bounds } = buildStandardChunkArrays(
          heights, cells, extent, cx0, cz0, nx, nz, skirtDepth, vertexColor,
        )
        out.push({ kind: 'std', nx, nz, bounds, pos, nrm, col })
      } else {
        const overlapsFarm =
          !!detailed.farmBounds &&
          !!detailed.farmMaterial &&
          !!detailed.farmAttrs &&
          xMax > detailed.farmBounds.minX &&
          xMin < detailed.farmBounds.maxX &&
          zMax > detailed.farmBounds.minZ &&
          zMin < detailed.farmBounds.maxZ

        let triVerts = 0
        for (let iz = 0; iz < nz; iz++) {
          const z = zMin + iz * 10
          for (let ix = 0; ix < nx; ix++) {
            triVerts += detailed.isDetailedCell(xMin + ix * 10, z) ? 96 : 6
          }
        }
        const pos0 = new Float32Array(triVerts * 3)
        const col0 = new Uint8Array(triVerts * 3)
        let cursor = 0
        let minX = Infinity, minY = Infinity, minZ = Infinity
        let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity

        const pushVert = (a: number[]) => {
          pos0[cursor] = a[0]; pos0[cursor + 1] = a[1]; pos0[cursor + 2] = a[2]
          if (a[0] < minX) minX = a[0]; if (a[0] > maxX) maxX = a[0]
          if (a[1] < minY) minY = a[1]; if (a[1] > maxY) maxY = a[1]
          if (a[2] < minZ) minZ = a[2]; if (a[2] > maxZ) maxZ = a[2]
          vertexColor(a[0], a[1], a[2], tmpColor)
          col0[cursor] = toByte(tmpColor.r)
          col0[cursor + 1] = toByte(tmpColor.g)
          col0[cursor + 2] = toByte(tmpColor.b)
          cursor += 3
        }

        const land = (x: number, z: number) => [
          x,
          heights[((z + extent) / 10) * rowStride + (x + extent) / 10],
          z,
        ]

        for (let iz = 0; iz < nz; iz++) {
          const z = zMin + iz * 10
          for (let ix = 0; ix < nx; ix++) {
            const x = xMin + ix * 10
            if (detailed.isDetailedCell(x, z)) {
              const grid: number[][] = []
              for (let j = 0; j <= 4; j++) {
                for (let i = 0; i <= 4; i++) {
                  const u = x + i * 2.5, v = z + j * 2.5
                  grid.push([u, detailed.sampleHeight(u, v), v])
                  if (i && j) {
                    const k = grid.length - 1
                    pushVert(grid[k - 6]); pushVert(grid[k - 1]); pushVert(grid[k - 5])
                    pushVert(grid[k - 1]); pushVert(grid[k]); pushVert(grid[k - 5])
                  }
                }
              }
            } else {
              const a = land(x, z), b = land(x + 10, z), c = land(x + 10, z + 10), d = land(x, z + 10)
              pushVert(a); pushVert(d); pushVert(b)
              pushVert(d); pushVert(c); pushVert(b)
            }
          }
        }

        const probe = new T.BufferGeometry()
        probe.setAttribute('position', new T.BufferAttribute(pos0, 3))
        shadeTerrain(probe)
        const nAttr = probe.getAttribute('normal')
        const nrm0 = nAttr.array instanceof Int8Array ? nAttr.array.slice() : new Int8Array(triVerts * 3)
        if (!(nAttr.array instanceof Int8Array)) {
          for (let i = 0; i < triVerts; i++) {
            nrm0[i * 3] = toInt8(nAttr.getX(i))
            nrm0[i * 3 + 1] = toInt8(nAttr.getY(i))
            nrm0[i * 3 + 2] = toInt8(nAttr.getZ(i))
          }
        }
        probe.dispose()

        let farm0: Float32Array | undefined
        if (overlapsFarm) {
          farm0 = new Float32Array(triVerts * 3)
          for (let i = 0; i < triVerts * 3; i += 3) {
            const fa = detailed.farmAttrs!(pos0[i], pos0[i + 2])
            if (fa) { farm0[i] = fa[0]; farm0[i + 1] = fa[1]; farm0[i + 2] = fa[2] }
          }
        }

        const coarse = buildStandardChunkArrays(
          heights, cells, extent, cx0, cz0, nx, nz, skirtDepth, vertexColor,
        )
        let farmC: Float32Array | undefined
        if (overlapsFarm) {
          const count = coarse.pos.length / 3
          farmC = new Float32Array(count * 3)
          for (let i = 0; i < count; i++) {
            const fa = detailed.farmAttrs!(coarse.pos[i * 3], coarse.pos[i * 3 + 2])
            if (fa) { farmC[i * 3] = fa[0]; farmC[i * 3 + 1] = fa[1]; farmC[i * 3 + 2] = fa[2] }
          }
        }

        out.push({
          kind: 'det',
          nx,
          nz,
          hasFarm: overlapsFarm,
          name: overlapsFarm ? 'irrigated-paddies' : undefined,
          bounds: [minX, minY, minZ, maxX, maxY, maxZ],
          pos0,
          nrm0,
          col0,
          farm0,
          posC: coarse.pos,
          nrmC: coarse.nrm,
          colC: coarse.col,
          farmC,
        })
      }
    }
  }

  return out
}

export function hydrateTerrainLod(opts: {
  terrain: T.Group
  chunks: BakedTerrainChunk[]
  material: T.Material
  farmMaterial?: T.Material
}): TerrainLodHandle {
  const { terrain, chunks: bakedChunks, material, farmMaterial } = opts
  const chunks: ChunkEntry[] = []

  for (const b of bakedChunks) {
    const indices = getSharedIndices(b.nx, b.nz)
    const bounds = new T.Box3(
      new T.Vector3(b.bounds[0], b.bounds[1], b.bounds[2]),
      new T.Vector3(b.bounds[3], b.bounds[4], b.bounds[5]),
    )
    const sphere = new T.Sphere()
    bounds.getBoundingSphere(sphere)

    if (b.kind === 'std') {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(b.pos, 3))
      geo.setAttribute('normal', new T.BufferAttribute(b.nrm, 3, true))
      geo.setAttribute('color', new T.BufferAttribute(b.col, 3, true))
      geo.setIndex(indices[0])
      geo.boundingBox = bounds.clone()
      geo.boundingSphere = sphere.clone()

      const patch = new T.Mesh(geo, material)
      patch.receiveShadow = true
      patch.matrixAutoUpdate = false
      patch.updateMatrix()
      terrain.add(patch)

      chunks.push({ mesh: patch, bounds, level: 0, sharedGeo: geo, indices })
    } else {
      const geo0 = new T.BufferGeometry()
      geo0.setAttribute('position', new T.BufferAttribute(b.pos0, 3))
      geo0.setAttribute('normal', new T.BufferAttribute(b.nrm0, 3, true))
      geo0.setAttribute('color', new T.BufferAttribute(b.col0, 3, true))
      if (b.farm0) geo0.setAttribute('farm', new T.BufferAttribute(b.farm0, 3))
      geo0.boundingBox = bounds.clone()
      geo0.boundingSphere = sphere.clone()

      const posAttrC = new T.BufferAttribute(b.posC, 3)
      const nrmAttrC = new T.BufferAttribute(b.nrmC, 3, true)
      const colAttrC = new T.BufferAttribute(b.colC, 3, true)
      const farmAttrC = b.farmC ? new T.BufferAttribute(b.farmC, 3) : undefined

      const geo1 = new T.BufferGeometry()
      geo1.setAttribute('position', posAttrC)
      geo1.setAttribute('normal', nrmAttrC)
      geo1.setAttribute('color', colAttrC)
      if (farmAttrC) geo1.setAttribute('farm', farmAttrC)
      geo1.setIndex(indices[1])
      geo1.boundingBox = bounds.clone()
      geo1.boundingSphere = sphere.clone()

      const geo2 = new T.BufferGeometry()
      geo2.setAttribute('position', posAttrC)
      geo2.setAttribute('normal', nrmAttrC)
      geo2.setAttribute('color', colAttrC)
      if (farmAttrC) geo2.setAttribute('farm', farmAttrC)
      geo2.setIndex(indices[2])
      geo2.boundingBox = bounds.clone()
      geo2.boundingSphere = sphere.clone()

      const patch = new T.Mesh(geo0, b.hasFarm && farmMaterial ? farmMaterial : material)
      if (b.name) patch.name = b.name
      patch.receiveShadow = true
      patch.matrixAutoUpdate = false
      patch.updateMatrix()
      patch.userData.warmupAlts = [{ geometry: geo1, material: patch.material }]
      terrain.add(patch)

      chunks.push({ mesh: patch, bounds, level: 0, geos: [geo0, geo1, geo2] })
    }
  }

  function applyLevel(c: ChunkEntry, next: 0 | 1 | 2) {
    if (c.level === next) return
    c.level = next
    if (c.sharedGeo && c.indices) {
      c.sharedGeo.setIndex(c.indices[next])
    } else if (c.geos) {
      c.mesh.geometry = c.geos[next]
    }
  }

  let reflecting = false

  function update(eye: T.Vector3) {
    if (reflecting) return
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i]
      const dist = c.bounds.distanceToPoint(eye)
      const cur = c.level
      let next: 0 | 1 | 2 = cur
      if (cur === 0) {
        if (dist > 920) next = 2
        else if (dist > 420) next = 1
      } else if (cur === 1) {
        if (dist < 370) next = 0
        else if (dist > 920) next = 2
      } else {
        if (dist < 370) next = 0
        else if (dist < 820) next = 1
      }
      if (next !== cur) applyLevel(c, next)
    }
  }

  function forReflection(active: boolean) {
    if (active && !reflecting) {
      reflecting = true
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i]
        c.savedLevel = c.level
        applyLevel(c, 2)
      }
    } else if (!active && reflecting) {
      reflecting = false
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i]
        if (c.savedLevel !== undefined) {
          applyLevel(c, c.savedLevel)
          c.savedLevel = undefined
        }
      }
    }
  }

  return { terrain, update, forReflection }
}

/**
 * Reusable multi-level indexed terrain LOD builder (LOD0 10m, LOD1 20m, LOD2 40m).
 * Supports Uint8 normalized vertex colors, shared index buffers, skirts against
 * T-junction cracks, and optional fine-subdivided chunks (e.g. Ch3 paddies).
 */
export function buildTerrainLod(opts: TerrainLodOptions): TerrainLodHandle {
  const chunks = extractTerrainLodChunks(opts)
  captureHook?.({
    extent: opts.extent,
    chunkCells: opts.chunkCells ?? 48,
    heights: opts.heights,
    chunks,
  })
  return hydrateTerrainLod({
    terrain: opts.terrain,
    chunks,
    material: opts.material,
    farmMaterial: opts.detailed?.farmMaterial,
  })
}
