import * as T from 'three'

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
  // Standard chunks share one vertex buffer and swap index buffers.
  sharedGeo?: T.BufferGeometry
  indices?: [T.BufferAttribute, T.BufferAttribute, T.BufferAttribute]
  // Detailed chunks (e.g. Ch3 2.5m paddies) swap prebuilt BufferGeometries.
  geos?: [T.BufferGeometry, T.BufferGeometry, T.BufferGeometry]
  savedLevel?: 0 | 1 | 2
}

const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)))
const toInt8 = (v: number) => Math.max(-127, Math.min(127, Math.round(v * 127)))

/**
 * Build shared indexed triangle lists for a chunk of size (nx x nz) cells.
 * lod0 has step=1 (exact 10m grid, no skirt). lod1/lod2 use step=2/4 plus
 * border skirt quads so adjacent LOD levels never reveal cracks.
 */
function buildChunkIndices(
  nx: number,
  nz: number,
  step: number,
  skirtStart: number,
): T.Uint16BufferAttribute {
  const stride = nx + 1
  const idx: number[] = []

  // Interior grid quads respecting the original (a, d, b), (d, c, b) diagonal.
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
    // Skirt vertex offsets match the order packed in buildStandardChunk():
    // north (iz=0, ix=0..nx), south (iz=nz, ix=0..nx),
    // west (ix=0, iz=1..nz-1), east (ix=nx, iz=1..nz-1).
    const northBase = skirtStart
    const southBase = northBase + (nx + 1)
    const westBase = southBase + (nx + 1)
    const eastBase = westBase + Math.max(0, nz - 1)

    const westSkirt = (iz: number) =>
      iz === 0 ? northBase : iz === nz ? southBase : westBase + (iz - 1)
    const eastSkirt = (iz: number) =>
      iz === 0 ? northBase + nx : iz === nz ? southBase + nx : eastBase + (iz - 1)

    // North edge (iz=0)
    for (let ix = 0; ix < nx; ix += step) {
      const ix1 = Math.min(nx, ix + step)
      const a = ix, b = ix1
      const sa = northBase + ix, sb = northBase + ix1
      idx.push(a, b, sa, b, sb, sa)
    }
    // South edge (iz=nz)
    for (let ix = 0; ix < nx; ix += step) {
      const ix1 = Math.min(nx, ix + step)
      const a = nz * stride + ix, b = nz * stride + ix1
      const sa = southBase + ix, sb = southBase + ix1
      idx.push(a, sa, b, b, sa, sb)
    }
    // West edge (ix=0)
    for (let iz = 0; iz < nz; iz += step) {
      const iz1 = Math.min(nz, iz + step)
      const a = iz * stride, b = iz1 * stride
      const sa = westSkirt(iz), sb = westSkirt(iz1)
      idx.push(a, sa, b, b, sa, sb)
    }
    // East edge (ix=nx)
    for (let iz = 0; iz < nz; iz += step) {
      const iz1 = Math.min(nz, iz + step)
      const a = iz * stride + nx, b = iz1 * stride + nx
      const sa = eastSkirt(iz), sb = eastSkirt(iz1)
      idx.push(a, b, sa, b, sb, sa)
    }
  }

  return new T.Uint16BufferAttribute(idx, 1)
}

function buildStandardChunkGeometry(
  heights: Float32Array,
  cells: number,
  extent: number,
  cx0: number,
  cz0: number,
  nx: number,
  nz: number,
  skirtDepth: number,
  vertexColor: (x: number, y: number, z: number, out: T.Color) => T.Color,
  withFarmDummy = false,
): { geo: T.BufferGeometry; gridCount: number } {
  const rowStride = cells + 1
  const gridCount = (nx + 1) * (nz + 1)
  const skirtCount = 2 * (nx + 1) + 2 * Math.max(0, nz - 1)
  const totalCount = gridCount + skirtCount

  const pos = new Float32Array(totalCount * 3)
  const nrm = new Int8Array(totalCount * 3)
  const col = new Uint8Array(totalCount * 3)
  const tmpColor = new T.Color()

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

      // Exact central-difference normal matching reliefNormals() across chunk seams.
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
    pos[v * 3] = pos[srcIdx * 3]
    pos[v * 3 + 1] = pos[srcIdx * 3 + 1] - skirtDepth
    pos[v * 3 + 2] = pos[srcIdx * 3 + 2]
    nrm[v * 3] = nrm[srcIdx * 3]
    nrm[v * 3 + 1] = nrm[srcIdx * 3 + 1]
    nrm[v * 3 + 2] = nrm[srcIdx * 3 + 2]
    col[v * 3] = col[srcIdx * 3]
    col[v * 3 + 1] = col[srcIdx * 3 + 1]
    col[v * 3 + 2] = col[srcIdx * 3 + 2]
    v++
  }

  const stride = nx + 1
  for (let ix = 0; ix <= nx; ix++) copySkirt(ix) // north
  for (let ix = 0; ix <= nx; ix++) copySkirt(nz * stride + ix) // south
  for (let iz = 1; iz < nz; iz++) copySkirt(iz * stride) // west
  for (let iz = 1; iz < nz; iz++) copySkirt(iz * stride + nx) // east

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.BufferAttribute(nrm, 3, true))
  geo.setAttribute('color', new T.BufferAttribute(col, 3, true))
  if (withFarmDummy) {
    geo.setAttribute('farm', new T.BufferAttribute(new Float32Array(totalCount * 3), 3))
  }
  return { geo, gridCount }
}

/**
 * Reusable multi-level indexed terrain LOD builder (LOD0 10m, LOD1 20m, LOD2 40m).
 * Supports Uint8 normalized vertex colors, shared index buffers, skirts against
 * T-junction cracks, and optional fine-subdivided chunks (e.g. Ch3 paddies).
 */
export function buildTerrainLod(opts: TerrainLodOptions): TerrainLodHandle {
  const {
    terrain,
    heights,
    extent,
    material,
    vertexColor,
    shadeTerrain,
    chunkCells = 40,
    skirtDepth = 4.0,
    detailed,
  } = opts

  const cells = Math.round((extent * 2) / 10)
  const rowStride = cells + 1
  const indexCache = new Map<string, [T.BufferAttribute, T.BufferAttribute, T.BufferAttribute]>()

  const getIndices = (nx: number, nz: number) => {
    const key = `${nx}x${nz}`
    let cached = indexCache.get(key)
    if (!cached) {
      const skirtStart = (nx + 1) * (nz + 1)
      cached = [
        buildChunkIndices(nx, nz, 1, skirtStart),
        buildChunkIndices(nx, nz, 2, skirtStart),
        buildChunkIndices(nx, nz, 4, skirtStart),
      ]
      indexCache.set(key, cached)
    }
    return cached
  }

  const chunks: ChunkEntry[] = []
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
        const { geo } = buildStandardChunkGeometry(
          heights, cells, extent, cx0, cz0, nx, nz, skirtDepth, vertexColor,
        )
        const indices = getIndices(nx, nz)
        geo.setIndex(indices[0])
        geo.computeBoundingBox()
        geo.computeBoundingSphere()

        const patch = new T.Mesh(geo, material)
        patch.receiveShadow = true
        patch.matrixAutoUpdate = false
        patch.updateMatrix()
        terrain.add(patch)

        chunks.push({
          mesh: patch,
          bounds: geo.boundingBox!.clone(),
          level: 0,
          sharedGeo: geo,
          indices,
        })
      } else {
        // Build exact 2.5m subdivided LOD0 (non-indexed) for fine Ch3 cells.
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
        const pos = new Float32Array(triVerts * 3)
        const col = new Uint8Array(triVerts * 3)
        let cursor = 0

        const pushTri = (a: number[], b: number[], c: number[]) => {
          pos[cursor] = a[0]; pos[cursor + 1] = a[1]; pos[cursor + 2] = a[2]
          pos[cursor + 3] = b[0]; pos[cursor + 4] = b[1]; pos[cursor + 5] = b[2]
          pos[cursor + 6] = c[0]; pos[cursor + 7] = c[1]; pos[cursor + 8] = c[2]
          vertexColor(a[0], a[1], a[2], tmpColor)
          col[cursor] = toByte(tmpColor.r); col[cursor + 1] = toByte(tmpColor.g); col[cursor + 2] = toByte(tmpColor.b)
          vertexColor(b[0], b[1], b[2], tmpColor)
          col[cursor + 3] = toByte(tmpColor.r); col[cursor + 4] = toByte(tmpColor.g); col[cursor + 5] = toByte(tmpColor.b)
          vertexColor(c[0], c[1], c[2], tmpColor)
          col[cursor + 6] = toByte(tmpColor.r); col[cursor + 7] = toByte(tmpColor.g); col[cursor + 8] = toByte(tmpColor.b)
          cursor += 9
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
                    pushTri(grid[k - 6], grid[k - 1], grid[k - 5])
                    pushTri(grid[k - 1], grid[k], grid[k - 5])
                  }
                }
              }
            } else {
              const a = land(x, z), b = land(x + 10, z), c = land(x + 10, z + 10), d = land(x, z + 10)
              pushTri(a, d, b)
              pushTri(d, c, b)
            }
          }
        }

        const geo0 = new T.BufferGeometry()
        geo0.setAttribute('position', new T.BufferAttribute(pos, 3))
        geo0.setAttribute('color', new T.BufferAttribute(col, 3, true))
        shadeTerrain(geo0)
        if (overlapsFarm) {
          const farmData = new Float32Array(triVerts * 3)
          for (let i = 0; i < triVerts * 3; i += 3) {
            const fa = detailed.farmAttrs!(pos[i], pos[i + 2])
            if (fa) {
              farmData[i] = fa[0]
              farmData[i + 1] = fa[1]
              farmData[i + 2] = fa[2]
            }
          }
          geo0.setAttribute('farm', new T.BufferAttribute(farmData, 3))
        }
        geo0.computeBoundingBox()
        geo0.computeBoundingSphere()

        // Share one coarse vertex buffer for LOD1 (step=2) and LOD2 (step=4) fallbacks.
        const indices = getIndices(nx, nz)
        const { geo: coarseBase } = buildStandardChunkGeometry(
          heights, cells, extent, cx0, cz0, nx, nz, skirtDepth, vertexColor, overlapsFarm,
        )
        if (overlapsFarm) {
          const pAttr = coarseBase.getAttribute('position')
          const fAttr = coarseBase.getAttribute('farm') as T.BufferAttribute
          for (let i = 0; i < pAttr.count; i++) {
            const fa = detailed.farmAttrs!(pAttr.getX(i), pAttr.getZ(i))
            if (fa) fAttr.setXYZ(i, fa[0], fa[1], fa[2])
          }
        }
        const geo1 = new T.BufferGeometry()
        geo1.setAttribute('position', coarseBase.getAttribute('position'))
        geo1.setAttribute('normal', coarseBase.getAttribute('normal'))
        geo1.setAttribute('color', coarseBase.getAttribute('color'))
        if (overlapsFarm) geo1.setAttribute('farm', coarseBase.getAttribute('farm'))
        geo1.setIndex(indices[1])
        geo1.boundingBox = geo0.boundingBox!.clone()
        geo1.boundingSphere = geo0.boundingSphere!.clone()

        const geo2 = new T.BufferGeometry()
        geo2.setAttribute('position', coarseBase.getAttribute('position'))
        geo2.setAttribute('normal', coarseBase.getAttribute('normal'))
        geo2.setAttribute('color', coarseBase.getAttribute('color'))
        if (overlapsFarm) geo2.setAttribute('farm', coarseBase.getAttribute('farm'))
        geo2.setIndex(indices[2])
        geo2.boundingBox = geo0.boundingBox!.clone()
        geo2.boundingSphere = geo0.boundingSphere!.clone()
        coarseBase.dispose()

        const patch = new T.Mesh(geo0, overlapsFarm ? detailed.farmMaterial! : material)
        if (overlapsFarm) patch.name = 'irrigated-paddies'
        patch.receiveShadow = true
        patch.matrixAutoUpdate = false
        patch.updateMatrix()
        terrain.add(patch)

        chunks.push({
          mesh: patch,
          bounds: geo0.boundingBox!.clone(),
          level: 0,
          geos: [geo0, geo1, geo2],
        })
      }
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
        if (dist > 1150) next = 2
        else if (dist > 520) next = 1
      } else if (cur === 1) {
        if (dist < 460) next = 0
        else if (dist > 1150) next = 2
      } else {
        if (dist < 460) next = 0
        else if (dist < 1040) next = 1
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
