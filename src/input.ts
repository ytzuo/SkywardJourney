import { clamp } from './world'
import type { AppMode } from './camera'

export type InputCallbacks = {
  getMode: () => AppMode
  getModal: () => string
  throttleEl: HTMLInputElement
  canvas: HTMLCanvasElement
  joystickEl: HTMLElement
  onMute: () => void
  onMusicToggle: () => void
  onTogglePerf: () => void
  onBack: () => void
  onToggleJournal: () => void
  onCruise: () => void
  onSmoke: () => void
  onAutopilot: () => void
  onRoll: (dir: -1 | 1) => void
  onToggleFlightView: () => void
  onDropMail: () => void
  onTogglePhoto: () => void
  onPhotoCamView: () => void
  onPhotoFilter: () => void
  onPhotoGrid: () => void
  onPhotoSnap: () => void
  onPhotoDrag: (dx: number, dy: number) => void
  onPhotoWheel: (deltaSign: number) => void
}

export class FlightInput {
  private keys = new Set<string>()
  private stick = { x: 0, y: 0 }
  private drag?: { x: number; y: number; id: number }
  private handle: HTMLElement

  constructor(private cb: InputCallbacks) {
    this.handle = cb.joystickEl.firstElementChild as HTMLElement
    this.bind()
  }

  reset() {
    this.keys.clear()
    this.stick.x = 0
    this.stick.y = 0
    this.handle.style.transform = ''
    this.drag = undefined
  }

  readControls(inCockpit = false) {
    const down = (...k: string[]) => Number(k.some((x) => this.keys.has(x)))
    if (inCockpit) {
      return {
        x: down('KeyD') - down('KeyA') + this.stick.x,
        y: down('KeyS') - down('KeyW') + this.stick.y,
        th: down('ShiftLeft', 'ShiftRight') - down('Space'),
        headX: down('ArrowRight') - down('ArrowLeft'),
        headY: down('ArrowUp') - down('ArrowDown'),
      }
    }
    return {
      x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + this.stick.x,
      y: down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp') + this.stick.y,
      th: down('ShiftLeft', 'ShiftRight') - down('Space'),
      headX: 0,
      headY: 0,
    }
  }

  private bind() {
    const { cb } = this

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return
      if (e.target instanceof HTMLInputElement && e.target !== cb.throttleEl && e.code !== 'Escape') return
      const code = e.code
      const mode = cb.getMode()
      const modal = cb.getModal()

      if (code === 'F3') {
        e.preventDefault()
        if (!e.repeat) cb.onTogglePerf()
        return
      }
      if (code === 'KeyM' && !modal && mode !== 'home' && !e.repeat) {
        cb.onMute()
        return
      }
      if (code === 'KeyN' && !modal && mode !== 'home' && !e.repeat) {
        cb.onMusicToggle()
        return
      }
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) && mode !== 'home') {
        e.preventDefault()
      }
      if (e.repeat) return
      if (code === 'Escape') {
        cb.onBack()
        return
      }
      if (code === 'Tab' && mode !== 'home' && mode !== 'photo') {
        cb.onToggleJournal()
        return
      }
      if (modal) return

      if (code === 'KeyC' && mode === 'flight') cb.onCruise()
      else if (code === 'KeyR' && mode === 'flight') cb.onSmoke()
      else if (code === 'KeyP' && mode === 'flight') cb.onAutopilot()
      else if (code === 'KeyQ' && mode === 'flight') cb.onRoll(-1)
      else if (code === 'KeyE' && mode === 'flight') cb.onRoll(1)
      else if (code === 'KeyV' && mode === 'flight') cb.onToggleFlightView()
      else if (code === 'KeyB' && mode === 'flight') cb.onDropMail()
      else if (code === 'KeyF') cb.onTogglePhoto()
      else if (mode === 'photo' && code === 'KeyV') cb.onPhotoCamView()
      else if (mode === 'photo' && code === 'KeyT') cb.onPhotoFilter()
      else if (mode === 'photo' && code === 'KeyG') cb.onPhotoGrid()
      else if (mode === 'photo' && code === 'Space') cb.onPhotoSnap()
      else if (mode === 'flight') this.keys.add(code)
    })

    window.addEventListener('keyup', (e) => this.keys.delete(e.code))

    cb.canvas.onpointerdown = (e) => {
      if (cb.getMode() !== 'photo') return
      cb.canvas.setPointerCapture(e.pointerId)
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
    }
    cb.canvas.onpointermove = (e) => {
      if (!this.drag || this.drag.id !== e.pointerId || cb.getMode() !== 'photo') return
      cb.onPhotoDrag(e.clientX - this.drag.x, e.clientY - this.drag.y)
      this.drag.x = e.clientX
      this.drag.y = e.clientY
    }
    cb.canvas.onlostpointercapture = () => (this.drag = undefined)
    cb.canvas.onwheel = (e) => {
      if (cb.getMode() === 'photo') cb.onPhotoWheel(-Math.sign(e.deltaY))
    }

    const pad = cb.joystickEl
    const moveStick = (e: PointerEvent) => {
      if (!pad.hasPointerCapture(e.pointerId)) return
      const rect = pad.getBoundingClientRect()
      this.stick.x = clamp((e.clientX - rect.left - 54) / 36, -1, 1)
      this.stick.y = clamp((e.clientY - rect.top - 54) / 36, -1, 1)
      this.handle.style.transform = `translate(${this.stick.x * 36}px,${this.stick.y * 36}px)`
    }
    pad.onpointerdown = (e) => {
      pad.setPointerCapture(e.pointerId)
      moveStick(e)
    }
    pad.onpointermove = moveStick
    pad.onlostpointercapture = () => this.reset()
  }
}
