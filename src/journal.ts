import type * as T from 'three'
import { conditions, skies, times } from './climate'
import { remaining } from './expeditions'
import { icon } from './icons'
import type { AirMailMission } from './mail'
import { pilotPassport, recommendNext } from './progression'
import { smokeStyles, type SmokeStyleId } from './stamps'
import type { AppMode } from './camera'
import { postcardLimit, type Postcard, type SkywardStore } from './storage'
import type { FlightSound } from './sound'
import type { Subject } from './world'
import type { AircraftId } from './plane'
import {
  allMailMissions,
  allStamps,
  allSubjectIds,
  biplaneRoutes,
  chapter1Progress,
  chapter2Progress,
  chapterList,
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

// Passport fields appear in text nodes in the journal's HTML templates.
function passportText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export type NavTarget =
  | { kind: 'subject'; subject: Subject }
  | { kind: 'mail'; mail: AirMailMission }

export type JournalDeps = {
  panel: HTMLElement
  article: HTMLElement
  coarse: boolean
  store: SkywardStore
  sound: FlightSound
  getChapter: () => ChapterSpec
  getWorld: () => WorldInstance
  getMode: () => AppMode
  getShownAircraft: () => AircraftId
  getOrigin: () => number
  getPos: () => T.Vector3
  getYaw: () => number
  getGoal: () => NavTarget | undefined
  setGoal: (next: NavTarget | undefined) => void
  onSwitchChapter: (id: ChapterId, startFlight?: boolean) => void
  onStart: (sector?: number) => void
  onSetMode: (next: AppMode) => void
  onDraw: () => void
  onHud: () => void
  onLoop: () => void
  onResetInput: () => void
  onToast: (msg: string) => void
  onCounts: () => void
  onEquipPaint: (route?: RouteDef) => void
  onEquipMonoPaint: (livery: MonoplaneLivery) => void
  onEquipSeaplanePaint: (livery: SeaplaneLivery) => void
  onSwitchAircraft: (id: AircraftId) => void
  onPreviewAircraft: (id: AircraftId) => void
  onEquipSmoke: (id: SmokeStyleId) => void
  onBackupImported: () => void
}

function starText(n = 1) {
  return '★'.repeat(n) + '☆'.repeat(3 - n)
}

export function createJournalUI(deps: JournalDeps) {
  let modal = ''
  let filter = '全部'

  const byId = (id: string) => document.getElementById(id)!
  const bind = (id: string, cb: () => void) => {
    const el = document.getElementById(id)
    if (el) el.onclick = cb
  }

  function dialog(type: string, title: string, content: string, wide = false) {
    deps.onResetInput()
    modal = type
    deps.panel.classList.toggle('hangarMode', type === 'hangar' && deps.getMode() === 'home')
    deps.onLoop()
    deps.panel.hidden = false
    deps.article.className = type === 'hangar' && deps.getMode() === 'home' ? 'hangarPanel' : wide ? 'wide' : ''
    deps.article.innerHTML =
      `<header><h2>${title}</h2><button id="close" aria-label="关闭">${icon('close')}</button></header>` + content
    deps.article.scrollTop = 0
    bind('close', back)
  }

  function dismiss() {
    deps.panel.hidden = true
    deps.panel.classList.remove('hangarMode')
    modal = ''
    deps.onLoop()
  }

  function soundSettings() {
    const { sound } = deps
    return `<div class="soundSettings">
      <button id="mute" aria-pressed="${sound.muted}">${sound.muted ? '取消静音' : '静音'}</button>
      <input id="volume" type="range" aria-label="音效音量" min="0" max="100" value="${sound.volume}">
      <output for="volume" id="level">${sound.volume}%</output>
      <button id="musicToggle" aria-pressed="${sound.musicEnabled}" class="${sound.musicEnabled ? 'chosen' : ''}">${sound.musicEnabled ? '配乐：开' : '配乐：关'}</button></div>`
  }

  function bindSound() {
    const { sound } = deps
    const slider = byId('volume') as HTMLInputElement
    const refresh = () => {
      byId('mute').textContent = sound.muted ? '取消静音' : '静音'
      byId('mute').setAttribute('aria-pressed', String(sound.muted))
      byId('level').textContent = sound.volume + '%'
      const mt = byId('musicToggle')
      mt.textContent = sound.musicEnabled ? '配乐：开' : '配乐：关'
      mt.setAttribute('aria-pressed', String(sound.musicEnabled))
      mt.classList.toggle('chosen', sound.musicEnabled)
    }
    bind('mute', () => {
      sound.configure(sound.volume, !sound.muted)
      refresh()
    })
    bind('musicToggle', () => {
      sound.configure(sound.volume, sound.muted, !sound.musicEnabled)
      refresh()
    })
    slider.oninput = () => {
      sound.configure(slider.valueAsNumber, false)
      refresh()
    }
  }

  function help() {
    dialog(
      'help',
      '飞行操作',
      [
        ['左右转弯', 'A / D　（非座舱亦可用 ← / →）'],
        ['俯冲 / 拉升', 'W / S　（非座舱亦可用 ↑ / ↓）'],
        ['座舱视角转头', '↑ / ↓ / ← / →（松开自动回正）'],
        ['加油门 / 收油门', 'Shift / 空格'],
        ['恢复巡航油门', 'C · 50%'],
        ['切换飞行视角', 'V（追尾 / 座舱 / 翼尖）'],
        ['空投降落伞邮包', 'B'],
        ['特技横滚桶滚', 'Q 左滚 / E 右滚'],
        ['自动观光巡航', 'P'],
        ['翼尖拉烟开关', 'R'],
        ['打开或收起相机', 'F'],
        ['取景跟拍 / 滤镜 / 网格', 'V / T / G'],
        ['调整镜头', '拖动 · 滚轮变焦'],
        ['拍摄图鉴或明信片', '空格 / 快门'],
        ['旅行手记', 'Tab'],
        ['静音 / 动态配乐', 'M / N'],
        ['暂停 / 返回', 'Esc'],
      ]
        .map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`)
        .join('') +
        '<p>拖动油门或按住按键调节，松开后保持开度。按 B 可向各地聚落、浮岛或海上蒸汽列车空投降落伞邮包并收获回信；飞行中按 V 可切换追尾、驾驶舱（含实时姿态仪）与翼尖机位视角。</p>' +
        (deps.coarse ? '<p>触屏拖动左侧摇杆控制飞机，向下拉升，向上俯冲。</p>' : ''),
    )
  }

  function environment() {
    const ch = deps.getChapter()
    const world = deps.getWorld()
    const choices = (list: string[], id: string, chosen: number) =>
      `<div class="choices">${list
        .map(
          (label, i) =>
            `<button data-${id}="${i}" aria-pressed="${chosen === i}" class="${chosen === i ? 'chosen' : ''}">${label}</button>`,
        )
        .join('')}</div>`
    const { period, forecast } = world.options
    const mode = deps.getMode()
    const ch1Prog = chapter1Progress(deps.store.photos, deps.store.stamps, deps.store.deliveries)
    const ch2Prog = chapter2Progress(deps.store.photos, deps.store.stamps, deps.store.deliveries)
    dialog(
      'environment',
      '飞行环境',
      `
      <strong>航本章节</strong>
      <div class="choices">${chapterList
        .map(
          (c) =>
            `<button data-env-ch="${c.id}" class="${c.id === ch.id ? 'chosen' : ''}">${c.badge} · ${c.title}</button>`,
        )
        .join('')}</div>
      <strong>出航机型</strong>
      <div class="choices">
        <button data-env-craft="biplane" class="${deps.store.aircraft === 'biplane' ? 'chosen' : ''}">晨曦号 · 双翼机</button>
        <button data-env-craft="monoplane" class="${deps.store.aircraft === 'monoplane' ? 'chosen' : ''} ${ch1Prog.unlocked ? '' : 'locked'}" ${ch1Prog.unlocked ? '' : 'disabled'}>琥珀雨燕 · 单翼活塞机${ch1Prog.unlocked ? '' : '（完成第一章解锁）'}</button>
        <button data-env-craft="seaplane" class="${deps.store.aircraft === 'seaplane' ? 'chosen' : ''} ${ch2Prog.unlocked ? '' : 'locked'}" ${ch2Prog.unlocked ? '' : 'disabled'}>海燕号 · 水上飞机${ch2Prog.unlocked ? '' : '（完成第二章解锁）'}</button>
      </div>
      <strong>时段</strong>${choices(times, 'period', period)}
      <strong>天气</strong>${choices(skies, 'forecast', forecast)}
      ${soundSettings()}
      <small>自动模式下，8 分钟经历一天，天气独立变化。</small>
      <button class="block strong" id="applySky">${mode === 'home' ? '返回主菜单' : '原地继续飞行'}</button>
      <div class="depart"><strong>换个起点出发（${ch.title}）</strong><small> 选择区域立即重新起飞</small>
      <div class="choices">${ch.departures.map((d, i) => `<button data-depart="${i}">${d.name}</button>`).join('')}</div></div>
      <div class="depart"><strong>飞行护照存档</strong><small> 可在离线版与网页版间迁移进度</small>
      <p>明信片跨章共享，最多保存 ${postcardLimit} 张。拍满后，新照片会替换最早的一张。</p>
      <div class="choices"><button id="exportSave">导出存档 (.json)</button><button id="importSave">导入存档</button></div>
      <input id="importFile" type="file" accept="application/json,.json" hidden /></div>`,
    )
    bindSound()
    deps.article.querySelectorAll<HTMLButtonElement>('[data-env-ch]').forEach((b) => {
      b.onclick = () => {
        const nextId = b.dataset.envCh as ChapterId
        if (nextId === deps.getChapter().id) return
        const wasFlight = deps.getMode() !== 'home'
        dismiss()
        deps.onSwitchChapter(nextId, wasFlight)
      }
    })
    deps.article.querySelectorAll<HTMLButtonElement>('[data-env-craft]').forEach((b) => {
      b.onclick = () => {
        const nextCraft = b.dataset.envCraft as AircraftId
        if (nextCraft === deps.store.aircraft) return
        deps.onSwitchAircraft(nextCraft)
        environment()
      }
    })
    for (const k of ['period', 'forecast'] as const) {
      deps.article.querySelectorAll<HTMLButtonElement>('[data-' + k + ']').forEach(
        (b) =>
          (b.onclick = () => {
            deps.getWorld().options[k] = Number(b.dataset[k])
            deps.onDraw()
            b.parentElement!.querySelectorAll('button').forEach((n) => {
              n.classList.toggle('chosen', n === b)
              n.setAttribute('aria-pressed', String(n === b))
            })
          }),
      )
    }
    bind('applySky', dismiss)
    deps.article.querySelectorAll<HTMLButtonElement>('[data-depart]').forEach(
      (b) =>
        (b.onclick = () => {
          deps.setGoal(undefined)
          dismiss()
          deps.onStart(Number(b.dataset.depart))
        }),
    )
    bind('exportSave', () => {
      const payload = JSON.stringify(deps.store.exportBackup(), null, 2)
      const blob = new Blob([payload], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Skyward-passport-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      deps.onToast('已导出飞行护照存档')
    })
    bind('importSave', () => {
      const input = document.getElementById('importFile') as HTMLInputElement | null
      if (!input) return
      input.value = ''
      input.onchange = async () => {
        const file = input.files?.[0]
        if (!file) return
        try {
          const parsed = JSON.parse(await file.text())
          const res = deps.store.importBackup(
            parsed,
            allSubjectIds,
            allMailMissions.map((m) => m.id),
          )
          if (!res.ok) {
            deps.onToast(res.error)
            return
          }
          deps.onBackupImported()
          if (!res.postcardsSaved) {
            deps.onToast('明信片仅在本次打开时可用，请保留备份文件')
            return
          }
          deps.onToast(
            `已恢复存档 · 图鉴 ${res.summary.photos} · 邮票 ${res.summary.stamps} · 投递 ${res.summary.deliveries}`,
          )
        } catch {
          deps.onToast('存档文件无法解析，请确认是有效的 JSON 备份')
        }
      }
      input.click()
    })
  }

  function pause() {
    dialog(
      'pause',
      '飞行暂停',
      soundSettings() +
        '<button class="block strong" id="resume">继续飞行</button>' +
        '<button class="block" id="skySettings">章节、飞行环境与存档</button>' +
        '<button class="block" id="keys">操作说明</button>' +
        '<button class="block" id="restart">重新起飞</button>' +
        '<button class="block" id="homeBtn">返回主菜单</button>',
    )
    bindSound()
    bind('resume', dismiss)
    bind('restart', () => {
      dismiss()
      deps.onStart(deps.getOrigin())
    })
    bind('skySettings', environment)
    bind('keys', help)
    bind('homeBtn', () => {
      deps.setGoal(undefined)
      dismiss()
      deps.onSetMode('home')
    })
  }

  function paintButton(route?: RouteDef, chapterId: ChapterId = 'ch1') {
    const ch1Done = deps.store.isMonoplaneUnlocked()
    const seaplaneDone = deps.store.isSeaplaneUnlocked()
    if (chapterId === 'ch2' && route) {
      const liv = monoplaneLiveries.find((l) => l.name === route.paint)
      const hex = route.colors[1].toString(16).padStart(6, '0')
      const active = deps.store.aircraft === 'monoplane' && deps.store.monoPaint === route.paint
      if (!ch1Done) {
        return `<small class="unlockedNote">✦ 已解锁琥珀雨燕「${route.paint}」涂装（完成第一章解锁单翼机后可换装）</small>`
      }
      return `<button data-mono-paint="${liv?.id ?? ''}" class="${active ? 'chosen' : ''}"><i style="background:#${hex}"></i>${active ? '使用中' : '单翼换装'} · ${route.paint}</button>`
    }
    if (chapterId === 'ch3' && route) {
      const liv = seaplaneLiveries.find((l) => l.name === route.paint)
      const hex = route.colors[1].toString(16).padStart(6, '0')
      const active = deps.store.aircraft === 'seaplane' && deps.store.seaplanePaint === route.paint
      if (!seaplaneDone) {
        return `<small class="unlockedNote">✦ 已解锁海燕号「${route.paint}」涂装（完成第二章解锁水上飞机后可换装）</small>`
      }
      return `<button data-seaplane-paint="${liv?.id ?? ''}" class="${active ? 'chosen' : ''}"><i style="background:#${hex}"></i>${active ? '使用中' : '水上机换装'} · ${route.paint}</button>`
    }
    const name = route?.paint ?? '晨曦红'
    const hex = (route?.colors[1] ?? 0xe73824).toString(16).padStart(6, '0')
    const key = route ? route.paint : '__default__'
    const active = deps.store.aircraft === 'biplane' && deps.store.paint === name
    return `<button data-paint="${key}" class="${active ? 'chosen' : ''}"><i style="background:#${hex}"></i>${active ? '使用中' : '双翼换装'} · ${name}</button>`
  }

  function renderHangar(grid: Element, refresh: () => void = book) {
    const { store } = deps
    const prog = chapter1Progress(store.photos, store.stamps, store.deliveries)
    const prog2 = chapter2Progress(store.photos, store.stamps, store.deliveries)
    const shownCraft = deps.getShownAircraft()
    const inHome = deps.getMode() === 'home'
    const biplaneList = [
      { name: '晨曦红', colors: [0xc32621, 0xe73824] as [number, number], hint: '晨曦号出厂原色', unlocked: true, route: undefined as RouteDef | undefined },
      ...chapters.ch1.routes.map((r) => ({
        name: r.paint,
        colors: r.colors,
        hint: `集齐第一章「${r.name}」4 处图鉴解锁`,
        unlocked: !remaining(r, store.photos).length,
        route: r as RouteDef | undefined,
      })),
    ]
    grid.className = 'hangarWrap'
    grid.innerHTML = `
      <div class="hangarPlanes">
        <div class="planeCard ${shownCraft === 'biplane' ? 'active' : ''}">
          <div class="planeHead">
            <div>
              <strong>晨曦号 · 复古双翼机</strong>
              <small>木布双翼 · 经典柔和巡航 · 专属第一章涂装</small>
            </div>
            <button data-hangar-craft="biplane" class="${store.aircraft === 'biplane' && shownCraft === 'biplane' ? 'chosen' : ''}">${store.aircraft === 'biplane' && shownCraft === 'biplane' ? '驾驶中' : '换乘此机'}</button>
          </div>
          <div class="planeStats">
            <span>极速 <b>126 km/h</b></span>
            <span>加速 <b>柔和</b></span>
            <span>回转 <b>稳健</b></span>
          </div>
        </div>
        <div class="planeCard ${shownCraft === 'monoplane' ? 'active' : ''} ${prog.unlocked ? '' : 'locked'}">
          <div class="planeHead">
            <div>
              <strong>琥珀雨燕 · 单翼活塞机 ${prog.unlocked ? '✦' : '🔒'}</strong>
              <small>低单翼流线轮裤 · 三叶金属桨 · 专属第二章成就涂装</small>
            </div>
            <button data-hangar-craft="monoplane" class="${shownCraft === 'monoplane' ? 'chosen' : ''}" ${prog.unlocked || inHome ? '' : 'disabled'}>${store.aircraft === 'monoplane' ? '驾驶中' : prog.unlocked ? '换乘此机' : shownCraft === 'monoplane' ? '预览中' : '预览机身'}</button>
          </div>
          <div class="planeStats">
            <span>极速 <b>158+ km/h ↑</b></span>
            <span>加速 <b>迅捷 ↑</b></span>
            <span>回转 <b>宽弧高速</b></span>
          </div>
          ${
            prog.unlocked
              ? '<small class="unlockDone">✓ 第一章全部完成 · 已永久解锁，可在任意章节驾驶</small>'
              : `<small class="unlockReq">完成第一章全部内容解锁驾驶：图鉴 <b>${prog.photos}/${prog.photosTotal}</b> · 邮票 <b>${prog.stamps}/${prog.stampsTotal}</b> · 投递 <b>${prog.deliveries}/${prog.deliveriesTotal}</b></small>`
          }
        </div>
        <div class="planeCard ${shownCraft === 'seaplane' ? 'active' : ''} ${prog2.unlocked ? '' : 'locked'}">
          <div class="planeHead">
            <div>
              <strong>海燕号 · 复古水上飞机 ${prog2.unlocked ? '✦' : '🔒'}</strong>
              <small>Volmer VJ-22 木布高单翼船身 · 顶置拉桨 · 专属第三章涂装</small>
            </div>
            <button data-hangar-craft="seaplane" class="${shownCraft === 'seaplane' ? 'chosen' : ''}" ${prog2.unlocked || inHome ? '' : 'disabled'}>${store.aircraft === 'seaplane' ? '驾驶中' : prog2.unlocked ? '换乘此机' : shownCraft === 'seaplane' ? '预览中' : '预览机身'}</button>
          </div>
          <div class="planeStats">
            <span>极速 <b>135 km/h</b></span>
            <span>水面滑行 <b>✦ 支持</b></span>
            <span>操控 <b>灵巧稳健</b></span>
          </div>
          ${
            prog2.unlocked
              ? '<small class="unlockDone">✓ 第二章全部完成 · 已永久解锁，可在任意章节水上滑行起降</small>'
              : `<small class="unlockReq">完成第二章全部内容解锁驾驶：图鉴 <b>${prog2.photos}/${prog2.photosTotal}</b> · 常规邮票 <b>${prog2.stamps}/${prog2.stampsTotal}</b> · 投递 <b>${prog2.deliveries}/${prog2.deliveriesTotal}</b></small>`
          }
        </div>
      </div>
      <div class="liverySection">
        <strong>${shownCraft === 'monoplane' ? '琥珀雨燕 · 第二章成就涂装' : shownCraft === 'seaplane' ? '海燕号 · 第三章成就涂装' : '晨曦号 · 第一章航线涂装'}</strong>
        <div class="liveryGrid">
          ${
            shownCraft === 'monoplane'
              ? monoplaneLiveries
                  .map((liv) => {
                    const unlocked = isMonoplaneLiveryUnlocked(liv, store.photos, store.stamps, store.deliveries)
                    const canEquip = prog.unlocked && unlocked
                    const chosen = store.monoPaint === liv.name
                    const c0 = liv.colors[0].toString(16).padStart(6, '0')
                    const c1 = liv.colors[1].toString(16).padStart(6, '0')
                    return `<button data-mono-paint="${liv.id}" class="liveryBtn ${chosen ? 'chosen' : ''} ${canEquip ? '' : 'locked'}" ${canEquip ? '' : 'disabled'}>
                      <span class="swatchPair"><i style="background:#${c1}"></i><i style="background:#${c0}"></i></span>
                      <div><b>${liv.name} ${chosen ? '· 当前' : ''}</b><small>${!unlocked ? liv.unlockHint : !prog.unlocked ? '已达成 · 解锁单翼机后可换装' : chosen ? '当前涂装' : '点击换装'}</small></div>
                    </button>`
                  })
                  .join('')
              : shownCraft === 'seaplane'
                ? seaplaneLiveries
                    .map((liv) => {
                      const unlocked = isSeaplaneLiveryUnlocked(liv, store.photos, store.stamps, store.deliveries)
                      const canEquip = prog2.unlocked && unlocked
                      const chosen = store.seaplanePaint === liv.name
                      const c0 = liv.colors[0].toString(16).padStart(6, '0')
                      const c1 = liv.colors[1].toString(16).padStart(6, '0')
                      return `<button data-seaplane-paint="${liv.id}" class="liveryBtn ${chosen ? 'chosen' : ''} ${canEquip ? '' : 'locked'}" ${canEquip ? '' : 'disabled'}>
                        <span class="swatchPair"><i style="background:#${c1}"></i><i style="background:#${c0}"></i></span>
                        <div><b>${liv.name} ${chosen ? '· 当前' : ''}</b><small>${!unlocked ? liv.unlockHint : !prog2.unlocked ? '已达成 · 解锁水上飞机后可换装' : chosen ? '当前涂装' : '点击换装'}</small></div>
                      </button>`
                    })
                    .join('')
                : biplaneList
                    .map((item) => {
                      const chosen = store.paint === item.name
                      const c0 = item.colors[0].toString(16).padStart(6, '0')
                      const c1 = item.colors[1].toString(16).padStart(6, '0')
                      const key = item.route ? item.route.paint : '__default__'
                      return `<button data-paint="${key}" class="liveryBtn ${chosen ? 'chosen' : ''} ${item.unlocked ? '' : 'locked'}" ${item.unlocked ? '' : 'disabled'}>
                        <span class="swatchPair"><i style="background:#${c1}"></i><i style="background:#${c0}"></i></span>
                        <div><b>${item.name} ${chosen ? '· 使用中' : ''}</b><small>${item.unlocked ? (chosen ? '当前涂装' : '点击换装') : item.hint}</small></div>
                      </button>`
                    })
                    .join('')
          }
        </div>
      </div>`

    grid.querySelectorAll<HTMLButtonElement>('[data-hangar-craft]').forEach((b) => {
      b.onclick = () => {
        const nextCraft = b.dataset.hangarCraft as AircraftId
        if (nextCraft === 'monoplane' && !prog.unlocked) {
          deps.onPreviewAircraft('monoplane')
        } else if (nextCraft === 'seaplane' && !prog2.unlocked) {
          deps.onPreviewAircraft('seaplane')
        } else {
          deps.onSwitchAircraft(nextCraft)
        }
        refresh()
      }
    })
    grid.querySelectorAll<HTMLButtonElement>('[data-paint]').forEach((b) => {
      b.onclick = () => {
        const name = b.dataset.paint!
        const route = name === '__default__' ? undefined : biplaneRoutes.find((r) => r.paint === name)
        deps.onEquipPaint(route)
        refresh()
      }
    })
    grid.querySelectorAll<HTMLButtonElement>('[data-mono-paint]').forEach((b) => {
      b.onclick = () => {
        const liv = monoplaneLiveries.find((l) => l.id === b.dataset.monoPaint)
        if (!liv) return
        deps.onEquipMonoPaint(liv)
        refresh()
      }
    })
    grid.querySelectorAll<HTMLButtonElement>('[data-seaplane-paint]').forEach((b) => {
      b.onclick = () => {
        const liv = seaplaneLiveries.find((l) => l.id === b.dataset.seaplanePaint)
        if (!liv) return
        deps.onEquipSeaplanePaint(liv)
        refresh()
      }
    })
  }

  function openHangar() {
    dialog('hangar', '云端机库 · 机型与涂装', '<div class="grid"></div>', true)
    renderHangar(deps.article.querySelector('.grid')!, openHangar)
  }

  function missions() {
    const ch = deps.getChapter()
    const world = deps.getWorld()
    const grid = deps.article.querySelector('.grid')!
    grid.className = 'missions'
    const pos = deps.getPos()
    const yaw = deps.getMode() === 'home' ? 0 : -deps.getYaw()
    const at = (x: number, z: number) => `left:${50 + (x * 50) / ch.extent}%;top:${50 + (z * 50) / ch.extent}%`
    grid.innerHTML = `<div class="atlasCol"><div class="atlas">
      ${ch.atlasSvg}
      ${world.items.map((s, i) => `<button data-point="${s.id}" aria-label="${s.name}" title="${s.name}" style="${at(s.point.x, s.point.z)}" class="${deps.store.photos.has(s.id) ? 'done' : ''}">${i + 1}</button>`).join('')}
      <i style="${at(pos.x, pos.z)};transform:translate(-50%,-50%) rotate(${yaw}rad)">▲</i>
      </div><div class="quickDepart"><small>快捷起飞：</small>${ch.departures.map((d, i) => `<button data-jump="${i}">${d.name}</button>`).join('')}</div></div><div class="routes"><small>▲ 当前位置　·　点选航标查看线索</small>
      ${ch.routes
        .map((route) => {
          const left = remaining(route, deps.store.photos)
          return `<div class="route"><strong>${route.name}　<span>${route.ids.length - left.length}/${route.ids.length}</span></strong>
        <div>${route.ids
          .map((id) => {
            const n = world.items.findIndex((s) => s.id === id)
            return `<button data-point="${id}" class="${deps.store.photos.has(id) ? 'done' : ''}">${deps.store.photos.has(id) ? '✓' : n + 1} ${world.items[n].name}</button>`
          })
          .join('')}</div>
        ${left.length ? `<small>集齐解锁 · ${ch.id === 'ch2' ? '琥珀雨燕「' + route.paint + '」' : ch.id === 'ch3' ? '海燕号「' + route.paint + '」' : route.paint}涂装</small>` : paintButton(route, ch.id)}</div>`
        })
        .join('')}
      <div class="paintRow">${ch.id === 'ch2' || ch.id === 'ch3' ? `<button id="openHangarFromRoutes">前往机库切换机型与成就涂装 →</button>` : paintButton(undefined, 'ch1')}</div></div>`

    const atlas = grid.querySelector<HTMLElement>('.atlas')!
    const pins = atlas.querySelectorAll('button')
    const spacing = ((pins[0].offsetWidth + 3) * 2 * ch.extent) / atlas.offsetWidth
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
        deps.setGoal(undefined)
        dismiss()
        deps.onStart(Number(b.dataset.jump))
      }
    })
    grid.querySelectorAll<HTMLButtonElement>('[data-paint]').forEach((b) => {
      b.onclick = () => {
        const name = b.dataset.paint!
        const route = name === '__default__' ? undefined : biplaneRoutes.find((r) => r.paint === name)
        deps.onEquipPaint(route)
        book()
      }
    })
    grid.querySelectorAll<HTMLButtonElement>('[data-mono-paint]').forEach((b) => {
      b.onclick = () => {
        const liv = monoplaneLiveries.find((l) => l.id === b.dataset.monoPaint)
        if (!liv) return
        deps.onEquipMonoPaint(liv)
        book()
      }
    })
    grid.querySelectorAll<HTMLButtonElement>('[data-seaplane-paint]').forEach((b) => {
      b.onclick = () => {
        const liv = seaplaneLiveries.find((l) => l.id === b.dataset.seaplanePaint)
        if (!liv) return
        deps.onEquipSeaplanePaint(liv)
        book()
      }
    })
    bind('openHangarFromRoutes', () => {
      filter = '机库'
      book()
    })
  }

  function renderAirMail(grid: Element) {
    const ch = deps.getChapter()
    const goal = deps.getGoal()
    const mode = deps.getMode()
    grid.className = 'mailWrap'
    grid.innerHTML =
      `<div class="mailIntro"><strong>✉ 云端邮差 · ${ch.title}空投来信</strong><p>飞抵目的地聚落、浮岛或海上蒸汽列车上空，按 <kbd>B</kbd>（或点击「空投邮包」）放下降落伞邮包即可送达并收获回信。零倒计时、随时可自由投递。</p></div>` +
      '<div class="mailGrid">' +
      ch.mails
        .map((m) => {
          const doneDate = deps.store.deliveries.get(m.id)
          const tracking = goal?.kind === 'mail' && goal.mail.id === m.id
          return `<div class="mailCard ${doneDate ? 'delivered' : ''} ${tracking ? 'tracking' : ''}">
            <div class="mailHead">
              <span class="waxSeal" style="background:${m.color}">${doneDate ? '✓' : '✉'}</span>
              <div>
                <strong>${m.title}</strong>
                <small>${m.from} → ${m.to} · ${m.regionName}</small>
              </div>
              ${
                doneDate
                  ? `<span class="mailDate">已送达 · ${passportText(doneDate)}</span>`
                  : `<button data-mail-track="${m.id}" class="${tracking ? 'chosen' : ''}">${tracking ? '导航中' : mode === 'home' ? '起飞投递' : '导航投递'}</button>`
              }
            </div>
            <p class="mailBrief">${m.brief}</p>
            ${
              doneDate
                ? `<blockquote class="mailReply">“${m.reply}”<footer>${m.replySign}</footer></blockquote>`
                : ''
            }
          </div>`
        })
        .join('') +
      '</div>'

    grid.querySelectorAll<HTMLButtonElement>('[data-mail-track]').forEach((b) => {
      b.onclick = () => {
        const m = ch.mails.find((x) => x.id === b.dataset.mailTrack)!
        const cur = deps.getGoal()
        const already = cur?.kind === 'mail' && cur.mail.id === m.id
        deps.setGoal(already ? undefined : { kind: 'mail', mail: m })
        const sector = ch.district(m.target.x, m.target.z)
        dismiss()
        if (deps.getMode() === 'home' && !already) {
          deps.onStart(sector)
        } else if (deps.getMode() === 'flight') {
          deps.onHud()
          deps.onToast(already ? '已取消邮递导航' : `已设为投递航标 · ${m.title}（${m.to}）`)
        }
      }
    })
  }

  function book() {
    const ch = deps.getChapter()
    const world = deps.getWorld()
    const pos = deps.getPos()
    const { store } = deps
    const chItemIds = world.items.map((s) => s.id)
    const chMailIds = ch.mails.map((m) => m.id)
    const chStampIds = ch.stamps.map((s) => s.id)
    const chCollected = store.countIn(store.photos, chItemIds)
    const chGolds = store.goldStarCount(chItemIds)
    const chDelivered = store.countIn(store.deliveries, chMailIds)
    const chStamped = store.countIn(store.stamps, chStampIds)

    const pass = pilotPassport(
      store.photos.size,
      allSubjectIds.length,
      store.goldStarCount(),
      store.stamps.size,
      allStamps.length,
      store.deliveries.size,
      allMailMissions.length,
    )
    const rec = recommendNext(pos, world.items, store.photos)
    const chapterBar = `<div class="chapterSwitch">${chapterList
      .map(
        (c) =>
          `<button data-journal-ch="${c.id}" class="${c.id === ch.id ? 'chosen' : ''}">${c.badge} · ${c.title}</button>`,
      )
      .join('')}</div>`

    const passportHtml = `<div class="passport">
      <div class="passportMain">
        <div class="rankBadge">Lv.${pass.level} ${pass.title} · ${ch.badge}</div>
        <div class="passportMeta">
          <span>本章图鉴 <b>${chCollected}/${world.items.length}</b></span>
          <span>★★★ <b>${chGolds}/${world.items.length}</b></span>
          <span>邮票 <b>${chStamped}/${ch.stamps.length}</b></span>
          <span>投递 <b>${chDelivered}/${ch.mails.length}</b></span>
          <span class="pct">总护照 ${pass.pct}%${pass.nextTitle ? ' · 距' + pass.nextTitle + '还差 ' + pass.nextNeed + '%' : ' · 最高头衔'}</span>
        </div>
        <div class="progressTrack"><i style="width:${pass.pct}%"></i></div>
      </div>
      ${
        rec
          ? rec.reason === 'new'
            ? `<button id="recommendBtn" class="recommendBtn" title="${rec.item.hint}">✦ 探索线索：<b>${rec.item.name}</b><small>未收录 · 查看线索</small></button>`
            : `<button id="recommendBtn" class="recommendBtn" title="${rec.item.hint}">✦ 冲刺三星：<b>${rec.item.name}</b><small>已收录 · ${Math.round(rec.dist)}m</small></button>`
          : '<div class="recommendDone">✦ 本章全图鉴三星制霸</div>'
      }
    </div>`

    const tabs = ['全部', '山河志', '万物志', '已收录', '明信片', '云端邮差', '飞行邮票', '航图与任务', '机库']
    dialog(
      'journal',
      `旅行手记 · ${ch.title}　<small>${chCollected} / ${world.items.length}</small>`,
      chapterBar +
        passportHtml +
        '<div class="filters">' +
        tabs
          .map(
            (k) =>
              `<button data-filter="${k}" class="${k === filter ? 'chosen' : ''}">${k}` +
              (k === '明信片' && store.postcards.length ? ` (${store.postcards.length})` : '') +
              (k === '云端邮差' ? ` (${chDelivered}/${ch.mails.length})` : '') +
              (k === '飞行邮票' ? ` (${chStamped}/${ch.stamps.length})` : '') +
              '</button>',
          )
          .join('') +
        '</div><div class="grid"></div>',
      true,
    )

    deps.article.querySelectorAll<HTMLButtonElement>('[data-journal-ch]').forEach((b) => {
      b.onclick = () => {
        const nextId = b.dataset.journalCh as ChapterId
        if (nextId === deps.getChapter().id) return
        const wasFlight = deps.getMode() !== 'home'
        deps.onSwitchChapter(nextId, wasFlight)
        book()
      }
    })

    if (rec) {
      bind('recommendBtn', () => {
        if (rec.reason === 'new') {
          detail(rec.item)
          return
        }
        deps.setGoal({ kind: 'subject', subject: rec.item })
        const sector = ch.district(rec.item.point.x, rec.item.point.z)
        dismiss()
        if (deps.getMode() === 'home') deps.onStart(sector)
        else {
          deps.onHud()
          deps.onToast('已导航至已收录地标 · ' + rec.item.name)
        }
      })
    }

    deps.article.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(
      (b) =>
        (b.onclick = () => {
          filter = b.dataset.filter!
          book()
        }),
    )

    if (filter === '航图与任务') return missions()
    const grid = deps.article.querySelector('.grid')!
    if (filter === '机库') return renderHangar(grid)
    if (filter === '云端邮差') return renderAirMail(grid)

    if (filter === '飞行邮票') {
      grid.className = 'stampWrap'
      const smokeBar = `<div class="smokeRewards"><strong>累计邮票奖励（跨章通用 · 当前 ${store.stamps.size} 枚）<small> · 飞行中按 R 开启</small></strong><div class="smokePills">${smokeStyles
        .map((st) => {
          const unlocked = store.stamps.size >= st.needStamps
          const active = store.smokeStyle === st.id
          return `<button data-smoke-style="${st.id}" ${unlocked ? '' : 'disabled'} class="${active ? 'chosen' : ''} ${unlocked ? '' : 'locked'}"><i style="background:${st.swatch}"></i>${st.name}${unlocked ? (active ? ' · 使用中' : '') : '（需 ' + st.needStamps + ' 枚）'}</button>`
        })
        .join('')}</div></div>`
      grid.innerHTML =
        smokeBar +
        '<div class="stampGrid">' +
        ch.stamps
          .map((s) => {
            const earned = store.stamps.get(s.id)
            return `<div class="stampCard ${earned ? '' : 'locked'}">
            <div class="stampSeal" style="color:${earned ? s.color : '#9c8b6e'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${s.glyph}"/></svg>
            </div>
            <div class="stampInfo">
              <strong>${s.name} ${earned ? '✓' : ''}</strong>
              <em>${earned ? s.motto + ' · ' + passportText(earned) : '未解锁邮票'}</em>
              <p>${s.hint}</p>
            </div>
          </div>`
          })
          .join('') +
        '</div>'
      grid.querySelectorAll<HTMLButtonElement>('[data-smoke-style]').forEach((b) => {
        b.onclick = () => {
          deps.onEquipSmoke(b.dataset.smokeStyle as SmokeStyleId)
          book()
        }
      })
      return
    }

    if (filter === '明信片') {
      for (const c of store.postcards) {
        const b = document.createElement('button')
        const img = new Image()
        img.src = c.src
        b.append(img)
        b.insertAdjacentHTML('beforeend', `<span>${passportText(c.place)}<small>${passportText(c.date)}</small></span>`)
        b.onclick = () => postcardDetail(c)
        grid.append(b)
      }
      if (!grid.children.length)
        grid.innerHTML = '<p>还没有旅途明信片。在任意风景处按 F 取景，未锁定目标时按空格即可保存带邮戳的明信片。</p>'
      return
    }

    for (const s of world.items) {
      if (filter !== '全部' && filter !== s.kind && !(filter === '已收录' && store.photos.has(s.id))) continue
      const b = document.createElement('button')
      const card = store.photos.get(s.id)
      if (card) {
        const img = new Image()
        img.src = card.src
        b.append(img)
        if (card.stars === 3) b.classList.add('goldCard')
      } else {
        b.innerHTML = `<span class="placeholder">${icon(s.kind === '山河志' ? 'mountain' : 'aperture')}</span>`
      }
      b.insertAdjacentHTML(
        'beforeend',
        `<span>${s.name}<small class="${card ? 'starMeta' : ''}">${card ? starText(card.stars ?? 1) : s.kind}</small></span>`,
      )
      b.onclick = () => detail(s)
      grid.append(b)
    }
    if (!grid.children.length) grid.innerHTML = '<p>还没有照片。起飞后按 F 取景，自由探索这片天空吧。</p>'
  }

  function postcardDetail(c: Postcard) {
    dialog(
      'detail',
      `${passportText(c.place)} · 明信片`,
      `<small>${passportText(c.mood)}　/　${passportText(c.date)}</small><img id="print"><a class="block strong" id="download">下载明信片</a><button id="delCard" class="block deleteBtn">删除明信片</button><button id="return" class="block">返回手记</button>`,
    )
    ;(byId('print') as HTMLImageElement).src = c.src
    const link = byId('download') as HTMLAnchorElement
    link.href = c.src
    link.download = 'Skyward-postcard-' + c.id + '.jpg'
    bind('delCard', () => {
      if (!window.confirm('删除这张明信片？删除后无法撤销。')) return
      const persisted = deps.store.removePostcard(c.id)
      book()
      if (!persisted) deps.onToast('删除未能保存，重新打开后明信片可能仍在')
    })
    bind('return', book)
  }

  function detail(s: Subject) {
    const ch = deps.getChapter()
    const card = deps.store.photos.get(s.id)
    const area = s.point.y >= 220 ? ch.skyName : ch.region(s.point.x, s.point.z)
    const sector = ch.district(s.point.x, s.point.z)
    const cur = deps.getGoal()
    const isTracked = cur?.kind === 'subject' && cur.subject === s
    const mode = deps.getMode()
    const ratingLine = card
      ? `<div class="detailRating"><b class="stars">${starText(card.stars ?? 1)}</b>${card.score ? `<span>${card.score} 分</span>` : ''}${(card.tags ?? []).map((t) => `<em>${passportText(t)}</em>`).join('')}</div>`
      : ''
    dialog(
      'detail',
      s.name,
      `<small>${s.kind}　/　${area}</small><p>${s.hint}</p>` +
        (card
          ? `<img id="print">${ratingLine}<small id="date"></small><p>${s.description}</p><a class="block" id="download">保存照片</a>` +
            `<button id="track" class="strong block">${isTracked ? '取消导航' : mode === 'home' ? '起飞并导航' : '导航前往'}</button>`
          : '') +
        (sector && mode === 'flight'
          ? `<button id="jumpStart" class="block">从${ch.departures[sector].name}起点起飞</button>`
          : '') +
        '<button id="return" class="block">返回手记</button>',
    )
    if (card) {
      ;(byId('print') as HTMLImageElement).src = card.src
      byId('date').textContent = card.date
      const link = byId('download') as HTMLAnchorElement
      link.href = card.src
      link.download = 'Skyward-' + s.id + '.jpg'
      bind('track', () => {
        deps.setGoal(isTracked ? undefined : { kind: 'subject', subject: s })
        dismiss()
        if (mode === 'home' && !isTracked) deps.onStart(sector)
        if (mode === 'flight') deps.onHud()
      })
    }
    if (sector && mode === 'flight') {
      bind('jumpStart', () => {
        deps.setGoal(card ? { kind: 'subject', subject: s } : undefined)
        dismiss()
        deps.onStart(sector)
      })
    }
    bind('return', book)
  }

  function back() {
    const mode = deps.getMode()
    if (modal === 'detail') book()
    else if ((modal === 'help' || modal === 'environment') && mode === 'flight') pause()
    else if (modal) dismiss()
    else if (mode === 'photo') deps.onSetMode('flight')
    else if (mode === 'flight') pause()
  }

  void conditions

  return {
    getModal: () => modal,
    getFilter: () => filter,
    openJournal: book,
    openHangar,
    openHelp: help,
    openEnvironment: environment,
    openPause: pause,
    dismiss,
    back,
  }
}
