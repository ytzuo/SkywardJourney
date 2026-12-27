import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'
const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { surfaceHeight } = await vite.ssrLoadModule('/src/world.ts')
const { campSite, lanes, villageLots, onLane, walkLane } = await vite.ssrLoadModule('/src/lakeside.ts')
const { airMailMissions } = await vite.ssrLoadModule('/src/mail.ts')
const { flyFormation, tropicalFlock } = await vite.ssrLoadModule('/src/flocks.ts')
await vite.close()

test('tea parcel lands at the dry tent clearing, and both bridge paths meet the deck', () => {
  const { target } = airMailMissions.find(m => m.id === 'skymill_to_camp')
  for (const x of [-8,0,8]) for (const z of [-8,0,8])
    assert.ok(Math.abs(surfaceHeight(target.x+x,target.z+z)-campSite.y)<0.1)
  for (const lane of lanes.slice(1)) {
    const [x,z] = lane.at(-1)
    assert.ok(Math.abs(surfaceHeight(x,z)+0.42-24.75)<0.2)
  }
  assert.ok(surfaceHeight(79,105)<2)
})
test('village lots clear lanes and neighbours, and walkers stay on dry paths', () => {
  const lots = villageLots(surfaceHeight)
  assert.equal(new Set(lots.map(l=>l.variant)).size,4)
  for (const a of lots) {
    assert.ok(!onLane(a.x,a.z,12))
    for (const b of lots) if (a!==b) assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=19)
  }
  const p=new T.Vector3(), tangent=p.clone()
  for(let i=0;i<200;i++) {
    walkLane(i,1,p,tangent)
    assert.ok(surfaceHeight(p.x,p.z)>0 && onLane(p.x,p.z,2))
  }
})
test('gulls and flamingos keep their V behind the leader through a full orbit', () => {
  const lead = new T.Group(), wing = new T.Group(), wings=[new T.Group(),new T.Group()]
  for(const pink of [true,false]) for(let t=0;t<40;t++) {
    flyFormation(lead,wings,0,t,pink)
    flyFormation(wing,wings,5,t,pink)
    const local=lead.worldToLocal(wing.position.clone())
    assert.ok(local.z>12 && local.x>18)
  }
})
test('tropical bird calls follow the leader, wings move and animation rewinds exactly', () => {
  for(const kind of ['gull','hornbill']) {
    const g=new T.Group()
    const flock=tropicalFlock(g,kind,[[0,10,0]],()=>32)
    const [body,left,right]=g.children
    const initial=left.instanceMatrix.array.slice()
    flock.animate(4)
    const m=new T.Matrix4()
    body.getMatrixAt(0,m)
    assert.ok(new T.Vector3().setFromMatrixPosition(m).distanceTo(flock.calls[0]) < 0.001)
    assert.ok(flock.calls[0].y>32)
    assert.notDeepEqual(left.instanceMatrix.array,right.instanceMatrix.array)
    flock.animate(0)
    assert.deepEqual(initial,left.instanceMatrix.array)
  }
})

test('tropical birds face their 3D travel direction and reuse paused instance buffers', () => {
  for (const kind of ['gull', 'hornbill']) {
    const group = new T.Group()
    const flock = tropicalFlock(group, kind, [[50, 32, 35], [120, 26, 220]], () => 0)
    const [body] = group.children
    const matrix = new T.Matrix4()
    function positions(t) {
      flock.animate(t)
      return Array.from({ length: body.count }, (_, i) => {
        body.getMatrixAt(i, matrix)
        return new T.Vector3().setFromMatrixPosition(matrix)
      })
    }
    for (let t = 0; t < 36; t += .5) {
      const before = positions(t - .02), after = positions(t + .02)
      flock.animate(t)
      for (let i = 0; i < body.count; i++) {
        body.getMatrixAt(i, matrix)
        const beak = new T.Vector3(0, 0, -1).transformDirection(matrix)
        assert.ok(beak.dot(after[i].sub(before[i]).normalize()) > .99999)
      }
      const versions = group.children.map(m => m.instanceMatrix.version)
      flock.animate(t)
      assert.deepEqual(group.children.map(m => m.instanceMatrix.version), versions)
    }
  }
})
