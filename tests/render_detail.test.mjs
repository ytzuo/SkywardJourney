import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'
const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { oval, bake } = await vite.ssrLoadModule('/src/shapes.ts')
const { reliefNormals } = await vite.ssrLoadModule('/src/relief.ts')
const { prepareGroves } = await vite.ssrLoadModule('/src/groves.ts')
const { climate } = await vite.ssrLoadModule('/src/climate.ts')
const { createFlightTrails } = await vite.ssrLoadModule('/src/effects.ts')
const { plantGeometry, wheatRows, meadow } = await vite.ssrLoadModule('/src/planting.ts')
const { valleyTreeModels, addPalmTree } = await vite.ssrLoadModule('/src/trees.ts')
const { glazedSlope } = await vite.ssrLoadModule('/src/chapter3_geometry.ts')
const { cargoCrane, freightWarehouse } = await vite.ssrLoadModule('/src/chapter3_freight.ts')
const { shrubBelt } = await vite.ssrLoadModule('/src/scrub.ts')
await vite.close()

test('curved silhouettes retain unit normals through nonuniform scale and baking', () => {
  const g = new T.Group()
  assert.ok(oval(g, 0xffffff, 0, 0, 0, 5, 2, 4, 12).geometry.parameters.widthSegments >= 16)
  const n = bake(g).geometry.attributes.normal
  assert.ok(n.normalized && n.array instanceof Int8Array)
  for (let i = 0; i < n.count; i++)
    assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(n, i).length() - 1) < .01)
})

test('relief respects batch boundaries without moving collision surfaces', () => {
  const smooth = reliefNormals(new Float32Array([0,1,2,0,1,2,0,1,2]), 10)
  const normals = [[0,1,0, 0,1,10, 10,2,0], [0,1,0, 0,1,-10, -10,0,0]].map(vertices => {
    const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    smooth(geometry)
    assert.deepEqual([...geometry.attributes.position.array], vertices)
    return new T.Vector3().fromBufferAttribute(geometry.attributes.normal, 0)
  })
  assert.ok(normals[0].x < 0 && normals[0].equals(normals[1]))
})

for (const [rings, edge] of [[16,550],[32,205]]) test('grove hysteresis at '+edge+' metres preserves trees', () => {
  const scene = new T.Scene(), g = new T.Group()
  oval(g, 0x667755, 0, 0, 0, 5, 3, 4, rings)
  const { geometry, material } = bake(g)
  const trees = new T.InstancedMesh(geometry, material, 120)
  for (let i = 0; i < trees.count; i++) trees.setMatrixAt(i, new T.Matrix4().makeTranslation(i % 3 * 900, 0, Math.floor(i / 3)))
  scene.add(trees)
  const update = prepareGroves(scene, material)
  update(new T.Vector3())
  assert.equal(scene.children.reduce((n, o) => n + o.count, 0), trees.count)
  const near = scene.children.find(o => o.geometry === geometry)
  assert.ok(near && scene.children.some(o => o.geometry !== geometry))
  for (const [z, full] of [[edge+32,true],[edge+65,false],[edge+32,false],[edge*.86,true]]) {
    update(new T.Vector3(0, 0, z))
    assert.equal(near.geometry === geometry, full)
  }
})

test('rain responds to forecast and spray responds to speed and reset', () => {
  const scene = new T.Scene(), sky = climate(scene), camera = new T.PerspectiveCamera()
  const rain = scene.getObjectByName('wind-rain')
  sky.options.forecast = 3
  sky.update(10, camera)
  assert.equal(rain.geometry.instanceCount, 3200)
  sky.options.forecast = 1
  sky.update(11, camera)
  assert.equal(rain.visible, false)
  const trails = createFlightTrails(scene), plane = new T.Group()
  const spray = scene.getObjectByName('sprayMesh')
  const active = () => spray.age.array.some(t => t < 1)
  for (const speed of [0, 35]) {
    trails.update(1/30, plane, speed, 0, 0, false, true, true)
    assert.equal(active(), speed > 0)
  }
  trails.reset()
  assert.equal(active(), false)
})

test('grain height, rooted rows and seed-stable meadow streaming', () => {
  const heights = ['grass','rice','wheat'].map(kind => {
    const g = plantGeometry(kind)
    g.computeBoundingBox()
    return g.boundingBox.max.y
  })
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2])
  const scene = new T.Scene(), sky = climate(scene)
  wheatRows(scene, sky.uniforms, x => x / 10)
  const rows = scene.getObjectByName('wheat-ears'), m = new T.Matrix4()
  assert.ok(rows.count > 3000 && rows.count <= rows.instanceMatrix.count)
  for (let i=0; i<rows.count; i++) {
    rows.getMatrixAt(i,m)
    assert.ok(Math.abs(m.elements[13]-m.elements[12]/10)<.00001)
  }
  const tick = meadow(scene,sky.uniforms,()=>4,(x,z)=>x>5 && z>5)
  const eye = new T.Vector3()
  tick(eye)
  const batch = scene.getObjectsByProperty('name','meadow').find(o=>o.count>0)
  const before = batch.instanceMatrix.array.slice(0,batch.count*16)
  tick(eye.set(-600,12,-200))
  assert.equal(batch.count,0)
  tick(eye.set(0,12,0))
  assert.deepEqual(batch.instanceMatrix.array.slice(0,batch.count*16),before)
})

test('glazed tiles have real raised ribs and overlapping lips', () => {
  const roof = new T.Group()
  glazedSlope(roof,0x238276,8,14,(u,v)=>[u*14,0,v*8])
  const p = roof.getObjectByName('glazed-slope').geometry.attributes.position
  const levels = new Set(), joints = new Map()
  for(let i=0;i<p.count;i++){
    if(p.getZ(i)===0) levels.add(p.getY(i))
    if(p.getX(i)===0 && p.getZ(i)<8) {
      const z=p.getZ(i)
      if(!joints.has(z)) joints.set(z,new Set())
      joints.get(z).add(p.getY(i))
    }
  }
  assert.ok(levels.size>=3 && Math.max(...levels)>.15)
  assert.ok([...joints.values()].filter(s=>s.size===2).length>=8)
})

test('valley crowns and pinnate palms have finite baked geometry', () => {
  const palm = new T.Group()
  addPalmTree(palm,0,0,0,1,0)
  const species = [...valleyTreeModels(),bake(palm)]
  for (const tree of species) {
    const g=tree.geometry
    assert.ok(g.attributes.position.count>1200)
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    assert.equal(g.attributes.normal.count,g.attributes.position.count)
  }
})

test('winch follows the clock, keeps the sling above deck and the store off the fairway', () => {
  const quay=new T.Group(), moving=new T.Group()
  const tick=cargoCrane(quay,moving,-2,24,0)
  const sling=moving.getObjectByName('spice-sling')
  const bounds=new T.Box3()
  for(let t=0;t<36;t+=.2){
    tick(t)
    moving.updateMatrixWorld()
    bounds.setFromObject(sling)
    assert.ok(bounds.min.y>.4 && bounds.max.x<19 && bounds.min.z>15 && bounds.max.z<33)
  }
  tick(0)
  assert.equal(sling.position.y,1.92)
  freightWarehouse(quay)
  bounds.setFromObject(quay.getObjectByName('spice-warehouse'))
  assert.ok(bounds.max.x<=-5 && bounds.max.z<=82 && bounds.min.z>=33-0.3)
})

test('scrub follows a mountain slope without entering excluded or cliff terrain', () => {
  const scene=new T.Scene(), material=new T.MeshStandardMaterial()
  const h=(x,z)=>90+.24*x
  const heights=Float32Array.from({length:51**2},(_,i)=>h(i%51*10-250,0))
  shrubBelt(scene,material,'valley',heights,h,(x,z)=>z>30)
  const m=new T.Matrix4()
  assert.ok(scene.children.length>0)
  for(const batch of scene.children) for(let i=0;i<batch.count;i++){
    batch.getMatrixAt(i,m)
    const [x,y,z]=new T.Vector3().setFromMatrixPosition(m).toArray()
    assert.ok(z>30 && y<h(x,z) && y>h(x,z)-.25 && m.elements[4]<0)
  }
  const cliff=new T.Scene()
  shrubBelt(cliff,material,'salt',heights,(x,z)=>x*2+30,()=>true)
  assert.equal(cliff.children.length,0)
})

test('clear morning light keeps directional contrast without midday sky fill',()=>{
  for(const region of ['valley','salt','islands']){
    const scene=new T.Scene(), sky=climate(scene,2000,true,region)
    const camera=new T.PerspectiveCamera()
    const fill=scene.getObjectByProperty('isHemisphereLight',true)
    const sun=scene.getObjectByProperty('isDirectionalLight',true)
    sky.options.forecast=1
    sky.options.period=2
    sky.update(0,camera)
    const noon=fill.intensity
    sky.options.period=1
    sky.update(0,camera)
    const morning=fill.intensity
    assert.ok(morning<noon*.55 && morning>.45)
    assert.ok(sun.intensity>4*morning && sun.castShadow)
    sky.options.period=4
    sky.update(0,camera)
    assert.ok(fill.intensity<morning)
  }
})

test('idle cruise stops trail uploads, wakes on demand and drains water spray', () => {
  const scene = new T.Scene(), plane = new T.Group()
  const trails = createFlightTrails(scene)
  const spray = scene.getObjectByName('sprayMesh')
  const ribbons = scene.children.filter(o => o !== spray)
  const versions = () => [spray.age.version, spray.instanceMatrix.version,
    ...ribbons.map(o => o.geometry.attributes.position.version)]
  const tick = active => trails.update(1/30, plane, 22, 0, 0, active, true, active)
  const idle = versions()
  tick(false)
  assert.deepEqual(versions(), idle)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 60; i++) tick(true)
    tick(false)
    assert.ok(scene.children.every(o => o.visible))
    for (let i = 0; i < 60; i++) tick(false)
    assert.ok(scene.children.every(o => !o.visible))
    assert.ok(spray.age.array.every(t => t === 1))
    const drained = versions()
    tick(false)
    assert.deepEqual(versions(), drained)
  }
})
