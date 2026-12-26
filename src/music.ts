import { MathUtils } from 'three'
import { regions } from './soundscape'

const { clamp, smoothstep } = MathUtils

export type BiomeKey = 'valley' | 'snow' | 'islands' | 'canyon' | 'forest'
export type Timbre = 'piano' | 'chime' | 'pluck' | 'flute' | 'marimba' | 'pad'
export type MusicTrigger = 'departure' | 'cloudbreak' | 'region' | 'phenomenon' | 'skyrealm' | 'ambient'

export type PhenomenaLevels = {
  rainbow: number
  meteors: number
  lanterns: number
  aurora: number
}

export type MusicNote = {
  midi: number
  role: 'pad' | 'lead' | 'bass' | 'sparkle'
  velocity: number
  duration: number
  timbre: Timbre
  pan: number
  delay: number
}

export type MusicFrame = {
  active: boolean
  biome: BiomeKey
  timbre: Timbre
  trigger: MusicTrigger | null
  night: number
  gain: number
  cutoff: number
  notes: MusicNote[]
}

export type MusicInput = {
  dt: number
  x: number
  y: number
  z: number
  daylight: number
  rain: number
  cloudMist: number
  photo: boolean
  phenomena?: PhenomenaLevels
  chapter?: 'ch1' | 'ch2' | 'ch3'
}

type BiomePalette = {
  timbre: Exclude<Timbre, 'pad'>
  tempo: number // seconds per phrase step
  chords: readonly (readonly number[])[] // 4-chord warm open voicings (MIDI)
  melody: readonly number[] // pentatonic/lydian melodic pool (MIDI)
  brightness: number // base lowpass cutoff Hz in daylight
}

// Healing, zero-dissonance open voicings (maj9 / sus2 / 6add9 / m9) tailored to each biome.
export const biomePalettes: Record<BiomeKey, BiomePalette> = {
  // 晨曦山谷 · 晨曦钢琴（温暖 F Lydian / 大九和弦）
  valley: {
    timbre: 'piano',
    tempo: 1.55,
    chords: [
      [53, 60, 64, 67, 72], // Fmaj9
      [52, 59, 64, 67, 71], // Em7 / Cmaj9
      [50, 57, 60, 64, 69], // Dm9
      [46, 53, 57, 62, 65], // Bbmaj7#11 feel
    ],
    melody: [69, 72, 74, 76, 79, 81, 84],
    brightness: 2150,
  },
  // 霜冠雪山 · 雪山风铃与钢片琴（清透 Dsus2 / Aadd9）
  snow: {
    timbre: 'chime',
    tempo: 1.75,
    chords: [
      [50, 57, 62, 64, 69], // Dsus2
      [45, 52, 59, 61, 68], // Aadd9
      [47, 54, 59, 62, 66], // Bm9
      [43, 50, 57, 59, 66], // Gmaj9
    ],
    melody: [74, 76, 78, 81, 83, 86, 88],
    brightness: 2950,
  },
  // 琉璃群岛 · 暖阳拨弦（明快 Gmaj9 / D6add9）
  islands: {
    timbre: 'pluck',
    tempo: 1.32,
    chords: [
      [55, 62, 66, 69, 71], // Gmaj9
      [50, 57, 62, 64, 66], // Dadd9
      [52, 59, 62, 66, 71], // Em9
      [48, 55, 59, 62, 67], // Cmaj9
    ],
    melody: [67, 71, 74, 76, 78, 79, 83],
    brightness: 2450,
  },
  // 丹霞峡谷 · 旷远木笛与五度泛音（辽阔 D Dorian / Pentatonic）
  canyon: {
    timbre: 'flute',
    tempo: 1.68,
    chords: [
      [50, 57, 62, 64, 69], // Dsus2
      [48, 55, 60, 62, 67], // Cadd9
      [43, 50, 55, 59, 64], // G6
      [45, 52, 57, 62, 64], // Asus4
    ],
    melody: [69, 72, 74, 76, 79, 81],
    brightness: 1850,
  },
  // 杉海森林 · 林间木琴与竖琴（温润 Eb 大七 / 森林柔调）
  forest: {
    timbre: 'marimba',
    tempo: 1.48,
    chords: [
      [51, 58, 62, 65, 70], // Ebmaj9
      [48, 55, 58, 62, 67], // Cm9
      [44, 51, 55, 58, 63], // Abmaj9
      [46, 53, 58, 60, 65], // Bbsus2
    ],
    melody: [67, 70, 72, 74, 77, 79, 82],
    brightness: 1950,
  },
}

// Chapter 2 ("琥珀镜海") bespoke palettes mapped to center + N/S/E/W directions
export const ch2BiomePalettes: Record<BiomeKey, BiomePalette> = {
  // 镜海盐原 · 清澈八音盒与钢片琴（Ebmaj9 / 天空之镜通透感）
  valley: {
    timbre: 'chime',
    tempo: 1.52,
    chords: [
      [51, 58, 62, 65, 70],
      [48, 55, 58, 62, 67],
      [44, 51, 55, 58, 63],
      [46, 53, 58, 62, 65],
    ],
    melody: [70, 72, 74, 77, 79, 82, 86],
    brightness: 2800,
  },
  // 鎏金沙海 (北) · 异域柔美拨弦（D Mixolydian 暖阳沙丘）
  snow: {
    timbre: 'pluck',
    tempo: 1.44,
    chords: [
      [50, 57, 62, 66, 69],
      [48, 55, 60, 64, 67],
      [45, 52, 57, 62, 64],
      [43, 50, 55, 59, 62],
    ],
    melody: [69, 71, 74, 76, 78, 81, 83],
    brightness: 2350,
  },
  // 绯樱火口湖 (南) · 古筝/木琴五声（G 五声音阶清雅治愈）
  islands: {
    timbre: 'marimba',
    tempo: 1.62,
    chords: [
      [55, 62, 64, 67, 71],
      [52, 59, 62, 64, 67],
      [48, 55, 59, 62, 64],
      [50, 57, 62, 64, 69],
    ],
    melody: [67, 69, 71, 74, 76, 79, 81],
    brightness: 2200,
  },
  // 绯崖海港 (东) · 地中海暖阳钢琴（Amaj9 / 红猪海湾漫游）
  canyon: {
    timbre: 'piano',
    tempo: 1.38,
    chords: [
      [57, 64, 68, 71, 73],
      [54, 61, 64, 68, 71],
      [50, 57, 61, 64, 66],
      [52, 59, 64, 66, 68],
    ],
    melody: [69, 71, 73, 76, 78, 81, 83],
    brightness: 2500,
  },
  // 玄武风原 (西) · 高原清亮陶笛木管（C Lydian 辽阔西风）
  forest: {
    timbre: 'flute',
    tempo: 1.66,
    chords: [
      [48, 55, 60, 64, 66],
      [50, 57, 62, 66, 69],
      [52, 59, 64, 67, 71],
      [45, 52, 57, 60, 64],
    ],
    melody: [72, 74, 76, 78, 79, 83, 84],
    brightness: 2050,
  },
}

const biomeOrder: readonly BiomeKey[] = ['valley', 'snow', 'islands', 'canyon', 'forest']

export function dominantBiome(x: number, z: number, previous: BiomeKey = 'valley'): BiomeKey {
  const weights = regions(x, z)
  let best: BiomeKey = previous
  let bestVal = weights[previous]
  for (const key of biomeOrder) {
    if (weights[key] > bestVal + 0.08) {
      bestVal = weights[key]
      best = key
    }
  }
  return best
}

export function midiToHz(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

// Chapter 3 ("南洋群岛") bespoke Southeast Asian folk & gamelan/pentatonic palettes
export const ch3BiomePalettes: Record<BiomeKey, BiomePalette> = {
  // 南洋侨港 (中) · 温暖南洋弦乐与五声拨弦（G 大调五声民谣）
  valley: {
    timbre: 'pluck',
    tempo: 1.42,
    chords: [
      [55, 62, 67, 69, 71],
      [52, 59, 64, 67, 71],
      [48, 55, 60, 62, 67],
      [50, 57, 62, 66, 69],
    ],
    melody: [67, 69, 71, 74, 76, 79, 81],
    brightness: 2450,
  },
  // 翡翠喀斯特 (北) · 清澈甘美兰钢片琴（C Slendro/Pelog 琉璃海湾感）
  snow: {
    timbre: 'chime',
    tempo: 1.56,
    chords: [
      [48, 55, 60, 62, 67],
      [50, 57, 62, 64, 69],
      [45, 52, 57, 60, 64],
      [43, 50, 55, 59, 62],
    ],
    melody: [72, 74, 76, 79, 81, 84],
    brightness: 2850,
  },
  // 三色火山岛 (南) · 苍茫热带木笛与深沉暖音（D Dorian 季风山海）
  islands: {
    timbre: 'flute',
    tempo: 1.66,
    chords: [
      [50, 57, 62, 65, 69],
      [48, 55, 60, 62, 67],
      [46, 53, 58, 62, 65],
      [45, 52, 57, 60, 64],
    ],
    melody: [69, 72, 74, 77, 79, 81],
    brightness: 2050,
  },
  // 梯田牛角岛 (东) · 热带竹木琴（F 大调田园流水韵律）
  canyon: {
    timbre: 'marimba',
    tempo: 1.38,
    chords: [
      [53, 60, 65, 67, 69],
      [50, 57, 62, 64, 69],
      [46, 53, 58, 60, 65],
      [48, 55, 60, 64, 67],
    ],
    melody: [69, 72, 74, 77, 79, 81, 84],
    brightness: 2250,
  },
  // 圣庙佛塔岛 (西) · 宁静钟磬与晨曦钢琴（E 五声禅意古庙）
  forest: {
    timbre: 'piano',
    tempo: 1.68,
    chords: [
      [52, 59, 64, 66, 71],
      [49, 56, 61, 64, 68],
      [45, 52, 57, 59, 64],
      [47, 54, 59, 61, 66],
    ],
    melody: [68, 71, 73, 76, 78, 80, 83],
    brightness: 2150,
  },
}

function paletteForChapter(chapter: 'ch1' | 'ch2' | 'ch3') {
  return chapter === 'ch3' ? ch3BiomePalettes : chapter === 'ch2' ? ch2BiomePalettes : biomePalettes
}

export function musicProfile(
  biome: BiomeKey,
  daylight: number,
  photo: boolean,
  rain = 0,
  chapter: 'ch1' | 'ch2' | 'ch3' = 'ch1',
) {
  const palette = paletteForChapter(chapter)[biome]
  const night = 1 - smoothstep(daylight, 0.14, 0.5)
  const timbre: Timbre = night > 0.62 ? 'pad' : palette.timbre
  const baseGain = photo ? 0.32 : 1.0
  const rainWarmth = 1 - clamp(rain, 0, 1) * 0.18
  const dayCutoff = palette.brightness * (1 - night * 0.56) * rainWarmth
  const cutoff = photo ? dayCutoff * 0.62 : dayCutoff
  return { biome, timbre, night, gain: baseGain, cutoff }
}

// Sparse "留白触发" musical director: breathes with natural silence and swells softly
// on poetic moments (breaking through clouds, crossing into a new biome, rare sky
// phenomena, ascending to the sky realm, or occasional quiet ambient drift).
export class MusicDirector {
  biome: BiomeKey = 'valley'
  active = false
  trigger: MusicTrigger | null = null
  private phraseElapsed = 0
  private phraseDuration = 0
  private silentTime = 0
  private stepTimer = 0
  private stepIndex = 0
  private chordIndex = 0
  private motifSeed = 1
  private departed = false
  private wasInCloud = false
  private inSkyRealm = false
  private lastPhenomTime: Record<keyof PhenomenaLevels, number> = {
    rainbow: -999,
    meteors: -999,
    lanterns: -999,
    aurora: -999,
  }
  private clock = 0

  reset(x = 0, z = 0) {
    this.biome = dominantBiome(x, z, 'valley')
    this.active = false
    this.trigger = null
    this.phraseElapsed = 0
    this.phraseDuration = 0
    this.silentTime = 0
    this.stepTimer = 0
    this.stepIndex = 0
    this.chordIndex = 0
    this.departed = false
    this.wasInCloud = false
    this.inSkyRealm = false
    this.clock = 0
    this.lastPhenomTime = { rainbow: -999, meteors: -999, lanterns: -999, aurora: -999 }
  }

  private startPhrase(trigger: MusicTrigger, duration: number) {
    this.active = true
    this.trigger = trigger
    this.phraseElapsed = 0
    this.phraseDuration = duration
    this.silentTime = 0
    this.stepTimer = 0
    this.stepIndex = 0
    this.motifSeed = (this.motifSeed * 1664525 + 1013904223) >>> 0
    // Start on tonic chord for clear arrival feel, or shift smoothly for ambient drift.
    this.chordIndex = trigger === 'ambient' ? (this.chordIndex + 1) % 4 : 0
  }

  private nextRand() {
    this.motifSeed = (this.motifSeed * 1664525 + 1013904223) >>> 0
    return (this.motifSeed >>> 8) / 16777216
  }

  step(input: MusicInput): MusicFrame {
    const dt = clamp(input.dt, 0, 0.5)
    this.clock += dt
    const prevBiome = this.biome
    this.biome = dominantBiome(input.x, input.z, this.biome)
    const ch = input.chapter ?? 'ch1'
    const profile = musicProfile(this.biome, input.daylight, input.photo, input.rain, ch)
    const notes: MusicNote[] = []

    // Track cloud traversal for "冲出云层" detection
    if (input.cloudMist > 0.34) this.wasInCloud = true
    const brokeCloud = this.wasInCloud && input.cloudMist < 0.1
    if (brokeCloud) this.wasInCloud = false

    // Track Sky Realm ascent (≥ 218m)
    const reachedSky = !this.inSkyRealm && input.y >= 218
    if (input.y >= 218) this.inSkyRealm = true
    else if (input.y < 175) this.inSkyRealm = false

    // Detect rare sky phenomena onset (with per-phenomenon cooldown so it feels precious)
    let phenomHit = false
    if (input.phenomena) {
      const thresholds: Record<keyof PhenomenaLevels, number> = {
        rainbow: 0.22,
        meteors: 0.16,
        lanterns: 0.32,
        aurora: 0.24,
      }
      for (const k of ['rainbow', 'meteors', 'lanterns', 'aurora'] as const) {
        if (input.phenomena[k] >= thresholds[k] && this.clock - this.lastPhenomTime[k] >= 75) {
          this.lastPhenomTime[k] = this.clock
          phenomHit = true
          break
        }
      }
    }

    const regionChanged = this.biome !== prevBiome

    // Sparse breathing trigger decision (never starts an intrusive new phrase while paused in photo mode)
    if (!input.photo) {
      if (!this.active) {
        this.silentTime += dt
        if (!this.departed && this.silentTime >= 2.2) {
          this.departed = true
          this.startPhrase('departure', 19)
        } else if (phenomHit && this.silentTime >= 4) {
          this.startPhrase('phenomenon', 26)
        } else if (brokeCloud && this.silentTime >= 5) {
          this.startPhrase('cloudbreak', 22)
        } else if (reachedSky && this.silentTime >= 5) {
          this.startPhrase('skyrealm', 24)
        } else if (regionChanged && this.silentTime >= 8) {
          this.startPhrase('region', 23)
        } else if (this.silentTime >= 42) {
          this.startPhrase('ambient', 16)
        }
      } else if (phenomHit && this.trigger === 'ambient') {
        // Elevate a quiet ambient drift into a celestial shimmer when a rainbow/meteor/aurora appears
        this.startPhrase('phenomenon', 25)
      } else if (regionChanged && this.trigger === 'ambient') {
        // Smoothly introduce the new biome's voice if entering a new area during ambient drift
        this.startPhrase('region', 22)
      }
    }

    // Advance active musical phrase and emit note events
    if (this.active) {
      const palette = paletteForChapter(ch)[this.biome]
      const tempo = palette.tempo * (1 + profile.night * 0.26)
      this.phraseElapsed += dt
      const env =
        smoothstep(this.phraseElapsed, 0, 2.2) *
        (1 - smoothstep(this.phraseElapsed, Math.max(2.5, this.phraseDuration - 4.2), this.phraseDuration))

      if (this.phraseElapsed >= this.phraseDuration) {
        this.active = false
        this.trigger = null
        this.silentTime = 0
      } else {
        this.stepTimer -= dt
        if (this.stepTimer <= 0 && this.phraseElapsed < this.phraseDuration - 3.2) {
          this.stepTimer = tempo
          const chord = palette.chords[this.chordIndex % palette.chords.length]
          const barStep = this.stepIndex % 4

          // Every 4 steps: warm harmonic pad / root bass bloom
          if (barStep === 0) {
            const padLevel = (0.11 + profile.night * 0.1) * (0.45 + 0.55 * env)
            // Soft warm pad triad (or full open chord at night)
            const padNotes = profile.night > 0.35 ? [chord[0], chord[1], chord[2], chord[3]] : [chord[0], chord[2], chord[3]]
            padNotes.forEach((midi, idx) => {
              notes.push({
                midi,
                role: 'pad',
                velocity: padLevel * (idx === 0 ? 1.05 : 0.78),
                duration: tempo * 4.4,
                timbre: 'pad',
                pan: (idx - (padNotes.length - 1) / 2) * 0.24,
                delay: idx * 0.04,
              })
            })
            // Gentle rooted bass resonance on daytime piano/pluck/marimba
            if (profile.night < 0.75) {
              notes.push({
                midi: chord[0] - (palette.timbre === 'piano' ? 12 : 0),
                role: 'bass',
                velocity: 0.16 * (1 - profile.night * 0.5) * (0.5 + 0.5 * env),
                duration: tempo * 2.8,
                timbre: palette.timbre,
                pan: -0.14,
                delay: 0,
              })
            }
          }

          // Sparse poetic melody note (leaves intentional rests ~28% of beats for breathing space!)
          const restChance = profile.night > 0.55 ? 0.38 : 0.24
          const forceNote = barStep === 0 || (this.stepIndex === 1 && this.trigger === 'cloudbreak')
          if (forceNote || this.nextRand() > restChance) {
            const pool = palette.melody
            const pickIdx = Math.floor(this.nextRand() * pool.length)
            let midi = pool[pickIdx]
            // On bar downbeats, favour a chord tone for instant harmonic warmth
            if (barStep === 0) midi = chord[chord.length - 1]
            // Lift slightly on cloudbreak, skyrealm, or celestial phenomenon
            const lift =
              this.trigger === 'skyrealm' || this.trigger === 'phenomenon' || input.y >= 218 ? 12 : 0
            if (lift && midi + lift <= 96 && this.nextRand() > 0.35) midi += lift
            const leadTimbre: Timbre =
              profile.night > 0.65
                ? this.nextRand() > 0.55
                  ? 'chime'
                  : 'piano'
                : palette.timbre
            notes.push({
              midi,
              role: 'lead',
              velocity: (0.16 + this.nextRand() * 0.08) * (0.45 + 0.55 * env),
              duration: tempo * (leadTimbre === 'flute' ? 2.1 : 2.6),
              timbre: leadTimbre,
              pan: (this.nextRand() - 0.5) * 0.62,
              delay: 0.03 + this.nextRand() * 0.09,
            })

            // Occasional delicate harmonic sparkle (echoing fifth or octave chime) on poetic moments
            if (
              (this.trigger === 'phenomenon' || this.trigger === 'cloudbreak' || this.trigger === 'skyrealm' || this.biome === 'snow') &&
              this.nextRand() > 0.52
            ) {
              const sparkleMidi = Math.min(96, chord[2] + 12)
              notes.push({
                midi: sparkleMidi,
                role: 'sparkle',
                velocity: 0.095 * (0.45 + 0.55 * env),
                duration: tempo * 2.4,
                timbre: 'chime',
                pan: (this.nextRand() - 0.5) * 0.78,
                delay: tempo * 0.45,
              })
            }
          }

          this.stepIndex++
          if (this.stepIndex % 4 === 0) this.chordIndex = (this.chordIndex + 1) % palette.chords.length
        }
      }
    }

    return {
      active: this.active,
      biome: this.biome,
      timbre: profile.timbre,
      trigger: this.trigger,
      night: profile.night,
      gain: profile.gain,
      cutoff: profile.cutoff,
      notes,
    }
  }
}

// ============================================================================
// Pure Web Audio Procedural Synthesizer (Zero External Audio Assets)
// ============================================================================
export class ProceduralMusic {
  readonly director = new MusicDirector()
  enabled = true
  private readonly bus: GainNode
  private readonly tone: BiquadFilterNode
  private readonly ctx: AudioContext
  private lastClock = 0

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx
    // Master music bus with smooth gain & warm tone lowpass
    this.bus = ctx.createGain()
    this.bus.gain.value = 0.0001
    this.tone = ctx.createBiquadFilter()
    this.tone.type = 'lowpass'
    this.tone.frequency.value = 2100
    this.tone.Q.value = 0.65

    // Dry path
    const dry = ctx.createGain()
    dry.gain.value = 0.72

    // Lush zero-asset stereo diffuse echo/reverb network (cross-fed filtered delays)
    const wetSend = ctx.createGain()
    wetSend.gain.value = 0.52
    const delayL = ctx.createDelay(1.0)
    const delayR = ctx.createDelay(1.0)
    delayL.delayTime.value = 0.37
    delayR.delayTime.value = 0.53
    const fbL = ctx.createGain()
    const fbR = ctx.createGain()
    fbL.gain.value = 0.38
    fbR.gain.value = 0.36
    const dampL = ctx.createBiquadFilter()
    const dampR = ctx.createBiquadFilter()
    dampL.type = 'lowpass'
    dampR.type = 'lowpass'
    dampL.frequency.value = 1750
    dampR.frequency.value = 1550

    this.bus.connect(this.tone)
    this.tone.connect(dry)
    dry.connect(destination)

    this.tone.connect(wetSend)
    wetSend.connect(delayL)
    wetSend.connect(delayR)
    delayL.connect(dampL)
    delayR.connect(dampR)
    // Cross-feed stereo reflections for wide airy spaciousness
    dampL.connect(fbL)
    fbL.connect(delayR)
    dampR.connect(fbR)
    fbR.connect(delayL)

    if (typeof ctx.createStereoPanner === 'function') {
      const panL = ctx.createStereoPanner()
      const panR = ctx.createStereoPanner()
      panL.pan.value = -0.65
      panR.pan.value = 0.65
      dampL.connect(panL)
      dampR.connect(panR)
      panL.connect(destination)
      panR.connect(destination)
    } else {
      dampL.connect(destination)
      dampR.connect(destination)
    }
  }

  reset(x = 0, z = 0) {
    this.director.reset(x, z)
    this.lastClock = this.ctx.currentTime
  }

  update(input: Omit<MusicInput, 'dt'>, audible: boolean) {
    const now = this.ctx.currentTime
    const dt = this.lastClock > 0 ? clamp(now - this.lastClock, 0, 0.35) : 0.1
    this.lastClock = now

    const active = audible && this.enabled && this.ctx.state === 'running'
    const frame = this.director.step({ ...input, dt: active ? dt : 0 })

    // Smooth gain & photo-mode ducking (retreats softly into background while photographing)
    const targetGain = active ? 0.48 * frame.gain : 0
    this.bus.gain.setTargetAtTime(targetGain, now, input.photo ? 0.22 : 0.45)
    this.tone.frequency.setTargetAtTime(frame.cutoff, now, 0.38)

    if (!active) return frame
    for (const note of frame.notes) {
      this.playNote(note, now + note.delay)
    }
    return frame
  }

  private playNote(note: MusicNote, start: number) {
    const ctx = this.ctx
    const hz = midiToHz(note.midi)
    const dur = Math.max(0.35, note.duration)
    const peak = clamp(note.velocity, 0.01, 0.45)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, start)

    let out: AudioNode = env
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner()
      panner.pan.setValueAtTime(clamp(note.pan, -0.85, 0.85), start)
      env.connect(panner)
      out = panner
    }
    out.connect(this.bus)

    const stopAt = start + dur + 0.08

    if (note.timbre === 'piano') {
      // Warm felt acoustic piano: triangle body + gentle 2nd harmonic sine + hammer filter sweep
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.min(4200, hz * 5.2), start)
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, hz * 1.9), start + dur * 0.72)
      filter.connect(env)

      const osc1 = ctx.createOscillator()
      osc1.type = 'triangle'
      osc1.frequency.setValueAtTime(hz, start)
      const osc2 = ctx.createOscillator()
      osc2.type = 'sine'
      osc2.frequency.setValueAtTime(hz * 2, start)
      const g2 = ctx.createGain()
      g2.gain.value = 0.22
      osc1.connect(filter)
      osc2.connect(g2)
      g2.connect(filter)

      env.gain.linearRampToValueAtTime(peak, start + 0.022)
      env.gain.exponentialRampToValueAtTime(peak * 0.32, start + dur * 0.42)
      env.gain.exponentialRampToValueAtTime(0.0001, stopAt)
      osc1.start(start)
      osc2.start(start)
      osc1.stop(stopAt)
      osc2.stop(stopAt)
    } else if (note.timbre === 'chime') {
      // Crystalline alpine wind chime / celesta: pure sine + silvery bell overtone
      const osc1 = ctx.createOscillator()
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(hz, start)
      const osc2 = ctx.createOscillator()
      osc2.type = 'sine'
      osc2.frequency.setValueAtTime(hz * 2.003, start)
      const osc3 = ctx.createOscillator()
      osc3.type = 'sine'
      osc3.frequency.setValueAtTime(hz * 3.0, start)
      const g2 = ctx.createGain()
      g2.gain.setValueAtTime(0.24, start)
      g2.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.55)
      const g3 = ctx.createGain()
      g3.gain.setValueAtTime(0.08, start)
      g3.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.35)

      osc1.connect(env)
      osc2.connect(g2)
      g2.connect(env)
      osc3.connect(g3)
      g3.connect(env)

      env.gain.linearRampToValueAtTime(peak * 0.92, start + 0.015)
      env.gain.exponentialRampToValueAtTime(0.0001, stopAt)
      osc1.start(start)
      osc2.start(start)
      osc3.start(start)
      osc1.stop(stopAt)
      osc2.stop(stopAt)
      osc3.stop(stopAt)
    } else if (note.timbre === 'pluck') {
      // Sunlit nylon island harp / ukulele pluck: damped bright attack into woody resonance
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.min(3400, hz * 6.5), start)
      filter.frequency.exponentialRampToValueAtTime(Math.max(380, hz * 1.45), start + 0.24)
      filter.connect(env)

      const osc1 = ctx.createOscillator()
      osc1.type = 'triangle'
      osc1.frequency.setValueAtTime(hz, start)
      const osc2 = ctx.createOscillator()
      osc2.type = 'sawtooth'
      osc2.frequency.setValueAtTime(hz, start)
      const g2 = ctx.createGain()
      g2.gain.value = 0.18
      osc1.connect(filter)
      osc2.connect(g2)
      g2.connect(filter)

      env.gain.linearRampToValueAtTime(peak * 1.1, start + 0.01)
      env.gain.exponentialRampToValueAtTime(peak * 0.18, start + 0.38)
      env.gain.exponentialRampToValueAtTime(0.0001, stopAt)
      osc1.start(start)
      osc2.start(start)
      osc1.stop(stopAt)
      osc2.stop(stopAt)
    } else if (note.timbre === 'flute') {
      // Breathy open-canyon wooden flute: soft swell + gentle vibrato
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.min(2600, hz * 3.1), start)
      filter.connect(env)

      const osc1 = ctx.createOscillator()
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(hz, start)
      const osc2 = ctx.createOscillator()
      osc2.type = 'triangle'
      osc2.frequency.setValueAtTime(hz, start)
      const g2 = ctx.createGain()
      g2.gain.value = 0.22

      const vib = ctx.createOscillator()
      vib.type = 'sine'
      vib.frequency.setValueAtTime(4.6, start)
      const vibDepth = ctx.createGain()
      vibDepth.gain.setValueAtTime(hz * 0.0045, start)
      vib.connect(vibDepth)
      vibDepth.connect(osc1.frequency)
      vibDepth.connect(osc2.frequency)

      osc1.connect(filter)
      osc2.connect(g2)
      g2.connect(filter)

      env.gain.linearRampToValueAtTime(peak * 0.88, start + 0.24)
      env.gain.linearRampToValueAtTime(peak * 0.62, start + dur * 0.72)
      env.gain.exponentialRampToValueAtTime(0.0001, stopAt)
      osc1.start(start)
      osc2.start(start)
      vib.start(start)
      osc1.stop(stopAt)
      osc2.stop(stopAt)
      vib.stop(stopAt)
    } else if (note.timbre === 'marimba') {
      // Warm woodland marimba / wooden harp: mellow sine body + crisp wooden 4th overtone knock
      const osc1 = ctx.createOscillator()
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(hz, start)
      const osc2 = ctx.createOscillator()
      osc2.type = 'triangle'
      osc2.frequency.setValueAtTime(hz * 4, start)
      const g2 = ctx.createGain()
      g2.gain.setValueAtTime(0.16, start)
      g2.gain.exponentialRampToValueAtTime(0.0008, start + 0.09)

      osc1.connect(env)
      osc2.connect(g2)
      g2.connect(env)

      env.gain.linearRampToValueAtTime(peak * 1.05, start + 0.012)
      env.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(dur, 1.9))
      osc1.start(start)
      osc2.start(start)
      osc1.stop(stopAt)
      osc2.stop(stopAt)
    } else {
      // Lush nocturnal / atmospheric detuned pad: silky slow swell & release
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.min(1250, hz * 2.8), start)
      filter.connect(env)

      const osc1 = ctx.createOscillator()
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(hz * 0.9975, start)
      const osc2 = ctx.createOscillator()
      osc2.type = 'triangle'
      osc2.frequency.setValueAtTime(hz * 1.0025, start)
      const g2 = ctx.createGain()
      g2.gain.value = 0.34

      osc1.connect(filter)
      osc2.connect(g2)
      g2.connect(filter)

      const attack = Math.min(1.65, dur * 0.35)
      env.gain.linearRampToValueAtTime(peak * 0.78, start + attack)
      env.gain.linearRampToValueAtTime(peak * 0.66, start + dur * 0.72)
      env.gain.exponentialRampToValueAtTime(0.0001, stopAt)
      osc1.start(start)
      osc2.start(start)
      osc1.stop(stopAt)
      osc2.stop(stopAt)
    }
  }
}
