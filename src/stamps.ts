import type { Vector3 } from 'three'
import { gorge } from './frontier'

export type StampDef = {
  id: string
  name: string
  motto: string
  hint: string
  color: string
  glyph: string
}

export type SmokeStyleId = 'classic' | 'stardust' | 'aurora' | 'sakura' | 'rainbow'

export type SmokeStyleDef = {
  id: SmokeStyleId
  name: string
  needStamps: number
  swatch: string
  shaderIndex: number
}

export const smokeStyles: SmokeStyleDef[] = [
  { id: 'classic', name: '涂装同色', needStamps: 0, swatch: 'linear-gradient(135deg,#e73824,#ffedc4)', shaderIndex: 0 },
  { id: 'stardust', name: '星尘流金', needStamps: 2, swatch: 'linear-gradient(135deg,#f4c258,#fff5cf)', shaderIndex: 1 },
  { id: 'aurora', name: '极光翠雾', needStamps: 4, swatch: 'linear-gradient(135deg,#2be0b5,#648cff)', shaderIndex: 2 },
  { id: 'sakura', name: '绯樱落霞', needStamps: 6, swatch: 'linear-gradient(135deg,#ff8fb1,#ffd0a6)', shaderIndex: 3 },
  { id: 'rainbow', name: '七彩长虹', needStamps: 8, swatch: 'linear-gradient(135deg,#ff6b6b,#ffd166,#4ecdc4,#8470ff)', shaderIndex: 4 },
]

export const flightStamps: StampDef[] = [
  {
    id: 'bridge_arch',
    name: '穿桥老手',
    motto: 'SEVEN ARCHES',
    hint: '低空钻过晨曦山谷「七孔石桥」的任意桥洞。',
    color: '#b6361c',
    glyph: 'M2 18h20M4 18v-5a3 3 0 0 1 6 0v5m4 0v-5a3 3 0 0 1 6 0v5M2 10h20',
  },
  {
    id: 'canyon_under',
    name: '峡谷穿云',
    motto: 'RED GORGE',
    hint: '低飞穿过丹霞峡谷的红幡悬桥或天然赤岩天生桥下方。',
    color: '#c95c2d',
    glyph: 'M2 19 6 6l4 7 4-9 4 8 4-3v10z',
  },
  {
    id: 'sea_arch',
    name: '穿浪拱门',
    motto: 'SEA ARCH',
    hint: '低空飞穿琉璃群岛海上的天然巨石拱门。',
    color: '#1b7c87',
    glyph: 'M2 19c3-1 5-1 8 0s5 1 8 0 3-1 4 0M5 17V10a7 7 0 0 1 14 0v7',
  },
  {
    id: 'water_skim',
    name: '贴水掠波',
    motto: 'WAVE SKIMMER',
    hint: '贴近湖面或海面低空掠飞激起水花，连续保持 3 秒。',
    color: '#246b94',
    glyph: 'M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 5l6 5H6z',
  },
  {
    id: 'thermal_chain',
    name: '御风而上',
    motto: 'THERMAL RIDER',
    hint: '连续借助 2 道不同的上升热气流优雅爬升。',
    color: '#d48b22',
    glyph: 'M12 19V6m0 0-4 4m4-4 4 4M6 15c1.5-2 10.5-2 12 0M7 11c1.5-1.5 8.5-1.5 10 0',
  },
  {
    id: 'sky_realm',
    name: '云上仙境',
    motto: 'CLOUD ISLES',
    hint: '爬升至 225 米以上的云端浮空岛空域，探索风车浮岛与古代石环。',
    color: '#5d4b8c',
    glyph: 'M6 16h12a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1.2A3.5 3.5 0 0 0 6 16zM12 16l-3 5h6z',
  },
  {
    id: 'barrel_ace',
    name: '云端特技',
    motto: 'BARREL ROLL',
    hint: '飞行中按 Q 或 E 完成一次优雅的 360° 横滚桶滚。',
    color: '#c23846',
    glyph: 'M4 12a8 8 0 1 1 2.4 5.7M4 12l-2-3m2 3 3-2',
  },
  {
    id: 'rare_moment',
    name: '天象捕手',
    motto: 'SKY WONDER',
    hint: '在取景模式拍下限定天象：雨后彩虹、夜空流星、四重塔天灯或霜冠极光。',
    color: '#2e7b63',
    glyph: 'M12 3l2.2 5.2L20 9l-4.2 3.8 1.2 5.7L12 15.6 7 18.5l1.2-5.7L4 9l5.8-.8z',
  },
  {
    id: 'sky_portal',
    name: '石环穿越',
    motto: 'SKY PORTAL',
    hint: '在高空 250 米以上的云上古代石环遗迹中，飞穿悬浮青晶所在的巨型石环门。',
    color: '#2f6ea8',
    glyph: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4 3 5-3 5-3-5 3-5z',
  },
  {
    id: 'gold_shot',
    name: '完美定格',
    motto: 'GOLD FRAME',
    hint: '调整居中构图与合适焦距，拍下第一张 ★★★ 完美定格图鉴照片。',
    color: '#c98a18',
    glyph: 'M4 8h3l2-3h6l2 3h3v11H4V8zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  },
]

const crossed = (a: number, b: number, plane: number) =>
  (a < plane && b >= plane) || (a > plane && b <= plane)

export class StampTracker {
  private prev?: { x: number; y: number; z: number }
  private skimTime = 0
  private lastThermal = -1
  private thermalCooldown = 0
  private wasRolling = false

  reset() {
    this.prev = undefined
    this.skimTime = 0
    this.lastThermal = -1
    this.thermalCooldown = 0
    this.wasRolling = false
  }

  // Evaluate silent flight achievements; returns newly triggered stamp IDs this frame.
  step(
    dt: number,
    pos: Vector3,
    groundH: number,
    thermalIdx: number,
    isRolling: boolean,
  ): string[] {
    const unlocked: string[] = []
    const p = this.prev

    if (p) {
      // 1. Seven-Arch Stone Bridge underpass (z = -90, x in [-185, 115], y < 20.5)
      if (crossed(p.z, pos.z, -90) && pos.x > -185 && pos.x < 115 && pos.y < 20.5) {
        unlocked.push('bridge_arch')
      }
      // 2. Danxia Canyon suspension bridges (x = 984, 1462) or natural red-rock arch (x = 1235)
      if (
        (crossed(p.x, pos.x, 984) && Math.abs(pos.z - gorge(984)) < 96 && pos.y < 126) ||
        (crossed(p.x, pos.x, 1462) && Math.abs(pos.z - gorge(1462)) < 96 && pos.y < 126) ||
        (crossed(p.x, pos.x, 1235) && Math.abs(pos.z - gorge(1235)) < 68 && pos.y < 110)
      ) {
        unlocked.push('canyon_under')
      }
      // 3. Turquoise Archipelago natural sea arch (x = 28, z = 1145, clear opening ±22m x 38m)
      if (crossed(p.z, pos.z, 1145) && Math.abs(pos.x - 28) < 25 && pos.y < 39) {
        unlocked.push('sea_arch')
      }
    }

    // 4. Low-altitude water skimming for >= 3 consecutive seconds
    if (groundH < -0.2 && pos.y < 17.5) {
      this.skimTime += dt
      if (this.skimTime >= 3.0) unlocked.push('water_skim')
    } else {
      this.skimTime = Math.max(0, this.skimTime - dt * 2)
    }

    // 5. Chained climb through 2 distinct thermals within 30s
    if (thermalIdx >= 0) {
      if (this.lastThermal >= 0 && this.lastThermal !== thermalIdx && this.thermalCooldown > 0) {
        unlocked.push('thermal_chain')
      }
      this.lastThermal = thermalIdx
      this.thermalCooldown = 30
    } else if (this.thermalCooldown > 0) {
      this.thermalCooldown = Math.max(0, this.thermalCooldown - dt)
    }

    // 6. Reach the high-altitude Cloud Floating Islands airspace (>= 225m)
    if (pos.y >= 225) unlocked.push('sky_realm')

    // 7. Fly directly through the Ancient Cloud Stone Ring Portal (center 255, 275, -245, radius 19.5)
    if (Math.hypot(pos.x - 255, pos.y - 275, pos.z + 245) < 18.5) {
      unlocked.push('sky_portal')
    }

    // 8. Complete a 360° acrobatic barrel roll
    if (this.wasRolling && !isRolling) unlocked.push('barrel_ace')
    this.wasRolling = isRolling

    this.prev = { x: pos.x, y: pos.y, z: pos.z }
    return unlocked
  }
}
