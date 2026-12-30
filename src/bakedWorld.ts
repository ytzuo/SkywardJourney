export type BakedStdChunk = {
  kind: 'std'
  nx: number
  nz: number
  bounds: [number, number, number, number, number, number]
  pos: Float32Array
  nrm: Int8Array
  col: Uint8Array
}

export type BakedDetChunk = {
  kind: 'det'
  nx: number
  nz: number
  hasFarm: boolean
  name?: string
  bounds: [number, number, number, number, number, number]
  pos0: Float32Array
  nrm0: Int8Array
  col0: Uint8Array
  farm0?: Float32Array
  posC: Float32Array
  nrmC: Int8Array
  colC: Uint8Array
  farmC?: Float32Array
}

export type BakedTerrainChunk = BakedStdChunk | BakedDetChunk

export type BakedImpostorEntry = {
  width: number
  height: number
  bounds: [number, number, number, number, number, number]
  rgba: Uint8Array
}

export type BakedScrubSet = {
  count: number
  matrices: Float32Array
  colors: Float32Array
}

export type BakedScrubData = {
  slope?: BakedScrubSet
  snow?: BakedScrubSet
}

export type BakedGroveBatch = {
  count: number
  matrices: Float32Array
}

export type BakedRiceData = {
  count: number
  plotOffsets: Uint32Array
  x: Float32Array
  y: Float32Array
  z: Float32Array
  maturity: Float32Array
}

export type BakedWorldPack = {
  chapter: string
  extent: number
  chunkCells: number
  heights: Float32Array
  terrainChunks: BakedTerrainChunk[]
  impostors: Map<string, BakedImpostorEntry>
  scrub?: BakedScrubData
  groves?: Record<string, BakedGroveBatch>
  rice?: BakedRiceData
}

type SliceRef = { offset: number; length: number }

type Manifest = {
  chapter: string
  extent: number
  chunkCells: number
  heights: SliceRef
  terrainChunks: (
    | {
        kind: 'std'
        nx: number
        nz: number
        bounds: [number, number, number, number, number, number]
        pos: SliceRef
        nrm: SliceRef
        col: SliceRef
      }
    | {
        kind: 'det'
        nx: number
        nz: number
        hasFarm: boolean
        name?: string
        bounds: [number, number, number, number, number, number]
        pos0: SliceRef
        nrm0: SliceRef
        col0: SliceRef
        farm0?: SliceRef
        posC: SliceRef
        nrmC: SliceRef
        colC: SliceRef
        farmC?: SliceRef
      }
  )[]
  impostors: {
    key: string
    width: number
    height: number
    bounds: [number, number, number, number, number, number]
    rgba: SliceRef
  }[]
  scrub?: {
    slope?: { count: number; matrices: SliceRef; colors: SliceRef }
    snow?: { count: number; matrices: SliceRef; colors: SliceRef }
  }
  groves?: Record<string, { count: number; matrices: SliceRef }>
  rice?: {
    count: number
    plotOffsets: SliceRef
    x: SliceRef
    y: SliceRef
    z: SliceRef
    maturity: SliceRef
  }
}

const MAGIC = 0x57594b53 // 'SKYW' little-endian
const VERSION = 2
const HEADER_BYTES = 16

const align4 = (n: number) => (n + 3) & ~3

export function serializeBakedWorld(pack: BakedWorldPack): Uint8Array {
  const parts: Uint8Array[] = []
  let byteCursor = 0

  const add = (arr: Float32Array | Int8Array | Uint8Array | Uint32Array): SliceRef => {
    const pad = align4(byteCursor) - byteCursor
    if (pad > 0) {
      parts.push(new Uint8Array(pad))
      byteCursor += pad
    }
    const view = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)
    const offset = byteCursor
    parts.push(view)
    byteCursor += view.byteLength
    return { offset, length: arr.length }
  }

  let manifestGroves: Manifest['groves']
  if (pack.groves) {
    manifestGroves = {}
    for (const [key, batch] of Object.entries(pack.groves)) {
      manifestGroves[key] = { count: batch.count, matrices: add(batch.matrices) }
    }
  }

  const manifest: Manifest = {
    chapter: pack.chapter,
    extent: pack.extent,
    chunkCells: pack.chunkCells,
    heights: add(pack.heights),
    terrainChunks: pack.terrainChunks.map((c) => {
      if (c.kind === 'std') {
        return {
          kind: 'std' as const,
          nx: c.nx,
          nz: c.nz,
          bounds: c.bounds,
          pos: add(c.pos),
          nrm: add(c.nrm),
          col: add(c.col),
        }
      }
      return {
        kind: 'det' as const,
        nx: c.nx,
        nz: c.nz,
        hasFarm: c.hasFarm,
        name: c.name,
        bounds: c.bounds,
        pos0: add(c.pos0),
        nrm0: add(c.nrm0),
        col0: add(c.col0),
        farm0: c.farm0 ? add(c.farm0) : undefined,
        posC: add(c.posC),
        nrmC: add(c.nrmC),
        colC: add(c.colC),
        farmC: c.farmC ? add(c.farmC) : undefined,
      }
    }),
    impostors: [...pack.impostors.entries()].map(([key, e]) => ({
      key,
      width: e.width,
      height: e.height,
      bounds: e.bounds,
      rgba: add(e.rgba),
    })),
    scrub: pack.scrub
      ? {
          slope: pack.scrub.slope
            ? {
                count: pack.scrub.slope.count,
                matrices: add(pack.scrub.slope.matrices),
                colors: add(pack.scrub.slope.colors),
              }
            : undefined,
          snow: pack.scrub.snow
            ? {
                count: pack.scrub.snow.count,
                matrices: add(pack.scrub.snow.matrices),
                colors: add(pack.scrub.snow.colors),
              }
            : undefined,
        }
      : undefined,
    groves: manifestGroves,
    rice: pack.rice
      ? {
          count: pack.rice.count,
          plotOffsets: add(pack.rice.plotOffsets),
          x: add(pack.rice.x),
          y: add(pack.rice.y),
          z: add(pack.rice.z),
          maturity: add(pack.rice.maturity),
        }
      : undefined,
  }

  const jsonBytes = new TextEncoder().encode(JSON.stringify(manifest))
  const jsonPaddedLen = align4(jsonBytes.byteLength)
  const totalBytes = HEADER_BYTES + jsonPaddedLen + byteCursor
  const out = new Uint8Array(totalBytes)
  const dv = new DataView(out.buffer)
  dv.setUint32(0, MAGIC, true)
  dv.setUint32(4, VERSION, true)
  dv.setUint32(8, jsonBytes.byteLength, true)
  dv.setUint32(12, 0, true)
  out.set(jsonBytes, HEADER_BYTES)

  let pos = HEADER_BYTES + jsonPaddedLen
  for (const p of parts) {
    out.set(p, pos)
    pos += p.byteLength
  }
  return out
}

export function parseBakedWorld(buffer: ArrayBuffer): BakedWorldPack {
  if (buffer.byteLength < HEADER_BYTES) throw new Error('Baked world buffer too small')
  const dv = new DataView(buffer)
  if (dv.getUint32(0, true) !== MAGIC) throw new Error('Invalid baked world magic')
  if (dv.getUint32(4, true) !== VERSION) throw new Error('Unsupported baked world version')
  const jsonLen = dv.getUint32(8, true)
  const jsonPaddedLen = align4(jsonLen)
  const payloadBase = HEADER_BYTES + jsonPaddedLen
  if (payloadBase > buffer.byteLength) throw new Error('Truncated baked world manifest')

  const manifest = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, HEADER_BYTES, jsonLen)),
  ) as Manifest

  const readF32 = (r: SliceRef) => new Float32Array(buffer, payloadBase + r.offset, r.length)
  const readU32 = (r: SliceRef) => new Uint32Array(buffer, payloadBase + r.offset, r.length)
  const readI8 = (r: SliceRef) => new Int8Array(buffer, payloadBase + r.offset, r.length)
  const readU8 = (r: SliceRef) => new Uint8Array(buffer, payloadBase + r.offset, r.length)

  const terrainChunks: BakedTerrainChunk[] = manifest.terrainChunks.map((c) => {
    if (c.kind === 'std') {
      return {
        kind: 'std',
        nx: c.nx,
        nz: c.nz,
        bounds: c.bounds,
        pos: readF32(c.pos),
        nrm: readI8(c.nrm),
        col: readU8(c.col),
      }
    }
    return {
      kind: 'det',
      nx: c.nx,
      nz: c.nz,
      hasFarm: c.hasFarm,
      name: c.name,
      bounds: c.bounds,
      pos0: readF32(c.pos0),
      nrm0: readI8(c.nrm0),
      col0: readU8(c.col0),
      farm0: c.farm0 ? readF32(c.farm0) : undefined,
      posC: readF32(c.posC),
      nrmC: readI8(c.nrmC),
      colC: readU8(c.colC),
      farmC: c.farmC ? readF32(c.farmC) : undefined,
    }
  })

  const impostors = new Map<string, BakedImpostorEntry>()
  for (const item of manifest.impostors) {
    impostors.set(item.key, {
      width: item.width,
      height: item.height,
      bounds: item.bounds,
      rgba: readU8(item.rgba),
    })
  }

  const scrub: BakedScrubData | undefined = manifest.scrub
    ? {
        slope: manifest.scrub.slope
          ? {
              count: manifest.scrub.slope.count,
              matrices: readF32(manifest.scrub.slope.matrices),
              colors: readF32(manifest.scrub.slope.colors),
            }
          : undefined,
        snow: manifest.scrub.snow
          ? {
              count: manifest.scrub.snow.count,
              matrices: readF32(manifest.scrub.snow.matrices),
              colors: readF32(manifest.scrub.snow.colors),
            }
          : undefined,
      }
    : undefined

  let groves: Record<string, BakedGroveBatch> | undefined
  if (manifest.groves) {
    groves = {}
    for (const [key, entry] of Object.entries(manifest.groves)) {
      groves[key] = { count: entry.count, matrices: readF32(entry.matrices) }
    }
  }

  const rice: BakedRiceData | undefined = manifest.rice
    ? {
        count: manifest.rice.count,
        plotOffsets: readU32(manifest.rice.plotOffsets),
        x: readF32(manifest.rice.x),
        y: readF32(manifest.rice.y),
        z: readF32(manifest.rice.z),
        maturity: readF32(manifest.rice.maturity),
      }
    : undefined

  return {
    chapter: manifest.chapter,
    extent: manifest.extent,
    chunkCells: manifest.chunkCells,
    heights: readF32(manifest.heights),
    terrainChunks,
    impostors,
    scrub,
    groves,
    rice,
  }
}

const packCache = new Map<string, Promise<BakedWorldPack | undefined>>()

export function loadBakedWorld(id: string): Promise<BakedWorldPack | undefined> {
  const cached = packCache.get(id)
  if (cached) return cached

  const promise = (async (): Promise<BakedWorldPack | undefined> => {
    if (typeof fetch !== 'function') return undefined
    try {
      const res = await fetch(`./baked/${id}.skyw`)
      if (!res.ok) return undefined
      const raw = await res.arrayBuffer()
      const head = new Uint8Array(raw, 0, Math.min(2, raw.byteLength))
      let buf = raw
      if (head.length === 2 && head[0] === 0x1f && head[1] === 0x8b) {
        if (typeof DecompressionStream === 'undefined') return undefined
        const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
        buf = await new Response(stream).arrayBuffer()
      }
      return parseBakedWorld(buf)
    } catch (err) {
      console.warn(`Baked world unavailable for ${id}, falling back to procedural build:`, err)
      return undefined
    }
  })()

  packCache.set(id, promise)
  return promise
}
