import { radius } from './frontier'
import { Vector3, MathUtils } from 'three'
import { clearance } from './world'
const { clamp, damp } = MathUtils

export const cruise = 0.5

export class Flight {
  pos = new Vector3(0, 84, 310)
  yaw = 0
  pitch = 0
  roll = 0
  speed = 23
  turnBack = false
  throttle = cruise
  engine = cruise
  propeller = 0

  setThrottle(value: number) {
    this.throttle = clamp(value, 0, 1)
  }

  get rpmScale() {
    return 0.66 + 0.68 * this.engine
  }

  step(dt: number, steer: number, lift: number, throttleInput: number, updraft = 0) {
    if (throttleInput) this.setThrottle(this.throttle + throttleInput * dt * 0.8)
    this.engine = damp(this.engine, this.throttle, 7, dt)
    this.propeller = (this.propeller + 37 * this.rpmScale * dt) % (Math.PI * 2)
    const r = Math.hypot(this.pos.x, this.pos.z)
    if (r > radius) this.turnBack = true
    if (r < radius - 75) this.turnBack = false
    if (this.turnBack) {
      const delta = Math.atan2(this.pos.x, this.pos.z) - this.yaw
      steer = -clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * 2, -1, 1)
      lift = clamp((105 - this.pos.y) / 24, -0.5, 0.55)
    }
    this.roll = damp(this.roll, -steer * 0.79, 4.4, dt)
    this.yaw += this.roll * 1.18 * dt
    // Ease out of dives and climbs before the hard clearance limits.
    const minY = Math.max(5, clearance(this.pos.x, this.pos.z) + 7)
    const margin = lift < 0 ? this.pos.y - minY : 214 - this.pos.y
    const authority = clamp(margin / (0.45 * this.speed), 0, 1)
    const climb = lift > 0 ? 0.45 + Math.min(this.engine, cruise) * 1.1 : 1
    this.pitch = damp(this.pitch, lift * 0.61 * authority * climb, 3.7, dt)
    // Retain a safe gliding speed at idle. Banking costs a little airspeed.
    const target =
      11 + 24 * this.engine - this.pitch * (this.pitch > 0 ? 10 : 14) - this.roll ** 2 * 2 + updraft * 4.5
    this.speed = damp(this.speed, clamp(target, 10, 43), 1.55, dt)
    const flat = Math.cos(this.pitch) * dt * this.speed
    this.pos.x -= Math.sin(this.yaw) * flat
    this.pos.z -= Math.cos(this.yaw) * flat
    this.pos.y += (Math.sin(this.pitch) * this.speed + updraft * 4.8) * dt
    const floor = Math.max(5, clearance(this.pos.x, this.pos.z) + 7)
    if (this.pos.y <= floor) this.pitch = Math.max(0, this.pitch)
    if (this.pos.y >= 214) this.pitch = Math.min(0, this.pitch)
    this.pos.y = clamp(this.pos.y, floor, 214)
  }
}
