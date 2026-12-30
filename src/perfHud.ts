import type * as T from 'three'

type TimerExt = {
  TIME_ELAPSED_EXT: number
  GPU_DISJOINT_EXT: number
}

const WINDOW_SIZE = 60

function pushRing(buf: Float64Array, idx: number, val: number) {
  buf[idx] = val
}

function statsOf(buf: Float64Array, count: number) {
  if (count <= 0) return { avg: 0, p95: 0 }
  let sum = 0
  const tmp = new Array<number>(count)
  for (let i = 0; i < count; i++) {
    const v = buf[i]
    sum += v
    tmp[i] = v
  }
  tmp.sort((a, b) => a - b)
  const p95 = tmp[Math.min(count - 1, Math.floor(count * 0.95))]
  return { avg: sum / count, p95 }
}

function shortenGpuName(raw: string): string {
  // Trim verbose ANGLE wrapper for compact HUD display while preserving GPU model.
  const angleMatch = raw.match(/ANGLE\s*\([^,]+,\s*([^,(]+)(?:\s*\([^)]*\))?/i)
  if (angleMatch?.[1]) return angleMatch[1].trim()
  return raw.length > 42 ? raw.slice(0, 42) + '…' : raw
}

export type PerfHudOptions = {
  el: HTMLElement
  gl: WebGL2RenderingContext
  renderer: T.WebGLRenderer
}

export class PerfHud {
  private el: HTMLElement
  private gl: WebGL2RenderingContext
  private renderer: T.WebGLRenderer
  private gpuName: string
  private isSoftware: boolean
  private ext: TimerExt | null
  private pendingQueries: WebGLQuery[] = []
  private activeQuery: WebGLQuery | null = null

  private visible = false
  private bufW = 0
  private bufH = 0
  private dpr = 1
  private aa = false

  private lastFrameTs = 0
  private lastUiUpdate = 0
  private logicStart = 0
  private renderStart = 0

  private dtBuf = new Float64Array(WINDOW_SIZE)
  private dtIdx = 0
  private dtCount = 0

  private logicBuf = new Float64Array(WINDOW_SIZE)
  private renderBuf = new Float64Array(WINDOW_SIZE)
  private callsBuf = new Float64Array(WINDOW_SIZE)
  private trisBuf = new Float64Array(WINDOW_SIZE)
  private cpuIdx = 0
  private cpuCount = 0

  private gpuBuf = new Float64Array(WINDOW_SIZE)
  private gpuIdx = 0
  private gpuCount = 0

  constructor({ el, gl, renderer }: PerfHudOptions) {
    this.el = el
    this.gl = gl
    this.renderer = renderer

    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    const rawName = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '')
    this.gpuName = shortenGpuName(rawName || 'Unknown GPU')
    this.isSoftware = /swiftshader|warp|llvmpipe|software|basic render driver/i.test(rawName)
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt | null

    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('perf') === '1') {
      this.setVisible(true)
    }
  }

  isVisible() {
    return this.visible
  }

  setVisible(next: boolean) {
    if (this.visible === next) return
    this.visible = next
    this.el.hidden = !next
    if (!next) {
      this.clearQueries()
      this.lastFrameTs = 0
    } else {
      this.dtCount = 0
      this.dtIdx = 0
      this.cpuCount = 0
      this.cpuIdx = 0
      this.gpuCount = 0
      this.gpuIdx = 0
      this.lastFrameTs = 0
      this.lastUiUpdate = 0
      this.updateText(performance.now())
    }
  }

  toggle() {
    this.setVisible(!this.visible)
  }

  onResize(w: number, h: number, dpr: number, aa: boolean) {
    this.bufW = w
    this.bufH = h
    this.dpr = dpr
    this.aa = aa
    if (this.visible) this.updateText(performance.now())
  }

  beginFrame(now: number) {
    if (!this.visible) return
    this.drainQueries()
    if (this.lastFrameTs > 0) {
      const dt = now - this.lastFrameTs
      if (dt > 0 && dt < 2000) {
        pushRing(this.dtBuf, this.dtIdx, dt)
        this.dtIdx = (this.dtIdx + 1) % WINDOW_SIZE
        if (this.dtCount < WINDOW_SIZE) this.dtCount++
      }
    }
    this.lastFrameTs = now
    this.logicStart = performance.now()
  }

  markRenderStart() {
    if (!this.visible) return
    this.renderStart = performance.now()
    if (this.ext && !this.activeQuery) {
      const q = this.gl.createQuery()
      if (q) {
        try {
          this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q)
          this.activeQuery = q
        } catch {
          this.gl.deleteQuery(q)
        }
      }
    }
  }

  endFrame() {
    if (!this.visible) return
    const now = performance.now()
    if (this.ext && this.activeQuery) {
      try {
        this.gl.endQuery(this.ext.TIME_ELAPSED_EXT)
        this.pendingQueries.push(this.activeQuery)
      } catch {
        this.gl.deleteQuery(this.activeQuery)
      }
      this.activeQuery = null
    }
    if (this.renderStart > 0) {
      const submitMs = now - this.renderStart
      const logicMs = this.logicStart > 0 ? Math.max(0, this.renderStart - this.logicStart) : 0
      pushRing(this.logicBuf, this.cpuIdx, logicMs)
      pushRing(this.renderBuf, this.cpuIdx, submitMs)
      pushRing(this.callsBuf, this.cpuIdx, this.renderer.info.render.calls)
      pushRing(this.trisBuf, this.cpuIdx, this.renderer.info.render.triangles)
      this.cpuIdx = (this.cpuIdx + 1) % WINDOW_SIZE
      if (this.cpuCount < WINDOW_SIZE) this.cpuCount++
      this.renderStart = 0
      this.logicStart = 0
    }
    if (now - this.lastUiUpdate >= 250) {
      this.updateText(now)
    }
  }

  private drainQueries() {
    const ext = this.ext
    if (!ext || !this.pendingQueries.length) return
    const disjoint = Boolean(this.gl.getParameter(ext.GPU_DISJOINT_EXT))
    let write = 0
    for (let i = 0; i < this.pendingQueries.length; i++) {
      const q = this.pendingQueries[i]
      if (!this.gl.getQueryParameter(q, this.gl.QUERY_RESULT_AVAILABLE)) {
        this.pendingQueries[write++] = q
        continue
      }
      const ns = this.gl.getQueryParameter(q, this.gl.QUERY_RESULT) as number
      this.gl.deleteQuery(q)
      if (!disjoint && Number.isFinite(ns) && ns >= 0) {
        pushRing(this.gpuBuf, this.gpuIdx, ns / 1e6)
        this.gpuIdx = (this.gpuIdx + 1) % WINDOW_SIZE
        if (this.gpuCount < WINDOW_SIZE) this.gpuCount++
      }
    }
    this.pendingQueries.length = write
  }

  private clearQueries() {
    if (this.activeQuery && this.ext) {
      try {
        this.gl.endQuery(this.ext.TIME_ELAPSED_EXT)
      } catch { /* ignore */ }
      this.gl.deleteQuery(this.activeQuery)
      this.activeQuery = null
    }
    for (const q of this.pendingQueries) this.gl.deleteQuery(q)
    this.pendingQueries.length = 0
  }

  private updateText(now: number) {
    this.lastUiUpdate = now
    const dt = statsOf(this.dtBuf, this.dtCount)
    const fps = dt.avg > 0 ? 1000 / dt.avg : 0
    const logic = statsOf(this.logicBuf, this.cpuCount)
    const submit = statsOf(this.renderBuf, this.cpuCount)
    const gpu = this.ext ? statsOf(this.gpuBuf, this.gpuCount) : null
    const info = this.renderer.info
    const calls = statsOf(this.callsBuf, this.cpuCount).avg
    const trisK = Math.round(statsOf(this.trisBuf, this.cpuCount).avg / 1000)
    const programs = info.programs?.length ?? 0
    const warn = this.isSoftware ? ' [SOFTWARE!]' : ''
    const gpuLine = !this.ext
      ? 'GPU: N/A (no timer query)'
      : `GPU: ${gpu!.avg.toFixed(1)}ms (P95 ${gpu!.p95.toFixed(1)}ms)`
    const aaText = this.aa ? 'AA:on' : 'AA:off'

    this.el.textContent =
      `GPU  ${this.gpuName}${warn}\n` +
      `FPS  ${fps.toFixed(1)}  (avg ${dt.avg.toFixed(1)}ms / P95 ${dt.p95.toFixed(1)}ms)\n` +
      `BUF  ${this.bufW}×${this.bufH}  DPR:${this.dpr.toFixed(2)}  ${aaText}\n` +
      `CPU  logic ${logic.avg.toFixed(1)}ms + submit ${submit.avg.toFixed(1)}ms\n` +
      `${gpuLine}\n` +
      `DRAW ${Math.round(calls)} calls · ${trisK}K tris · ${programs} prog  [F3]`
  }
}
