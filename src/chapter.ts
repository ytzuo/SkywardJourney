import { duneGate, insideDuneGate, sandCircuit } from './chapter2_dunes'
import { moonSpan, underMoonArch } from './chapter2_moon'
import * as T from 'three'
import { departures, district, extent, radius } from './frontier'
import { region, routes } from './expeditions'
import { clearance, ground, surfaceHeight, valley, type Subject } from './world'
import { airMailMissions, type AirMailMission } from './mail'
import { flightStamps, type StampDef } from './stamps'
import {
  ch2Clearance,
  ch2Departures,
  ch2District,
  ch2Extent,
  ch2Ground,
  ch2Radius,
  ch2Region,
  ch2SurfaceHeight,
} from './chapter2_terrain'
import { portTower } from './chapter2_port'
import { linePath, junction, islandZ } from './chapter2_line'
import { createChapter2World } from './chapter2'
import {
  ch3Clearance,
  ch3Departures,
  ch3District,
  ch3Extent,
  ch3Ground,
  ch3Radius,
  ch3Region,
  ch3SurfaceHeight,
} from './chapter3_terrain'
import { createChapter3World } from './chapter3'
import type { PhenomenaLevels } from './music'
import type { Flocks } from './soundscape'
import type { BakedWorldPack } from './bakedWorld'

export type ChapterId = 'ch1' | 'ch2' | 'ch3'

export type RouteDef = {
  name: string
  ids: string[]
  paint: string
  colors: [number, number]
}

export type WorldInstance = {
  items: Subject[]
  flocks: Flocks
  options: { period: number; forecast: number }
  terrain: T.Group
  updraft: (x: number, y: number, z: number) => number
  thermalAt: (x: number, y: number, z: number) => { strength: number; index: number }
  cloudMist: (pos: T.Vector3) => number
  phenomena: PhenomenaLevels
  dynamicMailTargets?: Map<string, T.Vector3>
  animate: (t: number, camera: T.Camera, planePos?: T.Vector3) => number
}

export type ChapterSpec = {
  id: ChapterId
  badge: string
  title: string
  subtitle: string
  skyName: string
  radius: number
  extent: number
  departures: readonly { name: string; x: number; z: number; y: number; yaw: number }[]
  scenicWaypoints: readonly [number, number, number][]
  ground: (x: number, z: number) => number
  surfaceHeight: (x: number, z: number) => number
  clearance: (x: number, z: number) => number
  district: (x: number, z: number) => number
  region: (x: number, z: number) => string
  routes: readonly RouteDef[]
  mails: readonly AirMailMission[]
  stamps: readonly StampDef[]
  goldStampId: string
  buildWorld: (scene: T.Scene, baked?: BakedWorldPack) => WorldInstance
  atlasSvg: string
}

export const ch2Routes: RouteDef[] = [
  {
    name: '镜海铁道',
    ids: ['flamingos', 'clockstation', 'seatrains', 'saltmill'],
    paint: '镜海银蓝',
    colors: [0x28678c, 0x76c5e0],
  },
  {
    name: '沙海东港',
    ids: ['dunearch', 'oasis', 'sandskiff', 'cliffport'],
    paint: '琥珀流沙',
    colors: [0xb86a28, 0xf2ba52],
  },
  {
    name: '绯崖月泉',
    ids: ['flowerterraces', 'secretcove', 'sakurainn', 'hotsprings'],
    paint: '赤陶青釉',
    colors: [0xb95634, 0x39b9af],
  },
  {
    name: '风原星城',
    ids: ['airshipdock', 'sailtowers', 'astralcity', 'clouddragon'],
    paint: '翡翠流金',
    colors: [0x1d6c68, 0xf0c252],
  },
]

export const ch2MailMissions: AirMailMission[] = [
  {
    id: 'ch2_mirror_train',
    title: '海列车时刻电报',
    from: '钟楼水站站长',
    to: '海上蒸汽列车长',
    regionName: '镜海盐原',
    target: new T.Vector3(0, 12, 120),
    dropRadius: 155,
    brief: '一封紧急加急的镜海潮汐电报，追上正在盐湖红桥上飞驰的海上蒸汽列车，顺风空投到车顶吧！',
    reply: '刚拉响汽笛就看见你的降落伞稳稳落在观景车厢顶！全车旅客都探出车窗朝你挥帽致意，欢迎随时来镜海与我们并肩竞飞。',
    replySign: '—— 海上蒸汽列车 · 列车长',
    color: '#c33d24',
  },
  {
    id: 'ch2_to_oasis',
    title: '镜海盐晶冰壶',
    from: '盐晶风向塔守望员',
    to: '绿洲圆顶商队驿站',
    regionName: '鎏金沙海',
    target: new T.Vector3(150, 20, -1965),
    dropRadius: 155,
    brief: '装满清凉盐晶薄荷茶的铜壶，越过北境风蚀巨拱空投到绿洲圆顶驿站。',
    reply: '午后沙海正热得发烫，天上飘来的薄荷盐茶救了整支沙舟商队！等你下次飞过沙丘时，我们会扬起最高那面金帆向你打招呼。',
    replySign: '—— 鎏金沙海 · 绿洲驿站长',
    color: '#d48b22',
  },
  {
    id: 'ch2_to_cliffport',
    title: '地中海航道海图',
    from: '钟楼水站气象室',
    to: '绯崖海港港口总管',
    regionName: '绯崖海港',
    target: new T.Vector3(portTower.x, portTower.y + 23, portTower.z),
    dropRadius: 145,
    brief: '手绘的东海季风航图与黄铜圆规，飞向东境蓝顶白墙的盐港钟塔空投。',
    reply: '邮包正好落在港口起重机旁的石码头上！今晚海湾里的渔船和水上飞机都按你的新海图排好了航线，红崖酒馆给你留了一杯柠檬苏打。',
    replySign: '—— 绯崖海港 · 港口总管',
    color: '#b8482c',
  },
  {
    id: 'ch2_to_sakura',
    title: '椰枣蜂蜜酥',
    from: '绯崖紫金农舍',
    to: '赤陶古城商队旅馆掌柜',
    regionName: '赤陶月泉',
    target: new T.Vector3(-251, 32, 1780),
    dropRadius: 165,
    brief: '把东港农舍烤好的椰枣蜂蜜酥送往赤陶月泉。沿月牙石桥向西，在古城桥头的条纹棚旁投递。',
    reply: '酥饼正好赶上了开市！我把第一篮留给了测水员。他一早就划船去了湖心，回来时总要讨一杯薄荷茶。',
    replySign: '—— 赤陶古城 · 商队旅馆掌柜',
    color: '#b95634',
  },
  {
    id: 'ch2_to_airship',
    title: '高空气压校表',
    from: '镜海盐原测绘局',
    to: '玄武飞艇系留港船长',
    regionName: '玄武风原',
    target: new T.Vector3(-1760, 136, -65),
    dropRadius: 160,
    brief: '精密校准过的黄铜气压仪，向西爬升至百米玄武岩台地，投向双塔系留港上的银金气象飞艇。',
    reply: '西风强劲，你的邮包却像长了眼睛一样落在栈桥正中！有了新气压仪，明天我们的巨型气象飞艇就能升入星轨云海观测云龙了。',
    replySign: '—— 玄武系留港 · 气象船长',
    color: '#346888',
  },
  {
    id: 'ch2_to_astral',
    title: '钟楼同步发条钥',
    from: '镜海钟楼水站',
    to: '星象钟楼浮城司辰官',
    regionName: '星轨云海',
    target: new T.Vector3(-320, 258, -310),
    dropRadius: 165,
    isSkyTarget: true,
    brief: '一把刻着星轨纹样的黄铜发条钥匙，借热气流爬升至 240 米以上西北云海，空投到巨型齿轮环绕的星象浮城。',
    reply: '钥匙落进钟楼广场的那一刻，三座黄铜巨轮同时发出了清脆的共鸣！云龙也在钟声里盘旋了一整圈，祝你航程常伴顺风与星光。',
    replySign: '—— 星象钟楼浮城 · 司辰官',
    color: '#6b53a6',
  },
]

export const ch2Stamps: StampDef[] = [
  {
    id: 'ch2_train_escort',
    name: '追风列车',
    motto: 'SEA EXPRESS',
    hint: '在镜海盐原低空与驰骋的海上蒸汽列车并行伴飞满 3 秒。',
    color: '#c33d24',
    glyph: 'M4 16h16M5 13h14l-1-6H6l-1 6zm2 3-1 3m12-3 1 3M8 10h2m4 0h2',
  },
  {
    id: 'ch2_dune_arch',
    name: '沙拱穿风',
    motto: 'DUNE ARCH',
    hint: '低空飞穿北境鎏金沙海的天然砂岩「沙海风蚀巨拱」。',
    color: '#c9782e',
    glyph: 'M2 19h20M4 19V11a8 8 0 0 1 16 0v8M8 19v-5a4 4 0 0 1 8 0v5',
  },
  {
    id: 'ch2_secret_cove',
    name: '红岩海洞',
    motto: 'CRIMSON COVE',
    hint: '低空穿行东境绯崖海港南侧的「红岩秘密海湾」天然海拱门。',
    color: '#b63a32',
    glyph: 'M2 18c3-1 5-1 8 0s5 1 8 0 3-1 4 0M5 16V10a7 7 0 0 1 14 0v6',
  },
  {
    id: 'ch2_mirror_skim',
    name: '天镜掠影',
    motto: 'SALT MIRROR',
    hint: '贴近镜海盐原水面低空掠飞激起水花，连续保持 3 秒。',
    color: '#2c7ea1',
    glyph: 'M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 5l6 5H6z',
  },
  {
    id: 'ch2_astral_city',
    name: '星轨云城',
    motto: 'ASTRAL CITADEL',
    hint: '爬升至 225 米以上的星轨云海空域，造访星象钟楼浮城与鎏金云龙。',
    color: '#5b4b94',
    glyph: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 4v4l3 2',
  },
  {
    id: 'ch2_gold_shot',
    name: '镜海金帧',
    motto: 'AMBER FRAME',
    hint: '在第二章拍下首张 ★★★ 完美定格图鉴照片。',
    color: '#c98a18',
    glyph: 'M4 8h3l2-3h6l2 3h3v11H4V8zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  },
  {
    id: 'ch2_moon_bridge',
    name: '月下穿虹',
    motto: 'MOON ARCH',
    hint: '额外邮票 · 从赤陶月泉的月牙石桥中央大拱下穿过，建议高度 8～15 米，昼夜均可。',
    color: '#b95634',
    glyph: 'M2 18h20M2 15V9q10-9 20 0v6h-4a6 6 0 0 0-12 0z',
  },
]

export const ch3Routes: RouteDef[] = [
  {
    name: '南洋侨港',
    ids: ['clan_kongsi', 'nanyang_arcade', 'clan_jetty', 'pinisi_ship'],
    paint: '南洋翡翠',
    colors: [0x1c6e68, 0xeeb846],
  },
  {
    name: '碧海渔歌',
    ids: ['karst_arch', 'kelong_rig', 'kampong_lagoon', 'red_junk'],
    paint: '海峡瓷蓝',
    colors: [0x1f5c88, 0xf2e6cc],
  },
  {
    name: '古庙梯田',
    ids: ['kek_lok_pagoda', 'split_gate', 'rice_terraces', 'horn_village'],
    paint: '娘惹绯釉',
    colors: [0xb83428, 0xf2c652],
  },
  {
    name: '火山季风',
    ids: ['tricolor_lakes', 'volcano_bay', 'monsoon_balloons', 'giant_kites'],
    paint: '赤道琥珀',
    colors: [0x2a2e38, 0xe8a238],
  },
]

export const ch3MailMissions: AirMailMission[] = [
  {
    id: 'ch3_pinisi_mail',
    title: '海峡商船提货单',
    from: '南洋侨港货栈掌柜',
    to: '皮尼西香料商船船长',
    regionName: '南洋海峡',
    target: new T.Vector3(46, 12, 24),
    dropRadius: 155,
    brief: '一封加盖火漆的丁香与肉豆蔻提货单，追上在群岛主航道上扬帆巡航的皮尼西双桅商船「南风号」，顺风空投到甲板上！',
    reply: '七面大帆刚吃满南风，你的降落伞就稳稳落在了主桅旁！水手们齐声朝你挥帽致意，今晚进港请你喝一碗冰镇娘惹煎蕊。',
    replySign: '—— 皮尼西商船「南风号」 · 船长',
    color: '#1e6e68',
  },
  {
    id: 'ch3_to_jetty',
    title: '姓氏桥家书与茶饼',
    from: '骑楼老街侨批馆',
    to: '姓氏桥水上木屋桥长',
    regionName: '姓氏桥水上村',
    target: new T.Vector3(88, 6, 255),
    dropRadius: 145,
    brief: '一包来自闽南老家的乌龙茶饼与侨批家书，飞抵侨港东南浅滩的姓氏桥水上木屋尽头空投。',
    reply: '邮包落在了大伯公神龛前的木栈道上！傍晚涨潮时整条桥的街坊都闻到了茶香，红灯笼已经替你提前点亮啦。',
    replySign: '—— 姓氏桥水上聚落 · 桥长',
    color: '#c43a28',
  },
  {
    id: 'ch3_to_kelong',
    title: '外海奎笼气象报',
    from: '海峡八角灯塔守望员',
    to: '外海奎笼渔排老渔夫',
    regionName: '外海奎笼渔场',
    target: new T.Vector3(340, 12, -1940),
    dropRadius: 155,
    brief: '最新的季风潮汐气象图与备用灯芯，越过北境翡翠喀斯特海拱，空投到东北外海孤立的奎笼木架捕鱼台。',
    reply: '正拉起清晨第一网银鱼，天上飘来的气象报来得太及时了！晚上飞过北境海域时，认准我们那三盏最亮的诱鱼暖灯。',
    replySign: '—— 北境奎笼渔排 · 老渔夫',
    color: '#257c74',
  },
  {
    id: 'ch3_to_pagoda',
    title: '万佛塔香火木雕',
    from: '燕尾脊宗祠会馆执事',
    to: '山巅万佛宝塔住持',
    regionName: '圣庙佛塔岛',
    target: new T.Vector3(-1760, 74, -75),
    dropRadius: 160,
    brief: '一尊细雕檀香莲花木雕，向西穿行善恶门后爬升至圣山山脊，空投给俯瞰海峡的七层万佛宝塔广场。',
    reply: '檀香木雕已安放进大殿供桌！钟磬声随海风回荡在山谷间，愿顺风与平安常伴你的每一次起落。',
    replySign: '—— 山巅万佛宝塔 · 住持',
    color: '#d49a2a',
  },
  {
    id: 'ch3_to_horn',
    title: '梯田新米竹筒礼',
    from: '三桅红头福船大副',
    to: '甘榜村长',
    regionName: '梯田甘榜岛',
    target: new T.Vector3(1760, 56, 195),
    dropRadius: 160,
    brief: '一捆精纺彩染峇迪布匹，向东越过层层镜面水田梯田，空投到山脊上的马来长脊木屋村晒谷场。',
    reply: '彩布随风落在了长脊会堂前的晒谷场！村里的乐手敲响了木鼓与竹筒琴，欢迎你下次低飞掠过梯田听我们迎客。',
    replySign: '—— 梯田甘榜 · 村长',
    color: '#9e3824',
  },
  {
    id: 'ch3_to_balloons',
    title: '季风云海风向标',
    from: '三色火山观象台',
    to: '云海热气球领航员',
    regionName: '季风云海',
    target: new T.Vector3(-210, 246, 340),
    dropRadius: 170,
    isSkyTarget: true,
    brief: '一枚精致的黄铜高空风速标，借南境火山地热或海峡上升气流爬升至 230 米以上，投向西南云端领航热气球。',
    reply: '吊篮里一把接住了你的黄铜风标！整个编队同时喷出橘色火焰向你致敬，赤道云海之上的晨风真是绝景。',
    replySign: '—— 季风云海热气球编队 · 领航员',
    color: '#c85a26',
  },
]

export const ch3Stamps: StampDef[] = [
  {
    id: 'ch3_ship_escort',
    name: '海帆伴飞',
    motto: 'PINISI ESCORT',
    hint: '低空与巡航在群岛海峡中的皮尼西香料商船「南风号」并行伴飞满 3 秒。',
    color: '#1e6e68',
    glyph: 'M3 17h18l-2 3H5l-2-3zm4 0V7l5 4V5l6 12',
  },
  {
    id: 'ch3_karst_arch',
    name: '穿拱听涛',
    motto: 'KARST ARCH',
    hint: '低空飞穿北境翡翠喀斯特群岛的天然石灰岩「破碎海滩海拱」。',
    color: '#2c7e74',
    glyph: 'M2 19h20M4 19V11a8 8 0 0 1 16 0v8M8 19v-5a4 4 0 0 1 8 0v5',
  },
  {
    id: 'ch3_split_gate',
    name: '善恶穿门',
    motto: 'SPLIT GATE',
    hint: '正中低空飞穿西境圣庙佛塔岛岬角的巴厘巨型「善恶门」。',
    color: '#8f4632',
    glyph: 'M4 20h5V6l-3 2v12zm11 0h5V8l-3-2v14zM9 12h6',
  },
  {
    id: 'ch3_lagoon_skim',
    name: '碧波掠翼',
    motto: 'CORAL SKIM',
    hint: '贴近南洋群岛翡翠浅海海面低空掠飞激起水花，连续保持 3 秒。',
    color: '#1f7aa1',
    glyph: 'M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 5l6 5H6z',
  },
  {
    id: 'ch3_monsoon_sky',
    name: '季风凌云',
    motto: 'MONSOON SKY',
    hint: '爬升至 225 米以上的季风云海空域，造访云海热气球编队与巨型传统风筝阵。',
    color: '#c85a26',
    glyph: 'M12 3a6 6 0 0 0-6 6c0 4 6 8 6 8s6-4 6-8a6 6 0 0 0-6-6zm-2 17h4',
  },
  {
    id: 'ch3_gold_shot',
    name: '南洋金帧',
    motto: 'NANYANG FRAME',
    hint: '在第三章拍下首张 ★★★ 完美定格图鉴照片。',
    color: '#c98a18',
    glyph: 'M4 8h3l2-3h6l2 3h3v11H4V8zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  },
]

const crossed = (a: number, b: number, plane: number) =>
  (a < plane && b >= plane) || (a > plane && b <= plane)

export class Ch3StampTracker {
  private prev?: { x: number; y: number; z: number }
  private skimTime = 0
  private shipTime = 0

  reset() {
    this.prev = undefined
    this.skimTime = 0
    this.shipTime = 0
  }

  step(dt: number, pos: T.Vector3, groundH: number, shipPos?: T.Vector3): string[] {
    const unlocked: string[] = []
    const p = this.prev
    if (p) {
      // 1. Fly through North Broken Beach Karst Sea Arch (z = -1390, x in [-332, -248], y < 44)
      if (crossed(p.z, pos.z, -1390) && Math.abs(pos.x + 290) < 42 && pos.y < 44) {
        unlocked.push('ch3_karst_arch')
      }
      // 2. Fly through West Giant Candi Bentar Split Gate (x = -1440, z in [-4, 44], y < 82)
      if (crossed(p.x, pos.x, -1440) && Math.abs(pos.z - 20) < 24 && pos.y > 22 && pos.y < 82) {
        unlocked.push('ch3_split_gate')
      }
    }
    // 3. Tropical lagoon / sea surface skimming >= 3s
    if (groundH < -0.2 && pos.y < 17.5) {
      this.skimTime += dt
      if (this.skimTime >= 3.0) unlocked.push('ch3_lagoon_skim')
    } else {
      this.skimTime = Math.max(0, this.skimTime - dt * 2)
    }
    // 4. Escort the sailing Pinisi Schooner within 82m for 3s
    if (shipPos && pos.distanceTo(shipPos) < 82 && pos.y < 52) {
      this.shipTime += dt
      if (this.shipTime >= 3.0) unlocked.push('ch3_ship_escort')
    } else {
      this.shipTime = Math.max(0, this.shipTime - dt * 1.5)
    }
    // 5. Ascend into Monsoon Cloud Sea (>= 225m)
    if (pos.y >= 225) unlocked.push('ch3_monsoon_sky')

    this.prev = { x: pos.x, y: pos.y, z: pos.z }
    return unlocked
  }
}

export class Ch2StampTracker {
  private prev?: { x: number; y: number; z: number }
  private skimTime = 0
  private trainTime = 0

  reset() {
    this.prev = undefined
    this.skimTime = 0
    this.trainTime = 0
  }

  step(dt: number, pos: T.Vector3, groundH: number, trainPos?: T.Vector3): string[] {
    const unlocked: string[] = []
    const p = this.prev
    if (p) {
      if (crossed(p.z, pos.z, moonSpan.z)) {
        const u = (moonSpan.z - p.z) / (pos.z - p.z)
        if (underMoonArch(p.x + (pos.x - p.x) * u, p.y + (pos.y - p.y) * u)) unlocked.push('ch2_moon_bridge')
      }
      if (crossed(p.z, pos.z, duneGate.z)) {
        const u = (duneGate.z - p.z) / (pos.z - p.z)
        if (insideDuneGate(p.x + (pos.x - p.x) * u, p.y + (pos.y - p.y) * u)) unlocked.push('ch2_dune_arch')
      }
      // 2. Fly through Crimson Secret Cove Sea Arch (x around 1385, z = 203, y < 44)
      if (crossed(p.z, pos.z, 203) && Math.abs(pos.x - 1385) < 28 && pos.y < 44) {
        unlocked.push('ch2_secret_cove')
      }
    }
    // 3. Mirror Salt Flats water skimming >= 3s
    if (groundH < -0.2 && pos.y < 17.5) {
      this.skimTime += dt
      if (this.skimTime >= 3.0) unlocked.push('ch2_mirror_skim')
    } else {
      this.skimTime = Math.max(0, this.skimTime - dt * 2)
    }
    // 4. Fly alongside the moving Steam Sea Train within 72m for 3s
    if (trainPos && pos.distanceTo(trainPos) < 75 && pos.y < 48) {
      this.trainTime += dt
      if (this.trainTime >= 3.0) unlocked.push('ch2_train_escort')
    } else {
      this.trainTime = Math.max(0, this.trainTime - dt * 1.5)
    }
    // 5. Reach Astral Cloud Sea (>= 225m)
    if (pos.y >= 225) unlocked.push('ch2_astral_city')

    this.prev = { x: pos.x, y: pos.y, z: pos.z }
    return unlocked
  }
}

const ch1AtlasSvg = `<svg viewBox="-${extent} -${extent} ${2 * extent} ${2 * extent}" aria-hidden="true">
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
</svg>`

const ch2AtlasSvg = `<svg viewBox="-${ch2Extent} -${ch2Extent} ${2 * ch2Extent} ${2 * ch2Extent}" aria-hidden="true">
  <circle r="${ch2Radius}" fill="#dfd2b0" stroke="#957645" stroke-width="8" stroke-dasharray="18 14"/>
  <path fill="#7ecce2" stroke="#f4ebd2" stroke-width="40" d="M-592 -168Q-450 -695 60 -630T612 -120Q704 320 297 552T-590 232Z"/>
  <circle cx="0" cy="0" r="78" fill="#f5efe0"/>
  <ellipse cx="205" cy="150" rx="118" ry="60" fill="#efe2be"/>
  <path fill="#e8ba6a" d="M-920 -820 Q-260 -1980 0 -2260 Q380 -1980 920 -820 Z"/>
  <ellipse cx="${sandCircuit.x}" cy="${sandCircuit.z}" rx="${sandCircuit.rx}" ry="${sandCircuit.rz}" fill="none" stroke="#b87940" stroke-dasharray="26 14" stroke-width="16"/>
  <path d="M-88 -1400q88 -94 176 0M0 -980V-1540L98 -1690L150 -1930H305" fill="none" stroke="#fff0c6" stroke-width="18"/>
  <ellipse cx="60" cy="-1940" rx="124" ry="108" fill="#7caa60"/>
  <ellipse cx="60" cy="-1940" rx="78" ry="70" fill="#398fa4"/>
  <path d="M115 -1995h70v60h-70zM205 -2010h99v35h-99zM205 -1950h99v35h-99z" fill="#b36239"/>
  <circle cx="0" cy="1780" r="545" fill="#dfab72" stroke="#af623d" stroke-width="38"/>
  <circle cx="0" cy="1780" r="256" fill="#389f9f"/>
  <path fill="#ad5031" d="M-363 1688h77v34h71v115h-95v30h-53Z"/>
  <path stroke="#fbe2b0" stroke-width="18" d="M-222 1780H0"/>
  <circle cy="1780" r="36" fill="#f9ddb0"/>
  <path d="M231 1774l110-36m-100 67 108-31" stroke="#fff2cf" stroke-width="23"/>
  <path fill="#6d7885" d="M-2260 -520 L-860 -520 L-860 520 L-2260 520 Z"/>
  <path fill="#c9744d" d="M800 -540L1440 -540L1600 320L1360 560L850 480Z"/>
  <path fill="#509fbd" d="M1440 -1980 A2450 2450 0 0 1 1440 1980 Q1260 660 1460 250L1430 130L1410 276L1350 269L1340 133L978 137L978 -65L1270 -65L1450 -140Q1310 -780 1440 -1980Z"/>
  <path stroke="#fbecd2" stroke-width="20" fill="none" d="M1210 -90H1330L1390 -26 M1190 176L1320 89 M980 -65H1250"/>
  <rect x="-832" y="-32" width="260" height="144" fill="#83cdbf" stroke="#fbecd2" stroke-width="18"/>
  <g stroke="#a84029" stroke-width="12" fill="none">
    <path d="${linePath(false)}"/><path d="${linePath(true)}"/>
  </g>
  <path d="${linePath(false)}" stroke="#ffebbc" stroke-width="5" stroke-dasharray="22 18" fill="none"/>
  <g font-size="90" font-weight="bold" text-anchor="middle" fill="#213e42">
    <text x="-706" y="218">西岸盐场</text><text x="195" y="320">钟楼水站</text>
  </g>
  <g font-size="148" font-weight="bold" text-anchor="middle" fill="#213e42">
    <text y="-2120">鎏金沙海</text><text y="2200">赤陶月泉</text>
    <text x="-1660" y="-620">玄武风原</text><text x="1660" y="-620">绯崖海港</text>
  </g>
</svg>`

const ch3AtlasSvg = `<svg viewBox="-${ch3Extent} -${ch3Extent} ${2 * ch3Extent} ${2 * ch3Extent}" aria-hidden="true">
  <circle r="${ch3Radius}" fill="#2b7e96" stroke="#957645" stroke-width="8" stroke-dasharray="18 14"/>
  <!-- Shallow turquoise coral shelves around the five island clusters -->
  <ellipse cx="-140" cy="40" rx="440" ry="370" fill="#52b8b0" opacity="0.55"/>
  <ellipse cx="0" cy="-1630" rx="540" ry="430" fill="#4ec2b6" opacity="0.62"/>
  <ellipse cx="0" cy="1740" rx="560" ry="490" fill="#4cb4b0" opacity="0.5"/>
  <ellipse cx="1680" cy="0" rx="490" ry="470" fill="#52b8b0" opacity="0.5"/>
  <ellipse cx="-1680" cy="0" rx="510" ry="460" fill="#52b8b0" opacity="0.5"/>
  <!-- Maritime shipping lanes (Pinisi, Red-Head Junk & Strait Ferry) -->
  <g stroke="#ffe8b0" stroke-width="10" stroke-dasharray="28 22" fill="none" opacity="0.88">
    <path d="M46 24 Q380 -180 145 -920 T-65 -1275 Q-860 -860 -1195 -165 Q-720 640 335 455 Z"/>
    <path d="M52 -56 Q640 -75 1185 -25 Q660 85 52 -56"/>
    <path d="M-125 245 Q-75 780 135 1235 Q240 760 -125 245"/>
  </g>
  <!-- Center: Nanyang Port Main Island + Lighthouse Headland + Clan Jetties -->
  <path fill="#4a8c4e" d="M-655 -120 Q-460 -695 -126 -477 L-36 -190 L-32 185 L-180 211 Q-384 675 -580 247 Z"/>
  <circle cx="225" cy="-185" r="56" fill="#6b9654"/>
  <path stroke="#d9a86c" stroke-width="24" d="M-32 138 L92 256 M-64 168 L28 272"/>
  <!-- North: Emerald Karst Archipelago + Star Lagoon -->
  <g fill="#4c8c54" stroke="#7d8789" stroke-width="16">
    <ellipse cx="-337" cy="-1815" rx="214" ry="188"/><ellipse cx="459" cy="-1607" rx="142" ry="222"/>
    <circle cx="-155" cy="-1640" r="58"/><circle cx="25" cy="-1815" r="62"/><circle cx="175" cy="-1745" r="58"/>
    <circle cx="235" cy="-1615" r="54"/><circle cx="-135" cy="-1495" r="56"/><circle cx="-368" cy="-1390" r="54"/>
    <circle cx="-212" cy="-1390" r="54"/><circle cx="-455" cy="-1580" r="64"/><circle cx="445" cy="-1740" r="62"/>
  </g>
  <!-- South: Tricolor Volcano Island + Kelimutu 3 Lakes -->
  <path fill="#7a8c4a" transform="translate(0 -261) scale(1.33 1.15)" d="M-470 1620 Q-260 1290 120 1310 Q480 1440 440 1840 Q260 2210 -120 2180 Q-490 2060 -470 1620 Z"/>
  <circle cx="-245" cy="1525" r="105" fill="#7c7068"/>
  <circle cx="-105" cy="1785" r="64" fill="#2cc2d4"/><circle cx="98" cy="1775" r="60" fill="#2db884"/><circle cx="0" cy="1935" r="58" fill="#c44a2e"/>
  <!-- East: Terraced Highlands & Malay Island -->
  <path fill="#478b4b" transform="translate(-336 0) scale(1.2 1.54)" d="M1260 -160 Q1480 -440 1940 -360 Q2150 -80 2060 320 Q1760 470 1440 340 Q1240 140 1260 -160 Z"/>
  <ellipse cx="1630" cy="-15" rx="190" ry="170" fill="#6ab568" stroke="#85d2be" stroke-width="14" stroke-dasharray="20 14"/>
  <!-- West: Sacred Temple & Pagoda Island + Tanah Lot Rock -->
  <path fill="#3f8248" transform="translate(210 0) scale(1.15 1.58)" d="M-2140 -140 Q-1920 -440 -1460 -360 Q-1260 -120 -1320 280 Q-1580 460 -1960 320 Q-2180 120 -2140 -140 Z"/>
  <circle cx="-1225" cy="225" r="52" fill="#6d6662"/>
  <g font-size="136" font-weight="bold" text-anchor="middle" fill="#fff6e0" stroke="#18363c" stroke-width="6" paint-order="stroke">
    <text x="-110" y="-260">南洋侨港</text>
    <text y="-2090">翡翠喀斯特</text>
    <text y="2320">三色火山岛</text>
    <text x="1680" y="-490">梯田甘榜岛</text>
    <text x="-1680" y="-490">圣庙佛塔岛</text>
  </g>
</svg>`

export const chapters: Record<ChapterId, ChapterSpec> = {
  ch1: {
    id: 'ch1',
    badge: '第一章',
    title: '晨曦山谷',
    subtitle: 'DAWN VALLEY',
    skyName: '云上仙境',
    radius,
    extent,
    departures,
    scenicWaypoints: [
      [-24, 62, -90],
      [125, 86, 105],
      [-118, 152, -25],
      [0, 128, 420],
      [-245, 252, 235],
      [255, 268, -245],
      [-40, 92, -590],
      [-70, 74, -285],
    ],
    ground,
    surfaceHeight,
    clearance,
    district,
    region,
    routes: routes as RouteDef[],
    mails: airMailMissions,
    stamps: flightStamps,
    goldStampId: 'gold_shot',
    buildWorld: valley,
    atlasSvg: ch1AtlasSvg,
  },
  ch2: {
    id: 'ch2',
    badge: '第二章',
    title: '琥珀镜海',
    subtitle: 'AMBER HORIZON',
    skyName: '星轨云海',
    radius: ch2Radius,
    extent: ch2Extent,
    departures: ch2Departures,
    scenicWaypoints: [
      [0, 56, 225],
      [0, 76, 0],
      [-755, 84, -110],
      [junction, 72, islandZ],
      [1160, 88, -60],
      [1370, 76, 42],
      [0, 125, duneGate.z],
      [150, 96, -1965],
      [0, 128, 1780],
      [-1760, 172, -65],
      [-320, 264, -310],
      [340, 266, 280],
    ],
    ground: ch2Ground,
    surfaceHeight: ch2SurfaceHeight,
    clearance: ch2Clearance,
    district: ch2District,
    region: ch2Region,
    routes: ch2Routes,
    mails: ch2MailMissions,
    stamps: ch2Stamps,
    goldStampId: 'ch2_gold_shot',
    buildWorld: createChapter2World,
    atlasSvg: ch2AtlasSvg,
  },
  ch3: {
    id: 'ch3',
    badge: '第三章',
    title: '南洋群岛',
    subtitle: 'NANYANG ARCHIPELAGO',
    skyName: '季风云海',
    radius: ch3Radius,
    extent: ch3Extent,
    departures: ch3Departures,
    scenicWaypoints: [
      [95, 62, 220],
      [-95, 68, 25],
      [215, 76, -165],
      [-290, 54, -1390],
      [145, 72, -1560],
      [340, 62, -1920],
      [-1440, 64, 20],
      [-1720, 118, -75],
      [1620, 84, -15],
      [1760, 92, 195],
      [0, 132, 1780],
      [-210, 254, 340],
      [270, 258, -240],
    ],
    ground: ch3Ground,
    surfaceHeight: ch3SurfaceHeight,
    clearance: ch3Clearance,
    district: ch3District,
    region: ch3Region,
    routes: ch3Routes,
    mails: ch3MailMissions,
    stamps: ch3Stamps,
    goldStampId: 'ch3_gold_shot',
    buildWorld: createChapter3World,
    atlasSvg: ch3AtlasSvg,
  },
}

export const chapterList: ChapterSpec[] = [chapters.ch1, chapters.ch2, chapters.ch3]
export const biplaneRoutes: RouteDef[] = [...chapters.ch1.routes]
export const allRoutes: RouteDef[] = [...chapters.ch1.routes, ...chapters.ch2.routes, ...chapters.ch3.routes]
export const allMailMissions: AirMailMission[] = [...chapters.ch1.mails, ...chapters.ch2.mails, ...chapters.ch3.mails]
export const allStamps: StampDef[] = [...chapters.ch1.stamps, ...chapters.ch2.stamps, ...chapters.ch3.stamps]
export const allSubjectIds: string[] = allRoutes.flatMap((r) => r.ids)

export const ch1SubjectIds: string[] = chapters.ch1.routes.flatMap((r) => r.ids)
export const ch1StampIds: string[] = chapters.ch1.stamps.map((s) => s.id)
export const ch1MailIds: string[] = chapters.ch1.mails.map((m) => m.id)
export const ch2SubjectIds: string[] = chapters.ch2.routes.flatMap((r) => r.ids)
export const ch2StampIds: string[] = chapters.ch2.stamps.map((s) => s.id)
// The new bridge stamp is collectible without revoking previous completions.
const requiredCh2Stamps = ch2StampIds.filter(id => id !== 'ch2_moon_bridge')
export const ch2MailIds: string[] = chapters.ch2.mails.map((m) => m.id)
export const ch3SubjectIds: string[] = chapters.ch3.routes.flatMap((r) => r.ids)
export const ch3StampIds: string[] = chapters.ch3.stamps.map((s) => s.id)
export const ch3MailIds: string[] = chapters.ch3.mails.map((m) => m.id)

export type Chapter1Progress = {
  unlocked: boolean
  photos: number
  photosTotal: number
  stamps: number
  stampsTotal: number
  deliveries: number
  deliveriesTotal: number
}

// Completing ALL of Chapter 1 (24 photos + 6 flight stamps + 6 airmail deliveries) unlocks the monoplane.
export function chapter1Progress(
  photos: ReadonlyMap<string, unknown>,
  stamps: ReadonlyMap<string, unknown>,
  deliveries: ReadonlyMap<string, unknown>,
): Chapter1Progress {
  let p = 0
  for (const id of ch1SubjectIds) if (photos.has(id)) p++
  let s = 0
  for (const id of ch1StampIds) if (stamps.has(id)) s++
  let d = 0
  for (const id of ch1MailIds) if (deliveries.has(id)) d++
  return {
    unlocked: p >= ch1SubjectIds.length && s >= ch1StampIds.length && d >= ch1MailIds.length,
    photos: p,
    photosTotal: ch1SubjectIds.length,
    stamps: s,
    stampsTotal: ch1StampIds.length,
    deliveries: d,
    deliveriesTotal: ch1MailIds.length,
  }
}

export type MonoplaneLivery = {
  id: string
  name: string
  colors: [number, number]
  unlockHint: string
  kind: 'default' | 'route' | 'ch2_stamps' | 'ch2_mails'
  routeName?: string
}

export const monoplaneLiveries: readonly MonoplaneLivery[] = [
  {
    id: 'amber_default',
    name: '琥珀原色',
    colors: [0xd96b27, 0xe8ddc6],
    unlockHint: '随单翼机自带',
    kind: 'default',
  },
  ...ch2Routes.map((r, i) => ({
    id: `ch2_route_${i}`,
    name: r.paint,
    colors: r.colors,
    unlockHint: `集齐第二章「${r.name}」4 处图鉴解锁`,
    kind: 'route' as const,
    routeName: r.name,
  })),
  {
    id: 'ch2_stamps',
    name: '红崖竞速',
    colors: [0xc42822, 0xf6cf68],
    unlockHint: '集齐第二章 6 枚常规飞行邮票解锁',
    kind: 'ch2_stamps',
  },
  {
    id: 'ch2_mails',
    name: '云端黑金',
    colors: [0x232a34, 0xf0be4a],
    unlockHint: '完成第二章全部 6 封空投来信解锁',
    kind: 'ch2_mails',
  },
]

export function isMonoplaneLiveryUnlocked(
  livery: MonoplaneLivery,
  photos: ReadonlyMap<string, unknown>,
  stamps: ReadonlyMap<string, unknown>,
  deliveries: ReadonlyMap<string, unknown>,
): boolean {
  if (livery.kind === 'default') return true
  if (livery.kind === 'route') {
    const route = ch2Routes.find((r) => r.name === livery.routeName)
    return !!route && route.ids.every((id) => photos.has(id))
  }
  if (livery.kind === 'ch2_stamps') return requiredCh2Stamps.every((id) => stamps.has(id))
  if (livery.kind === 'ch2_mails') return ch2MailIds.every((id) => deliveries.has(id))
  return false
}

// Completing ALL of Chapter 2 (16 photos + 6 flight stamps + 6 airmail deliveries) unlocks the seaplane for Chapter 3.
export function chapter2Progress(
  photos: ReadonlyMap<string, unknown>,
  stamps: ReadonlyMap<string, unknown>,
  deliveries: ReadonlyMap<string, unknown>,
): Chapter1Progress {
  let p = 0
  for (const id of ch2SubjectIds) if (photos.has(id)) p++
  let s = 0
  for (const id of requiredCh2Stamps) if (stamps.has(id)) s++
  let d = 0
  for (const id of ch2MailIds) if (deliveries.has(id)) d++
  return {
    unlocked: p >= ch2SubjectIds.length && s >= requiredCh2Stamps.length && d >= ch2MailIds.length,
    photos: p,
    photosTotal: ch2SubjectIds.length,
    stamps: s,
    stampsTotal: requiredCh2Stamps.length,
    deliveries: d,
    deliveriesTotal: ch2MailIds.length,
  }
}

export type SeaplaneLivery = {
  id: string
  name: string
  colors: [number, number]
  unlockHint: string
  kind: 'default' | 'route' | 'ch3_stamps' | 'ch3_mails'
  routeName?: string
}

export const seaplaneLiveries: readonly SeaplaneLivery[] = [
  {
    id: 'ivory_crimson',
    name: '象牙绯红',
    colors: [0xc63226, 0xf3ecd8],
    unlockHint: '随水上飞机自带',
    kind: 'default',
  },
  ...ch3Routes.map((r, i) => ({
    id: `ch3_route_${i}`,
    name: r.paint,
    colors: r.colors,
    unlockHint: `集齐第三章「${r.name}」4 处图鉴解锁`,
    kind: 'route' as const,
    routeName: r.name,
  })),
  {
    id: 'ch3_stamps',
    name: '季风碧翠',
    colors: [0x1d8a84, 0xf6ebd2],
    unlockHint: '集齐第三章全部 6 枚飞行邮票解锁',
    kind: 'ch3_stamps',
  },
  {
    id: 'ch3_mails',
    name: '南洋鎏金',
    colors: [0x1f3548, 0xe8b44c],
    unlockHint: '完成第三章全部 6 封空投来信解锁',
    kind: 'ch3_mails',
  },
]

export function isSeaplaneLiveryUnlocked(
  livery: SeaplaneLivery,
  photos: ReadonlyMap<string, unknown>,
  stamps: ReadonlyMap<string, unknown>,
  deliveries: ReadonlyMap<string, unknown>,
): boolean {
  if (livery.kind === 'default') return true
  if (livery.kind === 'route') {
    const route = ch3Routes.find((r) => r.name === livery.routeName)
    return !!route && route.ids.every((id) => photos.has(id))
  }
  if (livery.kind === 'ch3_stamps') return ch3StampIds.every((id) => stamps.has(id))
  if (livery.kind === 'ch3_mails') return ch3MailIds.every((id) => deliveries.has(id))
  return false
}
