import type * as T from 'three'
import { departures, district, extent, radius } from './frontier'
import { conditions, skies, times } from './climate'
import { region, remaining, routes } from './expeditions'
import { icon } from './icons'
import { airMailMissions, type AirMailMission } from './mail'
import { pilotPassport, recommendNext } from './progression'
import { flightStamps, smokeStyles, type SmokeStyleId } from './stamps'
import type { AppMode } from './camera'
import type { Postcard, SkywardStore } from './storage'
import type { FlightSound } from './sound'
import type { Subject } from './world'

export type NavTarget =
  | { kind: 'subject'; subject: Subject }
  | { kind: 'mail'; mail: AirMailMission }

export type JournalDeps = {
  panel: HTMLElement
  article: HTMLElement
  coarse: boolean
  store: SkywardStore
  sound: FlightSound
  world: {
    items: Subject[]
    options: { period: number; forecast: number }
  }
  getMode: () => AppMode
  getOrigin: () => number
  getPos: () => T.Vector3
  getYaw: () => number
  getGoal: () => NavTarget | undefined
  setGoal: (next: NavTarget | undefined) => void
  onStart: (sector?: number) => void
  onSetMode: (next: AppMode) => void
  onDraw: () => void
  onHud: () => void
  onLoop: () => void
  onResetInput: () => void
  onToast: (msg: string) => void
  onCounts: () => void
  onEquipPaint: (routeIndex: number) => void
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
    deps.onLoop()
    deps.panel.hidden = false
    deps.article.className = wide ? 'wide' : ''
    deps.article.innerHTML =
      `<header><h2>${title}</h2><button id="close" aria-label="关闭">${icon('close')}</button></header>` + content
    deps.article.scrollTop = 0
    bind('close', back)
  }

  function dismiss() {
    deps.panel.hidden = true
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
        ['左右转弯', 'A / D　或　← / →'],
        ['俯冲 / 拉升', 'W / S　或　↑ / ↓'],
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
        '<p>拖动油门或按住按键调节，松开后保持开度。按 B 可向各地聚落与浮岛空投降落伞邮包并收获回信；飞行中按 V 可切换追尾、敞篷座舱与翼尖机位视角。</p>' +
        (deps.coarse ? '<p>触屏拖动左侧摇杆控制飞机，向下拉升，向上俯冲。</p>' : ''),
    )
  }

  function environment() {
    const choices = (list: string[], id: string, chosen: number) =>
      `<div class="choices">${list
        .map(
          (label, i) =>
            `<button data-${id}="${i}" aria-pressed="${chosen === i}" class="${chosen === i ? 'chosen' : ''}">${label}</button>`,
        )
        .join('')}</div>`
    const { period, forecast } = deps.world.options
    const mode = deps.getMode()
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
      <div class="choices">${departures.map((d, i) => `<button data-depart="${i}">${d.name}</button>`).join('')}</div></div>
      <div class="depart"><strong>飞行护照存档</strong><small> 可在离线版与网页版间迁移进度</small>
      <div class="choices"><button id="exportSave">导出存档 (.json)</button><button id="importSave">导入存档</button></div>
      <input id="importFile" type="file" accept="application/json,.json" hidden /></div>`,
    )
    bindSound()
    for (const k of ['period', 'forecast'] as const) {
      deps.article.querySelectorAll<HTMLButtonElement>('[data-' + k + ']').forEach(
        (b) =>
          (b.onclick = () => {
            deps.world.options[k] = Number(b.dataset[k])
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
            deps.world.items.map((s) => s.id),
            airMailMissions.map((m) => m.id),
          )
          if (!res.ok) {
            deps.onToast(res.error)
            return
          }
          deps.onBackupImported()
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
        '<button class="block" id="skySettings">飞行环境、起点与存档</button>' +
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

  function paintButton(i: number) {
    const route = routes[i]
    const name = route?.paint ?? '晨曦红'
    const hex = (route?.colors[1] ?? 0xe73824).toString(16).padStart(6, '0')
    return `<button data-paint="${i}" class="${deps.store.paint === name ? 'chosen' : ''}"><i style="background:#${hex}"></i>${deps.store.paint === name ? '使用中' : '换装'} · ${name}</button>`
  }

  function missions() {
    const grid = deps.article.querySelector('.grid')!
    grid.className = 'missions'
    const pos = deps.getPos()
    const yaw = deps.getMode() === 'home' ? 0 : -deps.getYaw()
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
      ${deps.world.items.map((s, i) => `<button data-point="${s.id}" aria-label="${s.name}" title="${s.name}" style="${at(s.point.x, s.point.z)}" class="${deps.store.photos.has(s.id) ? 'done' : ''}">${i + 1}</button>`).join('')}
      <i style="${at(pos.x, pos.z)};transform:translate(-50%,-50%) rotate(${yaw}rad)">▲</i>
      </div><div class="quickDepart"><small>快捷起飞：</small>${departures.map((d, i) => `<button data-jump="${i}">${d.name}</button>`).join('')}</div></div><div class="routes"><small>▲ 当前位置　·　点选航标查看线索</small>
      ${routes
        .map((route, i) => {
          const left = remaining(route, deps.store.photos)
          return `<div class="route"><strong>${route.name}　<span>${route.ids.length - left.length}/${route.ids.length}</span></strong>
        <div>${route.ids
          .map((id) => {
            const n = deps.world.items.findIndex((s) => s.id === id)
            return `<button data-point="${id}" class="${deps.store.photos.has(id) ? 'done' : ''}">${deps.store.photos.has(id) ? '✓' : n + 1} ${deps.world.items[n].name}</button>`
          })
          .join('')}</div>
        ${left.length ? `<small>集齐解锁 · ${route.paint}涂装</small>` : paintButton(i)}</div>`
        })
        .join('')}
      <div class="paintRow">${paintButton(-1)}</div></div>`

    const atlas = grid.querySelector<HTMLElement>('.atlas')!
    const pins = atlas.querySelectorAll('button')
    const spacing = ((pins[0].offsetWidth + 3) * 2 * extent) / atlas.offsetWidth
    const occupied = [pos]
    pins.forEach((pin, i) => {
      const point = deps.world.items[i].point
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
      b.onclick = () => detail(deps.world.items.find((s) => s.id === b.dataset.point)!)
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
        deps.onEquipPaint(Number(b.dataset.paint))
        book()
      }
    })
  }

  function renderAirMail(grid: Element) {
    const goal = deps.getGoal()
    const mode = deps.getMode()
    grid.className = 'mailWrap'
    grid.innerHTML =
      `<div class="mailIntro"><strong>✉ 云端邮差 · 空投来信</strong><p>飞抵目的地聚落或浮岛上空，按 <kbd>B</kbd>（或点击「空投邮包」）放下降落伞邮包即可送达并收获回信。零倒计时、随时可自由投递。</p></div>` +
      '<div class="mailGrid">' +
      airMailMissions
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
                  ? `<span class="mailDate">已送达 · ${doneDate}</span>`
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
        const m = airMailMissions.find((x) => x.id === b.dataset.mailTrack)!
        const cur = deps.getGoal()
        const already = cur?.kind === 'mail' && cur.mail.id === m.id
        deps.setGoal(already ? undefined : { kind: 'mail', mail: m })
        const sector = district(m.target.x, m.target.z)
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
    const pos = deps.getPos()
    const { store, world } = deps
    const golds = store.goldStarCount()
    const pass = pilotPassport(
      store.photos.size,
      world.items.length,
      golds,
      store.stamps.size,
      flightStamps.length,
      store.deliveries.size,
      airMailMissions.length,
    )
    const rec = recommendNext(pos, world.items, store.photos)
    const passportHtml = `<div class="passport">
      <div class="passportMain">
        <div class="rankBadge">Lv.${pass.level} ${pass.title}</div>
        <div class="passportMeta">
          <span>图鉴 <b>${store.photos.size}/${world.items.length}</b></span>
          <span>★★★ <b>${golds}/${world.items.length}</b></span>
          <span>邮票 <b>${store.stamps.size}/${flightStamps.length}</b></span>
          <span>投递 <b>${store.deliveries.size}/${airMailMissions.length}</b></span>
          <span class="pct">${pass.pct}%${pass.nextTitle ? ' · 距' + pass.nextTitle + '还差 ' + pass.nextNeed + '%' : ' · 已达最高头衔'}</span>
        </div>
        <div class="progressTrack"><i style="width:${pass.pct}%"></i></div>
      </div>
      ${
        rec
          ? rec.reason === 'new'
            ? `<button id="recommendBtn" class="recommendBtn" title="${rec.item.hint}">✦ 探索线索：<b>${rec.item.name}</b><small>未收录 · 查看线索</small></button>`
            : `<button id="recommendBtn" class="recommendBtn" title="${rec.item.hint}">✦ 冲刺三星：<b>${rec.item.name}</b><small>已收录 · ${Math.round(rec.dist)}m</small></button>`
          : '<div class="recommendDone">✦ 全图鉴三星制霸</div>'
      }
    </div>`

    const tabs = ['全部', '山河志', '万物志', '已收录', '明信片', '云端邮差', '飞行邮票', '航图与任务']
    dialog(
      'journal',
      `旅行手记　<small>${store.photos.size} / ${world.items.length}</small>`,
      passportHtml +
        '<div class="filters">' +
        tabs
          .map(
            (k) =>
              `<button data-filter="${k}" class="${k === filter ? 'chosen' : ''}">${k}` +
              (k === '明信片' && store.postcards.length ? ` (${store.postcards.length})` : '') +
              (k === '云端邮差' ? ` (${store.deliveries.size}/${airMailMissions.length})` : '') +
              (k === '飞行邮票' ? ` (${store.stamps.size}/${flightStamps.length})` : '') +
              '</button>',
          )
          .join('') +
        '</div><div class="grid"></div>',
      true,
    )

    if (rec) {
      bind('recommendBtn', () => {
        if (rec.reason === 'new') {
          detail(rec.item)
          return
        }
        deps.setGoal({ kind: 'subject', subject: rec.item })
        const sector = district(rec.item.point.x, rec.item.point.z)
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
    if (filter === '云端邮差') return renderAirMail(grid)

    if (filter === '飞行邮票') {
      grid.className = 'stampWrap'
      const smokeBar = `<div class="smokeRewards"><strong>邮票奖励 · 翼尖拉烟特效 <small>（飞行中按 R 开启）</small></strong><div class="smokePills">${smokeStyles
        .map((st) => {
          const unlocked = store.stamps.size >= st.needStamps
          const active = store.smokeStyle === st.id
          return `<button data-smoke-style="${st.id}" ${unlocked ? '' : 'disabled'} class="${active ? 'chosen' : ''} ${unlocked ? '' : 'locked'}"><i style="background:${st.swatch}"></i>${st.name}${unlocked ? (active ? ' · 使用中' : '') : '（需 ' + st.needStamps + ' 枚）'}</button>`
        })
        .join('')}</div></div>`
      grid.innerHTML =
        smokeBar +
        '<div class="stampGrid">' +
        flightStamps
          .map((s) => {
            const earned = store.stamps.get(s.id)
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
        b.insertAdjacentHTML('beforeend', `<span>${c.place}<small>${c.date}</small></span>`)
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
    if (!grid.children.length) grid.innerHTML = '<p>还没有照片。起飞后按 F 取景，试着拍下前方的湖鸥。</p>'
  }

  function postcardDetail(c: Postcard) {
    dialog(
      'detail',
      `${c.place} · 明信片`,
      `<small>${c.mood}　/　${c.date}</small><img id="print"><a class="block strong" id="download">下载明信片</a><button id="delCard" class="block deleteBtn">删除明信片</button><button id="return" class="block">返回手记</button>`,
    )
    ;(byId('print') as HTMLImageElement).src = c.src
    const link = byId('download') as HTMLAnchorElement
    link.href = c.src
    link.download = 'Skyward-postcard-' + c.id + '.jpg'
    bind('delCard', () => {
      deps.store.removePostcard(c.id)
      book()
    })
    bind('return', book)
  }

  function detail(s: Subject) {
    const card = deps.store.photos.get(s.id)
    const area = s.point.y >= 220 ? '云上仙境' : region(s.point.x, s.point.z)
    const sector = district(s.point.x, s.point.z)
    const cur = deps.getGoal()
    const isTracked = cur?.kind === 'subject' && cur.subject === s
    const mode = deps.getMode()
    const ratingLine = card
      ? `<div class="detailRating"><b class="stars">${starText(card.stars ?? 1)}</b>${card.score ? `<span>${card.score} 分</span>` : ''}${(card.tags ?? []).map((t) => `<em>${t}</em>`).join('')}</div>`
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
          ? `<button id="jumpStart" class="block">从${departures[sector].name}起点起飞</button>`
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

  // Keep reference to conditions so environment preview stays consistent if needed
  void conditions

  return {
    getModal: () => modal,
    getFilter: () => filter,
    openJournal: book,
    openHelp: help,
    openEnvironment: environment,
    openPause: pause,
    dismiss,
    back,
  }
}
