import { facingZ,frontage,grade,stairs,wallLight } from './frontage'
import * as T from 'three'
import { box, group, mesh, oval, rod, tube } from './shapes'
import { finish } from './surfaces'

const cream = 0xffe3b8, timber = 0x76422c, teal = 0x227d81

// Two rows of roof terraces climbing eastward. The taller windcatchers
// alternate with shaded sleeping decks so the street remains visible from above.
export function buildWindQuarter(parent: T.Group, height: (x: number, z: number) => number) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = 205 + i * 21, z = -1965 + side * (21 + (i % 2) * 4)
      const house = group(parent, x, height(x, z), z)
      house.name = 'oasis-home'
      house.rotation.y = side > 0 ? Math.PI : 0
      const h = 7 + ((i + side + 2) % 3) * 2
      const clay = [0xda925c, 0xf5c989, 0xe9ac74][(i + 1 + side) % 3]
      finish(box(house, clay, 0, (h - 3) / 2, 0, 16, h + 3, 14), 'plaster')
      finish(box(house, cream, 0, h, 0, 16.7, .55, 14.7), 'stone')
      for (const s of [-1, 1]) {
        box(house, clay, s * 7.8, h + .65, 0, .45, 1, 14)
        box(house, clay, 0, h + .65, 6.8 * s, 16, 1, .45)
        finish(box(house, 0xffbf6c, s * 4.8, 4, 7, 2.6, 2.5, .24), 'lit')
        for (let k = -2; k <= 2; k++) box(house, timber, s * 4.8 + k * .59, 4, 7.2, .15, 2.8, .2)
      }
      const entry=facingZ(house)
      const sill=grade(entry,height,7)+.34
      frontage(entry,7,sill,8)
      stairs(entry,height,7,sill,3.8,1.68)
      wallLight(entry,7.3,sill+3.35,2.1,sill)
      finish(box(house, timber, 0, sill+2.5, 7, 3, 5, .42), 'wood')
      box(house, teal, 0, sill+5.35, 8.4, 5, .28, 3.6).rotation.x = .16
      for (const s of [-1, 1]) rod(house, timber, .13, [2*s, sill+3, 7], [2*s, sill+5.1, 9.8])
      const roof = group(house, side * 3, h + .25, -2)
      if ((i + side + 1) % 3 === 0) {
        finish(box(roof, cream, 0, 4.5, 0, 5, 9, 5), 'plaster')
        box(roof, teal, 0, 9, 0, 5.8, .5, 5.8)
        for (let k = 0; k < 4; k++) {
          const face = group(roof)
          face.rotation.y = k * Math.PI / 2
          box(face, 0x51362a, 0, 6.4, 2.51, 3.9, 3.8, .08)
          for (const u of [-1, 0, 1]) box(face, cream, u, 6.4, 2.64, .27, 4, .42)
        }
      } else {
        for (const u of [-3, 3]) for (const v of [-3, 3]) tube(roof, timber, u, 1.7, v, .13, .17, 3.4, 5)
        for (let k = -3; k <= 3; k++) box(roof, k % 2 ? cream : teal, k, 3.42, 0, 1, .17, 6.6)
      }
      for (const u of [0, 1.5]) oval(house, 0xb86239, -side * 4 + u, h + 1, 3, .68, .96, .68, 7)
    }
  }
}

// Adjacent coloured gores sample the same cloth surface. The belly vanishes
// along both spars and the trailing edge, leaving no gaps between panels.
export function lateenSail(parent: T.Group, color: number, stripe: number) {
  const point = (u: number, v: number) => {
    const z = -7.6 + 12.8 * u
    const bottom = 4.4 - .3 * u
    return [1.55 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v), bottom + 11.9 * u * v, z]
  }
  for (let panel = 0; panel < 5; panel++) {
    const vertices: number[] = []
    for (let i = panel * 3; i < panel * 3 + 3; i++) {
      for (let j = 0; j < 6; j++) {
        const a = point(i/15, j/6), b = point((i+1)/15, j/6)
        const c = point((i+1)/15, (j+1)/6), d = point(i/15, (j+1)/6)
        vertices.push(...a, ...b, ...c)
        if (i) vertices.push(...a, ...c, ...d)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    mesh(parent, geo, panel === 2 ? stripe : color)
  }
}
