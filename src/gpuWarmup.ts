import * as T from 'three'
import { detailLayer } from './water'

type WarmupAlt = {
  geometry: T.BufferGeometry
  material: T.Material
}

type SavedObject = {
  obj: T.Object3D
  frustumCulled: boolean
  visible: boolean
  instCount?: number
  geoInstCount?: number
}

type SavedSwap = {
  mesh: T.Mesh
  geometry: T.BufferGeometry
  material: T.Material | T.Material[]
}

const TEX_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap'] as const

function initMaterialTextures(renderer: T.WebGLRenderer, mat: T.Material | T.Material[]) {
  const list = Array.isArray(mat) ? mat : [mat]
  for (const m of list) {
    const rec = m as unknown as Record<string, unknown>
    for (const key of TEX_KEYS) {
      const tex = rec[key]
      if (tex instanceof T.Texture) renderer.initTexture(tex)
    }
    const uniforms = (m as T.ShaderMaterial).uniforms
    if (uniforms) {
      for (const u of Object.values(uniforms)) {
        if (u?.value instanceof T.Texture) renderer.initTexture(u.value)
      }
    }
  }
}

/**
 * Full GPU pre-warm executed behind the loading overlay:
 * 1) Uploads all static geometry VBO/IBOs (even off-camera islands) into VRAM.
 * 2) Forces compilation of hidden meshes, detailLayer, shadow, water reflection,
 *    and tree impostor / LOD alternate shader variants so hard maneuvers never hitch.
 */
export function warmupSceneGpu(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  cam: T.PerspectiveCamera,
) {
  const rt = new T.WebGLRenderTarget(16, 16, {
    depthBuffer: true,
    stencilBuffer: false,
  })
  const prevTarget = renderer.getRenderTarget()
  const prevAutoClear = renderer.autoClear
  const prevShadowAuto = renderer.shadowMap.autoUpdate
  const prevLayerMask = cam.layers.mask

  const savedObjects: SavedObject[] = []
  const altMeshes: { mesh: T.Mesh; alts: WarmupAlt[] }[] = []
  const savedSwaps: SavedSwap[] = []
  const waters: T.Object3D[] = []
  const seenMats = new Set<T.Material>()

  try {
    cam.layers.enable(detailLayer)
    scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line)) return
      const geo = obj.geometry as T.BufferGeometry | undefined
      const saved: SavedObject = { obj, frustumCulled: obj.frustumCulled, visible: obj.visible }
      savedObjects.push(saved)
      if (obj.name === 'water') waters.push(obj)

      obj.frustumCulled = false
      // Temporarily bump empty instanced pools (e.g. meadow, spray, rain) to 1
      // so their shaders compile during warmup instead of on first flight use.
      if (obj instanceof T.InstancedMesh && obj.count === 0 && obj.instanceMatrix.count >= 1) {
        saved.instCount = obj.count
        obj.count = 1
        obj.visible = true
      } else if (geo instanceof T.InstancedBufferGeometry && geo.instanceCount === 0) {
        saved.geoInstCount = geo.instanceCount
        geo.instanceCount = 1
        obj.visible = true
      } else if (geo) {
        obj.visible = true
      }

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of mats) {
        if (m && !seenMats.has(m)) {
          seenMats.add(m)
          initMaterialTextures(renderer, m)
        }
      }

      if (obj instanceof T.Mesh && Array.isArray(obj.userData.warmupAlts)) {
        const alts = obj.userData.warmupAlts as WarmupAlt[]
        altMeshes.push({ mesh: obj, alts })
        for (const alt of alts) {
          if (alt.material && !seenMats.has(alt.material)) {
            seenMats.add(alt.material)
            initMaterialTextures(renderer, alt.material)
          }
        }
      }
    })

    // Compile any remaining materials on count=0 dynamic meshes (e.g. rain/smoke).
    renderer.compile(scene, cam)

    // Pass 1: upload all VBOs/IBOs and compile shadow + water reflection variants.
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    renderer.setRenderTarget(rt)
    renderer.render(scene, cam)

    // Pass 2: swap deduplicated LOD/impostor alternates to compile & upload them too.
    if (altMeshes.length) {
      for (const w of waters) w.visible = false
      let maxAlts = 0
      for (const item of altMeshes) {
        savedSwaps.push({
          mesh: item.mesh,
          geometry: item.mesh.geometry,
          material: item.mesh.material,
        })
        if (item.alts.length > maxAlts) maxAlts = item.alts.length
      }
      renderer.shadowMap.needsUpdate = false
      for (let i = 0; i < maxAlts; i++) {
        let swapped = false
        for (const item of altMeshes) {
          const alt = item.alts[i]
          if (!alt) continue
          item.mesh.geometry = alt.geometry
          item.mesh.material = alt.material
          item.mesh.visible = true
          swapped = true
        }
        if (swapped) renderer.render(scene, cam)
      }
    }
    renderer.compile(scene, cam)
  } finally {
    for (const s of savedSwaps) {
      s.mesh.geometry = s.geometry
      s.mesh.material = s.material
    }
    for (const s of savedObjects) {
      s.obj.frustumCulled = s.frustumCulled
      s.obj.visible = s.visible
      if (s.instCount !== undefined && s.obj instanceof T.InstancedMesh) {
        s.obj.count = s.instCount
      }
      if (s.geoInstCount !== undefined) {
        const g = (s.obj as T.Mesh).geometry
        if (g instanceof T.InstancedBufferGeometry) g.instanceCount = s.geoInstCount
      }
    }
    cam.layers.mask = prevLayerMask
    renderer.shadowMap.autoUpdate = prevShadowAuto
    renderer.autoClear = prevAutoClear
    renderer.setRenderTarget(prevTarget)
    rt.dispose()
  }
}
