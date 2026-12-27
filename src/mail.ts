import { campSite } from './lakeside'
import * as T from 'three'
import { gorge } from './frontier'
import { box, group, rod } from './shapes'

export type AirMailMission = {
  id: string
  title: string
  from: string
  to: string
  regionName: string
  target: T.Vector3
  dropRadius: number
  isSkyTarget?: boolean
  brief: string
  reply: string
  replySign: string
  color: string
}

export const airMailMissions: AirMailMission[] = [
  {
    id: 'mill_to_light',
    title: '磨坊燕麦饼',
    from: '风车牧场磨坊主',
    to: '白帆灯塔守塔人',
    regionName: '晨曦山谷',
    target: new T.Vector3(-70, 26, -285),
    dropRadius: 135,
    brief: '刚出炉的蜂蜜燕麦饼还带着麦香，飞过七孔石桥后投向北岸湖心灯塔吧。',
    reply: '刚爬上灯塔换灯油，就看见小降落伞从云缝里落进院子。燕麦饼还是温的，今晚湖雾起时，我会把灯火再调亮一格替你指路。',
    replySign: '—— 白帆灯塔 · 守塔人',
    color: '#b6361c',
  },
  {
    id: 'valley_to_summit',
    title: '新星历手稿',
    from: '山谷气象小屋',
    to: '星落天文台守夜人',
    regionName: '星落岭',
    target: new T.Vector3(594, 162, 54),
    dropRadius: 140,
    brief: '手抄的秋季流星观测表装进了防水蜡布袋，请爬升向东空投给星落岭蓝顶天文台。',
    reply: '手稿安稳落在了圆顶外的石阶上！按你送来的星历推算，下个晴朗夜晚流星会从松月湖方向掠过，欢迎你再飞来云端同看。',
    replySign: '—— 星落天文台 · 守夜人',
    color: '#2b5e8a',
  },
  {
    id: 'pagoda_to_canyon',
    title: '松月朱砂符',
    from: '松月四重塔茶寮',
    to: '丹霞悬桥护桥队',
    regionName: '丹霞峡谷',
    target: new T.Vector3(984, 126, gorge(984)),
    dropRadius: 150,
    brief: '四重塔新折的平安纸符与山茶干叶，顺着东侧赤壁河谷投递到红幡悬桥旁。',
    reply: '峡谷风大，你的降落伞却像纸鸢一样稳稳飘到了桥头！我们把纸符系在了最高的那面红幡下，下次钻桥飞过时记得按两声引擎打招呼。',
    replySign: '—— 丹霞悬桥 · 护桥队',
    color: '#c95c2d',
  },
  {
    id: 'valley_to_aurora',
    title: '暖春花籽包',
    from: '晨曦山谷花房',
    to: '极光冰湖村木屋',
    regionName: '霜冠雪山',
    target: new T.Vector3(-22, 18, -1345),
    dropRadius: 145,
    brief: '一包封着向日葵与风铃草种子的牛皮纸袋，翻越北境雪脊送到冰湖木屋村。',
    reply: '孩子们追着飘落的红白降落伞跑遍了冰湖岸！我们把种子种进了壁炉旁的小木盆，等极光照进窗台时，雪村也会开出山谷里的金花。',
    replySign: '—— 极光冰湖村 · 全体村民',
    color: '#2d7a72',
  },
  {
    id: 'summit_to_market',
    title: '满潮时辰信',
    from: '星落天文台',
    to: '琉璃水上集市商队',
    regionName: '琉璃群岛',
    target: new T.Vector3(-10, 8, 911),
    dropRadius: 145,
    brief: '记录着下周南湾大潮与顺风时辰的信笺，飞越珊瑚湾空投给琉璃水上集市。',
    reply: '邮包落在了满载水果的木船篷顶上，连海豚都跳起来凑热闹！集市特意给你留了一串贝壳风铃，下次贴水低飞时听听浪声里的铃响吧。',
    replySign: '—— 琉璃水上集市 · 船长阿岚',
    color: '#1b7c87',
  },
  {
    id: 'light_to_shrine',
    title: '松脂灯油壶',
    from: '白帆灯塔储藏室',
    to: '杉海树灵古树守林人',
    regionName: '杉海森林',
    target: new T.Vector3(-1370, 26, -114),
    dropRadius: 145,
    brief: '一壶清亮的松脂灯油，向西越过金色林海投向萤火大湖北岸的树灵古树与鸟居。',
    reply: '灯油稳稳落在了鸟居前的青石台上。今晚古树梢的风灯全都续上了新油，萤火虫围着暖光转了好久，林间松涛都在替我们道谢。',
    replySign: '—— 杉海森林 · 守林人',
    color: '#3f784c',
  },
  {
    id: 'zeppelin_to_skymill',
    title: '云端火漆急件',
    from: '西风邮艇空邮局',
    to: '云端风车浮岛隐士',
    regionName: '云上仙境',
    target: new T.Vector3(-245, 248, 235),
    dropRadius: 155,
    isSkyTarget: true,
    brief: '乘热气流爬升至 230 米以上的西南云海，将这封金色火漆信投向流淌天际瀑布的风车浮岛。',
    reply: '很少有双翼机能飞到云海之上！你的邮包刚好掠过风车叶停在草坡边。我在信封里回赠了一撮云端风铃草，愿你的翅膀永远轻盈。',
    replySign: '—— 云端风车浮岛 · 守岛人',
    color: '#7357a8',
  },
  {
    id: 'skymill_to_camp',
    title: '云露茶礼盒',
    from: '云端风车浮岛',
    to: '晨曦湖畔露营旅人',
    regionName: '晨曦山谷',
    target: new T.Vector3(campSite.x, campSite.y + 7.4, campSite.z),
    dropRadius: 135,
    brief: '沿风车牧场门前的小路向南，在东岸湖湾寻找一黄一绿两顶帐篷。把云露茶空投到红白旗旁，旅人正等着烧水。',
    reply: '正围着篝火煮湖水，天上就飘下了一盒带着高空清香的云露茶！这大概是我们在山谷里喝过最温柔的一壶茶了，祝你一路顺风！',
    replySign: '—— 湖畔营地 · 远行旅人',
    color: '#c98a18',
  },
]

export function mailTargetPos(m: AirMailMission, dynamicTargets?: ReadonlyMap<string, T.Vector3>) {
  return dynamicTargets?.get(m.id) ?? m.target
}

export function findDropTarget(
  pos: T.Vector3,
  activeId: string | undefined,
  delivered: ReadonlyMap<string, string>,
  missions: readonly AirMailMission[] = airMailMissions,
  dynamicTargets?: ReadonlyMap<string, T.Vector3>,
): { mission: AirMailMission; dist: number; inRange: boolean } | null {
  if (activeId && !delivered.has(activeId)) {
    const active = missions.find((m) => m.id === activeId)
    if (active) {
      const pt = mailTargetPos(active, dynamicTargets)
      const dist = Math.hypot(pos.x - pt.x, pos.z - pt.z)
      const altOk = active.isSkyTarget ? pos.y >= 195 : true
      return { mission: active, dist, inRange: dist <= active.dropRadius && altOk }
    }
  }
  let best: { mission: AirMailMission; dist: number; inRange: boolean } | null = null
  for (const m of missions) {
    if (delivered.has(m.id)) continue
    const pt = mailTargetPos(m, dynamicTargets)
    const dist = Math.hypot(pos.x - pt.x, pos.z - pt.z)
    const altOk = m.isSkyTarget ? pos.y >= 195 : true
    const inRange = dist <= m.dropRadius && altOk
    if (!best || dist < best.dist) {
      best = { mission: m, dist, inRange }
    }
  }
  return best
}

type FallingParcel = {
  root: T.Group
  canopy: T.Group
  pos: T.Vector3
  vel: T.Vector3
  age: number
  active: boolean
  hintTarget?: AirMailMission
}

type FlareBurst = {
  active: boolean
  age: number
  origin: T.Vector3
  seeds: { vx: number; vy: number; vz: number; size: number; phase: number }[]
}

export function createAirMailSystem(scene: T.Scene, surfaceHeightAt: (x: number, z: number) => number) {
  // 1. Pool of 4 handcrafted 3D parachute postal satchels
  const parcels: FallingParcel[] = Array.from({ length: 4 }, () => {
    const root = group(scene)
    root.visible = false
    // Canvas satchel with crimson ribbon & gold wax seal
    box(root, 0xf2dfb5, 0, 0, 0, 1.35, 0.95, 1.05)
    box(root, 0xc73828, 0, 0, 0, 1.4, 0.2, 1.1)
    box(root, 0xc73828, 0, 0, 0, 0.22, 1.0, 1.1)
    box(root, 0xf4c24d, 0, 0, 0.56, 0.3, 0.3, 0.08)

    const canopy = group(root, 0, 0.48, 0)
    // Scalloped cream & vermilion parachute dome
    const domeGeo = new T.SphereGeometry(2.35, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)
    const dome = new T.Mesh(
      domeGeo,
      new T.MeshLambertMaterial({ color: 0xfff5dc, side: T.DoubleSide }),
    )
    dome.position.y = 3.15
    const stripeGeo = new T.SphereGeometry(2.38, 16, 8, 0, Math.PI * 2, 0.28, 0.46)
    const stripe = new T.Mesh(
      stripeGeo,
      new T.MeshLambertMaterial({ color: 0xd9452c, side: T.DoubleSide }),
    )
    stripe.position.y = 3.15
    canopy.add(dome, stripe)
    for (const [sx, sz] of [
      [-1.7, -1.2],
      [1.7, -1.2],
      [-1.7, 1.2],
      [1.7, 1.2],
    ]) {
      rod(canopy, 0x7c5a3c, 0.032, [0, 0, 0], [sx, 3.25, sz])
    }

    return {
      root,
      canopy,
      pos: new T.Vector3(),
      vel: new T.Vector3(),
      age: 0,
      active: false,
    }
  })

  // 3. Village celebration flare sparks (instanced, warm golden-coral burst)
  const sparkCount = 32
  const sparkMesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.95, 0),
    new T.MeshBasicMaterial({
      color: 0xffd274,
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    sparkCount,
  )
  sparkMesh.frustumCulled = false
  sparkMesh.visible = false
  scene.add(sparkMesh)
  const dummy = new T.Object3D()
  const flare: FlareBurst = {
    active: false,
    age: 0,
    origin: new T.Vector3(),
    seeds: Array.from({ length: sparkCount }, (_, i) => {
      const a = (i * Math.PI * 2) / sparkCount + (i % 3) * 0.17
      const r = 4.5 + (i % 5) * 3.2
      return {
        vx: Math.cos(a) * r,
        vy: 15 + (i % 7) * 4.4,
        vz: Math.sin(a) * r,
        size: 0.65 + (i % 4) * 0.38,
        phase: i * 0.7,
      }
    }),
  }

  function triggerFlare(origin: T.Vector3) {
    flare.active = true
    flare.age = 0
    flare.origin.copy(origin)
    sparkMesh.visible = true
  }

  let cooldown = 0

  function reset() {
    cooldown = 0
    for (const p of parcels) {
      p.active = false
      p.root.visible = false
    }
    flare.active = false
    sparkMesh.visible = false
  }

  function drop(
    pos: T.Vector3,
    yaw: number,
    speed: number,
    activeId: string | undefined,
    delivered: ReadonlyMap<string, string>,
    missions: readonly AirMailMission[] = airMailMissions,
    dynamicTargets?: ReadonlyMap<string, T.Vector3>,
  ) {
    if (cooldown > 0) return { launched: false as const }
    const slot = parcels.find((p) => !p.active) ?? parcels[0]
    const zone = findDropTarget(pos, activeId, delivered, missions, dynamicTargets)
    slot.active = true
    slot.age = 0
    slot.pos.set(pos.x, pos.y - 1.7, pos.z)
    slot.vel.set(-Math.sin(yaw) * speed * 0.42, -2.5, -Math.cos(yaw) * speed * 0.42)
    slot.hintTarget = zone && zone.inRange ? zone.mission : undefined
    slot.root.position.copy(slot.pos)
    slot.root.rotation.set(0, yaw, 0)
    slot.canopy.scale.setScalar(0.1)
    slot.root.visible = true
    cooldown = 0.85
    return { launched: true as const, inRangeTarget: slot.hintTarget }
  }

  function update(
    dt: number,
    _t: number,
    _planePos: T.Vector3 | undefined,
    _activeId: string | undefined,
    delivered: ReadonlyMap<string, string>,
    _showBeacon = false,
    missions: readonly AirMailMission[] = airMailMissions,
    dynamicTargets?: ReadonlyMap<string, T.Vector3>,
  ): { completed: AirMailMission[]; missedLanded: boolean } {
    if (cooldown > 0) cooldown = Math.max(0, cooldown - dt)
    const completed: AirMailMission[] = []
    let missedLanded = false

    // Update falling parachute parcels
    for (const p of parcels) {
      if (!p.active) continue
      p.age += dt
      const bloom = T.MathUtils.smoothstep(p.age, 0.04, 0.55)
      p.canopy.scale.set(0.18 + 0.82 * bloom, 0.2 + 0.8 * bloom, 0.18 + 0.82 * bloom)
      // Air drag slows horizontal drift smoothly while canopy stabilizes descent
      const drag = Math.exp(-dt * (0.9 + bloom * 1.4))
      p.vel.x *= drag
      p.vel.z *= drag
      p.vel.y = T.MathUtils.damp(p.vel.y, -9.8, 3.2, dt)

      // Gentle breeze drift toward target center when dropped inside a valid catch zone
      if (p.hintTarget) {
        const pt = mailTargetPos(p.hintTarget, dynamicTargets)
        const dx = pt.x - p.pos.x
        const dz = pt.z - p.pos.z
        p.pos.x += T.MathUtils.clamp(dx * 0.45, -14, 14) * dt
        p.pos.z += T.MathUtils.clamp(dz * 0.45, -14, 14) * dt
      }

      p.pos.addScaledVector(p.vel, dt)
      p.root.position.copy(p.pos)
      // Gentle pendulum sway beneath the parachute
      p.root.rotation.z = Math.sin(p.age * 3.1) * 0.22 * bloom
      p.root.rotation.x = Math.cos(p.age * 2.4) * 0.14 * bloom

      const floorY = p.hintTarget?.isSkyTarget
        ? p.hintTarget.target.y - 6
        : Math.max(0.8, surfaceHeightAt(p.pos.x, p.pos.z) + 0.8)

      if (p.pos.y <= floorY || p.age > 26) {
        p.active = false
        p.root.visible = false
        // Check if parcel landed within any undelivered mission catch radius
        const match =
          (p.hintTarget && !delivered.has(p.hintTarget.id) ? p.hintTarget : undefined) ??
          missions.find((m) => {
            if (delivered.has(m.id)) return false
            const pt = mailTargetPos(m, dynamicTargets)
            const d = Math.hypot(p.pos.x - pt.x, p.pos.z - pt.z)
            if (d > m.dropRadius) return false
            return m.isSkyTarget ? p.pos.y >= 195 : true
          })
        if (match) {
          completed.push(match)
          const pt = mailTargetPos(match, dynamicTargets)
          triggerFlare(new T.Vector3(pt.x, floorY + 2, pt.z))
        } else {
          missedLanded = true
        }
      }
    }

    // Update celebration flare burst
    if (flare.active) {
      flare.age += dt
      const dur = 4.2
      if (flare.age >= dur) {
        flare.active = false
        sparkMesh.visible = false
      } else {
        const u = flare.age / dur
        const mat = sparkMesh.material as T.MeshBasicMaterial
        mat.opacity = 0.88 * (1 - u * u)
        for (let i = 0; i < sparkCount; i++) {
          const s = flare.seeds[i]
          const rise = flare.age
          dummy.position.set(
            flare.origin.x + s.vx * rise * (1 - 0.22 * u) + Math.sin(rise * 3 + s.phase) * 1.4,
            flare.origin.y + s.vy * rise - 2.6 * rise * rise,
            flare.origin.z + s.vz * rise * (1 - 0.22 * u) + Math.cos(rise * 2.7 + s.phase) * 1.4,
          )
          dummy.scale.setScalar(s.size * (0.45 + 1.2 * Math.sin(u * Math.PI)))
          dummy.rotation.set(rise * 2, s.phase, rise)
          dummy.updateMatrix()
          sparkMesh.setMatrixAt(i, dummy.matrix)
        }
        sparkMesh.instanceMatrix.needsUpdate = true
      }
    }

    return { completed, missedLanded }
  }

  return { drop, update, reset }
}
