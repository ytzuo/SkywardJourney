import * as T from 'three'
import type { Flight } from './flight'
import type { FlightView } from './storage'

export type AppMode = 'home' | 'flight' | 'photo'

export const flightViews: { id: FlightView; label: string; short: string }[] = [
  { id: 'third', label: '追尾视角', short: '追尾' },
  { id: 'cockpit', label: '驾驶舱', short: '座舱' },
  { id: 'wing', label: '翼尖机位', short: '翼尖' },
]

export const photoFilters = [
  { name: '原色', css: 'none' },
  { name: '暖阳胶片', css: 'sepia(0.18) saturate(1.16) contrast(1.04) brightness(1.03)' },
  { name: '青岚复古', css: 'contrast(1.06) saturate(0.92) hue-rotate(-8deg) brightness(1.02)' },
  { name: '明信片', css: 'sepia(0.24) contrast(0.95) saturate(1.08) brightness(1.06)' },
]

export function nextFlightView(cur: FlightView): FlightView {
  const idx = flightViews.findIndex((v) => v.id === cur)
  return flightViews[(idx + 1) % flightViews.length].id
}

export function flightViewMeta(cur: FlightView) {
  return flightViews.find((v) => v.id === cur) ?? flightViews[0]
}

const offset = new T.Vector3()
const lookTarget = new T.Vector3()
const axisY = new T.Vector3(0, 1, 0)
const localQuat = new T.Quaternion()
const headQuat = new T.Quaternion()
const euler = new T.Euler(0, 0, 0, 'YXZ')
const headEuler = new T.Euler(0, 0, 0, 'YXZ')

export type CameraPoseArgs = {
  cam: T.PerspectiveCamera
  plane: T.Object3D
  flight: Flight
  mode: AppMode
  flightView: FlightView
  orbitPhoto: boolean
  lookX: number
  lookY: number
  zoom: number
  time: number
  clearanceAt: (x: number, z: number) => number
  cockpitEye?: [number, number, number]
  cockpitLookY?: number
  wingCamOffset?: [number, number, number]
  headYaw?: number
  headPitch?: number
  camYaw?: number
}

// Pure camera & aircraft placement helper for Home, 3 Flight Views, and 2 Photo Views.
export function applyCameraPose(args: CameraPoseArgs) {
  const {
    cam,
    plane,
    flight,
    mode,
    flightView,
    orbitPhoto,
    lookX,
    lookY,
    zoom,
    time,
    clearanceAt,
    cockpitEye = [0, 1.14, 0.5],
    cockpitLookY = 0.34,
    wingCamOffset = [6.45, 2.28, 1.28],
    headYaw = 0,
    headPitch = 0,
    camYaw,
  } = args

  if (mode === 'home') {
    cam.position.set(0, 87, 310)
    cam.rotation.set(-0.098, -0.05, 0, 'YXZ')
    const narrow = cam.aspect <= 1
    const width = 2 * 16 * Math.tan(T.MathUtils.degToRad(cam.fov) * 0.5) * cam.aspect
    plane.position.set(
      width * (narrow ? 0.012 : 0.177),
      narrow ? -1.74 : -0.72 + 0.14 * Math.sin(time * 1.4),
      -16,
    )
    plane.rotation.set(-0.41 + 0.016 * Math.sin(time), 2.07, 0.083 + Math.sin(time * 0.94) * 0.045, 'YXZ')
    plane.scale.setScalar(Math.min(width * (narrow ? 0.078 : 0.041), 1.54))
    return
  }

  plane.position.copy(flight.pos)
  plane.rotation.set(flight.pitch, flight.yaw, flight.visualRoll, 'YXZ')

  if (mode === 'flight') {
    if (flightView === 'cockpit') {
      // Pilot eye: sits cleanly behind the three-instrument dashboard with smooth arrow-key head look.
      euler.set(flight.pitch, flight.yaw, flight.visualRoll, 'YXZ')
      localQuat.setFromEuler(euler)
      offset.set(cockpitEye[0], cockpitEye[1], cockpitEye[2]).applyQuaternion(localQuat)
      cam.position.copy(flight.pos).add(offset)
      const basePitch = Math.atan2(cockpitLookY - cockpitEye[1], 26)
      headEuler.set(basePitch + headPitch, headYaw, 0, 'YXZ')
      headQuat.setFromEuler(headEuler)
      cam.quaternion.copy(localQuat).multiply(headQuat)
    } else if (flightView === 'wing') {
      // Cinematic right-wingtip mount framing wing, fuselage, propeller & sweeping scenery.
      euler.set(flight.pitch, flight.yaw, flight.visualRoll, 'YXZ')
      localQuat.setFromEuler(euler)
      offset.set(wingCamOffset[0], wingCamOffset[1], wingCamOffset[2]).applyQuaternion(localQuat)
      cam.position.copy(flight.pos).add(offset)
      cam.position.y = Math.max(cam.position.y, clearanceAt(cam.position.x, cam.position.z) + 2.2, 2.2)
      lookTarget.set(-1.3, 0.45, -14.5).applyQuaternion(localQuat).add(flight.pos)
      cam.up.set(0, 1, 0).applyQuaternion(localQuat)
      cam.lookAt(lookTarget)
      cam.up.set(0, 1, 0)
    } else {
      const followYaw = camYaw ?? flight.yaw
      const yawSlip = Math.atan2(Math.sin(flight.yaw - followYaw), Math.cos(flight.yaw - followYaw))
      const d = cam.aspect < 1 ? 17 / cam.aspect : 16.5
      offset.set(-flight.roll * 2.0, 5.85 - flight.pitch * 8, d).applyAxisAngle(axisY, followYaw)
      cam.position.copy(flight.pos).add(offset)
      cam.position.y = Math.max(cam.position.y, clearanceAt(cam.position.x, cam.position.z) + 3, 3)
      cam.rotation.set(flight.pitch * 0.68 - 0.14, followYaw + yawSlip * 0.45, flight.roll * 0.145, 'YXZ')
    }
    return
  }

  // Photo mode
  if (orbitPhoto) {
    const dist = 18.5 / Math.sqrt(zoom)
    const cp = Math.cos(lookY)
    const focusX = flight.pos.x - Math.sin(flight.yaw) * 4.2 + Math.cos(flight.yaw) * 2.8
    const focusY = flight.pos.y + 1.15
    const focusZ = flight.pos.z - Math.cos(flight.yaw) * 4.2 - Math.sin(flight.yaw) * 2.8
    cam.position.set(
      focusX + Math.sin(lookX) * cp * dist,
      Math.max(focusY - Math.sin(lookY) * dist, clearanceAt(flight.pos.x, flight.pos.z) + 2, 2),
      focusZ + Math.cos(lookX) * cp * dist,
    )
    cam.lookAt(focusX, focusY, focusZ)
  } else {
    cam.position.copy(flight.pos)
    cam.rotation.set(lookY, lookX, 0, 'YXZ')
  }
}

export function targetFlightFov(speed: number, flightView: FlightView) {
  if (flightView === 'cockpit') return 66 + T.MathUtils.smoothstep(speed, 11, 54) * 7.5
  if (flightView === 'wing') return 58 + T.MathUtils.smoothstep(speed, 11, 54) * 9.5
  return 53.5 + T.MathUtils.smoothstep(speed, 11, 54) * 11.5
}
