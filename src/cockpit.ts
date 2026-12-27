import * as T from 'three'
import type { AircraftId } from './plane'

// The dial artwork is drawn once. Only the needle and compass card move in flight.
const styles = {
  biplane: { paper: '#ffeac1', ink: '#37251c', accent: '#be341b', limit: 200 },
  monoplane: { paper: '#19242c', ink: '#f3f4de', accent: '#ff923c', limit: 240 },
  seaplane: { paper: '#123e51', ink: '#fff8dc', accent: '#ff7958', limit: 200 },
}
const sweep = Math.PI * 0.75

function dialMaterial(id: AircraftId, compass: boolean) {
  const { paper, ink, accent, limit } = styles[id]
  const material = new T.MeshBasicMaterial({ color: paper, toneMapped: false })
  if (typeof document === 'undefined') return material
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const ctx = canvas.getContext('2d')
  if (!ctx) return material
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 384, 384)
  ctx.translate(192, 192)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const divisions = compass ? 36 : 40
  for (let i = 0; i < divisions + (compass ? 0 : 1); i++) {
    const major = i % (compass ? 9 : 8) === 0
    const angle = compass ? i * Math.PI / 18 : sweep * (2 * i / divisions - 1)
    ctx.save()
    ctx.rotate(angle)
    ctx.fillStyle = (compass ? !i : i >= 36) ? accent : ink
    const width = major ? 9 : 4
    ctx.fillRect(-width / 2, -183, width, major ? 32 : 16)
    if (major) {
      if (!compass) ctx.rotate(-angle)
      ctx.font = compass ? 'bold 58px sans-serif' : 'bold 35px sans-serif'
      if (compass) ctx.fillText('NESW'[i / 9], 0, -111)
      else ctx.fillText(String(i * limit / divisions), 110 * Math.sin(angle), -110 * Math.cos(angle))
    }
    ctx.restore()
  }
  if (compass) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 0 ? accent : ink
      ctx.beginPath()
      ctx.moveTo(0, -74)
      ctx.lineTo(15, 0)
      ctx.lineTo(-15, 0)
      ctx.fill()
      ctx.rotate(Math.PI / 2)
    }
  } else {
    ctx.fillStyle = ink
    ctx.font = 'bold 32px sans-serif'
    ctx.fillText('km/h', 0, 127)
  }
  material.color.setHex(0xffffff)
  material.map = new T.CanvasTexture(canvas)
  material.map.colorSpace = T.SRGBColorSpace
  return material
}

export function navigationDials(plane: T.Group, id: AircraftId, y: number, z: number) {
  const { accent, limit } = styles[id]
  const disc = new T.CircleGeometry(0.063, 48)
  const speed = new T.Mesh(disc, dialMaterial(id, false))
  const heading = new T.Mesh(disc, dialMaterial(id, true))
  speed.name = 'airspeed'
  heading.name = 'heading-card'
  speed.position.set(-0.195, y, z)
  heading.position.set(0.195, y, z)
  const paint = new T.MeshBasicMaterial({ color: accent, toneMapped: false })
  const pointer = new T.Shape()
  pointer.moveTo(-0.005, -0.012)
  pointer.lineTo(0, 0.056)
  pointer.lineTo(0.005, -0.012)
  const needle = new T.Mesh(new T.ShapeGeometry(pointer), paint)
  needle.name = 'airspeed-needle'
  needle.position.z = 0.002
  const pin = new T.Mesh(new T.CircleGeometry(0.007, 16), paint)
  pin.position.z = 0.003
  speed.add(needle, pin)
  // Fixed lubber line, independent of the rotating compass rose.
  const index = new T.Mesh(new T.ConeGeometry(0.007, 0.016, 4), paint)
  index.name = 'heading-index'
  index.position.set(0.195, y + 0.059, z + 0.005)
  index.rotation.z = Math.PI
  plane.add(speed, heading, index)
  return (metresPerSecond: number, yaw: number) => {
    needle.rotation.z = sweep * (1 - 2 * T.MathUtils.clamp(metresPerSecond * 3.6 / limit, 0, 1))
    heading.rotation.z = -yaw
  }
}
