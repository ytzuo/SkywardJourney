import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { biplane, monoplane, seaplane } = await vite.ssrLoadModule('/src/plane.ts')
const { targetFlightFov } = await vite.ssrLoadModule('/src/camera.ts')
await vite.close()

for (const create of [biplane, monoplane, seaplane]) {
  test(create.name + ' cockpit has three readable instruments and a moving control column', () => {
    const craft = create()
    const root = craft.plane
    craft.setCockpitView(true)
    const camera = new T.PerspectiveCamera(targetFlightFov(0, 'cockpit'), 4/3, 0.18, 4800)
    camera.position.fromArray(craft.cockpitEye)
    camera.rotation.x = Math.atan2(craft.cockpitLookY - camera.position.y, 26)
    camera.updateMatrixWorld()
    const stick = root.getObjectByName('control-column')
    const needle = root.getObjectByName('airspeed-needle')
    const heading = root.getObjectByName('heading-card')
    for (const sign of [-1, 1]) {
      craft.animate(1, 0, 0, 0, sign === 1 ? 40 : 0, -Math.PI / 2, 0, { steerCmd: sign, liftCmd: sign })
      root.updateMatrixWorld(true)
      assert.ok(stick.rotation.x * sign > 0 && stick.rotation.z * sign < 0)
      assert.ok(needle.rotation.z * sign < 0)
      assert.equal(heading.rotation.z, Math.PI / 2)
      const column = new T.Box3().setFromObject(stick, true)
      assert.ok(column.min.z > heading.position.z)
      for (const name of ['airspeed', 'attitude', 'heading-card']) {
        const dial = root.getObjectByName(name)
        for (const [x, y] of [[0,0], [0,0.055], [0,-0.055], [-0.055,0], [0.055,0]]) {
          const point = dial.position.clone().add(new T.Vector3(x, y, 0))
          const ndc = point.clone().project(camera)
          assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1)
          const v = point.sub(camera.position)
          const ray = new T.Raycaster(camera.position, v.clone().normalize(), camera.near, v.length() - 0.001)
          const hits = ray.intersectObjects([root.children[0], stick])
          assert.equal(hits.length, 0, name + ' obstructed at ' + [x,y] + ' by ' + hits[0]?.point.toArray())
        }
      }
    }
  })
}
