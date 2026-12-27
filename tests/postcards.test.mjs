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
