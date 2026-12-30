import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { serializeBakedWorld, parseBakedWorld } = await vite.ssrLoadModule('/src/bakedWorld.ts')
const { setTerrainCapture } = await vite.ssrLoadModule('/src/terrainLod.ts')
const { setImpostorCapture } = await vite.ssrLoadModule('/src/impostors.ts')
const { setScrubCapture } = await vite.ssrLoadModule('/src/scrub.ts')
const { valley } = await vite.ssrLoadModule('/src/world.ts')
await vite.close()

test('baked world pack serializes and parses zero-copy with full fidelity', () => {
  const stdPos = new Float32Array([0, 1, 2, 3, 4, 5, 6, 7, 8])
  const stdNrm = new Int8Array([0, 127, 0, 0, 127, 0, 0, 127, 0])
  const stdCol = new Uint8Array([10, 20, 30, 40, 50, 60, 70, 80, 90])
  const detFarm = new Float32Array([1.5, 0.8, 2.2])
  const impRgba = new Uint8Array([255, 128, 64, 255, 0, 0, 0, 0])
  const scrubMat = new Float32Array(16).fill(1)
  const scrubCol = new Float32Array([0.5, 0.7, 0.3])

  const pack = {
    chapter: 'test',
    extent: 2000,
    chunkCells: 48,
    heights: new Float32Array([1.25, -2.5, 3.75]),
    terrainChunks: [
      { kind: 'std', nx: 48, nz: 48, bounds: [0, 0, 0, 10, 5, 10], pos: stdPos, nrm: stdNrm, col: stdCol },
      {
        kind: 'det',
        nx: 48,
        nz: 48,
        hasFarm: true,
        name: 'irrigated-paddies',
        bounds: [10, 0, 0, 20, 5, 10],
        pos0: stdPos,
        nrm0: stdNrm,
        col0: stdCol,
        farm0: detFarm,
        posC: stdPos,
        nrmC: stdNrm,
        colC: stdCol,
        farmC: detFarm,
      },
    ],
    impostors: new Map([
      ['tree_a', { width: 2, height: 1, bounds: [-1, 0, -1, 1, 5, 1], rgba: impRgba }],
    ]),
    scrub: {
      slope: { count: 1, matrices: scrubMat, colors: scrubCol },
    },
    groves: {
      crowns: { count: 1, matrices: scrubMat },
    },
    rice: {
      count: 2,
      plotOffsets: new Uint32Array([0, 2]),
      x: new Float32Array([1500, 1501]),
      y: new Float32Array([12, 12.5]),
      z: new Float32Array([10, 11]),
      maturity: new Float32Array([0.5, -0.2]),
    },
  }

  const bytes = serializeBakedWorld(pack)
  const exactBuf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  const parsed = parseBakedWorld(exactBuf)

  assert.equal(parsed.chapter, 'test')
  assert.equal(parsed.extent, 2000)
  assert.equal(parsed.chunkCells, 48)
  assert.deepEqual([...parsed.heights], [...pack.heights])
  assert.equal(parsed.terrainChunks.length, 2)
  assert.deepEqual([...parsed.terrainChunks[0].col], [...stdCol])
  assert.equal(parsed.terrainChunks[1].name, 'irrigated-paddies')
  assert.deepEqual([...parsed.terrainChunks[1].farm0], [...detFarm])
  assert.deepEqual([...parsed.impostors.get('tree_a').rgba], [...impRgba])
  assert.equal(parsed.scrub.slope.count, 1)
  assert.deepEqual([...parsed.scrub.slope.colors], [...scrubCol])
  assert.equal(parsed.scrub.snow, undefined)
  assert.equal(parsed.groves.crowns.count, 1)
  assert.deepEqual([...parsed.groves.crowns.matrices], [...scrubMat])
  assert.equal(parsed.rice.count, 2)
  assert.deepEqual([...parsed.rice.plotOffsets], [0, 2])
  assert.deepEqual([...parsed.rice.maturity], [...pack.rice.maturity])
})

test('Ch1 hydrated from round-tripped baked pack matches procedural terrain and scrub counts', () => {
  let terrainInfo = null
  let scrubData = undefined
  const impostors = new Map()

  setTerrainCapture((info) => { terrainInfo = info })
  setScrubCapture((data) => { scrubData = data })
  setImpostorCapture((key, entry) => { impostors.set(key, entry) })
  const procScene = new T.Scene()
  const procWorld = valley(procScene)
  setTerrainCapture(undefined)
  setScrubCapture(undefined)
  setImpostorCapture(undefined)

  const raw = serializeBakedWorld({
    chapter: 'ch1',
    extent: terrainInfo.extent,
    chunkCells: terrainInfo.chunkCells,
    heights: terrainInfo.heights,
    terrainChunks: terrainInfo.chunks,
    impostors,
    scrub: scrubData,
  })
  const parsed = parseBakedWorld(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))

  const bakedScene = new T.Scene()
  const bakedWorld = valley(bakedScene, parsed)

  assert.equal(bakedWorld.terrain.children.length, procWorld.terrain.children.length)
  assert.equal(bakedWorld.items.length, procWorld.items.length)
  const countScrub = (s, name) => s.getObjectsByProperty('name', name).reduce((n, o) => n + o.count, 0)
  assert.equal(countScrub(bakedScene, 'slope-scrub'), countScrub(procScene, 'slope-scrub'))
  assert.equal(countScrub(bakedScene, 'snow-scrub'), countScrub(procScene, 'snow-scrub'))
})
