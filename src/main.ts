import * as T from 'three'
import { icon } from './icons'
import { biplane } from './plane'
import { valley, clamp, type Subject, ground } from './world'
import { Flight } from './flight'

const el = (id: string) => document.getElementById(id)!
const on = (id: string, cb: () => void) => (el(id).onclick = cb)
const canvas = el('scene') as HTMLCanvasElement
const ctx = canvas.getContext('webgl2', { antialias: true, alpha: false })
if (!ctx) {
  el('error').hidden = false
  throw Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context: ctx, antialias: true })
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.18, 3000)
scene.add(cam)
const world = valley(scene),
  craft = biplane()
let flight = new Flight()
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
type RecordCard = { src: string; date: string }
const photos = new Map<string, RecordCard>()
const storageKey = (s: Subject) => 'skyward.v1.' + s.id
for (const s of world.items) {
  try {
    const card = JSON.parse(localStorage.getItem(storageKey(s)) || 'null')
    if (card?.src?.startsWith('data:image/jpeg;base64,') && typeof card.date === 'string')
      photos.set(s.id, card)
  } catch {
    /* private browsing or corrupted entry */
  }
}
function counts() {
  document
    .querySelectorAll('.count')
    .forEach((n) => (n.textContent = photos.size + ' / ' + world.items.length))
}
counts()
function projection() {
  cam.fov = mode === 'photo' ? 54 / zoom : mode === 'home' ? 49 : 56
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
    p.rotation.set(flight.pitch, flight.yaw, flight.roll, 'YXZ')
    const d = cam.aspect < 1 ? 17 / cam.aspect : 16.5
    offset.set(0, 5.85 - flight.pitch * 8, d).applyAxisAngle(axis, flight.yaw)
    cam.position.copy(flight.pos).add(offset)
    cam.position.y = Math.max(cam.position.y, ground(cam.position.x, cam.position.z) + 3, 3)
    cam.rotation.set(flight.pitch * 0.68 - 0.14, flight.yaw, flight.roll * 0.125, 'YXZ')
  } else {
    cam.position.copy(flight.pos)
    cam.rotation.set(lookY, lookX, 0, 'YXZ')
  }
  craft.animate(time)
  world.animate(time, cam)
  renderer.render(scene, cam)
}
const raycaster = new T.Raycaster()
function focus() {
  let best: Subject | undefined,
    score = 1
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
      distance > 330 * Math.sqrt(zoom)
    )
      continue
    raycaster.set(cam.position, delta.normalize())
    raycaster.far = distance - 2
    if (raycaster.intersectObject(world.terrain).length) continue
    best = item
    score = d
  }
  subject = best
  el('subject').textContent = best
    ? (photos.has(best.id) ? '已收录 · ' : '发现 · ') + best.name
    : '将目标对准中心'
  el('subject').classList.toggle('locked', !!best)
  el('zoom').textContent = zoom.toFixed(1) + '×'
}
function setMode(next: Mode) {
  mode = next
  document.body.dataset.mode = mode
  resetInput()
  if (mode === 'home') cam.add(craft.plane)
  else scene.add(craft.plane)
  craft.plane.visible = mode !== 'photo'
  craft.plane.scale.setScalar(1)
  if (mode === 'photo') {
    lookX = flight.yaw
    lookY = flight.pitch - 0.13
    if (goal) {
      const direction = goal.point.clone().sub(flight.pos)
      lookX = Math.atan2(-direction.x, -direction.z)
      lookY = Math.atan2(direction.y, Math.hypot(direction.x, direction.z))
    }
    zoom = 1
  }
  projection()
  draw()
  if (mode === 'photo') focus()
  if (mode === 'flight') hud()
  loop()
}
function start() {
  flight = new Flight()
  time = 0
  guideTime = 8
  setMode('flight')
}
function hud() {
  const deg = ((Math.round((-flight.yaw * 180) / Math.PI) % 360) + 360) % 360
  el('bearing').textContent =
    ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8] +
    ' ' +
    String(deg).padStart(3, '0') +
    '°'
  el('speed').textContent = String(Math.round(flight.speed * 3.6))
  el('alt').textContent = String(Math.round(flight.pos.y))
  el('guide').textContent = guideTime > 0 ? 'A / D 转向　 W / S 俯冲与拉升　 F 取景' : ''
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
  } else el('nav').textContent = ''
}
function tick(now: number) {
  frame = 0
  const dt = Math.max(0, Math.min(0.06, (now - last) * 0.001))
  last = now
  time += dt
  if (mode === 'flight') {
    const down = (...k: string[]) => Number(k.some((x) => keys.has(x)))
    const x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + stick.x
    const y = down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp') + stick.y
    flight.step(dt, clamp(x, -1, 1), clamp(y, -1, 1), down('ShiftLeft', 'ShiftRight') - down('Space'))
    guideTime -= dt
    if (now > readout) {
      hud()
      readout = now + 100
    }
  }
  draw()
  frame = requestAnimationFrame(tick)
}
function loop() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  if (modal || mode === 'photo' || document.hidden) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}
function save() {
  if (mode !== 'photo' || modal) return
  draw()
  focus()
  if (!subject) {
    toast('未对准图鉴目标，请转动镜头或靠近一些')
    return
  }
  const image = document.createElement('canvas')
  image.width = 800
  image.height = 500
  const scale = Math.min(canvas.width / image.width, canvas.height / image.height)
  const sw = scale * image.width,
    sh = scale * image.height
  image
    .getContext('2d')!
    .drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, 800, 500)
  const card = { src: image.toDataURL('image/jpeg', 0.8), date: new Date().toLocaleDateString('zh-CN') }
  const update = photos.has(subject.id)
  photos.set(subject.id, card)
  let message = subject.name + (update ? ' · 已更新照片' : ' · 已收录到旅行手记')
  try {
    localStorage.setItem(storageKey(subject), JSON.stringify(card))
  } catch {
    message = '本次飞行已收录，浏览器无法永久保存'
  }
  if (goal === subject) goal = undefined
  counts()
  el('flash').className = 'on'
  setTimeout(() => (el('flash').className = ''), 350)
  toast(message)
  focus()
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
      ['加速 / 减速', 'Shift / 空格'],
      ['打开或收起相机', 'F'],
      ['调整镜头', '拖动 · 滚轮变焦'],
      ['拍摄并收录', '空格 / 快门'],
      ['旅行手记', 'Tab'],
      ['暂停 / 返回', 'Esc'],
    ]
      .map(([a, b]) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>')
      .join('') +
      '<p>飞行时可在手记中选择目标导航。取景会暂停飞行，对准目标后按下快门。每个条目保留最近一张照片。</p>' +
      (coarse ? '<p>触屏拖动左侧摇杆控制飞机，向下拉升，向上俯冲。</p>' : ''),
  )
}
function pause() {
  dialog(
    'pause',
    '飞行暂停',
    '<button class="block strong" id="resume">继续飞行</button><button class="block" id="keys">操作说明</button><button class="block" id="restart">重新起飞</button><button class="block" id="homeBtn">返回主菜单</button>',
  )
  on('resume', dismiss)
  on('restart', () => {
    dismiss()
    start()
  })
  on('keys', help)
  on('homeBtn', () => {
    goal = undefined
    dismiss()
    setMode('home')
  })
}
let filter = '全部'
function book() {
  dialog(
    'journal',
    '旅行手记　<small>' + photos.size + ' / ' + world.items.length + '</small>',
    '<div class="filters">' +
      ['全部', '山河志', '万物志', '已收录']
        .map(
          (k) =>
            '<button data-filter="' +
            k +
            '" class="' +
            (k === filter ? 'chosen' : '') +
            '">' +
            k +
            '</button>',
        )
        .join('') +
      '</div><div class="grid"></div>',
    true,
  )
  article.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(
    (b) =>
      (b.onclick = () => {
        filter = b.dataset.filter!
        book()
      }),
  )
  const grid = article.querySelector('.grid')!
  for (const s of world.items) {
    if (filter !== '全部' && filter !== s.kind && !(filter === '已收录' && photos.has(s.id))) continue
    const b = document.createElement('button')
    const card = photos.get(s.id)
    if (card) {
      const img = new Image()
      img.src = card.src
      b.append(img)
    } else
      b.innerHTML =
        '<span class="placeholder">' + icon(s.kind === '山河志' ? 'mountain' : 'aperture') + '</span>'
    b.insertAdjacentHTML(
      'beforeend',
      '<span>' + s.name + '<small>' + (card ? '已收录' : s.kind) + '</small></span>',
    )
    b.onclick = () => detail(s)
    grid.append(b)
  }
  if (!grid.children.length) grid.innerHTML = '<p>还没有照片。起飞后按 F 取景，试着拍下前方的湖鸥。</p>'
}
function detail(s: Subject) {
  const card = photos.get(s.id)
  dialog(
    'detail',
    s.name,
    '<small>' +
      s.kind +
      '　/　晨曦山谷</small><p>' +
      s.hint +
      '</p>' +
      (card
        ? '<img id="print"><small id="date"></small><p>' +
          s.description +
          '</p><a class="block" id="download">保存照片</a>'
        : '') +
      '<button id="track" class="strong block">' +
      (goal === s ? '取消导航' : mode === 'home' ? '起飞并导航' : '导航前往') +
      '</button><button id="return" class="block">返回手记</button>',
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
    if (mode === 'home' && goal) start()
    if (mode === 'flight') hud()
  })
  on('return', book)
}
function back() {
  if (modal === 'detail') book()
  else if (modal === 'help' && mode === 'flight') pause()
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
on('start', start)
on('pause', pause)
on('log', book)
on('journal', book)
on('help', help)
on('camera', togglePhoto)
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
  const code = e.code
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
  if (code === 'KeyF') togglePhoto()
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
document.addEventListener('visibilitychange', () => (document.hidden ? loseFocus() : loop()))
window.addEventListener('resize', () => {
  resize()
  if (mode === 'photo') focus()
})
setMode('home')
resize()
