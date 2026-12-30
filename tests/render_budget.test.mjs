import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { climate } = await vite.ssrLoadModule('/src/climate.ts')
const { arcadeStreet } = await vite.ssrLoadModule('/src/chapter3_streets.ts')
const { snowPineModel } = await vite.ssrLoadModule('/src/trees.ts')
const { prepareGroves } = await vite.ssrLoadModule('/src/groves.ts')
const { finish } = await vite.ssrLoadModule('/src/surfaces.ts')
const { createWater, detailLayer } = await vite.ssrLoadModule('/src/water.ts')
await vite.close()

test('alternate passes only in continuous flight, refresh both after changes', () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const sky = climate(scene)
  const { shadow } = scene.children.find(o => o.isDirectionalLight)
  assert.equal(shadow.autoUpdate, false)
  function passes(t) {
    const { refreshReflection } = sky.update(t, camera)
    const result = [shadow.needsUpdate, refreshReflection]
    shadow.needsUpdate = false // cleared after a successful shadow render
    return result
  }
  assert.deepEqual(passes(0), [true, true])
  assert.deepEqual(passes(.02), [true, false])
  assert.deepEqual(passes(.04), [false, true])
  assert.deepEqual(passes(.04), [true, true])
  camera.rotation.y = 1
  assert.deepEqual(passes(.06), [true, true])
  camera.position.x += 10
  assert.deepEqual(passes(.08), [true, true])
  sky.options.period = 4
  assert.deepEqual(passes(.1), [true, true])
  camera.zoom = 2
  camera.updateProjectionMatrix()
  assert.deepEqual(passes(.12), [true, true])
  assert.deepEqual(passes(.3), [true, true])
})

test('distant street ornaments return at close range or through a zoom lens', () => {
  const root = new T.Group()
  const shops = arcadeStreet(root, new T.MeshStandardMaterial())
  const district = new T.Group()
  for (const x of [10, 500]) for (const size of [1, 5]) {
    const part = new T.Mesh(new T.BoxGeometry(size, size, size), new T.MeshStandardMaterial())
    part.position.x = x
    district.add(part)
  }
  shops.bakeDistrict(district)
  const camera = new T.PerspectiveCamera(54)
  shops.updateDetail(camera)
  assert.equal(district.children.length, 2)
  const [near, far] = district.children.map(m => m.geometry)
  assert.equal(near.drawRange.count, Infinity)
  assert.equal(far.drawRange.count, 36)
  assert.equal(far.attributes.finish.count, 72)
  camera.zoom = 3
  camera.updateProjectionMatrix()
  shops.updateDetail(camera)
  assert.equal(far.drawRange.count, Infinity)
  camera.zoom = 1
  camera.updateProjectionMatrix()
  for (const [x, count] of [[170, Infinity], [100, 36], [170, 36], [220, Infinity]]) {
    camera.position.x = x
    shops.updateDetail(camera)
    assert.equal(far.drawRange.count, count)
  }
})

test('snow forest has three levels and returns to full detail on approach', () => {
  const scene = new T.Scene()
  const { material, geometry } = snowPineModel()
  const trees = new T.InstancedMesh(geometry, material, 1)
  scene.add(trees)
  const update = prepareGroves(scene, material)
  const count = z => {
    update(new T.Vector3(0, 0, z))
    return trees.geometry.attributes.position.count
  }
  const full = count(0), mid = count(400), far = count(800)
  assert.ok(full > mid && mid > far && far > 0)
  assert.equal(count(610), far)
  assert.equal(count(450), mid)
  assert.equal(count(0), full)
})

test('slow simulation steps alternate until a discontinuity', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const sky = climate(scene)
  const { shadow } = scene.children.find(o => o.isDirectionalLight)
  let time = 0
  function step(dt) {
    time += dt
    shadow.needsUpdate = false
    const { refreshReflection } = sky.update(time, camera)
    return [shadow.needsUpdate, refreshReflection]
  }
  const both = [true, true]
  assert.deepEqual(step(0), both)
  for (const dt of [.05, .06]) for (let i = 0; i < 8; i++)
    assert.deepEqual(step(dt), [i % 2 === 0, i % 2 !== 0])
  for (const dt of [1, 0, -.1]) assert.deepEqual(step(dt), both)
  sky.options.forecast = 3
  assert.deepEqual(step(.06), both)
  camera.rotation.y += .5
  assert.deepEqual(step(.06), both)
  camera.position.z += 25
  assert.deepEqual(step(.05), both)
})

test('small lit parts survive distant facade trimming', () => {
  const group = new T.Group()
  const mat = new T.MeshStandardMaterial()
  const shops = arcadeStreet(group, mat)
  const district = new T.Group()
  group.add(district)
  for (const size of [5, .6, .6]) {
    const part = new T.Mesh(new T.BoxGeometry(size, size, size), mat)
    part.position.x = 800
    district.add(part)
  }
  finish(district.children[2], 'lit')
  shops.bakeDistrict(district)
  shops.updateDetail(new T.PerspectiveCamera())
  const g = district.children[0].geometry
  assert.equal(g.attributes.position.count, 108)
  assert.equal(g.drawRange.count, 72)
  for (let i = 0; i < 108; i++)
    assert.equal(g.attributes.finish.getZ(i) === 6, i >= 36 && i < 72)
})

test('shared rows use distance to nearest island including approaches from either side', () => {
  const root = new T.Group()
  const shops = arcadeStreet(root, new T.MeshStandardMaterial())
  for (const x of [-1000, 1000]) {
    const area = new T.Group()
    root.add(area)
    shops.place(area, x, 0, 0, 0)
  }
  shops.build()
  const rows = root.getObjectsByProperty('name', 'straits-row')
  assert.equal(rows.length, 2)
  const g = rows[0].geometry
  assert.equal(rows[1].geometry, g)
  const camera = new T.PerspectiveCamera()
  for (const x of [0, -1000, 0, 1000]) {
    camera.position.x = x
    shops.updateDetail(camera)
    if (x === 0) assert.ok(g.drawRange.count > 0 && g.drawRange.count < g.attributes.position.count)
    else assert.equal(g.drawRange.count, Infinity)
  }
})

test('climate enables detailLayer and water disables it with reflection hook restoration', () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(54, 16 / 9, 0.1, 3000)
  camera.layers.set(0)
  camera.position.set(0, 60, 120)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
  const sky = climate(scene)
  sky.update(0, camera)
  assert.equal(camera.layers.isEnabled(detailLayer), true)

  const heights = new Float32Array(11 * 11).fill(-10)
  const water = createWater(heights, sky.uniforms, [], false, 25)
  const events = []
  water.setReflectionHook((active) => events.push(active))
  const origRender = water.surface.onBeforeRender
  const renderer = {
    getDrawingBufferSize: (out) => out.set(800, 600),
    extensions: { has: () => true },
    getRenderTarget: () => null,
    setRenderTarget: () => {},
    render: () => {
      assert.deepEqual(events, [true])
      assert.equal(water.surface.getReflectionCamera(camera).layers.isEnabled(detailLayer), false)
    },
    xr: { enabled: false },
    shadowMap: { autoUpdate: false },
    autoClear: true,
    state: { buffers: { depth: { setMask: () => {} } }, viewport: () => {} },
  }
  water.surface.updateMatrixWorld()
  origRender.call(water.surface, renderer, scene, camera, water.surface.geometry, water.surface.material, null)
  assert.deepEqual(events, [true, false])
  assert.equal(water.surface.getReflectionCamera(camera).layers.isEnabled(detailLayer), false)
  assert.equal(camera.layers.isEnabled(detailLayer), true)
})

test('prepareGroves preserves layers, avoids sparse shattering, and swaps layer-0 for reflection', () => {
  const scene = new T.Scene()
  const mat = new T.MeshStandardMaterial()
  const makeGeo = (verts) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(verts * 3), 3))
    g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(verts * 3).fill(0.5), 3))
    return g
  }
  const treeFull = makeGeo(900), treeFar = makeGeo(120)
  treeFull.userData.distant = treeFar
  const trees = new T.InstancedMesh(treeFull, mat, 144)
  for (let i = 0; i < 144; i++) {
    trees.setMatrixAt(i, new T.Matrix4().makeTranslation((i % 12) * 350 - 1900, 0, Math.floor(i / 12) * 350 - 1900))
  }
  const scrubFull = makeGeo(900), scrubFar = makeGeo(120)
  scrubFull.userData.distant = scrubFar
  const scrub = new T.InstancedMesh(scrubFull, mat, 144)
  scrub.layers.set(detailLayer)
  for (let i = 0; i < 144; i++) {
    scrub.setMatrixAt(i, new T.Matrix4().makeTranslation((i % 12) * 350 - 1900, 0, Math.floor(i / 12) * 350 - 1900))
  }
  scene.add(trees, scrub)
  const update = prepareGroves(scene, mat)
  const treeBatches = scene.children.filter((o) => o.geometry === treeFull)
  const scrubBatches = scene.children.filter((o) => o.geometry === scrubFull)
  assert.ok(treeBatches.length > 1 && treeBatches.length < 100)
  assert.ok(scrubBatches.length > 1 && scrubBatches.every((b) => b.layers.mask === scrub.layers.mask))

  update(new T.Vector3(0, 0, 0))
  const beforeTrees = treeBatches.map((b) => b.geometry)
  const beforeScrub = scrubBatches.map((b) => b.geometry)
  update.forReflection(true)
  assert.ok(treeBatches.every((b) => b.geometry === treeFar))
  assert.deepEqual(scrubBatches.map((b) => b.geometry), beforeScrub)
  update.forReflection(false)
  assert.deepEqual(treeBatches.map((b) => b.geometry), beforeTrees)
})

test('arcadeStreet.forReflection trims nearby streets and restores draw ranges', () => {
  const root = new T.Group()
  const shops = arcadeStreet(root, new T.MeshStandardMaterial())
  const district = new T.Group()
  for (const size of [5, 1]) {
    const part = new T.Mesh(new T.BoxGeometry(size, size, size), new T.MeshStandardMaterial())
    part.position.x = 10
    district.add(part)
  }
  shops.bakeDistrict(district)
  const camera = new T.PerspectiveCamera(54)
  shops.updateDetail(camera)
  const g = district.children[0].geometry
  assert.equal(g.drawRange.count, Infinity)
  shops.forReflection(true)
  assert.equal(g.drawRange.count, 36)
  shops.forReflection(false)
  assert.equal(g.drawRange.count, Infinity)
})
