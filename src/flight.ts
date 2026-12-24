import { Vector3, MathUtils } from 'three'
import { ground } from './world'
const { clamp, damp } = MathUtils

export class Flight {
  pos = new Vector3(0, 84, 310)
  yaw = 0
  pitch = 0
  roll = 0
  speed = 23
  turnBack = false
  step(dt: number, steer: number, lift: number, throttle: number) {
    const r = Math.hypot(this.pos.x, this.pos.z)
    if (r > 532) this.turnBack = true
    if (r < 469) this.turnBack = false
    if (this.turnBack) {
      const delta = Math.atan2(this.pos.x, this.pos.z) - this.yaw
      steer = -clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * 2, -1, 1)
      lift = clamp((105 - this.pos.y) / 24, -0.5, 0.55)
    }
    this.roll = damp(this.roll, -steer * 0.79, 4.4, dt)
    this.yaw += this.roll * 1.18 * dt
    this.pitch = damp(this.pitch, lift * 0.61, 3.7, dt)
    this.speed = damp(this.speed, clamp(23 + throttle * 12 - this.pitch * 14, 10, 43), 1.55, dt)
    const flat = Math.cos(this.pitch) * dt * this.speed
    this.pos.x -= Math.sin(this.yaw) * flat
    this.pos.z -= Math.cos(this.yaw) * flat
    this.pos.y += Math.sin(this.pitch) * this.speed * dt
    const floor = ground(this.pos.x, this.pos.z) + 7
    if (this.pos.y < floor || this.pos.y > 214) {
      this.pos.y = clamp(this.pos.y, floor, 214)
      this.pitch = damp(this.pitch, 0, 12, dt)
    }
    this.pos.y = Math.max(5, this.pos.y)
  }
}
