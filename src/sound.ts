import motor from './sfx/motor.wav'
import wind from './sfx/wind.wav'
import rain from './sfx/rain.wav'
import surf from './sfx/surf.wav'
import camera from './sfx/camera.wav'

import { Vector3, type Camera } from 'three'
import { ambience, BirdCalls, Emitter, riverPoint, type Flocks } from './soundscape'
import { ProceduralMusic, type PhenomenaLevels } from './music'
import meadow from './sfx/meadow.wav'
import snow from './sfx/snow.wav'
import river from './sfx/river.wav'
import pines from './sfx/pines.wav'
import crickets from './sfx/crickets.wav'
import woodland from './sfx/woodland.wav'
import gulls from './sfx/gulls.wav'

const clips = { motor, wind, rain, surf, camera, meadow, snow, river, pines, crickets, woodland, gulls }
type Loop = Exclude<Sound, 'camera' | 'woodland' | 'gulls'>
type Sound = keyof typeof clips
const unit = (v: number) => Math.max(0, Math.min(v, 1))

export function flightMix(speed: number, height: number, ground: number, rain: number, photo: boolean, rpmScale: number) {
  const air = unit((speed - 10) / 33)
  return {
    rate: rpmScale,
    motor: (photo ? 0.12 : 0.44) * rpmScale,
    wind: photo ? 0.07 : 0.09 + air * air * 0.48,
    rain: unit(rain) * 0.26,
    surf: unit((55 - height) / 45) * unit((2 - ground) / 3) * 0.42,
  }
}

const key = 'skyward.sound'
export class FlightSound {
  volume = 55
  muted = false
  musicEnabled = true
  private ctx?: AudioContext
  private master?: GainNode
  private music?: ProceduralMusic
  private shutter?: AudioBuffer
  private layers = new Map<Loop, { source: AudioBufferSourceNode; gain: GainNode }>()
  private calls = new Map<keyof Flocks, BirdCalls>()
  private stream?: Emitter
  private streamPoint = new Vector3()
  private landscape = ambience(new Vector3(), 0, 1, 0)
  private view?: Camera
  private flocks?: Flocks
  private active = false
  private sleep?: number
  private mix = flightMix(23, 84, 0, 0, false, 1)

  constructor() {
    try {
      const prefs = JSON.parse(localStorage.getItem(key) || '{}')
      if (Number.isInteger(prefs.volume) && prefs.volume >= 0 && prefs.volume <= 100)
        this.volume = prefs.volume
      this.muted = prefs.muted === true
      this.musicEnabled = prefs.music !== false
    } catch { /* Storage may be disabled. */ }
  }

  configure(volume: number, muted: boolean, musicEnabled = this.musicEnabled) {
    this.volume = volume
    this.muted = muted
    this.musicEnabled = musicEnabled
    if (this.music) this.music.enabled = musicEnabled
    try {
      localStorage.setItem(key, JSON.stringify({ volume, muted, music: musicEnabled }))
    } catch { /* Keep session settings. */ }
    this.play(this.active)
  }

  private async load(ctx: AudioContext, name: Sound) {
    const response = await fetch(clips[name])
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
    if (name === 'camera') {
      this.shutter = buffer
      return
    }
    if (name === 'gulls' || name === 'woodland') {
      this.calls.set(name, new BirdCalls(buffer, this.master!))
      if (this.view && this.flocks) this.locate(this.view, this.flocks)
      return
    }
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.buffer = buffer
    source.loop = true
    if (name === 'river') {
      this.stream = new Emitter(gain, 360)
      this.stream.attach(source)
      if (this.view) this.stream.move(this.streamPoint, this.view)
    } else source.connect(gain)
    gain.connect(this.master!)
    this.layers.set(name, { source, gain })
    this.applyMix()
    source.start()
  }

  // Only unlock audio from a user gesture. Suspend the graph after fading out.
  play(active: boolean) {
    this.active = active
    const audible = active && !this.muted && this.volume > 0
    if (!this.ctx && audible && typeof AudioContext !== 'undefined') {
      try {
        const ctx = new AudioContext()
        this.ctx = ctx
        this.master = ctx.createGain()
        this.master.gain.value = 0
        this.master.connect(ctx.destination)
        this.music = new ProceduralMusic(ctx, this.master)
        this.music.enabled = this.musicEnabled
        for (const name of Object.keys(clips) as Sound[])
          this.load(ctx, name).catch((err) => console.warn('音效加载失败', name, err))
      } catch { return }
    }
    const ctx = this.ctx
    if (!ctx || !this.master) return
    clearTimeout(this.sleep)
    if (audible) {
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    } else {
      this.sleep = window.setTimeout(() => void ctx.suspend().catch(() => {}), 220)
    }
    this.master.gain.setTargetAtTime(audible ? this.volume / 100 : 0, ctx.currentTime, 0.025)
  }

  update(
    speed: number,
    pos: Vector3,
    ground: number,
    daylight: number,
    rain: number,
    photo: boolean,
    rpmScale: number,
    cloudMist = 0,
    phenomena?: PhenomenaLevels,
    chapter: 'ch1' | 'ch2' | 'ch3' = 'ch1',
  ) {
    this.mix = flightMix(speed, pos.y, ground, rain, photo, rpmScale)
    this.landscape = ambience(pos, ground, daylight, rain)
    riverPoint(pos.x, this.streamPoint)
    this.applyMix()
    this.music?.update(
      { x: pos.x, y: pos.y, z: pos.z, daylight, rain, cloudMist, photo, phenomena, chapter },
      this.active && !this.muted && this.volume > 0,
    )
  }

  restart(x = 0, z = 0) {
    for (const calls of this.calls.values()) calls.reset()
    this.music?.reset(x, z)
  }

  locate(camera: Camera, flocks: Flocks) {
    this.flocks = flocks
    this.view = camera
    if (!this.active || this.muted || !this.volume) return
    this.stream?.move(this.streamPoint, camera)
    for (const [name, calls] of this.calls)
      calls.update(flocks[name], camera, this.landscape.birds)
  }

  private applyMix() {
    const { ocean, ...environment } = this.landscape
    const mix = { ...this.mix, ...environment, surf: Math.max(this.mix.surf, ocean) }
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const [name, { source, gain }] of this.layers) {
      gain.gain.setTargetAtTime(mix[name], now, 0.16)
      if (name === 'motor') source.playbackRate.setTargetAtTime(mix.rate, now, 0.18)
    }
  }

  snap() {
    if (!this.ctx || !this.master || !this.shutter || !this.active || this.muted || !this.volume) return
    const click = this.ctx.createBufferSource()
    click.buffer = this.shutter
    click.connect(this.master)
    click.start()
  }

  // Zero-asset synthesized chimes for airmail parcel drops and village delivery celebrations.
  playChime(kind: 'drop' | 'deliver') {
    if (!this.ctx || !this.master || !this.active || this.muted || !this.volume) return
    const now = this.ctx.currentTime
    const notes = kind === 'deliver' ? [523.25, 659.25, 783.99, 1046.5] : [440, 329.63]
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator()
      const gain = this.ctx!.createGain()
      osc.type = kind === 'drop' ? 'sine' : 'triangle'
      const start = now + i * (kind === 'deliver' ? 0.095 : 0.075)
      const dur = kind === 'deliver' ? 0.65 : 0.38
      osc.frequency.setValueAtTime(freq, start)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(kind === 'deliver' ? 0.16 : 0.1, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      osc.connect(gain)
      gain.connect(this.master!)
      osc.start(start)
      osc.stop(start + dur + 0.02)
    })
  }
}
