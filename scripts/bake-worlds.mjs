import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { createServer } from 'vite'

const outDir = join(process.cwd(), 'public', 'baked')
mkdirSync(outDir, { recursive: true })

const vite = await createServer({
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})

try {
  const { serializeBakedWorld } = await vite.ssrLoadModule('/src/bakedWorld.ts')
  const { setTerrainCapture } = await vite.ssrLoadModule('/src/terrainLod.ts')
  const { setImpostorCapture } = await vite.ssrLoadModule('/src/impostors.ts')
  const { setScrubCapture } = await vite.ssrLoadModule('/src/scrub.ts')
  const { valley } = await vite.ssrLoadModule('/src/world.ts')
  const { createChapter2World } = await vite.ssrLoadModule('/src/chapter2.ts')
  const { createChapter3World } = await vite.ssrLoadModule('/src/chapter3.ts')

  const chapters = [
    ['ch1', valley],
    ['ch2', createChapter2World],
    ['ch3', createChapter3World],
  ]

  for (const [id, buildWorld] of chapters) {
    const t0 = performance.now()
    let terrainInfo = null
    let scrubData = undefined
    const impostors = new Map()

    setTerrainCapture((info) => { terrainInfo = info })
    setScrubCapture((data) => { scrubData = data })
    setImpostorCapture((key, entry) => { impostors.set(key, entry) })

    const scene = new T.Scene()
    buildWorld(scene)

    setTerrainCapture(undefined)
    setScrubCapture(undefined)
    setImpostorCapture(undefined)

    if (!terrainInfo) throw new Error(`No terrain captured for ${id}`)

    const raw = serializeBakedWorld({
      chapter: id,
      extent: terrainInfo.extent,
      chunkCells: terrainInfo.chunkCells,
      heights: terrainInfo.heights,
      terrainChunks: terrainInfo.chunks,
      impostors,
      scrub: scrubData,
    })
    const gz = gzipSync(raw, { level: 6 })
    writeFileSync(join(outDir, `${id}.skyw`), gz)

    const elapsed = Math.round(performance.now() - t0)
    console.log(
      `[bake] ${id}.skyw: ${(raw.byteLength / 1024 / 1024).toFixed(2)} MB raw -> ` +
      `${(gz.byteLength / 1024 / 1024).toFixed(2)} MB gz ` +
      `(${terrainInfo.chunks.length} chunks, ${impostors.size} impostors, ` +
      `slope=${scrubData?.slope?.count ?? 0}, snow=${scrubData?.snow?.count ?? 0}) in ${elapsed} ms`,
    )
  }
} finally {
  await vite.close()
}
