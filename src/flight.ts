import { radius } from './frontier'
import { Vector3, MathUtils } from 'three'
import { clearance } from './world'
import type { AircraftId } from './plane'
const { clamp, damp } = MathUtils

export const cruise = 0.5
export const ceiling = 285

export type FlightProfile = {
  engineDamp: number
  propSpinRate: number
  rollSpinTime: number
  maxRoll: number
  rollGain: number
  levelGain: number
  maxRollRate: number
  rollInertiaDamp: number
  turnG: number
  cornerSpeed: number
  turnDrag: number
  maxPitch: number
  pitchDamp: number
  baseSpeed: number
  throttleSpeed: number
  minSpeed: number
  maxSpeed: number
  speedDamp: number
  canWaterTaxi?: boolean
  minWaterSpeed?: number
}

export const flightProfiles: Record<AircraftId, FlightProfile> = {
  biplane: {
    engineDamp: 7,
    propSpinRate: 37,
    rollSpinTime: 0.92,
    maxRoll: 0.84,
    rollGain: 5.2,
    levelGain: 2.1,
    maxRollRate: 2.4,
    rollInertiaDamp: 10.5,
    turnG: 22.0,
    cornerSpeed: 17.5,
    turnDrag: 1.5,
    maxPitch: 0.61,
    pitchDamp: 3.7,
    baseSpeed: 11,
    throttleSpeed: 24,
    minSpeed: 10,
    maxSpeed: 43,
    speedDamp: 1.55,
  },
  // 「琥珀雨燕」单翼活塞机：更高极速、更快加速与滚转响应，高速下具有更宽广优雅的回转半径
  monoplane: {
    engineDamp: 10.5,
    propSpinRate: 46,
    rollSpinTime: 0.68,
    maxRoll: 0.9,
    rollGain: 6.4,
    levelGain: 1.9,
    maxRollRate: 3.1,
    rollInertiaDamp: 12.0,
    turnG: 20.5,
    cornerSpeed: 20.0,
    turnDrag: 1.4,
    maxPitch: 0.65,
    pitchDamp: 4.5,
    baseSpeed: 12.5,
    throttleSpeed: 31.5,
    minSpeed: 11,
    maxSpeed: 54,
    speedDamp: 2.35,
  },
  // 「海燕号」复古水上飞机（Volmer VJ-22）：灵巧轻盈，可在开阔水面降落、滑行、转向与滑跑起飞
  seaplane: {
    engineDamp: 8.2,
    propSpinRate: 40,
    rollSpinTime: 0.96,
    maxRoll: 0.78,
    rollGain: 4.8,
    levelGain: 2.3,
    maxRollRate: 2.15,
    rollInertiaDamp: 9.5,
    turnG: 21.0,
    cornerSpeed: 16.0,
    turnDrag: 1.6,
    maxPitch: 0.58,
    pitchDamp: 4.0,
    baseSpeed: 9.5,
    throttleSpeed: 26.5,
    minSpeed: 9.5,
    maxSpeed: 45,
    speedDamp: 1.85,
    canWaterTaxi: true,
    minWaterSpeed: 3.5,
  },
}

const scenicWaypoints: [number, number, number][] = [
  [-24, 62, -90], // Seven-arch bridge
  [125, 86, 105], // Windmill meadow
  [-118, 152, -25], // Hot air balloon
  [0, 128, 420], // Sky manta bay
  [-245, 252, 235], // Sky Windmill floating isle
  [255, 268, -245], // Ancient Cloud Stone Ring
  [-40, 92, -590], // Pine-Moon Pagoda
  [-70, 74, -285], // Lighthouse
]

export class Flight {
  pos = new Vector3(0, 84, 310)
  yaw = 0
  pitch = 0
  roll = 0
  rollRate = 0
  speed = 23
  turnBack = false
  onWater = false
  throttle = cruise
  engine = cruise
  propeller = 0
  steerCmd = 0
  liftCmd = 0
  flap = 0
  private rollSpin = 0
  private rollDir = 0
  private scenicIdx = 0
  private clearanceAt: (x: number, z: number) => number
  private waypoints: readonly [number, number, number][]
  private profile: FlightProfile
  private turnRadius: number

  constructor(
    clearanceAt: (x: number, z: number) => number = clearance,
    waypoints: readonly [number, number, number][] = scenicWaypoints,
    aircraft: AircraftId = 'biplane',
    turnRadius = radius,
  ) {
    this.clearanceAt = clearanceAt
    this.waypoints = waypoints
    this.profile = flightProfiles[aircraft]
    this.turnRadius = turnRadius
    this.speed = this.profile.baseSpeed + this.profile.throttleSpeed * cruise
  }

  setProfile(aircraft: AircraftId) {
    this.profile = flightProfiles[aircraft]
    this.onWater = false
    this.rollRate = 0
  }

  setThrottle(value: number) {
    this.throttle = clamp(value, 0, 1)
  }

  get rpmScale() {
    return 0.66 + 0.68 * this.engine
  }

  get isRolling() {
    return this.rollSpin > 0 && this.rollSpin < 1
  }

  get rollDirection() {
    return this.isRolling ? this.rollDir : 0
  }

  get visualRoll() {
    if (!this.isRolling) return this.roll
    const u = this.rollSpin
    const eased = u * u * (3 - 2 * u)
    return this.roll - this.rollDir * Math.PI * 2 * eased
  }

  triggerRoll(dir: -1 | 1 = 1) {
    if (this.isRolling) return false
    this.rollDir = dir
    this.rollSpin = 0.0001
    return true
  }

  // Smooth scenic autopilot steering toward an optional goal orbit or curated valley-to-sky tour.
  scenicControl(goal?: Vector3) {
    let tx: number, ty: number, tz: number
    if (goal) {
      const ang = Math.atan2(this.pos.x - goal.x, this.pos.z - goal.z) + 0.45
      tx = goal.x + Math.sin(ang) * 92
      tz = goal.z + Math.cos(ang) * 92
      ty = clamp(goal.y + 18, Math.max(26, this.clearanceAt(tx, tz) + 22), ceiling - 12)
    } else {
      const [wx, wy, wz] = this.waypoints[this.scenicIdx]
      if (Math.hypot(this.pos.x - wx, this.pos.z - wz) < 88) {
        this.scenicIdx = (this.scenicIdx + 1) % this.waypoints.length
      }
      ;[tx, ty, tz] = this.waypoints[this.scenicIdx]
    }
    const desiredYaw = Math.atan2(-(tx - this.pos.x), -(tz - this.pos.z))
    const dyaw = Math.atan2(Math.sin(desiredYaw - this.yaw), Math.cos(desiredYaw - this.yaw))
    const steer = clamp(-dyaw * 1.15, -0.78, 0.78)
    const safeY = Math.max(ty, this.clearanceAt(this.pos.x, this.pos.z) + 24)
    const lift = clamp((safeY - this.pos.y) / 34, -0.52, 0.68)
    return { steer, lift }
  }

  step(dt: number, steer: number, lift: number, throttleInput: number, updraft = 0) {
    const p = this.profile
    if (throttleInput) this.setThrottle(this.throttle + throttleInput * dt * 0.8)
    this.engine = damp(this.engine, this.throttle, p.engineDamp, dt)
    this.propeller = (this.propeller + p.propSpinRate * this.rpmScale * dt) % (Math.PI * 2)
    if (this.isRolling) {
      this.rollSpin += dt / p.rollSpinTime
      if (this.rollSpin >= 1) this.rollSpin = 0
    }
    const r = Math.hypot(this.pos.x, this.pos.z)
    if (r > this.turnRadius) this.turnBack = true
    if (r < this.turnRadius - 75) this.turnBack = false
    if (this.turnBack) {
      const delta = Math.atan2(this.pos.x, this.pos.z) - this.yaw
      steer = -clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * 2, -1, 1)
      lift = clamp((105 - this.pos.y) / 24, -0.5, 0.55)
      if (Math.abs(steer) > 0.75 && this.pos.y < ceiling - 30) lift = Math.max(lift, 0.25)
    }
    // Track smoothed control-surface commands & automatic speed/climb-scheduled flaps
    const effectiveSteer = this.isRolling ? this.rollDir * 0.95 : steer
    this.steerCmd = damp(this.steerCmd, clamp(effectiveSteer, -1, 1), 13, dt)
    this.liftCmd = damp(this.liftCmd, clamp(lift, -1, 1), 13, dt)

    // Amphibian / seaplane water-surface taxiing, water-rudder steering & step takeoff
    const groundH = this.clearanceAt(this.pos.x, this.pos.z)
    const overWater = Boolean(p.canWaterTaxi) && groundH < -0.35
    const waterY = 0.72
    const wantsTakeoff = lift > 0.18 && this.speed >= 14.5
    if (overWater && this.pos.y <= waterY + 0.45 && !wantsTakeoff && !this.isRolling) {
      this.onWater = true
      const waterSpeedFactor = clamp((this.speed - 1.5) / 8.5, 0.28, 1.0)
      const highSpeedSpread = 1 / (1 + Math.max(0, this.speed - 11) * 0.06)
      const waterYawRate = -steer * 1.05 * waterSpeedFactor * highSpeedSpread
      this.yaw += waterYawRate * dt
      this.rollRate = 0
      // Subtle realistic outward heel from centrifugal force on water
      const targetWaterRoll = clamp(-waterYawRate * this.speed * 0.008, -0.075, 0.075)
      this.roll = damp(this.roll, targetWaterRoll, 6.5, dt)
      const planingPitch = 0.03 + clamp((this.speed - 4) / 18, 0, 1) * 0.08 + Math.max(0, lift) * 0.16
      this.pitch = damp(this.pitch, planingPitch, 5.5, dt)
      const minW = p.minWaterSpeed ?? 3.5
      const waterTarget = minW + (p.baseSpeed + p.throttleSpeed * 0.72 - minW) * this.engine
      this.speed = damp(this.speed, clamp(waterTarget, minW, p.maxSpeed * 0.68), 2.4, dt)
      this.pos.x -= Math.sin(this.yaw) * this.speed * dt
      this.pos.z -= Math.cos(this.yaw) * this.speed * dt
      this.pos.y = damp(this.pos.y, waterY, 9, dt)
      const nextGroundH = this.clearanceAt(this.pos.x, this.pos.z)
      if (nextGroundH >= -0.35) {
        this.onWater = false
        this.pos.y = Math.max(this.pos.y, Math.max(5, nextGroundH + 7))
        this.pitch = Math.max(0.18, this.pitch)
      }
      this.flap = damp(this.flap, 0.35, 3.2, dt)
      return
    }
    this.onWater = false

    const vEff = Math.max(this.speed, p.minSpeed)
    const aeroAuth = clamp((vEff - p.minSpeed * 0.45) / (p.cornerSpeed - p.minSpeed * 0.45), 0.55, 1)
    // 2nd-order roll dynamics with gentle dihedral self-leveling
    const targetRoll = -steer * p.maxRoll
    const activeSteer = Math.abs(steer) > 0.01
    const gain = activeSteer ? p.rollGain : p.levelGain
    const rollAuth = activeSteer ? 0.65 + 0.35 * aeroAuth : 1
    const desiredRollRate = clamp((targetRoll - this.roll) * gain, -p.maxRollRate * rollAuth, p.maxRollRate * rollAuth)
    this.rollRate = damp(this.rollRate, desiredRollRate, p.rollInertiaDamp, dt)
    this.roll = clamp(this.roll + this.rollRate * dt, -p.maxRoll * 1.06, p.maxRoll * 1.06)
    // Coordinated banked turn + Bank-and-Yank
    const cosRoll = Math.max(0.45, Math.cos(this.roll))
    const sinRoll = Math.sin(this.roll)
    const tanRoll = sinRoll / cosRoll
    const liftPull = lift >= 0 ? lift : lift * 0.35
    const yawRate = ((p.turnG * aeroAuth) / vEff) * (tanRoll + 0.62 * liftPull * sinRoll)
    this.yaw += yawRate * dt
    // Ease out of dives and climbs before the hard clearance limits.
    const minY = overWater ? waterY : Math.max(5, groundH + 7)
    const margin = lift < 0 ? this.pos.y - minY : ceiling - this.pos.y
    const authority =
      overWater && lift > 0 && this.pos.y < waterY + 2
        ? 1
        : clamp(margin / (0.45 * this.speed), 0, 1)
    const diveAuth = clamp((this.pos.y - minY) / (0.45 * this.speed), 0, 1)
    const climb = lift > 0 ? 0.45 + Math.min(this.engine, cruise) * 1.1 : 1
    const bankLoss = 1 - Math.cos(this.roll)
    const bankSink = -bankLoss * 0.26 * diveAuth
    const climbProjection = lift > 0 ? cosRoll : 1
    const targetPitch = lift * p.maxPitch * authority * climb * climbProjection + bankSink
    this.pitch = damp(this.pitch, clamp(targetPitch, -p.maxPitch, p.maxPitch), p.pitchDamp, dt)
    // Retain a safe gliding speed at idle. Induced drag grows with load factor in banked turns.
    const loadFactor = 1 / cosRoll + Math.max(0, lift) * Math.abs(sinRoll) * 0.38
    const inducedDrag = Math.max(0, loadFactor * loadFactor - 1) * p.turnDrag + (this.isRolling ? 1.5 : 0)
    const target =
      p.baseSpeed +
      p.throttleSpeed * this.engine -
      this.pitch * (this.pitch > 0 ? 10 : 14) -
      inducedDrag +
      updraft * 4.5
    this.speed = damp(this.speed, clamp(target, p.minSpeed, p.maxSpeed), p.speedDamp, dt)
    // High-lift inboard flaps extend smoothly at slow/approach speeds or low-throttle glide, retract cleanly at cruise+
    const speedSpan = Math.max(1, p.maxSpeed - p.minSpeed)
    const speedNorm = clamp((this.speed - p.minSpeed) / speedSpan, 0, 1)
    const slowFlap = clamp((0.36 - speedNorm) / 0.3, 0, 1)
    const climbFlap = clamp(Math.max(0, this.pitch) * 0.45 + Math.max(0, updraft) * 0.35, 0, 0.32) * (1 - clamp((speedNorm - 0.35) / 0.35, 0, 1))
    const targetFlap = clamp(Math.max(slowFlap, climbFlap), 0, 1)
    this.flap = damp(this.flap, targetFlap, 3.2, dt)
    const flat = Math.cos(this.pitch) * dt * this.speed
    this.pos.x -= Math.sin(this.yaw) * flat
    this.pos.z -= Math.cos(this.yaw) * flat
    this.pos.y += (Math.sin(this.pitch) * this.speed + updraft * 4.8) * dt
    const floorGround = this.clearanceAt(this.pos.x, this.pos.z)
    const floor = Boolean(p.canWaterTaxi) && floorGround < -0.35 ? waterY : Math.max(5, floorGround + 7)
    if (this.pos.y <= floor) this.pitch = Math.max(0, this.pitch)
    if (this.pos.y >= ceiling) this.pitch = Math.min(0, this.pitch)
    this.pos.y = clamp(this.pos.y, floor, ceiling)
  }
}
