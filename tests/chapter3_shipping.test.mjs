import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { ch3SurfaceHeight: height, ch3Clearance, ch3Departures, ch3Extent } = await vite.ssrLoadModule(
  '/src/chapter3_terrain.ts',
)
const { pinisiRoute, junkRoute, ferryRoute, sampleSeaRoute } = await vite.ssrLoadModule('/src/chapter3_ships.ts')
const { createChapter3World } = await vite.ssrLoadModule('/src/chapter3.ts')
const { chapters, Ch3StampTracker } = await vite.ssrLoadModule('/src/chapter.ts')
await vite.close()

test('all three inter-island shipping routes remain strictly in deep water without running aground', () => {
  const routes = [
    ['pinisi', pinisiRoute],
    ['junk', junkRoute],
    ['ferry', ferryRoute],
  ]
  for (const [key, spec] of routes) {
    for (let t = 0; t <= spec.cycle; t += 1.5) {
      const p = sampleSeaRoute(key, t)
      const h = height(p.x, p.z)
      assert.ok(h < -4.5, `${key} route ran shallow at t=${t} (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) h=${h.toFixed(2)}`)
    }
  }
})

test('sea arch channel, split gate plaza, and all five departure clearances are valid', () => {
  // Broken Beach Sea Arch open navigable channel
  for (let z = -1435; z <= -1345; z += 5) {
    assert.ok(height(-290, z) < -6, `sea arch channel blocked at z=${z}`)
  }
  assert.ok(height(-368, -1390) > 25, 'left karst arch pier too low')
  assert.ok(height(-212, -1390) > 25, 'right karst arch pier too low')

  // Giant Candi Bentar Split Gate level sacred terrace
  assert.ok(Math.abs(height(-1440, 20) - 24) < 2, 'split gate plaza height drifted')

  // All 5 departures start safely above terrain clearance
  for (const dep of ch3Departures) {
    const clear = ch3Clearance(dep.x, dep.z)
    assert.ok(dep.y > clear + 25, `departure ${dep.name} too low: y=${dep.y}, ground=${clear}`)
  }
})

test('Chapter 3 world builds 16 subjects, animates maritime fleet, and covers all four ocean horizons', () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const world = createChapter3World(scene)

  // Verify 16 subjects match ch3 route definitions exactly
  const routeIds = chapters.ch3.routes.flatMap((r) => r.ids)
  assert.equal(routeIds.length, 16)
  assert.equal(world.items.length, 16)
  for (const id of routeIds) {
    assert.ok(world.items.some((it) => it.id === id), `missing subject ${id}`)
  }

  // Verify Pinisi Schooner & Red-Head Junk move and Pinisi remains dynamic mail target
  const pinisi = scene.getObjectByName('pinisi-schooner')
  const junk = scene.getObjectByName('red-head-junk')
  assert.ok(pinisi, 'missing pinisi-schooner')
  assert.ok(junk, 'missing red-head-junk')

  const canoes = scene.getObjectsByProperty('name', 'jukung-outrigger')
  assert.equal(canoes.length, 4)
  for (let t = 0; t <= 48; t += 0.4) {
    world.animate(t, camera)
    for (const boat of canoes) {
      const { x, z } = boat.position
      assert.ok(height(x, z) < -1.5, `outrigger too close to land at ${x}, ${z}`)
    }
  }
  const positions = new Set()
  for (const t of [0, 30, 85, 145, 205]) {
    world.animate(t, camera)
    const target = world.dynamicMailTargets.get('ch3_pinisi_mail')
    assert.ok(target, 'missing ch3_pinisi_mail dynamic target')
    assert.ok(Math.hypot(target.x - pinisi.position.x, target.z - pinisi.position.z) < 0.5)
    positions.add(`${Math.round(pinisi.position.x)},${Math.round(pinisi.position.z)}`)
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      const fin = o.geometry?.attributes?.finish
      if (fin) {
        assert.equal(fin.count, o.geometry.attributes.position.count)
        assert.ok(fin.array.every(Number.isFinite))
      }
    })
  }
  assert.ok(positions.size >= 4, 'pinisi schooner did not sail along its route')

  // Verify polar aurora is strictly disabled in equatorial Chapter 3 sky dome
  let foundSky = false
  scene.traverse((o) => {
    const u = o.material?.uniforms
    if (u && 'auroraOn' in u) {
      foundSky = true
      assert.equal(u.auroraOn.value, 0, 'Chapter 3 sky dome must have aurora disabled')
    }
  })
  assert.ok(foundSky, 'sky dome shader not found')
  assert.equal(world.phenomena.aurora, 0)

  // Verify open tropical ocean extends across all 4 outer horizons
  const water = scene.getObjectByName('water')
  assert.ok(water, 'missing water mesh')
  water.updateMatrixWorld()
  for (const [ox, oz] of [
    [ch3Extent + 200, 0],
    [-ch3Extent - 200, 0],
    [0, ch3Extent + 200],
    [0, -ch3Extent - 200],
  ]) {
    const ray = new T.Raycaster(new T.Vector3(ox, 40, oz), new T.Vector3(0, -1, 0))
    assert.ok(ray.intersectObject(water).length > 0, `water missing at outer horizon (${ox}, ${oz})`)
  }
})

test('Ch3StampTracker unlocks sea arch, split gate, ship escort, coral skim, and monsoon sky', () => {
  const tracker = new Ch3StampTracker()
  const ship = new T.Vector3(100, 12, 100)

  // Arch pass
  tracker.step(0.1, new T.Vector3(-290, 26, -1370), -10, ship)
  assert.ok(tracker.step(0.1, new T.Vector3(-290, 26, -1410), -10, ship).includes('ch3_karst_arch'))

  // Split gate pass
  tracker.step(0.1, new T.Vector3(-1420, 46, 20), 24, ship)
  assert.ok(tracker.step(0.1, new T.Vector3(-1460, 46, 20), 24, ship).includes('ch3_split_gate'))

  // Ship escort + coral skim + monsoon sky
  tracker.reset()
  let gotShip = false
  let gotSkim = false
  for (let i = 0; i < 35; i++) {
    const got = tracker.step(0.1, new T.Vector3(110, 14, 105), -8, ship)
    if (got.includes('ch3_ship_escort')) gotShip = true
    if (got.includes('ch3_lagoon_skim')) gotSkim = true
  }
  assert.ok(gotShip, 'ch3_ship_escort failed to unlock')
  assert.ok(gotSkim, 'ch3_lagoon_skim failed to unlock')
  assert.ok(tracker.step(0.1, new T.Vector3(0, 232, 0), -10, ship).includes('ch3_monsoon_sky'))
})

test('hull envelopes stay off the shoals and timber pier heads, including turns at berth', () => {
  // World-space bounds of the four outer docks and three main island piers.
  const piers = [
    [-35, 19, 15, 33], [-34, 22, -64, -48], [-134, -116, 189, 223],
    [-73, -57, -1348, -1318], [-1268, -1238, -173, -157],
    [1228, 1258, -33, -17], [127, 143, 1268, 1298],
  ]
  for (const [key, route, bow] of [['pinisi', pinisiRoute, 24], ['junk', junkRoute, 15], ['ferry', ferryRoute, 15]]) {
    for (let tick = 0; tick < route.cycle * 5; tick++) {
      const { x, z, yaw } = sampleSeaRoute(key, tick / 5)
      for (const along of [-15, -9, -4, 0, 5, 10, 14, bow]) {
        for (const across of [-4.3, 0, 4.3]) {
          const px = x + along * Math.cos(yaw) + across * Math.sin(yaw)
          const pz = z - along * Math.sin(yaw) + across * Math.cos(yaw)
          assert.ok(height(px, pz) < -4.5, `${key} hits shallows at ${tick / 5}s`)
          for (const [left, right, top, bottom] of piers) {
            assert.ok(px < left - 2 || px > right + 2 || pz < top - 2 || pz > bottom + 2,
              `${key} approaches pier too closely at ${tick / 5}s`)
          }
        }
      }
    }
  }
})

test('expanded residential slopes, tidal flats and stamp approaches remain usable', () => {
  for (const [x, z] of [[-211, -385], [-321, 354], [-1360, -302], [1344, 145], [-40, 1380]]) {
    assert.ok(height(x, z) > 3, 'residential street flooded')
    for (const d of [-8, 8]) assert.ok(Math.abs(height(x + d, z) - height(x, z)) < 2)
  }
  for (const [x, z] of [[42, 166], [26, 202], [8, 232], [-22, 246]]) {
    assert.ok(height(x, z) < -1, 'jetty no longer over water')
  }
  for (let d = -36; d <= 36; d += 4) {
    assert.ok(height(-290 + d, -1390) < -6)
    assert.ok(height(-1440 + d, 20) < 25)
  }
  assert.equal(chapters.ch3.mails.length, 6)
  assert.equal(chapters.ch3.stamps.length, 6)
})
