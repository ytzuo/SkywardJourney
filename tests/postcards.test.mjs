import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { SkywardStore } = await vite.ssrLoadModule('/src/storage.ts')
await vite.close()

const card = { id: '1', src: 'data:image/jpeg;base64,AAAA', place: '湖畔 <晨光> & 山谷', date: '2026/12/28', mood: '晴' }

function mockStorage(t, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
}

test('backup and local reload both normalize incomplete postcard metadata', t => {
  const items = new Map()
  mockStorage(t, {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  })
  const store = new SkywardStore()
  const postcards = [null, { ...card, date: {}, mood: undefined }, { ...card, id: '2', src: '' }]
  store.importBackup({ postcards }, [], [])
  const expected = [{ ...card, date: '日期未知', mood: '旅途随拍' }]
  assert.deepEqual(store.postcards, expected)
  items.set('skyward.v1.postcards', JSON.stringify(postcards))
  store.load()
  assert.deepEqual(store.postcards, expected)
})

test('failed writes keep postcards downloadable and report temporary changes', t => {
  mockStorage(t, { setItem() { throw new Error('quota') } })
  const store = new SkywardStore()
  assert.equal(store.addPostcard(card), false)
  assert.deepEqual(store.exportBackup().postcards, [card])
  assert.equal(store.removePostcard(card.id), false)
  assert.equal(store.postcards.length, 0)
  assert.equal(store.importBackup({ postcards: [card] }, [], []).postcardsSaved, false)
})

test('a full album retains the latest 16 shots across reloads', t => {
  const items = new Map()
  mockStorage(t, {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  })
  const store = new SkywardStore()
  for (let i = 0; i < 17; i++) assert.equal(store.addPostcard({ ...card, id: String(i) }), true)
  store.load()
  assert.deepEqual(store.postcards.map(c => c.id), Array.from({ length: 16 }, (_, i) => String(16-i)))
  assert.equal(store.removePostcard('16'), true)
  store.load()
  assert.equal(store.postcards.length, 15)
})

test('unrelated JSON cannot report a successful passport import or change preferences', t => {
  mockStorage(t, { setItem: assert.fail })
  const store = new SkywardStore()
  store.aircraft = 'monoplane'
  for (const raw of [[], {}, { aircraft: 'biplane', photos: [] }, { stamps: null }])
    assert.equal(store.importBackup(raw, [], []).ok, false)
  assert.equal(store.aircraft, 'monoplane')
})

test('passport import batches each date collection and continues after an individual write fails', t => {
  const backup = {
    photos: { gulls: card },
    stamps: { bridge_arch: 'a', canyon_under: 'b', unknown: 'c' },
    deliveries: { first: 'a', second: 'b' },
    postcards: [card],
    smokeStyle: 'classic',
    aircraft: 'biplane',
  }
  const keys = ['gulls', 'stamps', 'mail', 'postcards', 'smokeStyle', 'aircraft']
  const writes = []
  let failed
  mockStorage(t, { setItem(key) {
    writes.push(key)
    if (key === 'skyward.v1.' + failed) throw new Error('quota')
  } })
  for (failed of [...keys, null]) {
    writes.length = 0
    const store = new SkywardStore()
    store.stamps.set('sea_arch', 'old')
    const result = store.importBackup(backup, [], ['first', 'second'])
    assert.equal(result.saved, failed === null)
    assert.deepEqual(writes, keys.map(k => 'skyward.v1.' + k))
    assert.deepEqual(store.exportBackup().stamps, { sea_arch: 'old', bridge_arch: 'a', canyon_under: 'b' })
    assert.deepEqual(store.exportBackup().deliveries, backup.deliveries)
    assert.equal(store.photos.get('gulls').src, card.src)
  }
})
