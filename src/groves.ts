import * as T from 'three'
import type { BakedImpostorEntry } from './bakedWorld'
import { buildImpostorFromEntry, createTreeImpostor, impostorKey } from './impostors'

// Collapse dense crowns into a shared distant mesh. Average within each voxel
// instead of snapping to grid centres so twigs do not grow boxy silhouettes.
function distantCrown(source: T.BufferGeometry, grid = 7): T.BufferGeometry {
  if (grid === 7 && source.userData.distant) return source.userData.distant as T.BufferGeometry
  const p = source.getAttribute('position'), col = source.getAttribute('color')
  source.computeBoundingBox()
  const { min, max } = source.boundingBox!
  const remap: number[] = [], vertices: number[] = [], colors: number[] = [], weights: number[] = []
  const cell = new Map<number, number>()
  const coord = (v: number, a: number, b: number) => Math.floor(grid * (v - a) / Math.max(.001, b - a))
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const key = coord(x, min.x, max.x) + 16 * coord(y, min.y, max.y) + 256 * coord(z, min.z, max.z)
    let slot = cell.get(key)
    if (slot === undefined) {
      slot = weights.length
      cell.set(key, slot)
      vertices.push(0, 0, 0)
      colors.push(0, 0, 0)
      weights.push(0)
    }
    remap.push(slot)
    weights[slot]++
    for (let j = 0; j < 3; j++) {
      vertices[slot * 3 + j] += p.getComponent(i, j)
      colors[slot * 3 + j] += col.getComponent(i, j)
    }
  }
  const indices: number[] = []
  const seen = new Set<number>()
  for (let i = 0; i < p.count; i += 3) {
    const a = remap[i], b = remap[i + 1], c = remap[i + 2]
    if (a === b || b === c || a === c) continue
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c)
    const key = lo + 1024 * (a + b + c - lo - hi) + 1048576 * hi
    if (seen.has(key)) continue
    seen.add(key)
    indices.push(a, b, c)
  }
  if (indices.length < 48 || indices.length >= p.count * .8) return source
  const geo = new T.BufferGeometry()
  for (let i = 0; i < vertices.length; i++) {
    vertices[i] /= weights[Math.floor(i / 3)]
    colors[i] /= weights[Math.floor(i / 3)]
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

type HorizonEntry = {
  geometry: T.BufferGeometry
  material?: T.Material
}

// Instance transforms are static; keep full foliage on the approach and use
// hysteresis at the edge. Reflection and shadow passes share the same choice.
export function prepareGroves(
  scene: T.Scene,
  foliage: T.Material,
  extra: T.InstancedMesh[] = [],
  bakedImpostors?: Map<string, BakedImpostorEntry>,
) {
  const sources: T.InstancedMesh[] = []
  scene.traverse(o => {
    if (o instanceof T.InstancedMesh && o.material === foliage && o.count && !o.geometry.index &&
      o.geometry.getAttribute('color') && o.geometry.getAttribute('position').count >= 720) sources.push(o)
  })
  sources.push(...extra)
  const proxies = new Map<T.BufferGeometry, T.BufferGeometry>()
  const horizons = new Map<T.BufferGeometry, HorizonEntry>()
  const warmedSpecies = new Set<T.BufferGeometry>()
  const batches: {
    mesh: T.InstancedMesh
    full: T.BufferGeometry
    low: T.BufferGeometry
    horizon: T.BufferGeometry
    fullMat: T.Material
    horizonMat: T.Material
    isDetailLayer: boolean
    bounds: T.Box3
  }[] = []
  const mat = new T.Matrix4(), color = new T.Color()

  for (const source of sources) {
    const full = source.geometry
    const fullMat = source.material as T.Material
    if (!proxies.has(full)) {
      const hasManualDistant = Boolean(full.userData.distant)
      const proxy = distantCrown(full, 7)
      proxies.set(full, proxy)

      if (proxy.userData.distant) {
        horizons.set(full, { geometry: proxy.userData.distant as T.BufferGeometry })
      } else if (hasManualDistant) {
        horizons.set(full, { geometry: proxy })
      } else {
        const triCount = (proxy.index ? proxy.index.count : proxy.getAttribute('position').count) / 3
        if (triCount > 180) {
          const cached = bakedImpostors?.get(impostorKey(full))
          const impostor = cached ? buildImpostorFromEntry(cached) : createTreeImpostor(full)
          if (impostor) {
            horizons.set(full, { geometry: impostor.geometry, material: impostor.material })
          } else {
            const coarse = distantCrown(full, 4)
            const chosen = coarse !== full && coarse !== proxy ? coarse : proxy
            proxy.userData.distant = chosen
            horizons.set(full, { geometry: chosen })
          }
        } else {
          horizons.set(full, { geometry: proxy })
        }
      }
    }
    const low = proxies.get(full)!
    const hEntry = horizons.get(full)!
    const horizon = hEntry.geometry
    const horizonMat = hEntry.material ?? fullMat

    const verts = full.getAttribute('position').count
    const dense = verts > 4500
    const baseSpan = verts > 12000 ? 180 : dense ? 240 : 420
    const target = verts > 12000 ? 28 : dense ? 65 : 90
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
    for (let i = 0; i < source.count; i++) {
      source.getMatrixAt(i, mat)
      const x = mat.elements[12], z = mat.elements[14]
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (z < minZ) minZ = z
      if (z > maxZ) maxZ = z
    }
    const area = Math.max(1, (maxX - minX) * (maxZ - minZ))
    const spanCap = verts > 4500 && (source.layers.mask & 1) !== 0 ? 240 : 480
    const span = Math.min(spanCap, Math.max(baseSpan, Math.sqrt((area * target) / Math.max(1, source.count))))
    const chunks = new Map<number, number[]>()
    const parent = source.parent!
    source.updateWorldMatrix(true, false)
    for (let i = 0; i < source.count; i++) {
      source.getMatrixAt(i, mat)
      const key = Math.floor(mat.elements[12] / span) * 512 + Math.floor(mat.elements[14] / span)
      let list = chunks.get(key)
      if (!list) chunks.set(key, list = [])
      list.push(i)
    }
    // Already partitioned plantings do not need extra draw calls.
    if (chunks.size < 3 || source.count < (dense ? 50 : 120)) {
      chunks.clear()
      chunks.set(0, Array.from({ length: source.count }, (_, i) => i))
    }
    for (const ids of chunks.values()) {
      let mesh = source
      if (chunks.size > 1) {
        mesh = new T.InstancedMesh(full, fullMat, ids.length)
        mesh.castShadow = source.castShadow
        mesh.receiveShadow = source.receiveShadow
        mesh.name = source.name
        mesh.layers.mask = source.layers.mask
        mesh.applyMatrix4(source.matrix)
        ids.forEach((i, k) => {
          source.getMatrixAt(i, mat)
          mesh.setMatrixAt(k, mat)
          if (source.instanceColor) {
            source.getColorAt(i, color)
            mesh.setColorAt(k, color)
          }
        })
        parent.add(mesh)
      }
      mesh.matrixAutoUpdate = false
      mesh.updateMatrix()
      mesh.updateMatrixWorld(true)
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      if (!warmedSpecies.has(full) && (horizon !== full || horizonMat !== fullMat)) {
        warmedSpecies.add(full)
        mesh.userData.warmupAlts = [
          { geometry: low, material: fullMat },
          { geometry: horizon, material: horizonMat },
        ]
      }
      batches.push({
        mesh,
        full,
        low,
        horizon,
        fullMat,
        horizonMat,
        isDetailLayer: (mesh.layers.mask & 1) === 0,
        bounds: mesh.boundingBox!.clone().applyMatrix4(source.matrixWorld),
      })
      mesh.addEventListener('dispose', () => {
        full.dispose()
        if (low !== full) low.dispose()
        if (horizon !== low && horizon !== full) horizon.dispose()
        if (hEntry.material && hEntry.material !== fullMat) {
          const tex = (hEntry.material as T.MeshLambertMaterial).map
          tex?.dispose()
          hEntry.material.dispose()
        }
      })
    }
    if (chunks.size > 1) parent.remove(source)
  }

  let reflecting = false
  const savedGeo: (T.BufferGeometry | undefined)[] = new Array(batches.length)
  const savedMat: (T.Material | undefined)[] = new Array(batches.length)
  const savedVis: (boolean | undefined)[] = new Array(batches.length)

  const update = (eye: T.Vector3) => {
    for (let i = 0; i < batches.length; i++) {
      const b = batches[i]
      const { mesh, full, low, horizon, fullMat, horizonMat, isDetailLayer, bounds } = b
      const distance = bounds.distanceToPoint(eye)
      // Distance-cull tiny layer-1 scrub chunks with hysteresis.
      if (isDetailLayer) {
        if (mesh.visible && distance > 780) mesh.visible = false
        else if (!mesh.visible && distance < 720) mesh.visible = true
        if (!mesh.visible) continue
      }
      const far = full.getAttribute('position').count > 4500 ? 205 : 550
      let nextGeo: T.BufferGeometry
      if (distance <= (mesh.geometry === full ? far : far * .86)) nextGeo = full
      else nextGeo = distance > (mesh.geometry === horizon ? 560 : 650) ? horizon : low
      if (mesh.geometry !== nextGeo) {
        mesh.geometry = nextGeo
        const nextMat = nextGeo === horizon ? horizonMat : fullMat
        if (mesh.material !== nextMat) mesh.material = nextMat
      }
    }
  }

  function forReflection(active: boolean, eye?: T.Vector3) {
    if (active && !reflecting) {
      reflecting = true
      for (let i = 0; i < batches.length; i++) {
        const { mesh, horizon, horizonMat, isDetailLayer, bounds } = batches[i]
        if (!isDetailLayer) {
          if (eye && bounds.distanceToPoint(eye) > 1750) {
            savedVis[i] = mesh.visible
            mesh.visible = false
            savedGeo[i] = undefined
            savedMat[i] = undefined
          } else if (mesh.geometry !== horizon || mesh.material !== horizonMat) {
            savedGeo[i] = mesh.geometry
            savedMat[i] = mesh.material as T.Material
            mesh.geometry = horizon
            mesh.material = horizonMat
            savedVis[i] = undefined
          } else {
            savedGeo[i] = undefined
            savedMat[i] = undefined
            savedVis[i] = undefined
          }
        } else {
          savedGeo[i] = undefined
          savedMat[i] = undefined
          savedVis[i] = undefined
        }
      }
    } else if (!active && reflecting) {
      reflecting = false
      for (let i = 0; i < batches.length; i++) {
        if (savedGeo[i]) {
          batches[i].mesh.geometry = savedGeo[i]!
          savedGeo[i] = undefined
        }
        if (savedMat[i]) {
          batches[i].mesh.material = savedMat[i]!
          savedMat[i] = undefined
        }
        if (savedVis[i] !== undefined) {
          batches[i].mesh.visible = savedVis[i]!
          savedVis[i] = undefined
        }
      }
    }
  }
  return Object.assign(update, { forReflection })
}
