import { departures, radius, extent, district } from './frontier'
import { FlightSound } from './sound'
import { conditions, times, skies } from './climate'
import { routes, remaining, region } from './expeditions'
import * as T from 'three'
import { icon } from './icons'
import { biplane } from './plane'
import { valley, surfaceHeight, clamp, type Subject, clearance } from './world'
import { Flight, cruise } from './flight'
import { createFlightTrails } from './effects'
import { flightStamps, smokeStyles, StampTracker, type SmokeStyleId } from './stamps'
import { nearbyUndiscovered, pilotPassport, ratePhoto, recommendNext, type PhotoRating } from './progression'

const sound = new FlightSound()
const el = (id: string) => document.getElementById(id)!
const on = (id: string, cb: () => void) => (el(id).onclick = cb)
const canvas = el('scene') as HTMLCanvasElement
const ctx = canvas.getContext('webgl2', { antialias: true, alpha: false })
if (!ctx) {
  el('error').hidden = false
  throw Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context: ctx, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
// Only fixed scenery and instanced trees cast shadows.
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.18, 3000)
scene.add(cam)
const world = valley(scene),
  craft = biplane(),
  trails = createFlightTrails(scene),
  stampTracker = new StampTracker()
let flight = new Flight(),
  lastShadow = -1,
  origin = 0,
  smokeOn = false,
  autopilot = false,
  inThermal = 0,
  orbitPhoto = false,
  showGrid = true,
  photoFilterIdx = 0
const photoFilters = [
  { name: '原色', css: 'none' },
  { name: '暖阳胶片', css: 'sepia(0.18) saturate(1.16) contrast(1.04) brightness(1.03)' },
  { name: '青岚复古', css: 'contrast(1.06) saturate(0.92) hue-rotate(-8deg) brightness(1.02)' },
  { name: '明信片', css: 'sepia(0.24) contrast(0.95) saturate(1.08) brightness(1.06)' },
]
type Mode = 'home' | 'flight' | 'photo'
let mode: Mode = 'home',
  time = 0,
  last = 0,
  frame = 0,
  readout = 0,
  guideTime = 0
let lookX = 0,
  lookY = 0,
  zoom = 1,
  subject: Subject | undefined,
  focusRating: PhotoRating | undefined,
  goal: Subject | undefined
const keys = new Set<string>(),
  stick = { x: 0, y: 0 }
const panel = el('overlay'),
  article = document.querySelector('article')!
const coarse = matchMedia('(pointer:coarse)').matches
let modal = '',
  notice = 0
function toast(msg: string) {
  el('toast').textContent = msg
  clearTimeout(notice)
  notice = window.setTimeout(() => (el('toast').textContent = ''), 2500)
}
type RecordCard = { src: string; date: string; stars?: 1 | 2 | 3; score?: number; tags?: string[] }
type Postcard = { id: string; src: string; date: string; place: string; mood: string }
const photos = new Map<string, RecordCard>()
const storageKey = (s: Subject) => 'skyward.v1.' + s.id
for (const s of world.items) {
  try {
    const card = JSON.parse(localStorage.getItem(storageKey(s)) || 'null')
    if (card?.src?.startsWith('data:image/jpeg;base64,') && typeof card.date === 'string') {
      const stars = card.stars === 3 || card.stars === 2 || card.stars === 1 ? card.stars : 1
      photos.set(s.id, {
        src: card.src,
        date: card.date,
        stars,
        score: typeof card.score === 'number' ? card.score : undefined,
        tags: Array.isArray(card.tags) ? card.tags.filter((x: unknown): x is string => typeof x === 'string') : [],
      })
    }
  } catch {
    /* private browsing or corrupted entry */
  }
}
const postcardKey = 'skyward.v1.postcards'
let postcards: Postcard[] = []
try {
  const saved = JSON.parse(localStorage.getItem(postcardKey) || '[]')
  if (Array.isArray(saved))
    postcards = saved.filter(
      (c): c is Postcard =>
        typeof c?.id === 'string' &&
        typeof c?.src === 'string' &&
        c.src.startsWith('data:image/jpeg;base64,') &&
        typeof c?.place === 'string',
    )
} catch {
  /* storage unavailable */
}
function persistPostcards() {
  try {
    localStorage.setItem(postcardKey, JSON.stringify(postcards))
  } catch {
    /* storage quota or private browsing */
  }
}
const stampKey = 'skyward.v1.stamps'
const stamps = new Map<string, string>()
try {
  const saved = JSON.parse(localStorage.getItem(stampKey) || '{}')
  if (saved && typeof saved === 'object') {
    for (const s of flightStamps) {
      if (typeof saved[s.id] === 'string') stamps.set(s.id, saved[s.id])
    }
  }
} catch {
  /* storage unavailable */
}
const smokeStyleKey = 'skyward.v1.smokeStyle'
let smokeStyle: SmokeStyleId = 'classic'
try {
  const saved = localStorage.getItem(smokeStyleKey)
  const found = smokeStyles.find((s) => s.id === saved && stamps.size >= s.needStamps)
  if (found) {
    smokeStyle = found.id
    trails.setSmokeStyle(found.shaderIndex)
  }
} catch {
  /* storage unavailable */
}
function equipSmokeStyle(id: SmokeStyleId) {
  const def = smokeStyles.find((s) => s.id === id)
  if (!def || stamps.size < def.needStamps) return
  smokeStyle = def.id
  trails.setSmokeStyle(def.shaderIndex)
  try {
    localStorage.setItem(smokeStyleKey, smokeStyle)
  } catch {
    /* storage unavailable */
  }
}
function goldStarCount() {
  let n = 0
  for (const c of photos.values()) if (c.stars === 3) n++
  return n
}
function starText(n = 1) {
  return '★'.repeat(n) + '☆'.repeat(3 - n)
}
function awardStamp(id: string) {
  if (stamps.has(id)) return false
  const def = flightStamps.find((s) => s.id === id)
  if (!def) return false
  const before = stamps.size
  stamps.set(id, new Date().toLocaleDateString('zh-CN'))
  try {
    localStorage.setItem(stampKey, JSON.stringify(Object.fromEntries(stamps)))
  } catch {
    /* storage unavailable */
  }
  const newlyUnlockedSmoke = smokeStyles.find((s) => s.needStamps > before && s.needStamps <= stamps.size)
  counts()
  toast(
    '✦ 解锁飞行邮票 · ' +
      def.name +
      (newlyUnlockedSmoke ? '（解锁拉烟：' + newlyUnlockedSmoke.name + '）' : ''),
  )
  return true
}
const paintKey = 'skyward.v1.paint'
let paint = '晨曦红'
try {
  const saved = localStorage.getItem(paintKey)
  const route = routes.find((r) => r.paint === saved && !remaining(r, photos).length)
  if (route) {
    paint = route.paint
    craft.paint(route.colors)
    trails.setColor(route.colors[1])
  }
} catch {
  /* storage unavailable */
}
function counts() {
  document
    .querySelectorAll('.count')
    .forEach((n) => (n.textContent = photos.size + ' / ' + world.items.length))
  const foot = document.querySelector('.homefoot')
  if (foot) {
    const pass = pilotPassport(photos.size, world.items.length, goldStarCount(), stamps.size, flightStamps.length)
    foot.innerHTML =
      icon('aperture') +
      '图鉴 <b class="count">' +
      photos.size +
      ' / ' +
      world.items.length +
      '</b>　·　邮票 <b>' +
      stamps.size +
      ' / ' +
      flightStamps.length +
      '</b>　·　<b>' +
      pass.title +
      '</b><i></i>'
  }
}
counts()
let flightFov = 56
function projection() {
  cam.fov = mode === 'photo' ? 54 / zoom : mode === 'home' ? 49 : flightFov
  cam.updateProjectionMatrix()
}
function resize() {
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio, Math.sqrt(2800000 / (w * h))))
  renderer.setSize(w, h, false)
  cam.aspect = w / h
  projection()
  draw()
}
const offset = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0)
function draw() {
  const p = craft.plane
  if (mode === 'home') {
    cam.position.set(0, 87, 310)
    cam.rotation.set(-0.098, -0.05, 0, 'YXZ')
    const narrow = cam.aspect <= 1
    const width = 2 * 16 * Math.tan(T.MathUtils.degToRad(cam.fov) * 0.5) * cam.aspect
    p.position.set(
      width * (narrow ? 0.012 : 0.177),
      narrow ? -1.74 : -0.72 + 0.14 * Math.sin(time * 1.4),
      -16,
    )
    p.rotation.set(-0.41 + 0.016 * Math.sin(time), 2.07, 0.083 + Math.sin(time * 0.94) * 0.045, 'YXZ')
    p.scale.setScalar(Math.min(width * (narrow ? 0.078 : 0.041), 1.54))
  } else if (mode === 'flight') {
    p.position.copy(flight.pos)
    p.rotation.set(flight.pitch, flight.yaw, flight.visualRoll, 'YXZ')
    const d = cam.aspect < 1 ? 17 / cam.aspect : 16.5
    offset.set(-flight.roll * 2.2, 5.85 - flight.pitch * 8, d).applyAxisAngle(axis, flight.yaw)
    cam.position.copy(flight.pos).add(offset)
    cam.position.y = Math.max(cam.position.y, clearance(cam.position.x, cam.position.z) + 3, 3)
    cam.rotation.set(flight.pitch * 0.68 - 0.14, flight.yaw, flight.roll * 0.145, 'YXZ')
  } else if (orbitPhoto) {
    p.position.copy(flight.pos)
    p.rotation.set(flight.pitch, flight.yaw, flight.visualRoll, 'YXZ')
    const dist = 18.5 / Math.sqrt(zoom)
    const cp = Math.cos(lookY)
    // Subtle rule-of-thirds framing offset so the biplane rests gracefully off-center instead of behind the reticle
    const focusX = flight.pos.x - Math.sin(flight.yaw) * 4.2 + Math.cos(flight.yaw) * 2.8
    const focusY = flight.pos.y + 1.15
    const focusZ = flight.pos.z - Math.cos(flight.yaw) * 4.2 - Math.sin(flight.yaw) * 2.8
    cam.position.set(
      focusX + Math.sin(lookX) * cp * dist,
      Math.max(focusY - Math.sin(lookY) * dist, clearance(flight.pos.x, flight.pos.z) + 2, 2),
      focusZ + Math.cos(lookX) * cp * dist,
    )
    cam.lookAt(focusX, focusY, focusZ)
  } else {
    cam.position.copy(flight.pos)
    cam.rotation.set(lookY, lookX, 0, 'YXZ')
  }
  craft.animate(
    time,
    mode === 'home' ? undefined : flight.propeller,
    mode === 'home' ? 0 : flight.roll,
    mode === 'home' ? 0 : flight.pitch,
  )
  const step = world.animate(time, cam, mode === 'home' ? undefined : flight.pos)
  const mist = mode === 'flight' ? world.cloudMist(cam.position) : 0
  el('cloudVeil').style.opacity = (mist * 0.68).toFixed(3)
  if (step !== lastShadow) {
    renderer.shadowMap.needsUpdate = true
    lastShadow = step
  }
  renderer.render(scene, cam)
  if (mode !== 'home') sound.locate(cam, world.flocks)
}
const raycaster = new T.Raycaster()
function focus() {
  let best: Subject | undefined,
    score = 1,
    bestDist = 999
  for (const item of world.items) {
    const delta = item.point.clone().sub(cam.position),
      distance = delta.length()
    const ndc = item.point.clone().project(cam)
    const d = Math.hypot(ndc.x * cam.aspect, ndc.y)
    if (
      ndc.z < 0 ||
      ndc.z > 1 ||
      Math.abs(ndc.x) > 0.76 ||
      d > 0.365 ||
      d >= score ||
      distance > 360 * Math.sqrt(zoom)
    )
      continue
    raycaster.set(cam.position, delta.normalize())
    raycaster.far = distance - 2
    if (raycaster.intersectObject(world.terrain).length) continue
    best = item
    score = d
    bestDist = distance
  }
  subject = best
  if (best) {
    const { period, forecast } = world.options
    const { daylight, rain } = conditions(time, period, forecast)
    focusRating = ratePhoto({
      centerError: score,
      distance: bestDist,
      zoom,
      daylight,
      rain,
      phenomena: world.phenomena,
      orbitPhoto,
      filterIdx: photoFilterIdx,
    })
  } else {
    focusRating = undefined
  }
  el('subject').textContent = best && focusRating
    ? (photos.has(best.id) ? '已收录 · ' : '发现 · ') +
      best.name +
      '　' +
      '★'.repeat(focusRating.stars) +
      ' ' +
      focusRating.tip
    : '自由随拍 · 明信片'
  el('subject').classList.toggle('locked', !!best)
  el('subject').classList.toggle('gold', focusRating?.stars === 3)
  el('photo').classList.toggle('locked', !!best)
  el('zoom').textContent = zoom.toFixed(1) + '×'
}
function syncPhotoUI() {
  canvas.style.filter = mode === 'photo' ? photoFilters[photoFilterIdx].css : 'none'
  el('camView').textContent = orbitPhoto ? '环绕跟拍' : '第一人称'
  el('camView').classList.toggle('on', orbitPhoto)
  el('camFilter').textContent = photoFilters[photoFilterIdx].name
  el('camFilter').classList.toggle('on', photoFilterIdx > 0)
  el('camGrid').classList.toggle('on', showGrid)
  el('frame').classList.toggle('noGrid', !showGrid)
  craft.plane.visible = mode !== 'photo' || orbitPhoto
}
function setMode(next: Mode) {
  mode = next
  document.body.dataset.mode = mode
  resetInput()
  if (mode === 'home') {
    cam.add(craft.plane)
    trails.reset()
  } else scene.add(craft.plane)
  craft.plane.scale.setScalar(1)
  if (mode === 'photo') {
    lookX = orbitPhoto ? flight.yaw - 0.54 : flight.yaw
    lookY = orbitPhoto ? -0.14 : flight.pitch - 0.13
    if (goal && !orbitPhoto) {
      const direction = goal.point.clone().sub(flight.pos)
      lookX = Math.atan2(-direction.x, -direction.z)
      lookY = Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
    }
    zoom = 1
  }
  syncPhotoUI()
  projection()
  draw()
  if (mode === 'photo') focus()
  if (mode === 'flight') hud()
  loop()
}
function start(index = 0) {
  const { x, y, z, yaw } = departures[index]
  sound.restart(x, z)
  trails.reset()
  stampTracker.reset()
  autopilot = false
  origin = index
  flight = new Flight()
  flight.pos.set(x, y, z)
  flight.yaw = yaw
  flightFov = 56
  time = 0
  showThrottle()
  guideTime = 8
  mixSound()
  setMode('flight')
}
const throttle = el('throttle') as HTMLInputElement
function showThrottle() {
  const value = Math.round(flight.throttle * 100)
  throttle.valueAsNumber = value
  throttle.setAttribute('aria-valuetext', value + '%')
  throttle.style.setProperty('--power', value + '%')
  el('power').textContent = value + '%'
}
throttle.oninput = () => {
  flight.setThrottle(throttle.valueAsNumber / 100)
  showThrottle()
}
throttle.onchange = () => throttle.blur()
function restoreCruise() {
  flight.setThrottle(cruise)
  showThrottle()
}
on('cruise', restoreCruise)
function hud() {
  el('region').textContent = flight.pos.y >= 220 ? '云上仙境' : region(flight.pos.x, flight.pos.z)
  const deg = ((Math.round((-flight.yaw * 180) / Math.PI) % 360) + 360) % 360
  el('bearing').textContent =
    ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8] +
    ' ' +
    String(deg).padStart(3, '0') +
    '°'
  el('speed').textContent = String(Math.round(flight.speed * 3.6))
  el('alt').textContent = String(Math.round(flight.pos.y))
  el('guide').textContent =
    guideTime > 0 ? 'A/D 转向 · W/S 俯仰 · Q/E 桶滚 · P 观光巡航 · R 拉烟 · F 取景' : ''
  el('thermal').textContent =
    inThermal > 0.15 ? '↑ 乘着上升气流' : autopilot ? '✦ 自动观光巡航中（随时按键接管）' : ''
  el('smoke').classList.toggle('on', smokeOn)
  el('autopilot').classList.toggle('on', autopilot)
  if (flight.turnBack) el('nav').textContent = '已到山谷边界 · 自动返航中'
  else if (goal) {
    const v = goal.point.clone().sub(flight.pos)
    const a = Math.atan2(v.x, -v.z) + flight.yaw
    const idx = ((Math.round((a * 4) / Math.PI) % 8) + 8) % 8
    el('nav').textContent =
      ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][idx] +
      '  ' +
      goal.name +
      '  ·  ' +
      Math.round(v.length()) +
      ' m  ' +
      (v.y > 20 ? '偏上' : v.y < -20 ? '偏下' : '')
  } else {
    const near = nearbyUndiscovered(flight.pos, flight.yaw, world.items, photos)
    el('nav').textContent = near
      ? '✦ ' + near.dirLabel + ' ' + near.dist + 'm 发现未收录奇观 · ' + near.item.name + '（按 F 取景）'
      : ''
  }
}
function tick(now: number) {
  frame = 0
  const dt = Math.max(0, Math.min(0.06, (now - last) * 0.001))
  last = now
  time += dt
  if (mode === 'flight') {
    const down = (...k: string[]) => Number(k.some((x) => keys.has(x)))
    let x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + stick.x
    let y = down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp') + stick.y
    const th = down('ShiftLeft', 'ShiftRight') - down('Space')
    if (autopilot) {
      if (Math.abs(x) > 0.12 || Math.abs(y) > 0.12 || th !== 0) {
        autopilot = false
        el('autopilot').classList.remove('on')
        toast('已切回手动驾驶')
      } else {
        const auto = flight.scenicControl(goal?.point)
        x = auto.steer
        y = auto.lift
      }
    }
    const thermal = world.thermalAt(flight.pos.x, flight.pos.y, flight.pos.z)
    inThermal = thermal.strength
    flight.step(dt, clamp(x, -1, 1), clamp(y, -1, 1), th, inThermal)
    const groundH = surfaceHeight(flight.pos.x, flight.pos.z)
    for (const sid of stampTracker.step(dt, flight.pos, groundH, thermal.index, flight.isRolling)) {
      awardStamp(sid)
    }
    // Dynamic speed-responsive FOV: glides feel intimate, full-power dives feel fast
    const targetFov = 53.5 + T.MathUtils.smoothstep(flight.speed, 11, 43) * 9.5
    flightFov = T.MathUtils.damp(flightFov, targetFov, 4, dt)
    if (Math.abs(cam.fov - flightFov) > 0.05) projection()
    if (Math.round(flight.throttle * 100) !== throttle.valueAsNumber) showThrottle()
    guideTime -= dt
    if (now > readout) {
      hud()
      mixSound()
      readout = now + 100
    }
  }
  draw()
  if (mode === 'flight') {
    trails.update(
      dt,
      craft.plane,
      flight.speed,
      flight.isRolling ? 0.78 : flight.roll,
      surfaceHeight(flight.pos.x, flight.pos.z),
      smokeOn,
      true,
    )
  }
  frame = requestAnimationFrame(tick)
}
function mixSound() {
  const { x, z } = flight.pos
  const { period, forecast } = world.options
  const { daylight, rain } = conditions(time, period, forecast)
  sound.update(
    flight.speed,
    flight.pos,
    surfaceHeight(x, z),
    daylight,
    rain,
    mode === 'photo',
    flight.rpmScale,
    world.cloudMist(flight.pos),
    world.phenomena,
  )
}
function loop() {
  if (mode !== 'home') mixSound()
  sound.play(!modal && mode !== 'home' && !document.hidden && document.hasFocus())
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  if (modal || mode === 'photo' || document.hidden) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}
function checkPhenomenaStamp() {
  const ph = world.phenomena
  if (ph.rainbow > 0.12 || ph.meteors > 0.12 || ph.lanterns > 0.25 || ph.aurora > 0.15) {
    awardStamp('rare_moment')
  }
}
function save() {
  if (mode !== 'photo' || modal) return
  draw()
  focus()
  const filterCss = photoFilters[photoFilterIdx].css
  const today = new Date().toLocaleDateString('zh-CN')
  const image = document.createElement('canvas')
  const scale = Math.min(canvas.width / 800, canvas.height / 500)
  const sw = scale * 800,
    sh = scale * 500

  if (subject) {
    image.width = 800
    image.height = 500
    const ctx2d = image.getContext('2d')!
    ctx2d.filter = filterCss
    ctx2d.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, 800, 500)
    const rating = focusRating ?? { stars: 1 as const, score: 50, label: '收录定格', tags: [], tip: '' }
    const prevCard = photos.get(subject.id)
    const bestStars = Math.max(prevCard?.stars ?? 0, rating.stars) as 1 | 2 | 3
    const card: RecordCard = {
      src: image.toDataURL('image/jpeg', 0.82),
      date: today,
      stars: bestStars,
      score: Math.max(prevCard?.score ?? 0, rating.score),
      tags: rating.tags.length ? rating.tags : prevCard?.tags ?? [],
    }
    const update = !!prevCard
    const upgraded = update && rating.stars > (prevCard.stars ?? 1)
    photos.set(subject.id, card)
    let message =
      subject.name +
      ' · ' +
      '★'.repeat(rating.stars) +
      ' ' +
      rating.label +
      (upgraded ? '（评级提升！）' : update ? '（已更新照片）' : '')
    const completed = routes.find((r) => r.ids.includes(subject!.id) && !remaining(r, photos).length)
    if (!update && completed) message = completed.name + '完成 · 解锁' + completed.paint + '涂装'
    try {
      localStorage.setItem(storageKey(subject), JSON.stringify(card))
    } catch {
      message = '本次飞行已收录，浏览器无法永久保存'
    }
    if (goal === subject) goal = undefined
    counts()
    sound.snap()
    el('flash').className = 'on'
    setTimeout(() => (el('flash').className = ''), 350)
    toast(message)
    if (rating.stars === 3) awardStamp('gold_shot')
    checkPhenomenaStamp()
    focus()
    return
  }

  // Free scenic postcard capture with vintage parchment frame & place/weather stamp
  image.width = 840
  image.height = 580
  const ctx2d = image.getContext('2d')!
  ctx2d.fillStyle = '#fff5de'
  ctx2d.fillRect(0, 0, 840, 580)
  ctx2d.filter = filterCss
  ctx2d.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 20, 20, 800, 500)
  ctx2d.filter = 'none'
  const place = region(flight.pos.x, flight.pos.z)
  const { period, forecast } = world.options
  const mood =
    (period ? times[period] : '旅途') + ' · ' + (forecast ? skies[forecast] : '漫游')
  ctx2d.fillStyle = '#243d3e'
  ctx2d.font = 'bold 20px Georgia, "Songti SC", serif'
  ctx2d.fillText(place, 24, 556)
  ctx2d.fillStyle = '#836440'
  ctx2d.font = '15px system-ui, sans-serif'
  ctx2d.fillText(mood + '  ·  ' + today, 24 + ctx2d.measureText(place).width + 26, 555)
  ctx2d.textAlign = 'right'
  ctx2d.font = 'bold 14px Georgia, serif'
  ctx2d.fillStyle = '#b45a28'
  ctx2d.fillText('SKYWARD · 云端航记', 816, 555)
  const postcard: Postcard = {
    id: String(Date.now()),
    src: image.toDataURL('image/jpeg', 0.8),
    date: today,
    place,
    mood,
  }
  postcards = [postcard, ...postcards].slice(0, 12)
  persistPostcards()
  sound.snap()
  el('flash').className = 'on'
  setTimeout(() => (el('flash').className = ''), 350)
  toast('已保存旅途明信片 · ' + place)
  checkPhenomenaStamp()
}

function dialog(type: string, title: string, content: string, wide = false) {
  resetInput()
  modal = type
  loop()
  panel.hidden = false
  article.className = wide ? 'wide' : ''
  article.innerHTML =
    '<header><h2>' +
    title +
    '</h2><button id="close" aria-label="关闭">' +
    icon('close') +
    '</button></header>' +
    content
  article.scrollTop = 0
  on('close', back)
}
function dismiss() {
  panel.hidden = true
  modal = ''
  loop()
}
function help() {
  dialog(
    'help',
    '飞行操作',
    [
      ['左右转弯', 'A / D　或　← / →'],
      ['俯冲 / 拉升', 'W / S　或　↑ / ↓'],
      ['加油门 / 收油门', 'Shift / 空格'],
      ['恢复巡航油门', 'C · 50%'],
      ['特技横滚桶滚', 'Q 左滚 / E 右滚'],
      ['自动观光巡航', 'P'],
      ['翼尖拉烟开关', 'R'],
      ['打开或收起相机', 'F'],
      ['切换跟拍 / 滤镜 / 网格', 'V / T / G'],
      ['调整镜头', '拖动 · 滚轮变焦'],
      ['拍摄图鉴或明信片', '空格 / 快门'],
      ['旅行手记', 'Tab'],
      ['静音 / 恢复声音', 'M'],
      ['动态配乐开关', 'N'],
      ['暂停 / 返回', 'Esc'],
    ]
      .map(([a, b]) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>')
      .join('') +
      '<p>拖动油门或按住按键调节，松开后保持开度。按 C 恢复巡航。打开旅行手记中的「航图与任务」，选择航标导航。集齐每组照片可解锁飞机涂装。取景会暂停飞行，对准目标后按下快门。每个条目保留最近一张照片。</p>' +
      (coarse ? '<p>触屏拖动左侧摇杆控制飞机，向下拉升，向上俯冲。</p>' : ''),
  )
}
function soundSettings() {
  return `<div class="soundSettings">
    <button id="mute" aria-pressed="${sound.muted}">${sound.muted ? '取消静音' : '静音'}</button>
    <input id="volume" type="range" aria-label="音效音量" min="0" max="100" value="${sound.volume}">
    <output for="volume" id="level">${sound.volume}%</output>
    <button id="musicToggle" aria-pressed="${sound.musicEnabled}" class="${sound.musicEnabled ? 'chosen' : ''}">${sound.musicEnabled ? '配乐：开' : '配乐：关'}</button></div>`
}
function bindSound() {
  const slider = el('volume') as HTMLInputElement
  const refresh = () => {
    el('mute').textContent = sound.muted ? '取消静音' : '静音'
    el('mute').setAttribute('aria-pressed', String(sound.muted))
    el('level').textContent = sound.volume + '%'
    const mt = el('musicToggle')
    mt.textContent = sound.musicEnabled ? '配乐：开' : '配乐：关'
    mt.setAttribute('aria-pressed', String(sound.musicEnabled))
    mt.classList.toggle('chosen', sound.musicEnabled)
  }
  on('mute', () => {
    sound.configure(sound.volume, !sound.muted)
    refresh()
  })
  on('musicToggle', () => {
    sound.configure(sound.volume, sound.muted, !sound.musicEnabled)
    refresh()
  })
  slider.oninput = () => {
    sound.configure(slider.valueAsNumber, false)
    refresh()
  }
}
function environment() {
  const choices = (list: string[], id: string, chosen: number) =>
    `<div class="choices">${list
      .map(
        (label, i) =>
          `<button data-${id}="${i}" aria-pressed="${chosen === i}" class="${chosen === i ? 'chosen' : ''}">${label}</button>`,
      )
      .join('')}</div>`
  const { period, forecast } = world.options
  dialog(
    'environment',
    '飞行环境',
    `
    <strong>时段</strong>${choices(times, 'period', period)}
    <strong>天气</strong>${choices(skies, 'forecast', forecast)}
    ${soundSettings()}
    <small>自动模式下，8 分钟经历一天，天气独立变化。</small>
    <button class="block strong" id="applySky">${mode === 'home' ? '返回主菜单' : '原地继续飞行'}</button>
    <div class="depart"><strong>换个起点出发</strong><small> 选择区域立即重新起飞</small>
    <div class="choices">${departures.map((d, i) => `<button data-depart="${i}">${d.name}</button>`).join('')}</div></div>`,
  )
  bindSound()
  for (const k of ['period', 'forecast'] as const) {
    article.querySelectorAll<HTMLButtonElement>('[data-' + k + ']').forEach(
      (b) =>
        (b.onclick = () => {
          world.options[k] = Number(b.dataset[k])
          draw()
          b.parentElement!.querySelectorAll('button').forEach((n) => {
            n.classList.toggle('chosen', n === b)
            n.setAttribute('aria-pressed', String(n === b))
          })
        }),
    )
  }
  on('applySky', dismiss)
  article.querySelectorAll<HTMLButtonElement>('[data-depart]').forEach(
    (b) =>
      (b.onclick = () => {
        goal = undefined
        dismiss()
        start(Number(b.dataset.depart))
      }),
  )
}
on('environment', environment)
function pause() {
  dialog(
    'pause',
    '飞行暂停',
    soundSettings() + '<button class="block strong" id="resume">继续飞行</button><button class="block" id="skySettings">飞行环境与起点</button><button class="block" id="keys">操作说明</button><button class="block" id="restart">重新起飞</button><button class="block" id="homeBtn">返回主菜单</button>',
  )
  bindSound()
  on('resume', dismiss)
  on('restart', () => {
    dismiss()
    start(origin)
  })
  on('skySettings', environment)
  on('keys', help)
  on('homeBtn', () => {
    goal = undefined
    dismiss()
    setMode('home')
  })
}
function missions() {
  const grid = article.querySelector('.grid')!
  grid.className = 'missions'
  const pos = mode === 'home' ? new Flight().pos : flight.pos
  const at = (x: number, z: number) => `left:${50 + (x * 50) / extent}%;top:${50 + (z * 50) / extent}%`
  grid.innerHTML = `<div class="atlasCol"><div class="atlas">
    <svg viewBox="-${extent} -${extent} ${2 * extent} ${2 * extent}" aria-hidden="true">
      <circle r="${radius}" fill="#c3cb92" stroke="#957645" stroke-width="6" stroke-dasharray="14 12"/>
      <path fill="#91b584" d="M-660 -300L-302 -498 -360 210 -540 405Z M250 -395L640 -240 575 386 294 260Z"/>
      <path stroke="#f8e4aa" stroke-width="230" fill="none" d="M-38 -668Q100 -418 -40 -174T24 260L0 666"/>
      <path stroke="#61abb2" stroke-width="190" fill="none" d="M-38 -668Q100 -418 -40 -174T24 260L0 666"/>
      <path fill="#fff6db" d="M-520 -230l80 120h-160z M-405 -155l64 100h-128z M477 150l80 120h-160z"/>
      <path fill="#fdf7ef" d="M-608 -770L-344 -1270 -180 -1080 28 -1510 257 -1100 441 -1310 630 -770Z"/>
      <path fill="#498367" d="M-1370 -453l228 440h-140l235 423h-628l225 -423h-138Z"/>
      <path fill="#c46d45" d="M1020 339L1108 -292 1317 -317 1250 138 1520 -240 1640 317Z"/>
      <ellipse cx="0" cy="1220" rx="570" ry="472" fill="#61abb2"/>
      <path fill="#e7d691" d="M-416 1130l238 -100 180 78 -274 122Z M76 1270l174 -190 222 161 -222 119Z"/>
      <g font-size="120" font-weight="bold" text-anchor="middle" fill="#213e42">
        <text y="-1550">霜冠雪山</text><text y="1520">琉璃群岛</text>
        <text x="-1300" y="-520">杉海森林</text><text x="1300" y="-520">丹霞峡谷</text>
      </g>
    </svg>
    ${world.items.map((s, i) => `<button data-point="${s.id}" aria-label="${s.name}" title="${s.name}" style="${at(s.point.x, s.point.z)}" class="${photos.has(s.id) ? 'done' : ''}">${i + 1}</button>`).join('')}
    <i style="${at(pos.x, pos.z)};transform:translate(-50%,-50%) rotate(${mode === 'home' ? 0 : -flight.yaw}rad)">▲</i>
    </div><div class="quickDepart"><small>快捷起飞：</small>${departures.map((d, i) => `<button data-jump="${i}">${d.name}</button>`).join('')}</div></div><div class="routes"><small>▲ 当前位置　·　点选航标查看线索</small>
    ${routes
      .map((route, i) => {
        const left = remaining(route, photos)
        return `<div class="route"><strong>${route.name}　<span>${route.ids.length - left.length}/${route.ids.length}</span></strong>
      <div>${route.ids
        .map((id) => {
          const n = world.items.findIndex((s) => s.id === id)
          return `<button data-point="${id}" class="${photos.has(id) ? 'done' : ''}">${photos.has(id) ? '✓' : n + 1} ${world.items[n].name}</button>`
        })
        .join('')}</div>
      ${left.length ? `<small>集齐解锁 · ${route.paint}涂装</small>` : paintButton(i)}</div>`
      })
      .join('')}
    <div class="paintRow">${paintButton(-1)}</div></div>`
  // Keep moving subjects selectable when their map coordinates coincide.
  const atlas = grid.querySelector<HTMLElement>('.atlas')!
  const pins = atlas.querySelectorAll('button')
  const spacing = ((pins[0].offsetWidth + 3) * 2 * extent) / atlas.offsetWidth
  const occupied = [pos]
  pins.forEach((pin, i) => {
    const point = world.items[i].point
    const marker = point.clone()
    for (
      let j = 1;
      j <= 80 && occupied.some((p) => Math.hypot(p.x - marker.x, p.z - marker.z) < spacing);
      j++
    ) {
      const r = spacing * Math.ceil(j / 10)
      marker.x = point.x + Math.cos(j * 0.6283) * r
      marker.z = point.z + Math.sin(j * 0.6283) * r
    }
    pin.style.cssText = at(marker.x, marker.z)
    occupied.push(marker)
  })
  grid.querySelectorAll<HTMLButtonElement>('[data-point]').forEach((b) => {
    b.onclick = () => detail(world.items.find((s) => s.id === b.dataset.point)!)
  })
  grid.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach((b) => {
    b.onclick = () => {
      goal = undefined
      dismiss()
      start(Number(b.dataset.jump))
    }
  })
  grid.querySelectorAll<HTMLButtonElement>('[data-paint]').forEach((b) => {
    b.onclick = () => {
      const route = routes[Number(b.dataset.paint)]
      paint = route?.paint ?? '晨曦红'
      craft.paint(route?.colors)
      trails.setColor(route?.colors[1] ?? 0xe73824)
      try {
        localStorage.setItem(paintKey, paint)
      } catch {
        toast('涂装仅在本次飞行生效')
      }
      draw()
      book()
    }
  })
}
function paintButton(i: number) {
  const route = routes[i],
    name = route?.paint ?? '晨曦红'
  return `<button data-paint="${i}" class="${paint === name ? 'chosen' : ''}"><i style="background:#${(route?.colors[1] ?? 0xe73824).toString(16)}"></i>${paint === name ? '使用中' : '换装'} · ${name}</button>`
}
let filter = '全部'
function book() {
  const pos = mode === 'home' ? new Flight().pos : flight.pos
  const golds = goldStarCount()
  const pass = pilotPassport(photos.size, world.items.length, golds, stamps.size, flightStamps.length)
  const rec = recommendNext(pos, world.items, photos)
  const passportHtml = `<div class="passport">
    <div class="passportMain">
      <div class="rankBadge">Lv.${pass.level} ${pass.title}</div>
      <div class="passportMeta">
        <span>图鉴 <b>${photos.size}/${world.items.length}</b></span>
        <span>★★★ <b>${golds}/${world.items.length}</b></span>
        <span>邮票 <b>${stamps.size}/${flightStamps.length}</b></span>
        <span class="pct">${pass.pct}%${pass.nextTitle ? ' · 距' + pass.nextTitle + '还差 ' + pass.nextNeed + '%' : ' · 已达最高头衔'}</span>
      </div>
      <div class="progressTrack"><i style="width:${pass.pct}%"></i></div>
    </div>
    ${
      rec
        ? `<button id="recommendBtn" class="recommendBtn" title="${rec.item.hint}">✦ 推荐下一站：<b>${rec.item.name}</b><small>${rec.reason === 'new' ? '未收录' : '冲三星'} · ${Math.round(rec.dist)}m</small></button>`
        : '<div class="recommendDone">✦ 全图鉴三星制霸</div>'
    }
  </div>`
  dialog(
    'journal',
    '旅行手记　<small>' + photos.size + ' / ' + world.items.length + '</small>',
    passportHtml +
      '<div class="filters">' +
      ['全部', '山河志', '万物志', '已收录', '明信片', '飞行邮票', '航图与任务']
        .map(
          (k) =>
            '<button data-filter="' +
            k +
            '" class="' +
            (k === filter ? 'chosen' : '') +
            '">' +
            k +
            (k === '明信片' && postcards.length ? ' (' + postcards.length + ')' : '') +
            (k === '飞行邮票' ? ' (' + stamps.size + '/' + flightStamps.length + ')' : '') +
            '</button>',
        )
        .join('') +
      '</div><div class="grid"></div>',
    true,
  )
  if (rec) {
    on('recommendBtn', () => {
      goal = rec.item
      const sector = district(rec.item.point.x, rec.item.point.z)
      dismiss()
      if (mode === 'home') start(sector)
      else {
        hud()
        toast('已导航至推荐下一站 · ' + rec.item.name)
      }
    })
  }
  article.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(
    (b) =>
      (b.onclick = () => {
        filter = b.dataset.filter!
        book()
      }),
  )
  if (filter === '航图与任务') return missions()
  const grid = article.querySelector('.grid')!
  if (filter === '飞行邮票') {
    grid.className = 'stampWrap'
    const smokeBar = `<div class="smokeRewards"><strong>邮票奖励 · 翼尖拉烟特效 <small>（飞行中按 R 开启）</small></strong><div class="smokePills">${smokeStyles
      .map((st) => {
        const unlocked = stamps.size >= st.needStamps
        const active = smokeStyle === st.id
        return `<button data-smoke-style="${st.id}" ${unlocked ? '' : 'disabled'} class="${active ? 'chosen' : ''} ${unlocked ? '' : 'locked'}"><i style="background:${st.swatch}"></i>${st.name}${unlocked ? (active ? ' · 使用中' : '') : '（需 ' + st.needStamps + ' 枚）'}</button>`
      })
      .join('')}</div></div>`
    grid.innerHTML =
      smokeBar +
      '<div class="stampGrid">' +
      flightStamps
        .map((s) => {
          const earned = stamps.get(s.id)
          return `<div class="stampCard ${earned ? '' : 'locked'}">
          <div class="stampSeal" style="color:${earned ? s.color : '#9c8b6e'}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${s.glyph}"/></svg>
          </div>
          <div class="stampInfo">
            <strong>${s.name} ${earned ? '✓' : ''}</strong>
            <em>${earned ? s.motto + ' · ' + earned : '未解锁邮票'}</em>
            <p>${s.hint}</p>
          </div>
        </div>`
        })
        .join('') +
      '</div>'
    grid.querySelectorAll<HTMLButtonElement>('[data-smoke-style]').forEach((b) => {
      b.onclick = () => {
        equipSmokeStyle(b.dataset.smokeStyle as SmokeStyleId)
        toast('已装备翼尖拉烟 · ' + smokeStyles.find((x) => x.id === smokeStyle)!.name)
        book()
      }
    })
    return
  }
  if (filter === '明信片') {
    for (const c of postcards) {
      const b = document.createElement('button')
      const img = new Image()
      img.src = c.src
      b.append(img)
      b.insertAdjacentHTML('beforeend', '<span>' + c.place + '<small>' + c.date + '</small></span>')
      b.onclick = () => postcardDetail(c)
      grid.append(b)
    }
    if (!grid.children.length)
      grid.innerHTML = '<p>还没有旅途明信片。在任意风景处按 F 取景，未锁定目标时按空格即可保存带邮戳的明信片。</p>'
    return
  }
  for (const s of world.items) {
    if (filter !== '全部' && filter !== s.kind && !(filter === '已收录' && photos.has(s.id))) continue
    const b = document.createElement('button')
    const card = photos.get(s.id)
    if (card) {
      const img = new Image()
      img.src = card.src
      b.append(img)
      if (card.stars === 3) b.classList.add('goldCard')
    } else
      b.innerHTML =
        '<span class="placeholder">' + icon(s.kind === '山河志' ? 'mountain' : 'aperture') + '</span>'
    b.insertAdjacentHTML(
      'beforeend',
      '<span>' +
        s.name +
        '<small class="' +
        (card ? 'starMeta' : '') +
        '">' +
        (card ? starText(card.stars ?? 1) : s.kind) +
        '</small></span>',
    )
    b.onclick = () => detail(s)
    grid.append(b)
  }
  if (!grid.children.length) grid.innerHTML = '<p>还没有照片。起飞后按 F 取景，试着拍下前方的湖鸥。</p>'
}
function postcardDetail(c: Postcard) {
  dialog(
    'detail',
    c.place + ' · 明信片',
    '<small>' +
      c.mood +
      '　/　' +
      c.date +
      '</small><img id="print"><a class="block strong" id="download">下载明信片</a><button id="delCard" class="block deleteBtn">删除明信片</button><button id="return" class="block">返回手记</button>',
  )
  ;(el('print') as HTMLImageElement).src = c.src
  const link = el('download') as HTMLAnchorElement
  link.href = c.src
  link.download = 'Skyward-postcard-' + c.id + '.jpg'
  on('delCard', () => {
    postcards = postcards.filter((x) => x.id !== c.id)
    persistPostcards()
    book()
  })
  on('return', book)
}
function detail(s: Subject) {
  const card = photos.get(s.id)
  const area = s.point.y >= 220 ? '云上仙境' : region(s.point.x, s.point.z)
  const sector = district(s.point.x, s.point.z)
  const ratingLine = card
    ? `<div class="detailRating"><b class="stars">${starText(card.stars ?? 1)}</b>${card.score ? '<span>' + card.score + ' 分</span>' : ''}${(card.tags ?? []).map((t) => '<em>' + t + '</em>').join('')}</div>`
    : ''
  dialog(
    'detail',
    s.name,
    '<small>' +
      s.kind +
      '　/　' +
      area +
      '</small><p>' +
      s.hint +
      '</p>' +
      (card
        ? '<img id="print">' +
          ratingLine +
          '<small id="date"></small><p>' +
          s.description +
          '</p><a class="block" id="download">保存照片</a>'
        : '') +
      '<button id="track" class="strong block">' +
      (goal === s ? '取消导航' : mode === 'home' ? '起飞并导航' : '导航前往') +
      '</button>' +
      (sector && mode === 'flight'
        ? '<button id="jumpStart" class="block">从' + departures[sector].name + '起点起飞</button>'
        : '') +
      '<button id="return" class="block">返回手记</button>',
  )
  if (card) {
    ;(el('print') as HTMLImageElement).src = card.src
    el('date').textContent = card.date
    const link = el('download') as HTMLAnchorElement
    link.href = card.src
    link.download = 'Skyward-' + s.id + '.jpg'
  }
  on('track', () => {
    goal = goal === s ? undefined : s
    dismiss()
    if (mode === 'home' && goal) start(sector)
    if (mode === 'flight') hud()
  })
  if (sector && mode === 'flight') {
    on('jumpStart', () => {
      goal = s
      dismiss()
      start(sector)
    })
  }
  on('return', book)
}
function back() {
  if (modal === 'detail') book()
  else if ((modal === 'help' || modal === 'environment') && mode === 'flight') pause()
  else if (modal) dismiss()
  else if (mode === 'photo') setMode('flight')
  else if (mode === 'flight') pause()
}
function togglePhoto() {
  if (mode !== 'home' && !modal) setMode(mode === 'flight' ? 'photo' : 'flight')
}
function zoomBy(v: number) {
  zoom = clamp(zoom + v, 1, 4)
  projection()
  draw()
  focus()
}
function toggleSmoke() {
  if (mode !== 'flight' || modal) return
  smokeOn = !smokeOn
  el('smoke').classList.toggle('on', smokeOn)
  toast(smokeOn ? '翼尖拉烟 · 已开启' : '翼尖拉烟 · 已关闭')
}
function toggleAutopilot() {
  if (mode !== 'flight' || modal) return
  autopilot = !autopilot
  el('autopilot').classList.toggle('on', autopilot)
  hud()
  toast(autopilot ? '自动观光巡航 · 已开启' : '自动观光巡航 · 已关闭')
}
function doRoll(dir: -1 | 1) {
  if (mode !== 'flight' || modal) return
  if (flight.triggerRoll(dir)) toast(dir < 0 ? '向左横滚桶滚' : '向右横滚桶滚')
}
function toggleCamView() {
  if (mode !== 'photo' || modal) return
  orbitPhoto = !orbitPhoto
  lookX = orbitPhoto ? flight.yaw - 0.54 : flight.yaw
  lookY = orbitPhoto ? -0.14 : flight.pitch - 0.13
  syncPhotoUI()
  draw()
  focus()
}
function cycleFilter() {
  if (mode !== 'photo' || modal) return
  photoFilterIdx = (photoFilterIdx + 1) % photoFilters.length
  syncPhotoUI()
  focus()
}
function toggleGrid() {
  if (mode !== 'photo' || modal) return
  showGrid = !showGrid
  syncPhotoUI()
}
on('start', () => start())
on('pause', pause)
on('log', book)
on('journal', book)
on('help', help)
on('camera', togglePhoto)
on('smoke', toggleSmoke)
on('autopilot', toggleAutopilot)
on('rollBtn', () => doRoll(1))
on('camView', toggleCamView)
on('camFilter', cycleFilter)
on('camGrid', toggleGrid)
on('exitPhoto', togglePhoto)
on('shutter', save)
on('plus', () => zoomBy(0.5))
on('minus', () => zoomBy(-0.5))
on('fullscreen', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('当前浏览器不支持全屏')
  }
})
panel.onclick = (e) => {
  if (e.target === panel) back()
}
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return
  if (e.target instanceof HTMLInputElement && e.target !== throttle && e.code !== 'Escape') return
  const code = e.code
  if (code === 'KeyM' && !modal && mode !== 'home' && !e.repeat) {
    sound.configure(sound.volume, !sound.muted)
    toast(sound.muted ? '已静音' : '音效音量 ' + sound.volume + '%')
    return
  }
  if (code === 'KeyN' && !modal && mode !== 'home' && !e.repeat) {
    sound.configure(sound.volume, sound.muted, !sound.musicEnabled)
    toast(sound.musicEnabled ? '动态配乐 · 已开启' : '动态配乐 · 已关闭')
    return
  }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) && mode !== 'home')
    e.preventDefault()
  if (e.repeat) return
  if (code === 'Escape') {
    back()
    return
  }
  if (code === 'Tab' && mode !== 'home' && mode !== 'photo') {
    if (!modal) book()
    else if (['journal', 'detail'].includes(modal)) dismiss()
    return
  }
  if (modal) return
  if (code === 'KeyC' && mode === 'flight') restoreCruise()
  else if (code === 'KeyR' && mode === 'flight') toggleSmoke()
  else if (code === 'KeyP' && mode === 'flight') toggleAutopilot()
  else if (code === 'KeyQ' && mode === 'flight') doRoll(-1)
  else if (code === 'KeyE' && mode === 'flight') doRoll(1)
  else if (code === 'KeyF') togglePhoto()
  else if (mode === 'photo' && code === 'KeyV') toggleCamView()
  else if (mode === 'photo' && code === 'KeyT') cycleFilter()
  else if (mode === 'photo' && code === 'KeyG') toggleGrid()
  else if (mode === 'photo' && code === 'Space') save()
  else if (mode === 'flight') keys.add(code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
let drag: { x: number; y: number; id: number } | undefined
canvas.onpointerdown = (e) => {
  if (mode !== 'photo') return
  canvas.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
}
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId || mode !== 'photo') return
  lookX += ((e.clientX - drag.x) * 0.004) / zoom
  lookY = clamp(lookY + ((e.clientY - drag.y) * 0.004) / zoom, -1.54, 1.54)
  drag.x = e.clientX
  drag.y = e.clientY
  draw()
  focus()
}
canvas.onlostpointercapture = () => (drag = undefined)
canvas.onwheel = (e) => {
  if (mode === 'photo') zoomBy(-Math.sign(e.deltaY) * 0.5)
}
const pad = el('joystick'),
  handle = pad.firstElementChild as HTMLElement
function resetInput() {
  keys.clear()
  stick.x = stick.y = 0
  handle.style.transform = ''
  drag = undefined
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId)
  moveStick(e)
}
function moveStick(e: PointerEvent) {
  if (!pad.hasPointerCapture(e.pointerId)) return
  const rect = pad.getBoundingClientRect()
  stick.x = clamp((e.clientX - rect.left - 54) / 36, -1, 1)
  stick.y = clamp((e.clientY - rect.top - 54) / 36, -1, 1)
  handle.style.transform = 'translate(' + stick.x * 36 + 'px,' + stick.y * 36 + 'px)'
}
pad.onpointermove = moveStick
pad.onlostpointercapture = resetInput
function loseFocus() {
  resetInput()
  if (!modal && mode === 'flight') pause()
  loop()
}
window.addEventListener('blur', loseFocus)
window.addEventListener('focus', loop)
document.addEventListener('visibilitychange', () => (document.hidden ? loseFocus() : loop()))
window.addEventListener('resize', () => {
  resize()
  if (mode === 'photo') focus()
  if (modal === 'journal' && filter === '航图与任务') book()
})
setMode('home')
resize()
