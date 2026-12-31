import * as T from 'three'
import { FlightSound } from './sound'
import { conditions, times, skies } from './climate'
import { remaining } from './expeditions'
import { icon } from './icons'
import {
  biplane,
  monoplane,
  seaplane,
  MONOPLANE_DEFAULT_PALETTE,
  SEAPLANE_DEFAULT_PALETTE,
  type AircraftCraft,
  type AircraftId,
} from './plane'
import { clamp, type Subject } from './world'
import { Flight, cruise } from './flight'
import { createFlightTrails } from './effects'
import { smokeStyles, StampTracker, type SmokeStyleId } from './stamps'
import { pilotPassport, ratePhoto, type PhotoRating } from './progression'
import { SkywardStore, type Postcard, type RecordCard } from './storage'
import {
  applyCameraPose,
  flightViewMeta,
  nextFlightView,
  photoFilters,
  targetFlightFov,
  type AppMode,
} from './camera'
import { FlightInput } from './input'
import { createAirMailSystem, findDropTarget, mailTargetPos } from './mail'
import { createJournalUI, type NavTarget } from './journal'
import { PerfHud } from './perfHud'
import { loadBakedWorld } from './bakedWorld'
import { createLoadingUI } from './loadingUi'
import { warmupSceneGpu } from './gpuWarmup'
import {
  allMailMissions,
  allStamps,
  allSubjectIds,
  biplaneRoutes,
  chapter1Progress,
  chapter2Progress,
  Ch2StampTracker,
  Ch3StampTracker,
  chapters,
  isMonoplaneLiveryUnlocked,
  isSeaplaneLiveryUnlocked,
  monoplaneLiveries,
  seaplaneLiveries,
  type ChapterId,
  type ChapterSpec,
  type MonoplaneLivery,
  type RouteDef,
  type SeaplaneLivery,
  type WorldInstance,
} from './chapter'

const sound = new FlightSound()
const el = (id: string) => document.getElementById(id)!
const on = (id: string, cb: () => void) => (el(id).onclick = cb)
const canvas = el('scene') as HTMLCanvasElement
const useAA = devicePixelRatio < 1.5
const ctx = canvas.getContext('webgl2', {
  antialias: useAA,
  alpha: false,
  powerPreference: 'high-performance',
})
if (!ctx) {
  el('error').hidden = false
  throw Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context: ctx, antialias: useAA })
const perfHud = new PerfHud({ el: el('perfHud'), gl: ctx, renderer })
const loading = createLoadingUI()
const cloudVeil = el('cloudVeil')
let lastCloudVeil = ''
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = true

const cam = new T.PerspectiveCamera(54, 1, 0.18, 4800)
const hangar: Record<AircraftId, AircraftCraft> = {
  biplane: biplane(),
  monoplane: monoplane(),
  seaplane: seaplane(),
}
const stampTracker = new StampTracker()
const ch2StampTracker = new Ch2StampTracker()
const ch3StampTracker = new Ch3StampTracker()
const store = new SkywardStore()
store.load()
let craft: AircraftCraft = hangar[store.aircraft]

let scene = new T.Scene()
let chapterSpec: ChapterSpec = chapters[store.chapter]
let world!: WorldInstance
let trails!: ReturnType<typeof createFlightTrails>
let airMail!: ReturnType<typeof createAirMailSystem>

let flight = new Flight(chapterSpec.clearance, chapterSpec.scenicWaypoints, store.aircraft, chapterSpec.radius)
let lastShadow = -1
let origin = 0
let smokeOn = false
let autopilot = false
let inThermal = 0
let orbitPhoto = false
let showGrid = true
let photoFilterIdx = 0

let mode: AppMode = 'home'
let time = 0
let last = 0
let frameDt = 0
let frame = 0
let readout = 0
let guideTime = 0
let lookX = 0
let lookY = 0
let chaseYaw = 0
let cockpitHeadYaw = 0
let cockpitHeadPitch = 0
let zoom = 1
let subject: Subject | undefined
let focusRating: PhotoRating | undefined
let goal: NavTarget | undefined
let flightFov = 56

const panel = el('overlay')
const article = document.querySelector('article')!
const coarse = matchMedia('(pointer:coarse)').matches
let notice = 0

function toast(msg: string) {
  el('toast').textContent = msg
  clearTimeout(notice)
  notice = window.setTimeout(() => (el('toast').textContent = ''), 2700)
}

function disposeScene(oldScene: T.Scene) {
  oldScene.remove(cam, hangar.biplane.plane, hangar.monoplane.plane, hangar.seaplane.plane)
  oldScene.traverse((obj) => {
    const m = obj as T.Mesh
    if (
      m.geometry &&
      !hangar.biplane.plane.getObjectById(obj.id) &&
      !hangar.monoplane.plane.getObjectById(obj.id) &&
      !hangar.seaplane.plane.getObjectById(obj.id)
    ) {
      if (m instanceof T.InstancedMesh) m.dispose()
      m.geometry.dispose()
    }
  })
}

function applyStoredVisuals() {
  if (!trails) return
  trails.setWingTips(craft.smokeTips[0], craft.smokeTips[1])
  if (craft.id === 'monoplane') {
    const liv = monoplaneLiveries.find(
      (l) =>
        l.name === store.monoPaint &&
        isMonoplaneLiveryUnlocked(l, store.photos, store.stamps, store.deliveries),
    )
    const cols = liv?.colors ?? MONOPLANE_DEFAULT_PALETTE
    craft.paint(cols)
    trails.setColor(cols[0])
  } else if (craft.id === 'seaplane') {
    const liv = seaplaneLiveries.find(
      (l) =>
        l.name === store.seaplanePaint &&
        isSeaplaneLiveryUnlocked(l, store.photos, store.stamps, store.deliveries),
    )
    const cols = liv?.colors ?? SEAPLANE_DEFAULT_PALETTE
    craft.paint(cols)
    trails.setColor(cols[0])
  } else {
    const route = biplaneRoutes.find((r) => r.paint === store.paint && !remaining(r, store.photos).length)
    if (route) {
      craft.paint(route.colors)
      trails.setColor(route.colors[1])
    } else {
      craft.paint()
      trails.setColor(0xe73824)
    }
  }
  const style = smokeStyles.find((s) => s.id === store.smokeStyle) ?? smokeStyles[0]
  trails.setSmokeStyle(style.shaderIndex)
}

function mountCraftObject(id: AircraftId) {
  cam.remove(hangar.biplane.plane, hangar.monoplane.plane, hangar.seaplane.plane)
  scene.remove(hangar.biplane.plane, hangar.monoplane.plane, hangar.seaplane.plane)
  craft = hangar[id]
  if (mode === 'home') {
    cam.add(craft.plane)
  } else {
    scene.add(craft.plane)
    craft.plane.scale.setScalar(1)
  }
  applyStoredVisuals()
}

function syncHomeHangarUI() {
  const prog = chapter1Progress(store.photos, store.stamps, store.deliveries)
  const prog2 = chapter2Progress(store.photos, store.stamps, store.deliveries)
  const nameEl = document.getElementById('homeCraftName')
  const metaEl = document.getElementById('homeCraftMeta')
  const hintEl = document.getElementById('homeCraftHint')
  if (craft.id === 'monoplane') {
    if (nameEl) nameEl.textContent = prog.unlocked ? '琥珀雨燕 · 单翼活塞机' : '🔒 琥珀雨燕 · 单翼活塞机'
    if (metaEl) {
      metaEl.textContent = prog.unlocked
        ? `高速高机动 · 涂装：${store.monoPaint}`
        : `预览中 · 完成第一章解锁驾驶`
    }
    if (hintEl) {
      hintEl.textContent = prog.unlocked
        ? '✦ 极速 158+ km/h · 加速迅捷 · 高速宽弧回转'
        : `第一章进度：图鉴 ${prog.photos}/${prog.photosTotal} · 邮票 ${prog.stamps}/${prog.stampsTotal} · 投递 ${prog.deliveries}/${prog.deliveriesTotal}`
    }
  } else if (craft.id === 'seaplane') {
    if (nameEl) nameEl.textContent = prog2.unlocked ? '海燕号 · 复古水上飞机' : '🔒 海燕号 · 复古水上飞机'
    if (metaEl) {
      metaEl.textContent = prog2.unlocked
        ? `支持水面滑行起降 · 涂装：${store.seaplanePaint}`
        : `预览中 · 完成第二章解锁驾驶`
    }
    if (hintEl) {
      hintEl.textContent = prog2.unlocked
        ? '✦ Volmer VJ-22 木布船身 · 开阔水面可降落滑行与滑跑起飞'
        : `第二章进度：图鉴 ${prog2.photos}/${prog2.photosTotal} · 邮票 ${prog2.stamps}/${prog2.stampsTotal} · 投递 ${prog2.deliveries}/${prog2.deliveriesTotal}`
    }
  } else {
    if (nameEl) nameEl.textContent = '晨曦号 · 复古双翼机'
    if (metaEl) metaEl.textContent = `经典巡航 · 涂装：${store.paint}`
    if (hintEl) {
      hintEl.textContent = prog.unlocked || prog2.unlocked ? '左右箭头切换机型 · 点击机库更换涂装' : ''
    }
  }
}

function previewAircraftOnHome(id: AircraftId) {
  mountCraftObject(id)
  syncHomeHangarUI()
  draw()
}

function switchAircraft(id: AircraftId) {
  if (id === 'monoplane' && !store.isMonoplaneUnlocked()) {
    if (mode === 'home') {
      previewAircraftOnHome('monoplane')
      toast('预览「琥珀雨燕」· 完成第一章全部内容即可解锁驾驶')
      return
    }
    toast('需先完成第一章全部图鉴、邮票与邮递以解锁「琥珀雨燕」')
    return
  }
  if (id === 'seaplane' && !store.isSeaplaneUnlocked()) {
    if (mode === 'home') {
      previewAircraftOnHome('seaplane')
      toast('预览「海燕号」· 完成第二章全部内容即可解锁驾驶')
      return
    }
    toast('需先完成第二章全部图鉴、常规邮票与邮递以解锁「海燕号」')
    return
  }
  store.saveAircraft(id)
  flight.setProfile(id)
  mountCraftObject(id)
  trails.reset()
  syncHomeHangarUI()
  draw()
  toast(
    id === 'monoplane'
      ? '已换乘 · 琥珀雨燕（单翼活塞机）'
      : id === 'seaplane'
        ? '已换乘 · 海燕号（复古水上飞机）'
        : '已换乘 · 晨曦号（复古双翼机）',
  )
}

function syncHomeChapterUI() {
  const loc = document.querySelector('.location')
  if (loc) {
    loc.innerHTML = `<span data-icon="pin">${icon('pin')}</span>${chapterSpec.title}<em></em>${chapterSpec.subtitle}`
  }
  document.querySelectorAll<HTMLButtonElement>('[data-home-ch]').forEach((b) => {
    b.classList.toggle('chosen', b.dataset.homeCh === chapterSpec.id)
  })
}

let mountSeq = 0
async function mountChapter(id: ChapterId, startFlight = false, sector = 0) {
  const seq = ++mountSeq
  const startBtn = el('start') as HTMLButtonElement
  startBtn.disabled = true
  loading.show(chapters[id].badge, chapters[id].title, '正在加载预烘焙地形数据…', 15)
  await loading.yieldPaint()
  try {
    const baked = await loadBakedWorld(id)
    if (seq !== mountSeq) return false

    loading.step('正在构建地标、航路与生态…', 48)
    await loading.yieldPaint()
    if (seq !== mountSeq) return false

    const prevOptions = world ? { ...world.options } : { period: 0, forecast: 0 }
    if (world) disposeScene(scene)
    chapterSpec = chapters[id]
    store.saveChapter(id)
    scene = new T.Scene()
    scene.add(cam)
    world = chapterSpec.buildWorld(scene, baked)
    world.options.period = prevOptions.period
    world.options.forecast = prevOptions.forecast
    trails = createFlightTrails(scene)
    airMail = createAirMailSystem(scene, chapterSpec.surfaceHeight)
    applyStoredVisuals()
    goal = undefined
    lastShadow = -1
    renderer.shadowMap.needsUpdate = true
    syncHomeChapterUI()
    syncHomeHangarUI()
    counts()
    const dep = chapterSpec.departures[sector] ?? chapterSpec.departures[0]
    flight = new Flight(chapterSpec.clearance, chapterSpec.scenicWaypoints, store.aircraft, chapterSpec.radius)
    flight.pos.set(dep.x, dep.y, dep.z)
    flight.yaw = dep.yaw
    chaseYaw = flight.yaw
    cam.position.set(dep.x, dep.y, dep.z)
    cam.rotation.set(0, dep.yaw, 0)
    cam.updateMatrixWorld()
    world.animate(0, cam)

    loading.step('正在预热显卡着色器与显存…', 82)
    await loading.yieldPaint()
    if (seq !== mountSeq) return false

    // Attach player aircraft to scene during warmup so its lacquer/glass shaders
    // and VBOs compile behind the loading screen rather than on Start click.
    cam.remove(craft.plane)
    scene.add(craft.plane)
    craft.plane.scale.setScalar(1)
    craft.plane.position.set(dep.x, dep.y, dep.z)
    warmupSceneGpu(renderer, scene, cam)
    if (startFlight) {
      start(sector)
    } else {
      setMode('home')
    }
    resize()
    startBtn.disabled = false
    return true
  } finally {
    if (seq === mountSeq) loading.hide()
  }
}

function equipSmokeStyle(id: SmokeStyleId) {
  const def = smokeStyles.find((s) => s.id === id)
  if (!def || store.stamps.size < def.needStamps) return
  store.saveSmokeStyle(def.id)
  trails.setSmokeStyle(def.shaderIndex)
  toast('已装备翼尖拉烟 · ' + def.name)
}

function equipPaint(route?: RouteDef) {
  const name = route?.paint ?? '晨曦红'
  if (craft.id !== 'biplane') switchAircraft('biplane')
  craft.paint(route?.colors)
  trails.setColor(route?.colors[1] ?? 0xe73824)
  if (!store.savePaint(name)) toast('涂装仅在本次飞行生效')
  syncHomeHangarUI()
  draw()
}

function equipMonoPaint(livery: MonoplaneLivery) {
  if (!store.isMonoplaneUnlocked()) {
    toast('请先完成第一章全部内容解锁「琥珀雨燕」')
    return
  }
  if (!isMonoplaneLiveryUnlocked(livery, store.photos, store.stamps, store.deliveries)) {
    toast(livery.unlockHint)
    return
  }
  if (craft.id !== 'monoplane') switchAircraft('monoplane')
  craft.paint(livery.colors)
  trails.setColor(livery.colors[0])
  if (!store.saveMonoPaint(livery.name)) toast('涂装仅在本次飞行生效')
  syncHomeHangarUI()
  draw()
  toast(`已为「琥珀雨燕」换装 · ${livery.name}`)
}

function equipSeaplanePaint(livery: SeaplaneLivery) {
  if (!store.isSeaplaneUnlocked()) {
    toast('请先完成第二章全部内容解锁「海燕号」')
    return
  }
  if (!isSeaplaneLiveryUnlocked(livery, store.photos, store.stamps, store.deliveries)) {
    toast(livery.unlockHint)
    return
  }
  if (craft.id !== 'seaplane') switchAircraft('seaplane')
  craft.paint(livery.colors)
  trails.setColor(livery.colors[0])
  if (!store.saveSeaplanePaint(livery.name)) toast('涂装仅在本次飞行生效')
  syncHomeHangarUI()
  draw()
  toast(`已为「海燕号」换装 · ${livery.name}`)
}

function checkSpecialUnlocks(
  wasMonoUnlocked: boolean,
  prevCh2StampsDone: boolean,
  prevCh2MailsDone: boolean,
  wasSeaplaneUnlocked = store.isSeaplaneUnlocked(),
  prevCh3StampsDone = true,
  prevCh3MailsDone = true,
) {
  if (!wasMonoUnlocked && store.isMonoplaneUnlocked()) {
    toast('✦ 第一章全部完成！已解锁新型单翼活塞机「琥珀雨燕」（可在机库换乘）')
    return true
  }
  if (!wasSeaplaneUnlocked && store.isSeaplaneUnlocked()) {
    toast('✦ 第二章全部完成！已解锁复古水上飞机「海燕号」（可在机库换乘并在水面滑行）')
    return true
  }
  const stampsLiv = monoplaneLiveries.find((l) => l.kind === 'ch2_stamps')
  if (
    !prevCh2StampsDone &&
    stampsLiv &&
    isMonoplaneLiveryUnlocked(stampsLiv, store.photos, store.stamps, store.deliveries)
  ) {
    toast(`✦ 第二章常规邮票集齐！解锁琥珀雨燕专属涂装 · ${stampsLiv.name}`)
    return true
  }
  const mailsLiv = monoplaneLiveries.find((l) => l.kind === 'ch2_mails')
  if (
    !prevCh2MailsDone &&
    mailsLiv &&
    isMonoplaneLiveryUnlocked(mailsLiv, store.photos, store.stamps, store.deliveries)
  ) {
    toast(`✦ 第二章全邮递达成！解锁琥珀雨燕专属涂装 · ${mailsLiv.name}`)
    return true
  }
  const ch3StampsLiv = seaplaneLiveries.find((l) => l.kind === 'ch3_stamps')
  if (
    !prevCh3StampsDone &&
    ch3StampsLiv &&
    isSeaplaneLiveryUnlocked(ch3StampsLiv, store.photos, store.stamps, store.deliveries)
  ) {
    toast(`✦ 第三章全邮票达成！解锁海燕号专属涂装 · ${ch3StampsLiv.name}`)
    return true
  }
  const ch3MailsLiv = seaplaneLiveries.find((l) => l.kind === 'ch3_mails')
  if (
    !prevCh3MailsDone &&
    ch3MailsLiv &&
    isSeaplaneLiveryUnlocked(ch3MailsLiv, store.photos, store.stamps, store.deliveries)
  ) {
    toast(`✦ 第三章全邮递达成！解锁海燕号专属涂装 · ${ch3MailsLiv.name}`)
    return true
  }
  return false
}

function counts() {
  if (!world) return
  const chItemIds = world.items.map((s) => s.id)
  const chMailIds = chapterSpec.mails.map((m) => m.id)
  const chStampIds = chapterSpec.stamps.map((s) => s.id)
  const chCollected = store.countIn(store.photos, chItemIds)
  const chDelivered = store.countIn(store.deliveries, chMailIds)
  const chStamped = store.countIn(store.stamps, chStampIds)

  document
    .querySelectorAll('.count')
    .forEach((n) => (n.textContent = `${chCollected} / ${world.items.length}`))
  const foot = document.querySelector('.homefoot')
  if (foot) {
    const pass = pilotPassport(
      store.photos.size,
      allSubjectIds.length,
      store.goldStarCount(),
      store.stamps.size,
      allStamps.length,
      store.deliveries.size,
      allMailMissions.length,
    )
    foot.innerHTML =
      `${icon('aperture')}${chapterSpec.badge}图鉴 <b class="count">${chCollected} / ${world.items.length}</b>` +
      `　·　邮递 <b>${chDelivered} / ${chapterSpec.mails.length}</b>` +
      `　·　邮票 <b>${chStamped} / ${chapterSpec.stamps.length}</b>` +
      `　·　<b>${pass.title}</b><i></i>`
  }
}

function awardStamp(id: string) {
  if (store.stamps.has(id)) return false
  const def = allStamps.find((s) => s.id === id)
  if (!def) return false
  const before = store.stamps.size
  const wasMono = store.isMonoplaneUnlocked()
  const wasSea = store.isSeaplaneUnlocked()
  const ch2StampLiv = monoplaneLiveries.find((l) => l.kind === 'ch2_stamps')!
  const ch3StampLiv = seaplaneLiveries.find((l) => l.kind === 'ch3_stamps')!
  const hadCh2Stamps = isMonoplaneLiveryUnlocked(ch2StampLiv, store.photos, store.stamps, store.deliveries)
  const hadCh3Stamps = isSeaplaneLiveryUnlocked(ch3StampLiv, store.photos, store.stamps, store.deliveries)
  store.saveStamp(id, new Date().toLocaleDateString('zh-CN'))
  const newlyUnlockedSmoke = smokeStyles.find(
    (s) => s.needStamps > before && s.needStamps <= store.stamps.size,
  )
  counts()
  if (!checkSpecialUnlocks(wasMono, hadCh2Stamps, true, wasSea, hadCh3Stamps, true)) {
    toast(
      '✦ 解锁飞行邮票 · ' +
        def.name +
        (newlyUnlockedSmoke ? '（解锁拉烟：' + newlyUnlockedSmoke.name + '）' : ''),
    )
  }
  return true
}

function projection() {
  cam.fov = mode === 'photo' ? 54 / zoom : mode === 'home' ? 49 : flightFov
  cam.updateProjectionMatrix()
}

function resize() {
  const w = innerWidth
  const h = innerHeight
  renderer.setPixelRatio(Math.min(1.4, devicePixelRatio, Math.sqrt(2100000 / (w * h))))
  renderer.setSize(w, h, false)
  perfHud.onResize(canvas.width, canvas.height, renderer.getPixelRatio(), useAA)
  cam.aspect = w / h
  projection()
  draw()
}

function draw() {
  if (!world) return
  const inCockpit = mode === 'flight' && store.flightView === 'cockpit'
  craft.setCockpitView(inCockpit)
  applyCameraPose({
    cam,
    plane: craft.plane,
    flight,
    mode,
    flightView: store.flightView,
    orbitPhoto,
    lookX,
    lookY,
    zoom,
    time,
    clearanceAt: chapterSpec.clearance,
    cockpitEye: craft.cockpitEye,
    cockpitLookY: craft.cockpitLookY,
    wingCamOffset: craft.wingCamOffset,
    headYaw: cockpitHeadYaw,
    headPitch: cockpitHeadPitch,
    camYaw: chaseYaw,
  })
  craft.animate(
    time,
    mode === 'home' ? undefined : flight.propeller,
    mode === 'home' ? 0 : flight.roll,
    mode === 'home' ? 0 : flight.pitch,
    flight.speed,
    flight.yaw,
    mode === 'home' ? 0 : flight.visualRoll,
    mode === 'home'
      ? { homeShowcase: true, dt: frameDt }
      : {
          steerCmd: flight.steerCmd,
          liftCmd: flight.liftCmd,
          rollRate: flight.rollRate,
          flap: flight.flap,
          dt: frameDt,
        },
  )
  const step = world.animate(time, cam, mode === 'home' ? undefined : flight.pos)
  const mist = mode === 'flight' ? world.cloudMist(cam.position) : 0
  const veilOpacity = (mist * 0.68).toFixed(3)
  if (veilOpacity !== lastCloudVeil) {
    lastCloudVeil = veilOpacity
    cloudVeil.style.opacity = veilOpacity
  }
  lastShadow = step
  perfHud.markRenderStart()
  renderer.render(scene, cam)
  perfHud.endFrame()
  if (mode !== 'home') sound.locate(cam, world.flocks)
}

const raycaster = new T.Raycaster()
function focus() {
  let best: Subject | undefined
  let score = 1
  let bestDist = 999
  for (const item of world.items) {
    const delta = item.point.clone().sub(cam.position)
    const distance = delta.length()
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
  el('subject').textContent =
    best && focusRating
      ? `${store.photos.has(best.id) ? '已收录 · ' : '发现 · '}${best.name}　${'★'.repeat(focusRating.stars)} ${focusRating.tip}`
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

function syncFlightButtons() {
  el('smoke').classList.toggle('on', smokeOn)
  el('autopilot').classList.toggle('on', autopilot)
  const vm = flightViewMeta(store.flightView)
  el('viewBtn').innerHTML = `视角·${vm.short} <kbd>V</kbd>`
  el('viewBtn').classList.toggle('on', store.flightView !== 'third')
}

function setMode(next: AppMode) {
  if (!world || !trails || !airMail) return
  mode = next
  document.body.dataset.mode = mode
  input.reset()
  if (mode === 'home') {
    cam.add(craft.plane)
    trails.reset()
    airMail.reset()
    syncHomeHangarUI()
  } else {
    scene.add(craft.plane)
  }
  craft.plane.scale.setScalar(1)
  if (mode === 'photo') {
    lookX = orbitPhoto ? flight.yaw - 0.54 : flight.yaw
    lookY = orbitPhoto ? -0.14 : flight.pitch - 0.13
    if (goal && !orbitPhoto) {
      const targetPt =
        goal.kind === 'subject'
          ? goal.subject.point
          : mailTargetPos(goal.mail, world.dynamicMailTargets)
      const direction = targetPt.clone().sub(flight.pos)
      lookX = Math.atan2(-direction.x, -direction.z)
      lookY = Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
    }
    zoom = 1
  }
  syncPhotoUI()
  syncFlightButtons()
  if (mode === 'flight') chaseYaw = flight.yaw
  projection()
  draw()
  if (mode === 'photo') focus()
  if (mode === 'flight') hud()
  loop()
}

function start(index = 0) {
  if (!world || !trails || !airMail) return
  if (craft.id === 'monoplane' && !store.isMonoplaneUnlocked()) {
    mountCraftObject('biplane')
    syncHomeHangarUI()
    toast('「琥珀雨燕」需完成第一章解锁，已驾驶「晨曦号」起飞')
  }
  if (craft.id === 'seaplane' && !store.isSeaplaneUnlocked()) {
    mountCraftObject('biplane')
    syncHomeHangarUI()
    toast('「海燕号」需完成第二章解锁，已驾驶「晨曦号」起飞')
  }
  const dep = chapterSpec.departures[index] ?? chapterSpec.departures[0]
  sound.restart(dep.x, dep.z)
  trails.reset()
  stampTracker.reset()
  ch2StampTracker.reset()
  ch3StampTracker.reset()
  airMail.reset()
  autopilot = false
  origin = index
  cockpitHeadYaw = 0
  cockpitHeadPitch = 0
  flight = new Flight(chapterSpec.clearance, chapterSpec.scenicWaypoints, store.aircraft, chapterSpec.radius)
  flight.pos.set(dep.x, dep.y, dep.z)
  flight.yaw = dep.yaw
  chaseYaw = flight.yaw
  flightFov = targetFlightFov(flight.speed, store.flightView)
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
  el('region').textContent =
    flight.pos.y >= 220 ? chapterSpec.skyName : chapterSpec.region(flight.pos.x, flight.pos.z)
  const deg = ((Math.round((-flight.yaw * 180) / Math.PI) % 360) + 360) % 360
  el('bearing').textContent =
    ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8] +
    ' ' +
    String(deg).padStart(3, '0') +
    '°'
  el('speed').textContent = String(Math.round(flight.speed * 3.6))
  el('alt').textContent = String(Math.round(flight.pos.y))
  el('guide').textContent =
    guideTime > 0 ? 'A/D 转向 · W/S 俯仰 · V 视角 · B 空投邮包 · Q/E 桶滚 · R 拉烟 · F 取景' : ''

  const activeMailId = goal?.kind === 'mail' ? goal.mail.id : undefined
  const dropZone = findDropTarget(
    flight.pos,
    activeMailId,
    store.deliveries,
    chapterSpec.mails,
    world.dynamicMailTargets,
  )
  el('dropBtn').classList.toggle('ready', !!dropZone?.inRange)

  el('thermal').textContent = dropZone?.inRange
    ? `✉ 已进入「${dropZone.mission.to}」空投区 · 按 B 投放「${dropZone.mission.title}」`
    : flight.onWater
      ? '≈ 水面滑行中 · A/D 水舵转向 · 加油门并拉升（S）起飞'
      : inThermal > 0.15
        ? '↑ 乘着上升气流'
        : autopilot
          ? '✦ 自动观光巡航中（随时按键接管）'
          : ''

  syncFlightButtons()

  if (flight.turnBack) {
    el('nav').textContent = '已到航区边界 · 自动返航中'
  } else if (goal) {
    const pt =
      goal.kind === 'subject'
        ? goal.subject.point
        : mailTargetPos(goal.mail, world.dynamicMailTargets)
    const name = goal.kind === 'subject' ? goal.subject.name : `✉ ${goal.mail.title}（${goal.mail.to}）`
    const v = pt.clone().sub(flight.pos)
    const a = Math.atan2(v.x, -v.z) + flight.yaw
    const idx = ((Math.round((a * 4) / Math.PI) % 8) + 8) % 8
    el('nav').textContent =
      `${['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][idx]}  ${name}  ·  ${Math.round(v.length())} m  ` +
      (v.y > 20 ? '偏上' : v.y < -20 ? '偏下' : '')
  } else {
    el('nav').textContent = ''
  }
}

function dropParcel() {
  if (mode !== 'flight' || journal.getModal()) return
  const activeMailId = goal?.kind === 'mail' ? goal.mail.id : undefined
  const res = airMail.drop(
    flight.pos,
    flight.yaw,
    flight.speed,
    activeMailId,
    store.deliveries,
    chapterSpec.mails,
    world.dynamicMailTargets,
  )
  if (!res.launched) return
  sound.playChime('drop')
  toast(
    res.inRangeTarget
      ? `✉ 已空投「${res.inRangeTarget.title}」，降落伞正飘向${res.inRangeTarget.to}…`
      : '✉ 降落伞邮包已释放',
  )
}

function tick(now: number) {
  frame = 0
  perfHud.beginFrame(now)
  const dt = Math.max(0, Math.min(0.06, (now - last) * 0.001))
  last = now
  frameDt = dt
  time += dt

  if (mode === 'flight') {
    const inCockpit = store.flightView === 'cockpit'
    let { x, y, th, headX, headY } = input.readControls(inCockpit)
    if (inCockpit) {
      const targetHeadYaw = -headX * 1.38
      const targetHeadPitch = headY > 0 ? headY * 0.68 : headY * 0.42
      const headRate = headX || headY ? 10 : 8.5
      cockpitHeadYaw = T.MathUtils.damp(cockpitHeadYaw, targetHeadYaw, headRate, dt)
      cockpitHeadPitch = T.MathUtils.damp(cockpitHeadPitch, targetHeadPitch, headRate, dt)
    } else {
      cockpitHeadYaw = 0
      cockpitHeadPitch = 0
    }
    if (autopilot) {
      if (Math.abs(x) > 0.12 || Math.abs(y) > 0.12 || th !== 0) {
        autopilot = false
        el('autopilot').classList.remove('on')
        toast('已切回手动驾驶')
      } else {
        const autoTarget = goal
          ? goal.kind === 'subject'
            ? goal.subject.point
            : mailTargetPos(goal.mail, world.dynamicMailTargets)
          : undefined
        const auto = flight.scenicControl(autoTarget)
        x = auto.steer
        y = auto.lift
      }
    }
    const thermal = world.thermalAt(flight.pos.x, flight.pos.y, flight.pos.z)
    inThermal = thermal.strength
    flight.step(dt, clamp(x, -1, 1), clamp(y, -1, 1), th, inThermal)
    const yawDelta = Math.atan2(Math.sin(flight.yaw - chaseYaw), Math.cos(flight.yaw - chaseYaw))
    const clampedDelta = clamp(yawDelta, -0.28, 0.28)
    chaseYaw = flight.yaw - T.MathUtils.damp(clampedDelta, 0, 9.5, dt)
    const groundH = chapterSpec.surfaceHeight(flight.pos.x, flight.pos.z)

    const unlockedStamps =
      chapterSpec.id === 'ch1'
        ? stampTracker.step(dt, flight.pos, groundH, thermal.index, flight.isRolling)
        : chapterSpec.id === 'ch2'
          ? ch2StampTracker.step(
              dt,
              flight.pos,
              groundH,
              world.dynamicMailTargets?.get('ch2_mirror_train'),
            )
          : ch3StampTracker.step(
              dt,
              flight.pos,
              groundH,
              world.dynamicMailTargets?.get('ch3_pinisi_mail'),
            )
    for (const sid of unlockedStamps) awardStamp(sid)

    const activeMailId = goal?.kind === 'mail' ? goal.mail.id : undefined
    const mailStep = airMail.update(
      dt,
      time,
      flight.pos,
      activeMailId,
      store.deliveries,
      false,
      chapterSpec.mails,
      world.dynamicMailTargets,
    )
    for (const delivered of mailStep.completed) {
      const wasMono = store.isMonoplaneUnlocked()
      const wasSea = store.isSeaplaneUnlocked()
      const ch2MailLiv = monoplaneLiveries.find((l) => l.kind === 'ch2_mails')!
      const ch3MailLiv = seaplaneLiveries.find((l) => l.kind === 'ch3_mails')!
      const hadCh2Mails = isMonoplaneLiveryUnlocked(ch2MailLiv, store.photos, store.stamps, store.deliveries)
      const hadCh3Mails = isSeaplaneLiveryUnlocked(ch3MailLiv, store.photos, store.stamps, store.deliveries)
      store.saveDelivery(delivered.id, new Date().toLocaleDateString('zh-CN'))
      if (goal?.kind === 'mail' && goal.mail.id === delivered.id) goal = undefined
      counts()
      sound.playChime('deliver')
      if (!checkSpecialUnlocks(wasMono, true, hadCh2Mails, wasSea, true, hadCh3Mails)) {
        toast(`✉ 「${delivered.title}」已送达${delivered.to}！手记已收到回信`)
      }
    }
    if (mailStep.missedLanded && !mailStep.completed.length) {
      toast('邮包轻落在了荒野中，飞近目的地聚落上空再按 B 空投吧')
    }

    const desiredFov = targetFlightFov(flight.speed, store.flightView)
    flightFov = T.MathUtils.damp(flightFov, desiredFov, 4, dt)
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
      chapterSpec.surfaceHeight(flight.pos.x, flight.pos.z),
      smokeOn,
      true,
      flight.onWater,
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
    chapterSpec.surfaceHeight(x, z),
    daylight,
    rain,
    mode === 'photo',
    flight.rpmScale,
    world.cloudMist(flight.pos),
    world.phenomena,
    chapterSpec.id,
  )
}

function loop() {
  if (mode !== 'home') mixSound()
  sound.play(!journal.getModal() && mode !== 'home' && !document.hidden && document.hasFocus())
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  const keepHomeTick = mode === 'home' && journal.getModal() === 'hangar'
  if ((journal.getModal() && !keepHomeTick) || mode === 'photo' || document.hidden) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function checkPhenomenaStamp() {
  if (chapterSpec.id !== 'ch1') return
  const ph = world.phenomena
  if (ph.rainbow > 0.12 || ph.meteors > 0.12 || ph.lanterns > 0.25 || ph.aurora > 0.15) {
    awardStamp('rare_moment')
  }
}

function savePhoto() {
  if (mode !== 'photo' || journal.getModal()) return
  draw()
  focus()
  const filterCss = photoFilters[photoFilterIdx].css
  const today = new Date().toLocaleDateString('zh-CN')
  const image = document.createElement('canvas')
  const scale = Math.min(canvas.width / 800, canvas.height / 500)
  const sw = scale * 800
  const sh = scale * 500

  if (subject) {
    image.width = 800
    image.height = 500
    const ctx2d = image.getContext('2d')!
    ctx2d.filter = filterCss
    ctx2d.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, 800, 500)
    const rating = focusRating ?? { stars: 1 as const, score: 50, label: '收录定格', tags: [], tip: '' }
    const prevCard = store.photos.get(subject.id)
    const bestStars = Math.max(prevCard?.stars ?? 0, rating.stars) as 1 | 2 | 3
    const card: RecordCard = {
      src: image.toDataURL('image/jpeg', 0.82),
      date: today,
      stars: bestStars,
      score: Math.max(prevCard?.score ?? 0, rating.score),
      tags: rating.tags.length ? rating.tags : (prevCard?.tags ?? []),
    }
    const update = !!prevCard
    const upgraded = update && rating.stars > (prevCard.stars ?? 1)
    const wasMono = store.isMonoplaneUnlocked()
    const wasSea = store.isSeaplaneUnlocked()
    const persisted = store.savePhoto(subject.id, card)
    let message =
      `${subject.name} · ${'★'.repeat(rating.stars)} ${rating.label}` +
      (upgraded ? '（评级提升！）' : update ? '（已更新照片）' : '')
    const completed = chapterSpec.routes.find(
      (r) => r.ids.includes(subject!.id) && !remaining(r, store.photos).length,
    )
    if (!update && completed) {
      message =
        chapterSpec.id === 'ch2'
          ? `${completed.name}完成 · 解锁琥珀雨燕「${completed.paint}」涂装`
          : chapterSpec.id === 'ch3'
            ? `${completed.name}完成 · 解锁海燕号「${completed.paint}」涂装`
            : `${completed.name}完成 · 解锁${completed.paint}涂装`
    }
    if (!persisted) message = '本次飞行已收录，浏览器无法永久保存'
    if (goal?.kind === 'subject' && goal.subject === subject) goal = undefined
    counts()
    sound.snap()
    el('flash').className = 'on'
    setTimeout(() => (el('flash').className = ''), 350)
    if (!checkSpecialUnlocks(wasMono, true, true, wasSea, true, true)) toast(message)
    if (rating.stars === 3) awardStamp(chapterSpec.goldStampId)
    checkPhenomenaStamp()
    focus()
    return
  }

  image.width = 840
  image.height = 580
  const ctx2d = image.getContext('2d')!
  ctx2d.fillStyle = '#fff5de'
  ctx2d.fillRect(0, 0, 840, 580)
  ctx2d.filter = filterCss
  ctx2d.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 20, 20, 800, 500)
  ctx2d.filter = 'none'
  const place = flight.pos.y >= 220 ? chapterSpec.skyName : chapterSpec.region(flight.pos.x, flight.pos.z)
  const { period, forecast } = world.options
  const mood = `${period ? times[period] : '旅途'} · ${forecast ? skies[forecast] : '漫游'}`
  ctx2d.fillStyle = '#243d3e'
  ctx2d.font = 'bold 20px Georgia, "Songti SC", serif'
  ctx2d.fillText(place, 24, 556)
  ctx2d.fillStyle = '#836440'
  ctx2d.font = '15px system-ui, sans-serif'
  ctx2d.fillText(`${mood}  ·  ${today}`, 24 + ctx2d.measureText(place).width + 26, 555)
  ctx2d.textAlign = 'right'
  ctx2d.font = 'bold 14px Georgia, serif'
  ctx2d.fillStyle = '#b45a28'
  ctx2d.fillText(`SKYWARD · ${chapterSpec.title}`, 816, 555)
  const postcard: Postcard = {
    id: String(Date.now()),
    src: image.toDataURL('image/jpeg', 0.8),
    date: today,
    place,
    mood,
  }
  const persisted = store.addPostcard(postcard)
  sound.snap()
  el('flash').className = 'on'
  setTimeout(() => (el('flash').className = ''), 350)
  toast(persisted ? '已保存旅途明信片 · ' + place : '明信片未写入浏览器，请在关闭前到手记下载')
  checkPhenomenaStamp()
}

function togglePhoto() {
  if (!world || !trails) return
  if (mode !== 'home' && !journal.getModal()) setMode(mode === 'flight' ? 'photo' : 'flight')
}

function zoomBy(v: number) {
  zoom = clamp(zoom + v, 1, 4)
  projection()
  draw()
  focus()
}

function toggleSmoke() {
  if (mode !== 'flight' || journal.getModal()) return
  smokeOn = !smokeOn
  syncFlightButtons()
  toast(smokeOn ? '翼尖拉烟 · 已开启' : '翼尖拉烟 · 已关闭')
}

function toggleAutopilot() {
  if (mode !== 'flight' || journal.getModal()) return
  autopilot = !autopilot
  hud()
  toast(autopilot ? '自动观光巡航 · 已开启' : '自动观光巡航 · 已关闭')
}

function toggleFlightView() {
  if (mode !== 'flight' || journal.getModal()) return
  store.saveFlightView(nextFlightView(store.flightView))
  cockpitHeadYaw = 0
  cockpitHeadPitch = 0
  flightFov = targetFlightFov(flight.speed, store.flightView)
  projection()
  syncFlightButtons()
  draw()
  const meta = flightViewMeta(store.flightView)
  toast(
    store.flightView === 'cockpit'
      ? `已切换飞行视角 · ${meta.label}（方向键转头，松开回正）`
      : '已切换飞行视角 · ' + meta.label,
  )
}

function doRoll(dir: -1 | 1) {
  if (mode !== 'flight' || journal.getModal()) return
  if (flight.triggerRoll(dir)) toast(dir < 0 ? '向左横滚桶滚' : '向右横滚桶滚')
}

function toggleCamView() {
  if (mode !== 'photo' || journal.getModal()) return
  orbitPhoto = !orbitPhoto
  lookX = orbitPhoto ? flight.yaw - 0.54 : flight.yaw
  lookY = orbitPhoto ? -0.14 : flight.pitch - 0.13
  syncPhotoUI()
  draw()
  focus()
}

function cycleFilter() {
  if (mode !== 'photo' || journal.getModal()) return
  photoFilterIdx = (photoFilterIdx + 1) % photoFilters.length
  syncPhotoUI()
  focus()
}

function toggleGrid() {
  if (mode !== 'photo' || journal.getModal()) return
  showGrid = !showGrid
  syncPhotoUI()
}

const input = new FlightInput({
  getMode: () => mode,
  getModal: () => journal.getModal(),
  throttleEl: throttle,
  canvas,
  joystickEl: el('joystick'),
  onMute: () => {
    sound.configure(sound.volume, !sound.muted)
    toast(sound.muted ? '已静音' : '音效音量 ' + sound.volume + '%')
  },
  onTogglePerf: () => perfHud.toggle(),
  onMusicToggle: () => {
    sound.configure(sound.volume, sound.muted, !sound.musicEnabled)
    toast(sound.musicEnabled ? '动态配乐 · 已开启' : '动态配乐 · 已关闭')
  },
  onBack: () => journal.back(),
  onToggleJournal: () => {
    const m = journal.getModal()
    if (!m) journal.openJournal()
    else if (m === 'journal' || m === 'detail') journal.dismiss()
  },
  onCruise: restoreCruise,
  onSmoke: toggleSmoke,
  onAutopilot: toggleAutopilot,
  onRoll: doRoll,
  onToggleFlightView: toggleFlightView,
  onDropMail: dropParcel,
  onTogglePhoto: togglePhoto,
  onPhotoCamView: toggleCamView,
  onPhotoFilter: cycleFilter,
  onPhotoGrid: toggleGrid,
  onPhotoSnap: savePhoto,
  onPhotoDrag: (dx, dy) => {
    lookX += (dx * 0.004) / zoom
    lookY = clamp(lookY + (dy * 0.004) / zoom, -1.54, 1.54)
    draw()
    focus()
  },
  onPhotoWheel: (sign) => zoomBy(sign * 0.5),
})

const journal = createJournalUI({
  panel,
  article,
  coarse,
  store,
  sound,
  getChapter: () => chapterSpec,
  getWorld: () => world,
  getMode: () => mode,
  getShownAircraft: () => craft.id,
  getOrigin: () => origin,
  getPos: () => {
    if (mode !== 'home') return flight.pos
    const d = chapterSpec.departures[0]
    return new T.Vector3(d.x, d.y, d.z)
  },
  getYaw: () => flight.yaw,
  getGoal: () => goal,
  setGoal: (next) => {
    goal = next
  },
  onSwitchChapter: (id, startFlight = false) => {
    void mountChapter(id, startFlight, 0).then((ok) => {
      if (ok) toast(`已切换至 ${chapters[id].badge} · ${chapters[id].title}`)
    })
  },
  onStart: start,
  onSetMode: setMode,
  onDraw: draw,
  onHud: hud,
  onLoop: loop,
  onResetInput: () => input.reset(),
  onToast: toast,
  onCounts: counts,
  onEquipPaint: equipPaint,
  onEquipMonoPaint: equipMonoPaint,
  onEquipSeaplanePaint: equipSeaplanePaint,
  onSwitchAircraft: switchAircraft,
  onPreviewAircraft: previewAircraftOnHome,
  onEquipSmoke: equipSmokeStyle,
  onBackupImported: () => {
    if (craft.id !== store.aircraft) switchAircraft(store.aircraft)
    else applyStoredVisuals()
    syncHomeHangarUI()
    counts()
    draw()
    if (mode === 'flight') hud()
  },
})

document.querySelectorAll<HTMLButtonElement>('[data-home-ch]').forEach((b) => {
  b.onclick = () => {
    const id = b.dataset.homeCh as ChapterId
    if (id === chapterSpec.id) return
    void mountChapter(id, false).then((ok) => {
      if (ok) toast(`已切换至 ${chapters[id].badge} · ${chapters[id].title}`)
    })
  }
})

const craftOrder: AircraftId[] = ['biplane', 'monoplane', 'seaplane']
const cycleHomeCraft = (step: -1 | 1) => {
  const idx = craftOrder.indexOf(craft.id)
  const next = craftOrder[(idx + step + craftOrder.length) % craftOrder.length]
  switchAircraft(next)
}
on('prevAircraft', () => cycleHomeCraft(-1))
on('nextAircraft', () => cycleHomeCraft(1))

on('start', () => start())
on('hangarBtn', () => journal.openHangar())
on('pause', () => journal.openPause())
on('log', () => journal.openJournal())
on('journal', () => journal.openJournal())
on('help', () => journal.openHelp())
on('environment', () => journal.openEnvironment())
on('camera', togglePhoto)
on('smoke', toggleSmoke)
on('autopilot', toggleAutopilot)
on('rollBtn', () => doRoll(1))
on('viewBtn', toggleFlightView)
on('dropBtn', dropParcel)
on('camView', toggleCamView)
on('camFilter', cycleFilter)
on('camGrid', toggleGrid)
on('exitPhoto', togglePhoto)
on('shutter', savePhoto)
on('plus', () => zoomBy(0.5))
on('minus', () => zoomBy(-0.5))
const backToGames = document.getElementById('backToGames') as HTMLAnchorElement | null
if (backToGames && location.pathname.startsWith('/games/')) {
  backToGames.href = '/games/'
  backToGames.hidden = false
}

on('fullscreen', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('当前浏览器不支持全屏')
  }
})
panel.onclick = (e) => {
  if (e.target === panel) journal.back()
}

function loseFocus() {
  input.reset()
  if (!journal.getModal() && mode === 'flight') journal.openPause()
  loop()
}
window.addEventListener('blur', loseFocus)
window.addEventListener('focus', loop)
document.addEventListener('visibilitychange', () => (document.hidden ? loseFocus() : loop()))
window.addEventListener('resize', () => {
  resize()
  if (mode === 'photo') focus()
  if (journal.getModal() === 'journal' && journal.getFilter() === '航图与任务') journal.openJournal()
})

void mountChapter(store.chapter, false)
resize()
