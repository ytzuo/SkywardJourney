import { facingZ,frontage,stairs,wallLight } from './frontage'
import * as T from 'three'
import { mesh, bake, box, group, oval, rod, tube, ring, taperRod, tau } from './shapes'
import { architecture, finish } from './surfaces'
import { gorge,chaletSites } from './frontier'
import { autumnGroveModel } from './trees'
import { addPerson, addWaver, type Waver } from './people'

type Height = (x: number, z: number) => number
const { sin, cos, abs } = Math
const wood = 0x754128,
  iron = 0x263e47,
  canvas = 0xffdb8e,
  red = 0xcd3a20,
  spruce = 0x22746b

function lodge(parent: T.Group, x: number, y: number, z: number, roof: number, angle = 0) {
  const hut = group(parent, x, y, z)
  hut.rotation.y = angle
  finish(box(hut, 0xad6636, 0, 4, 0, 16, 8, 12), 'wood')
  box(hut, wood, 0, 0.1, 0, 20, 1, 15)
  for (const s of [-1, 1]) {
    finish(box(hut, roof, 0, 10, s * 3.6, 20, 1, 9.3), 'tile').rotation.x = s * 0.57
    for (const end of [-1, 1]) {
      finish(box(hut, iron, s * 4.8, 5, end * 6.05, 3.9, 3.7, 0.22), 'panes')
      box(hut, wood, s * 8, 3.9, end * 6, 0.65, 8.1, 0.65)
    }
    finish(box(hut, iron, s * 8.06, 5, 0, 0.21, 3.4, 6), 'panes')
    box(hut, wood, 0, 7.75, s * 6, 16.65, .51, .76)
    const gable=new T.BufferGeometry()
    gable.setAttribute('position',new T.Float32BufferAttribute([
      s*8,8,s*6, s*8,8,-s*6, s*8,12.26,0,
    ],3))
    mesh(hut,gable,0xad6636,0,0,0)
  }
  box(hut, wood, 0, 3, 6, 3.6, 6, 0.44)
  box(hut, 0xa6492d, 5, 12, -2, 2, 6, 2)
  return hut
}

const gondolaGlass = new T.MeshStandardMaterial({
  color: 0xbde6f5,
  transparent: true,
  opacity: 0.22,
  roughness: 0.18,
  depthWrite: false,
  side: T.DoubleSide,
})

function tramway(
  parent: T.Group,
  terrain: T.Group,
  height: Height,
  z: number,
  left: number,
  right: number,
  anchor?: T.Vector3,
  wavers: Waver[] = [],
) {
  const y0 = height(left, z) + 33,
    y1 = height(right, z) + 33
  const point = (u: number, side: number) => [
    left + (right - left) * u,
    y0 + (y1 - y0) * u - 55 * u * (1 - u),
    z + side * 6,
  ]
  // Stop safely clear of the station lodge roof (±10m) plus gondola half-width (±6.1m).
  const margin = 19.5 / Math.abs(right - left)
  const queue: { car: T.Group; side: number }[] = []
  for (const side of [-1, 1]) {
    const [x, y] = point(side < 0 ? 0 : 1, side)
    const inward = side < 0 ? 1 : -1
    for (const k of [-1, 1]) tube(terrain, iron, x, y - 19, z + k * 7, 0.84, 1.3, 39, 7)
    box(terrain, iron, x, y, z, 4, 2, 20)
    const hut = lodge(terrain, x, y - 25, z, 0x9e2c1b)
    box(hut, wood, 0, -9, 0, 15, 18, 11)
    // Station boarding terrace facing the cable with waiting passengers (one reactive waver!)
    box(hut, wood, inward * 10.2, 1.2, 0, 4.4, 0.7, 13.5)
    addWaver(
      parent,
      x + inward * 10.8,
      y - 25 + 1.55,
      z + 3.2,
      {
        coat: 0x2b688d,
        hat: 0xf0be54,
        scarf: 0xd13c24,
        scale: 1.5,
        yaw: inward > 0 ? Math.PI / 2 : -Math.PI / 2,
      },
      wavers,
    )
    addPerson(hut, inward * 10.5, 1.55, -2.6, {
      coat: 0xc94a2b,
      hat: 0xfff0cc,
      scarf: 0x26756b,
      scale: 1.45,
      yaw: inward > 0 ? Math.PI / 2 : -Math.PI / 2,
      backpack: true,
    })
    for (let i = 0; i < 32; i++) rod(terrain, iron, 0.24, point(i / 32, side), point((i + 1) / 32, side))
    const car = group(parent)
    const shell = group(car)
    // Overhead cable bogie wheels + curved suspension hanger arm
    box(shell, iron, 0, 0.1, 0, 4.4, 0.85, 0.9)
    for (const k of [-1.4, 1.4]) tube(shell, 0xe3a547, k, 0.1, 0, 0.52, 0.52, 1.05, 8).rotation.x = Math.PI / 2
    rod(shell, iron, 0.42, [0, -0.2, 0], [0, -5.2, 0])
    rod(shell, iron, 0.24, [-2.4, -5.2, 0], [0, -2.1, 0])
    rod(shell, iron, 0.24, [2.4, -5.2, 0], [0, -2.1, 0])
    // Hollow lower cabin walls, floor, benches & cream waistband (open panoramic window band above!)
    box(shell, 0x3b2c25, 0, -14.7, 0, 11.8, 0.65, 8.4) // chassis floor
    box(shell, 0xb88652, 0, -14.25, 0, 11.4, 0.25, 8.0) // warm wood interior floor
    for (const k of [-1, 1]) {
      // Front/back (±Z) and side (±X) lower red panels + cream belt trim
      box(shell, red, 0, -12.45, k * 4.2, 12.2, 3.9, 0.42)
      box(shell, red, k * 5.9, -12.45, 0, 0.42, 3.9, 8.6)
      box(shell, canvas, 0, -11.3, k * 4.32, 12.45, 0.95, 0.25)
      box(shell, canvas, k * 6.02, -11.3, 0, 0.25, 0.95, 8.85)
      // Interior wooden bench along each side
      box(shell, wood, 0, -13.1, k * 3.1, 10.6, 0.45, 1.45)
      // Headlamps on front/rear ends
      box(shell, 0xe3a547, k * 6.2, -12.1, 0, 0.25, 0.75, 0.75)
      // Corner & mid window mullions framing open panoramic bays
      for (const px of [-5.88, -2.0, 2.0, 5.88]) {
        box(shell, red, px, -8.15, k * 4.2, 0.44, 4.9, 0.44)
      }
      box(shell, red, k * 5.88, -8.15, 0, 0.44, 4.9, 0.44)
    }
    // Rounded alpine cabin roof
    box(shell, canvas, 0, -5.45, 0, 13.0, 0.85, 9.6)
    oval(shell, red, 0, -4.9, 0, 6.2, 0.72, 4.6, 10)
    // 4 visible alpine passengers riding inside the gondola looking out the windows!
    addPerson(shell, -3.5, -14.0, 1.65, {
      coat: 0x2b688d,
      hat: 0xffd15c,
      scarf: 0xd94226,
      scale: 2.05,
      yaw: 0.25,
      wave: true,
    })
    addPerson(shell, 0.2, -14.0, -1.75, {
      coat: 0xdc8c26,
      hat: 0x243b4a,
      scarf: 0xfff1cc,
      scale: 2.0,
      yaw: Math.PI - 0.2,
    })
    addPerson(shell, 3.6, -14.0, 1.45, {
      coat: 0x27786a,
      hat: 0xcd3a20,
      scarf: 0xffd66b,
      scale: 2.0,
      yaw: -0.35,
    })
    addPerson(shell, -1.1, -14.0, 1.8, {
      coat: 0x91446c,
      hat: 0xfff0cc,
      scarf: 0xf4b63c,
      scale: 1.85,
      yaw: 0.1,
    })
    const bakedShell = bake(shell)
    bakedShell.castShadow = bakedShell.receiveShadow = true
    // Translucent panoramic glass wrap around the open window band
    const glass = new T.Mesh(new T.BoxGeometry(12.05, 4.65, 8.6), gondolaGlass)
    glass.position.set(0, -8.15, 0)
    car.add(glass)
    car.name = 'gondola'
    queue.push({ car, side })
  }
  return (t: number) => {
    for (const { car, side } of queue) {
      const u = 0.5 + (0.5 - margin) * side * sin(t * 0.17 + 0.46)
      car.position.fromArray(point(u, side))
      car.rotation.z = 0.045 * sin(t * 1.75 + side)
    }
    if (anchor) {
      anchor.copy(queue[0].car.position)
      anchor.y -= 8.5
    }
  }
}

function crossing(parent: T.Group, dynamicParent: T.Group, x: number, height: Height, wavers: Waver[] = []) {
  const z = gorge(x)
  // Two suspended footpaths with independent deck and handrail profiles.
  const sag = (u: number) => 132 - 26 * (1 - u * u)
  for (let i = -36; i <= 36; i++) {
    const u = i / 36
    finish(
      box(parent, i % 3 ? 0xaf6437 : 0xbd7645, x, sag(u), z + u * 99, 9, 0.86, 2.65),
      'wood',
    ).rotation.x = -Math.atan((52 * u) / 99)
    for (const sign of [-1, 1]) {
      const a = x + 4.3 * sign
      if (i < 36)
        rod(parent, wood, 0.27, [a, sag(u) + 4, z + u * 99], [a, sag(u + 1 / 36) + 4, z + (i + 1) * 2.75])
      if (i % 3 === 0) {
        box(parent, wood, a, sag(u) + 1.5, z + u * 99, 0.5, 6, 0.5)
        box(parent, i % 2 ? red : canvas, a, sag(u) + 2, z + u * 99, 0.26, 2.9, 2.2)
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const p = z + side * (102 + j * 3)
      const floor = height(x, p)
      if (floor > 132) break
      box(parent, wood, x, 132, p, 9, 0.84, 3)
      if (j % 3 === 0)
        for (const sign of [-1, 1])
          box(parent, wood, x + sign * 3.7, (floor + 132) * 0.5, p, 0.85, 136 - floor, 0.85)
    }
    const gate = group(parent, x, 131, z + side * 86)
    for (const k of [-1, 1]) tube(gate, wood, k * 5, -19, 0, 1.18, 1.67, 65, 7)
    box(gate, red, 0, 12, 0, 17, 2, 3)
  }
  // Hikers crossing the swaying canyon suspension bridge (one reactive waver!)
  addWaver(
    dynamicParent,
    x - 1.2,
    sag(-0.18) + 0.45,
    z - 0.18 * 99,
    {
      coat: 0x2c6b8c,
      hat: 0xe8bc64,
      scale: 1.5,
      yaw: 0.15,
      backpack: true,
    },
    wavers,
  )
  addPerson(parent, x + 1.4, sag(0.24) + 0.45, z + 0.24 * 99, {
    coat: 0xc9492a,
    hat: 0xf4dca0,
    scale: 1.45,
    yaw: Math.PI - 0.2,
    backpack: true,
  })
}

function watchtower(parent: T.Group, x: number, z: number, h: number) {
  const base = group(parent, x, h, z)
  for (const side of [-1, 1]) {
    for (const k of [-1, 1]) {
      box(base, wood, k * 6, 18, side * 6, 1.4, 54, 1.4)
      for (let i = 0; i < 3; i++) {
        rod(base, wood, 0.56, [6 * k, 14 * i, side * 6], [-6 * k, 14 * i + 14, side * 6])
        rod(base, wood, 0.56, [6 * side, 14 * i, k * 6], [6 * side, 14 * i + 14, -k * 6])
      }
    }
  }
  const lookout = lodge(base, 0, 42, 0, red)
  box(lookout, wood, 0, -1, 0, 23, 1.5, 19)
  tube(lookout, iron, 0, 17, 0, 0.22, 0.32, 11)
  box(lookout, red, 3, 21, 0, 6, 3, 0.24)
  // Forest ranger on the lookout deck with a brass spyglass
  addPerson(lookout, 9.6, -0.2, 6.2, {
    coat: spruce,
    hat: 0x6b4226,
    scale: 1.5,
    yaw: 0.7,
    spyglass: true,
  })
}

function flock(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  count: number,
  shade: number,
  spread: number,
  leaders?: T.Vector3[],
) {
  const birds = Array.from({ length: count }, (_, i) => {
    const body = group(parent)
    oval(body, shade, 0, 0, 0, 0.5, 0.47, 1.92, 6)
    oval(body, 0xf8ad3a, 0, 0.1, -1.84, 0.27, 0.21, 0.55, 5)
    bake(body).castShadow = true
    const wings = [-1, 1].map((s) => {
      const wing = group(body)
      oval(wing, shade, s * 2.35, 0.1, 0, 2.61, 0.17, 0.82, 6)
      oval(wing, iron, s * 5, -0.12, 0.54, 1.5, 0.14, 0.58, 5).rotation.y = -s * 0.32
      bake(wing).castShadow = true
      return wing
    })
    body.scale.setScalar(0.75 + 0.21 * (i % 3))
    return { body, wings }
  })
  leaders?.push(birds[0].body.position)
  return (t: number) => {
    birds.forEach(({ body, wings }, i) => {
      const a = t * 0.21 + i * 0.23 + 1.2,
        r = spread + 12 * (i % 3)
      body.position.set(x + r * cos(a), y + i * 2.5 + 4 * sin(t * 0.94 + i), z - r * sin(a))
      body.rotation.set(0.08 * sin(t + i), a, 0.28, 'YXZ')
      const flap = 0.14 + 0.5 * sin(t * 4 + i) * (0.5 + 0.5 * sin(t * 0.91 + i))
      wings[0].rotation.z = -flap
      wings[1].rotation.z = flap
    })
  }
}

const splashMat = new T.MeshBasicMaterial({
  color: 0xeef9ff,
  transparent: true,
  opacity: 0.38,
  side: T.DoubleSide,
  depthWrite: false,
})

function pod(parent: T.Group, x: number, z: number, anchor?: T.Vector3) {
  const ringGeo = new T.RingGeometry(1.55, 2.75, 14)
  ringGeo.rotateX(-Math.PI / 2)
  const splashes = Array.from({ length: 4 }, () => {
    const m = new T.Mesh(ringGeo, splashMat)
    m.position.set(x, 0.28, z)
    parent.add(m)
    return m
  })
  const dolphins = Array.from({ length: 4 }, () => {
    const g = group(parent)
    oval(g, 0x396e8a, 0, 0, 0, 1.24, 1.18, 4.6, 9)
    oval(g, 0xc0e3da, 0, -0.44, -0.36, 1.08, 0.86, 4, 8)
    oval(g, 0x396e8a, 0, -0.18, -4.31, 0.45, 0.4, 1.55, 7)
    tube(g, 0x396e8a, 0, 1.39, 0.45, 0, 1, 2.56, 4).rotation.x = 0.51
    for (const side of [-1, 1]) {
      oval(g, 0x274c67, side * 1.18, 0, 4.63, 1.86, 0.16, 0.9, 6).rotation.y = -side * 0.42
      oval(g, 0x396e8a, side * 1.2, -0.25, -0.35, 1.52, 0.2, 0.71, 6).rotation.z = -side * 0.4
    }
    for (const side of [-1, 1]) oval(g, iron, side * 0.88, 0.28, -2.8, 0.14, 0.14, 0.14, 6)
    bake(g).castShadow = true
    g.name = 'dolphin'
    return g
  })
  return (t: number, planePos?: T.Vector3) => {
    let excite = 0
    if (planePos) {
      const dist = Math.hypot(planePos.x - x, planePos.z - z)
      excite =
        (1 - T.MathUtils.smoothstep(dist, 28, 120)) * (1 - T.MathUtils.smoothstep(planePos.y, 18, 72))
    }
    const amp = 6 + 5.2 * excite
    dolphins.forEach((g, i) => {
      const a = t * 0.46 + i * 0.32,
        r = 18 + i * 2
      // On low flyby, the pod synchronizes into a dramatic high-arcing simultaneous breach!
      const soloPhase = t * 2.2 + i * 1.4
      const syncPhase = t * 2.8 + i * 0.12
      const phase = T.MathUtils.lerp(soloPhase, syncPhase, excite)
      const px = x + r * cos(a),
        py = -1 + amp * sin(phase),
        pz = z - r * sin(a)
      g.position.set(px, py, pz)
      g.rotation.set(Math.atan2((13 + 12 * excite) * cos(phase), r * 0.46), a, 0.17, 'YXZ')
      const splash = splashes[i]
      const near = Math.exp(-py * py * 0.22)
      splash.visible = near > 0.06
      splash.position.set(px, 0.28, pz)
      splash.scale.setScalar((0.55 + (1 - near) * 1.65) * (1 + 0.55 * excite))
    })
    if (anchor) anchor.set(x, 4, z)
  }
}

// Draw each cloud of motes as a single point batch. All motion reads the
// simulation clock so taking a photo freezes every flake and lantern.
function motes(parent: T.Group, snow: boolean, rand: () => number, height: Height) {
  const points = new Float32Array((snow ? 1450 : 850) * 3)
  for (let i = 0; i < points.length; i += 3) {
    if (snow) {
      points[i] = rand() * 100 - 50
      points[i + 1] = rand() * 80
      points[i + 2] = rand() * 100 - 50
    } else {
      const a = rand() * tau,
        r = 90 + rand() * 69
      const x = -1370 + r * cos(a),
        z = 18 + 1.34 * r * sin(a)
      points[i] = x
      points[i + 1] = Math.max(height(x, z), 0) + 2 + rand() * 18
      points[i + 2] = z
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(points, 3))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: snow ? T.NormalBlending : T.AdditiveBlending,
    uniforms: { clock: { value: 0 }, strength: { value: 1 } },
    vertexShader: `uniform float clock;varying float alpha;
    void main(){
      vec3 p=position;
      float seed=position.x*.4+position.z;
      ${
        snow
          ? `
      p=mod(p+vec3(clock*1.4+sin(seed+clock),-clock*4.,clock*.6)-cameraPosition,vec3(100.,80.,100.))-vec3(50.,40.,50.);
      alpha=(1.-smoothstep(25.,40.,length(p)))*smoothstep(3.,9.,length(p));
      p+=cameraPosition;`
          : `
      p+=vec3(3.*sin(clock+seed),2.*cos(clock*.83+seed),3.*sin(clock*.64+seed));
      alpha=.54+.46*sin(seed+clock*2.);`
      }
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(${snow ? '52.' : '960.'}/max(1.,-eye.z),1.,${snow ? '5.' : '19.'});
    }`,
    fragmentShader: `uniform float strength;varying float alpha;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(${snow ? 'vec3(1.)' : 'vec3(1.,.88,.28)'},strength*alpha*(1.-smoothstep(.06,.5,d)));
      }`,
  })
  const swarm = new T.Points(geo, material)
  swarm.frustumCulled = !snow
  parent.add(swarm)
  return (t: number, strength: number) => {
    swarm.visible = strength > 0.01
    material.uniforms.clock.value = t
    material.uniforms.strength.value = strength
  }
}

function sailboat(parent: T.Group, x: number, z: number, r: number, color: number) {
  const boat = group(parent)
  oval(boat, wood, 0, 0.8, 0, 7.8, 1.85, 2.45, 10)
  oval(boat, canvas, 0, 1.55, 0, 7.4, 1.45, 2.38, 10)
  // Outrigger pontoon & crossbeams on starboard side (+Z)
  oval(boat, wood, 0.4, 0.55, 4.9, 5.4, 0.55, 0.62, 8)
  for (const bx of [-2.2, 2.4]) rod(boat, wood, 0.16, [bx, 1.85, 1.8], [bx, 0.95, 4.9])
  // Deck cabin box & bowsprit
  box(boat, wood, -1.6, 2.55, 0, 3.2, 1.15, 2.2)
  taperRod(boat, wood, 0.18, 0.08, [5.8, 1.9, 0], [9.8, 3.1, 0], 6)
  taperRod(boat, wood, 0.28, 0.14, [0.4, 1.5, 0], [0.4, 16.5, 0], 7)
  rod(boat, wood, 0.13, [0.4, 4.2, 0], [-6.6, 4.5, 0])
  rod(boat, iron, 0.06, [9.5, 3.0, 0], [0.4, 15.6, 0])
  for (const side of [-1, 1]) {
    const sail = new T.BufferGeometry()
    sail.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        side > 0
          ? [0.7, 4.1, 0, 9.2, 3.2, 0, 0.7, 15.2, 0]
          : [0.1, 4.4, 0, -6.4, 4.6, 0, 0.1, 15.8, 0],
        3,
      ),
    )
    mesh(boat, sail, side < 0 ? color : 0xfff4d2, 0, 0, 0)
  }
  ring(boat, 0xe3a547, 0.4, 16.4, 0, 0.35, 0.08, 5, 8)
  // Sailor steering the outrigger boat
  addPerson(boat, -4.4, 1.9, 0, {
    coat: color === red ? 0x2a6988 : 0xd88828,
    hat: 0xf4dca0,
    scale: 1.25,
    yaw: Math.PI / 2,
  })
  boat.name = 'outrigger'
  const bakedBoat = bake(boat)
  bakedBoat.castShadow = bakedBoat.receiveShadow = true
  return (t: number) => {
    const a = t * 0.17 + x
    boat.position.set(x + r * cos(a), 0.12 * sin(t * 1.8), z - r * sin(a))
    boat.rotation.set(0.06 * cos(t), a + Math.PI / 2, 0.04 * sin(t * 1.7), 'YXZ')
  }
}

export function outposts(
  scene: T.Scene,
  height: Height,
  uniforms: Record<string, T.IUniform>,
  foliage: T.MeshStandardMaterial,
  flocks: import('./soundscape').Flocks,
  anchors?: { tramway?: T.Vector3; dolphins?: T.Vector3 },
  wavers: Waver[] = [],
) {
  const regions = Array.from({ length: 4 }, () => group(scene))
  const [north, south, east, west] = regions
  const [snow, sea, rock, woods] = regions.map((r) => group(r))
  let seed = 921
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const animate: ((t: number, planePos?: T.Vector3) => void)[] = [
    tramway(north, snow, height, -945, -132, 96, anchors?.tramway, wavers),
    tramway(north, snow, height, -1410, -228, 233, undefined, wavers),
    flock(north, 46, 177, -1090, 5, 0x373744, 64),
    flock(south, -48, 46, 1040, 7, 0xfffae3, 70, flocks.gulls),
    flock(south, 104, 57, 1530, 6, 0xfffae3, 87, flocks.gulls),
    pod(south, -10, 911, anchors?.dolphins),
    pod(south, 11, 1328),
    sailboat(south, 0, 853, 26, red),
    sailboat(south, 36, 1224, 42, spruce),
    sailboat(south, -98, 1590, 46, red),
    flock(east, 1045, 139, gorge(1045), 4, 0x582d22, 54),
    flock(east, 1475, 145, gorge(1475), 5, 0x693b20, 62),
    flock(west, -1020, 81, 16, 7, 0xfff1c4, 54, flocks.woodland),
    flock(west, -1370, 62, 54, 6, 0xfff1c4, 59, flocks.woodland),
  ]
  for (let j = 0; j < 25; j++) {
    const a = (tau * j) / 25
    const x = 68 * cos(a),
      z = -1380 + 89 * sin(a)
    const shard = group(snow, x, 0, z)
    shard.rotation.y = a
    shard.scale.setScalar(0.32 + 0.79 * rand())
    for (const side of [-1, 0, 1]) {
      const h = 9 + rand() * 13
      tube(shard, side === 0 ? 0x72bbd8 : 0xabdeed, side * 5, h * 0.26, 0, 0.6, 6, h, 5).rotation.z =
        side * -0.35
    }
  }
  for (const z of [-1360, -1400, -1430]) {
    for (const s of [-1, 1]) {
      const x = s * 68,
        h = height(x, z)
      tube(snow, 0x85cddd, x, h + 5, z, 1, 11, 23, 5).rotation.z = s * 0.25
    }
  }
  for (const [x, z, direction] of [
    [134, 1016, -1],
    [-174, 1199, 1],
    [138, 1628, -1],
  ]) {
    const pier = group(sea, x, 4, z)
    pier.rotation.y = direction > 0 ? Math.PI : 0
    box(pier, wood, 0, 0, 0, 6, 1, 105)
    for (let i = 0; i < 5; i++) {
      const offset = i * 19 - 38
      for (const k of [-1, 1]) tube(pier, wood, k * 3, -4, offset, 0.41, 0.5, 12, 6)
      const hut = lodge(pier, -18, 1, offset, [spruce, red, 0xf4ae30, 0x3e78a1, red][i], Math.PI / 2)
      if (i % 2) {
        const skiff = group(pier, -29, -3.3, offset)
        oval(skiff, red, 0, 0, 0, 2, 1, 6, 8)
        oval(skiff, canvas, 0, 0.57, 0, 1.8, 0.55, 5.7, 8)
        box(skiff, wood, 0, 1.16, 0, 3.75, 0.21, 1)
      }
      box(hut, wood, 0, -0.55, 11, 4, 0.66, 11)
      for (const k of [-1, 1]) for (const s of [-1, 1]) tube(hut, wood, k * 7, -6, s * 5, 0.7, 0.96, 13, 6)
      // Festive floating-market overhead lantern garland & colorful stall canopy along pier
      for (const k of [-1, 1]) tube(pier, wood, k * 2.8, 3.8, offset, 0.16, 0.2, 7.6, 5)
      rod(pier, wood, 0.08, [-2.8, 7.2, offset], [2.8, 7.2, offset])
      finish(box(pier, i % 2 ? 0xffc652 : 0xff7b42, 0, 6.4, offset, 0.95, 1.35, 0.95), 'lit')
      if (i % 2 === 0) {
        box(pier, [spruce, 0xf4ae30, red][Math.floor(i / 2) % 3], 4.6, 3.6, offset, 4.2, 0.32, 7.5).rotation.z = -0.22
        box(pier, wood, 4.6, 1.2, offset, 2.4, 1.4, 5.2)
      }
      if (i === 1) {
        addPerson(pier, 0.8, 0.55, offset + 4, {
          coat: 0xd9872b,
          hat: 0xf5de9d,
          scale: 1.45,
          yaw: Math.PI / 2,
          fishing: true,
        })
      } else if (i === 3) {
        const dirSign = direction > 0 ? -1 : 1
        addWaver(
          south,
          x + dirSign * 0.8,
          4 + 0.55,
          z + dirSign * (offset + 4),
          {
            coat: 0x2c6e8e,
            hat: 0xf5de9d,
            scale: 1.45,
            yaw: -0.4,
          },
          wavers,
        )
      }
    }
  }
  crossing(rock, east, 984, height, wavers)
  crossing(rock, east, 1462, height, wavers)
  for (let i = 0; i < 105; i++) {
    const x = 860 + rand() * 900,
      z = gorge(x) + (i % 2 ? 1 : -1) * (103 + rand() * 221),
      y = height(x, z)
    const size = 6 + rand() * 18,
      h = 12 + rand() * 39
    if ((abs(x - 984) < 22 || abs(x - 1462) < 22 || abs(x - 1235) < 28) && abs(z - gorge(x)) < 154) continue
    // Stepped stratified terracotta-ochre mesa formations
    finish(tube(rock, 0xa84d2c, x, y + h * 0.2, z, size * 0.88, size * 1.08, h * 0.44, 15),'sandstone')
    finish(tube(rock, 0xc76338, x, y + h * 0.56, z, size * 0.68, size * 0.84, h * 0.36, 15),'sandstone')
    finish(tube(rock, 0xe39054, x, y + h * 0.82, z, size * 0.78, size * 0.64, h * 0.16, 15),'sandstone')
    finish(tube(rock, 0xf0b274, x, y + h * 0.94, z, size * 0.72, size * 0.76, 2.6, 15),'sandstone')
  }
  for (const [x, z] of [
    [-965, 103],
    [-1240, -50],
    [-1540, 35],
  ])
    watchtower(woods, x, z, height(x, z) - 1)
  for (let i = 0; i < 320; i++) {
    const x = 849 + rand() * 953,
      z = gorge(x) + (i % 2 ? 1 : -1) * (23 + rand() * 22)
    const cactus = group(rock, x, height(x, z) - 0.8, z)
    cactus.scale.setScalar(0.6 + rand() * 0.9)
    tube(cactus, 0x4e8245, 0, 3, 0, 0.45, 0.65, 7, 6)
    for (const side of [-1, 1]) {
      const y = 3 + 0.75 * side
      rod(cactus, 0x5d934b, 0.34, [0, y, 0], [0.5 * side, y + 0.6, side])
      tube(cactus, 0x5d934b, 0.5 * side, y + 1.45, side, 0.28, 0.38, 2, 5)
    }
  }
  const flakes = motes(north, true, rand, height),
    flies = motes(west, false, rand, height)
  const autumn = new T.InstancedMesh(autumnGroveModel().geometry, foliage, 800)
  const tree = new T.Object3D()
  autumn.count = 0
  for (let i = 0; i < 800; i++) {
    const x = -820 - rand() * 920,
      z = rand() * 660 - 330,
      y = height(x, z)
    if (
      y < 3 ||
      y > 47 ||
      [
        [-965, 103],
        [-1240, -50],
        [-1540, 35],
      ].some(([a, b]) => Math.hypot(x - a, z - b) < 22)
    )
      continue
    tree.position.set(x, y - 2, z)
    tree.scale.setScalar(0.8 + rand() * 1.4)
    tree.rotation.y = rand() * tau
    tree.updateMatrix()
    autumn.setMatrixAt(autumn.count, tree.matrix)
    autumn.setColorAt(autumn.count++, new T.Color().setRGB(1, 0.25 + 0.65 * rand(), 0.35))
  }
  west.add(autumn)

  // ==========================================================================
  // Frontier Fly-Through Landmarks & Signature Wonders (All 4 Outer Biomes)
  // ==========================================================================
  // 1. North (霜冠雪山): Glacial Lake Aurora Village, Polar Beacons & Frozen Waterfall
  for (const [cx,cz,ang] of chaletSites) {
    const chY = Math.max(height(cx+7.5*Math.sin(ang), cz+7.5*Math.cos(ang)), 2)
    const chalet = lodge(snow, cx, chY, cz, 0xdceeff, ang)
    const porch=facingZ(chalet)
    frontage(porch,7.5,0,10)
    stairs(porch,height,7.5,.6,3.9,2.4,true)
    wallLight(porch,6.34,4,2.3,.6)
    for(const side of [-1,1]) oval(porch,0xe7f2fa,7.28,.58,side*5.68,.78,.47,3.35,8)
    finish(box(chalet,0x796e65,0,-6,0,16.35,12.04,12.38),'stone')
  }
  for (const [bx, bz] of [
    [-60, -1318],
    [56, -1318],
  ]) {
    const by = Math.max(height(bx, bz), 1)
    tube(snow, wood, bx, by + 7, bz, 0.9, 1.35, 16, 7)
    finish(box(snow, 0xffd066, bx, by + 16.2, bz, 2.2, 3.0, 2.2), 'lit')
    tube(snow, red, bx, by + 18.8, bz, 0.2, 2.4, 2.4, 6)
  }
  // Frozen glacial waterfall cascading down the north icy cliff wall into the lake
  for (let i = -3; i <= 3; i++) {
    const fx = i * 7.2
    const fz = -1476 + Math.abs(i) * 4.5
    const fy = height(fx, fz)
    const fh = Math.max(24, fy + 10)
    tube(snow, i % 2 ? 0x99d9ed : 0xd8f3ff, fx, fh * 0.45, fz, 2.4, 4.6, fh, 6).rotation.x = 0.24
  }

  // 2. South (琉璃群岛): Natural Fly-Through Sea Arch (28, 0, 1145) & Shallow Coral Reefs
  const seaArch = group(sea, 28, 0, 1145)
  for (const s of [-1, 1]) {
    tube(seaArch, 0xd9bf8c, s * 29, 10, 0, 7.5, 12.5, 28, 7)
    tube(seaArch, 0xbfa376, s * 26, 26, 0, 6.4, 8.2, 14, 7)
  }
  for (let j = 0; j < 11; j++) {
    const a = ((j + 0.5) * Math.PI) / 11
    const ax = 28 * cos(a),
      ay = 16 + 24 * sin(a)
    box(seaArch, j % 2 ? 0xd9be8a : 0xc5a87a, ax, ay, 0, 9.5, 6.2, 13.5).rotation.z = a - Math.PI / 2
    if (j >= 3 && j <= 7) {
      oval(seaArch, 0x5ba85a, ax, ay + 4.4, 0, 6.8, 2.6, 7.2, 6)
    }
  }
  // Miniature windswept palm perched atop the natural sea arch
  taperRod(seaArch, 0x8f5b33, 0.55, 0.28, [5, 42, 0], [8, 51, 0], 5)
  for (let k = 0; k < 5; k++) {
    const lg = group(seaArch, 8, 51, 0)
    lg.rotation.y = (k * tau) / 5
    oval(lg, k % 2 ? 0x3b8757 : 0x67a545, 2.6, 0.2, 0, 3.2, 0.25, 0.9, 5).rotation.z = -0.25
  }
  // Colorful shallow-water coral reefs ringing the turquoise lagoon
  const coralColors = [0xf27961, 0xf6b94c, 0x4cc4a6, 0xe86b8b]
  for (let i = 0; i < 36; i++) {
    const a = i * 2.39996
    const cx = (i % 2 ? 1 : -1) * (42 + (i % 5) * 32)
    const cz = 880 + (i * 21) % 720
    if (height(cx, cz) > -0.6 || height(cx, cz) < -5.8) continue
    oval(sea, coralColors[i % 4], cx, -1.1, cz, 4.5 + (i % 3) * 2.4, 1.3, 3.8 + (i % 4) * 1.8, 6).rotation.y = a
  }

  // 3. East (丹霞峡谷): Natural Red-Rock Canyon Arch (1235, gorge(1235)) & Animated Cliff Waterfall
  const czArch = gorge(1235)
  const redArch = group(rock, 1235, 0, czArch)
  for (let j = 0; j < 13; j++) {
    const a = ((j + 0.5) * Math.PI) / 13
    const az = 68 * cos(a),
      ay = 52 + 64 * sin(a)
    finish(box(redArch, j % 2 ? 0xc55b35 : 0xdc7a48, 0, ay, az, 16.5, 11.5, 17.5),'sandstone').rotation.x = -(a - Math.PI / 2)
  }
  // Animated cascading waterfall down the northern canyon cliff near x = 1142
  const wfX = 1142,
    wfZ = gorge(wfX) - 52
  const wfUniforms = { clock: { value: 0 } }
  const wfMesh = new T.Mesh(
    new T.PlaneGeometry(14, 112, 4, 12),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: wfUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float clock;
        varying vec2 vUv;
        void main() {
          float yDown = vUv.y + clock * 0.58;
          float ribbons = 0.5 + 0.5 * sin(vUv.x * 28.0 + sin(yDown * 5.0) * 0.55);
          float fine = 0.5 + 0.5 * sin(vUv.x * 54.0 - yDown * 6.5 + 1.5);
          float drift = 0.5 + 0.5 * sin(yDown * 18.0 + vUv.x * 11.0);
          float streak = smoothstep(0.28, 0.92, ribbons * 0.58 + fine * 0.26 + drift * 0.16);
          float edge = pow(sin(vUv.x * 3.14159), 0.75);
          float vFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
          vec3 col = mix(vec3(0.72, 0.92, 0.98), vec3(1.0), streak * 0.8);
          gl_FragColor = vec4(col, edge * vFade * (0.48 + 0.38 * streak));
        }
      `,
    }),
  )
  wfMesh.position.set(wfX, 54, wfZ)
  east.add(wfMesh)
  const wfPool = new T.Mesh(
    new T.RingGeometry(4, 13, 18).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xeef9ff, transparent: true, opacity: 0.45, depthWrite: false }),
  )
  wfPool.position.set(wfX, 0.4, wfZ + 4)
  east.add(wfPool)
  animate.push((t: number) => {
    wfUniforms.clock.value = t
    wfPool.scale.setScalar(0.92 + 0.14 * sin(t * 4.2))
  })

  // 4. West (杉海森林): Ancient Spirit Tree, Mossy Shrine Gate & Hidden Firefly Lake Boathouse
  const stX = -1370,
    stZ = -114,
    stY = Math.max(height(stX, stZ), 2)
  const spirit = group(woods, stX, stY - 2, stZ)
  taperRod(spirit, 0x5c3620, 6.2, 3.6, [0, 0, 0], [0, 28, 0], 9)
  // Buttressed roots + glowing golden-moss spirit veins along trunk
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6
    taperRod(spirit, 0x5c3620, 2.2, 0.8, [cos(a) * 4.2, 8, sin(a) * 4.2], [cos(a) * 12.5, -1, sin(a) * 12.5], 6)
    taperRod(spirit, 0x6b3e24, 2.0, 0.9, [0, 24, 0], [cos(a) * 16.5, 38 + (k % 2) * 5, sin(a) * 16.5], 6)
    finish(box(spirit, 0xffd166, cos(a) * 14.5, 31 + (k % 2) * 3, sin(a) * 14.5, 1.1, 1.8, 1.1), 'lit')
  }
  for (let k = 0; k < 7; k++) {
    const a = (k * tau) / 7
    oval(spirit, k % 2 ? 0x2f7d58 : 0x4ca160, cos(a) * 15, 42 + (k % 3) * 3, sin(a) * 15, 12.5, 8.5, 11.5, 8)
  }
  oval(spirit, 0xe8b24c, 0, 51, 0, 14.5, 9.2, 13.5, 9)
  // Vermilion woodland shrine gate (鸟居) + glowing stone lanterns beside the Spirit Tree
  const gate = group(woods, stX, stY, stZ + 22)
  for (const s of [-1, 1]) {
    tube(gate, red, s * 5.2, 6.2, 0, 0.58, 0.72, 12.5, 7)
    finish(box(gate, 0xffce5c, s * 8.4, 3.4, 2.2, 1.1, 1.4, 1.1), 'lit')
    tube(gate, 0x9b9282, s * 8.4, 1.4, 2.2, 0.65, 0.95, 2.8, 6)
  }
  box(gate, red, 0, 12.4, 0, 15.6, 1.25, 1.45)
  box(gate, red, 0, 9.8, 0, 11.4, 0.75, 0.85)
  // Hidden wooden lakeside boathouse & lantern jetty on the eastern edge of the firefly lake
  const bh = lodge(woods, -1286, 2.2, 22, spruce, -Math.PI / 2)
  box(bh, wood, 0, -4, 0, 15, 8, 11)
  box(woods, wood, -1303, 1.6, 22, 18, 0.65, 6.5)
  finish(box(woods, 0xffcf60, -1311, 5.2, 24.5, 0.95, 1.35, 0.95), 'lit')
  tube(woods, wood, -1311, 2.8, 24.5, 0.2, 0.25, 4.5, 6)

  for (const decor of [snow, sea, rock, woods]) {
    const batch = bake(decor, architecture(uniforms))
    batch.castShadow = batch.receiveShadow = true
  }
  return (t: number, eye: T.Vector3, dark: number, rain: number, planePos?: T.Vector3) => {
    north.visible = eye.z < 220
    south.visible = eye.z > -220
    east.visible = eye.x > -220
    west.visible = eye.x < 220
    flakes(t, T.MathUtils.smoothstep(-eye.z, 735, 930) * (0.38 + 0.62 * rain))
    flies(t, dark * (1 - rain))
    for (const move of animate) move(t, planePos)
  }
}
