import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { Ch2StampTracker, ch2StampIds, ch2SubjectIds, ch2MailIds, chapter2Progress } = await vite.ssrLoadModule('/src/chapter.ts')
const { SkywardStore } = await vite.ssrLoadModule('/src/storage.ts')
const { moonSpan, buildMoonLake } = await vite.ssrLoadModule('/src/chapter2_moon.ts')
const { ch2SurfaceHeight: height } = await vite.ssrLoadModule('/src/chapter2_terrain.ts')
const { mirrorRoads, moonFork } = await vite.ssrLoadModule('/src/roads.ts')
const { seaplane } = await vite.ssrLoadModule('/src/plane.ts')
await vite.close()

test('Moon arch is open in both directions, with no award over the deck or through a pier', () => {
  const group = new T.Group()
  buildMoonLake(group, height)
  group.updateMatrixWorld()
  const {x,z} = moonSpan
  for (const dir of [-1,1]) {
    const fly = (offset,y) => {
      const tracker = new Ch2StampTracker()
      const p = new T.Vector3(x+offset,y,z-12*dir)
      tracker.step(0.1,p,-5)
      p.z += 24*dir
      return tracker.step(0.1,p,-5).includes('ch2_moon_bridge')
    }
    for (const offset of [-5.6,0,5.6]) {
      const ray = new T.Raycaster(new T.Vector3(x+offset,15,z-12*dir),new T.Vector3(0,0,dir),0,24)
      assert.equal(ray.intersectObject(group).length,0)
    }
    assert.ok(fly(0,15))
    assert.ok(!fly(0,29))
    assert.ok(!fly(29,8))
    assert.ok(!fly(0,0.72))
  }
})

test('legacy six-stamp saves keep delivery, pictures, paint and seaplane eligibility', () => {
  const old = new SkywardStore()
  for (const id of ch2SubjectIds) old.photos.set(id,{src:'data:image/jpeg;base64,abc',date:'2026/12/25',stars:2})
  for (const id of ch2MailIds) old.deliveries.set(id,'2026/12/25')
  for (const id of ch2StampIds) if (id !== 'ch2_moon_bridge') old.stamps.set(id,'2026/12/25')
  const restored = new SkywardStore()
  const result = restored.importBackup({...old.exportBackup(),monoPaint:'绯樱粉白'},ch2SubjectIds,ch2MailIds)
  assert.ok(result.ok)
  assert.equal(restored.monoPaint,'赤陶青釉')
  assert.ok(restored.deliveries.has('ch2_to_sakura'))
  assert.equal(restored.photos.get('sakurainn').stars,2)
  assert.ok(restored.isSeaplaneUnlocked())
  restored.stamps.delete('ch2_gold_shot')
  restored.stamps.set('ch2_moon_bridge','2026/12/26')
  assert.ok(!chapter2Progress(restored.photos,restored.stamps,restored.deliveries).unlocked)
})

test('three level approaches meet the moon pass with clear verges', () => {
  const ends = mirrorRoads.roads.flatMap(r=>[r.stations[0],r.stations.at(-1)])
    .filter(p=>Math.hypot(p.x,p.z-moonFork.z)<16)
  assert.equal(ends.length,3)
  for (const p of ends) {
    assert.equal(p.y,moonFork.y)
    assert.ok(Math.abs(height(p.x,p.z)-p.y)<1)
  }
  assert.ok(mirrorRoads.near(0,moonFork.z,1))
})

test('lake roads stay above the triangulated ground across both shoulders', () => {
  const roads = mirrorRoads.roads.filter(road => road.style === 'moon')
  assert.equal(roads.length, 4)
  for (const { stations } of roads) {
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i]
      if (a.bridge || b.bridge) continue
      const dx = b.x - a.x, dz = b.z - a.z
      const length = Math.hypot(dx, dz)
      for (const side of [-4, 0, 4]) {
        const x = b.x + dz * side / length
        const z = b.z - dx * side / length
        const clearance = b.y - height(x, z)
        assert.ok(clearance > 0 && clearance < 1, `road clearance ${clearance} at ${x}, ${z}`)
      }
    }
  }
})

test('seaplane has a fine entry, wide cabin and working waterline, paint restores every surface', () => {
  const sea = seaplane()
  const meshes = []
  sea.plane.traverse(o=>{if(o.geometry?.attributes.color) meshes.push(o.geometry.attributes.color)})
  const snapshot = () => meshes.map(a=>a.array.slice())
  const original = snapshot()
  sea.paint([0x24705a,0xffdb55])
  assert.notDeepEqual(snapshot()[0], original[0])
  sea.paint()
  assert.deepEqual(snapshot(),original)
  const hull = sea.plane.children[0].children[0].geometry.attributes.position
  let nose=0, beam=0, keel=0
  for(let i=0;i<hull.count;i++){
    const x=Math.abs(hull.getX(i)), y=hull.getY(i), z=hull.getZ(i)
    if(z < -3.25) nose=Math.max(nose,x)
    if(y<0.42 && y>0 && Math.abs(z+1.2)<0.05) beam=Math.max(beam,x)
    keel=Math.min(keel,y)
  }
  assert.ok(nose<0.15 && beam>0.68)
  assert.ok(keel < -0.72 && keel > -0.9)
})

test('Moon town uses separate metre-scaled finishes on walls, lime render and terraces', () => {
  const district = new T.Group()
  buildMoonLake(district, height)
  const homes=district.getObjectsByProperty('name','moon-home')
  assert.ok(homes.length>=70)
  for(const side of [-1,1]){
    assert.ok(homes.filter(o=>side*o.position.z>85).length>=20)
  }
  for(const {position:{x,y,z}} of homes){
    assert.ok(Math.abs(height(x,z+moonSpan.z)+.5-y)<1e-5)
    assert.ok(!mirrorRoads.near(x,z+moonSpan.z,10), 'house on approach '+x+','+z)
  }
  const surfaces = new Set()
  district.traverse(o => {
    const finish = o.geometry?.attributes.finish
    if (!finish) return
    for (let i=0; i<finish.count; i++) {
      if (finish.getZ(i)<9) continue
      assert.ok(Number.isFinite(finish.getX(i)) && Number.isFinite(finish.getY(i)))
      surfaces.add(finish.getZ(i))
    }
  })
  assert.deepEqual([...surfaces].sort((a,b)=>a-b),[9,10,11])
})
