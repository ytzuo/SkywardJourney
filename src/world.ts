import * as T from 'three'
import { group, mesh, tube, box, rod, oval, bake, matte, V, tau } from './shapes'

export type Subject = {
  id: string
  name: string
  kind: '山河志' | '万物志'
  hint: string
  description: string
  point: T.Vector3
}
export const clamp = T.MathUtils.clamp
const { sin, cos, abs, max, pow, hypot } = Math
const bump = (x: number, z: number, r: number) => Math.exp(-(x * x + z * z) / (r * r))
export function ground(x: number, z: number) {
  const river = abs(x - 48 * sin(z * 0.012)) - 106 - 24 * cos(z * 0.023)
  const rise = max(river, abs(z) - 465)
  const hills = 26 + 13 * sin(x * 0.032 + z * 0.023) + 9 * cos(z * 0.049) + 13 * sin(x * 0.012 - z * 0.025)
  return (
    -6 +
    clamp((rise + 20) / 75, 0, 1) * (10 + hills * 0.75) +
    max(0, rise - 140) * 0.39 +
    23 * bump(x - 119, z - 105, 48) +
    24 * bump(x + 70, z + 285, 43) +
    17 * bump(x + 155, z - 100, 58) +
    14 * bump(x - 75, z - 402, 45)
  )
}

export function valley(scene: T.Scene) {
  let state = 4121
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const pick = (a: number[]) => a[Math.floor(random() * a.length)]
  const items: Subject[] = []
  function add(
    id: string,
    name: string,
    kind: Subject['kind'],
    hint: string,
    description: string,
    x: number,
    y: number,
    z: number,
  ) {
    const target = { id, name, kind, hint, description, point: new V(x, y, z) }
    items.push(target)
    return target
  }
  const light = new T.DirectionalLight(0xffe2b1, 2.22)
  light.position.set(-260, 410, 192)
  scene.add(light, new T.HemisphereLight(0xfff8e6, 0xffd1b1, 1.62))
  scene.fog = new T.FogExp2(0xffebca, 0.00118)
  const sky = new T.Mesh(
    new T.SphereGeometry(2100, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;
    void main(){vec3 dir=normalize(v);float h=max(0.,dir.y);
    vec3 col=mix(vec3(1.,.855,.625),vec3(.39,.755,.855),smoothstep(-.04,.32,h));
    col=mix(col,vec3(.105,.42,.71),smoothstep(.22,.9,h));
    float d=distance(dir,normalize(vec3(.53,.235,-1.)));
    col+=vec3(.49,.325,.12)*exp(-d*5.)+vec3(.85,.83,.59)*(1.-smoothstep(.06,.065,d));
    gl_FragColor=vec4(col,1.);}`,
    }),
  )
  scene.add(sky)
  // Shared triangular terrain, sampled at the same coordinates as surface objects.
  const pos: number[] = [],
    rgb: number[] = []
  const color = new T.Color()
  function tri(a: number[], b: number[], c: number[], tint: number, gain = 1) {
    pos.push(...a, ...b, ...c)
    color.setHex(tint).multiplyScalar(gain)
    for (let j = 0; j < 3; j++) rgb.push(color.r, color.g, color.b)
  }
  const land = (x: number, z: number) => [x, ground(x, z), z]
  function face(a: number[], b: number[], c: number[]) {
    const h = (a[1] + b[1] + c[1]) / 3
    const x = a[0],
      z = a[2]
    const patch = sin(0.04 * x + 0.025 * z) + cos(0.034 * z - 0.02 * x)
    const hue =
      h < 1.9
        ? 0xe4c388
        : h > 119
          ? 0x748789
          : h > 76
            ? 0x629272
            : patch < -0.6
              ? 0x76a453
              : patch > 0.72
                ? 0xb9be50
                : 0x9db94f
    tri(a, b, c, hue, 0.81 + 0.16 * random())
  }
  for (let x = -860; x < 860; x += 10)
    for (let z = -860; z < 860; z += 10) {
      const a = land(x, z),
        b = land(x + 10, z),
        c = land(x + 10, z + 10),
        d = land(x, z + 10)
      face(a, d, b)
      face(d, c, b)
    }
  // Irregular rings of foothills and snow-capped peaks.
  for (let i = 0; i < 55; i++) {
    const angle = (tau * i) / 55,
      r = 787 + random() * 210
    const x = r * sin(angle),
      z = r * cos(angle),
      h = 146 + random() * 185
    const apex = [x, h, z]
    let last: number[][] = []
    for (let j = 0; j <= 4; j++) {
      const row: number[][] = []
      for (let k = 0; k < 10; k++) {
        const a = (k * tau) / 10,
          rad = j * 42 * (0.81 + random() * 0.35)
        row.push(
          j === 0 ? apex : [x + rad * sin(a), h * (1 - j * 0.26 + (random() - 0.5) * 0.2), z + rad * cos(a)],
        )
      }
      if (j)
        for (let k = 0; k < 10; k++) {
          const q = (k + 1) % 10
          const col = j === 1 && h > 243 ? 0xfff7e6 : pick([0x547390, 0x67839a, 0x59798b, 0x6d8b9c])
          tri(last[k], row[k], row[q], col)
          if (j > 1) tri(last[k], row[q], last[q], col)
        }
      last = row
    }
  }
  const landGeo = new T.BufferGeometry()
  landGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  landGeo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const terrain = new T.Mesh(landGeo, matte)
  scene.add(terrain)
  const water = new T.Mesh(
    new T.PlaneGeometry(1700, 1700, 32, 32),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec3 world;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `varying vec3 world; uniform float clock;
    void main(){vec2 p=world.xz;
    float dist=distance(world,cameraPosition);
    float w=sin(.37*p.x+sin(p.y*.4)+clock)*sin(p.y*2.+.4*clock)*cos(p.y*.91+clock);
    vec3 col=mix(vec3(.09,.56,.63),vec3(.33,.79,.76),.55+.25*cos(p.x*.064+p.y*.024)+.12*sin(.06*p.y)+.125*w);
    col+=smoothstep(.62,.86,w)*vec3(.7,.8,.68);
    gl_FragColor=vec4(mix(col,vec3(1.,.91,.78),1.-exp(-.0000024*dist*dist)),1.);}`,
    }),
  )
  water.rotation.x = -Math.PI / 2
  scene.add(water)
  const clouds = group(scene)
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4,
      r = 425 + random() * 805
    const x = r * sin(a),
      z = r * cos(a),
      y = 145 + random() * 175
    for (let j = -3; j <= 3; j++) {
      const size = (4 - abs(j)) * (6 + random() * 9)
      oval(
        clouds,
        0xfff9e9,
        x + j * 32,
        y + size * 0.36,
        z + random() * 29,
        32 + size * 0.6,
        size * 0.74,
        40,
        8,
      )
    }
  }
  bake(clouds)
  // Reuse a handful of tree models for the entire valley.
  const models = [0x175746, 0x286444, 0x43854d, 0x809634, 0xe8a03a, 0xd96a2c].map((leaf, i) => {
    const g = group()
    tube(g, 0x704728, 0, 1, 0, 0.18, 0.32, 3, 5)
    if (i < 3) {
      for (let j = 0; j < 3; j++) tube(g, leaf, 0, 2.4 + j * 1.32, 0, 0, 1.8 - j * 0.37, 3.65 - j * 0.35, 7)
    } else oval(g, leaf, 0, 3.38, 0, 1.79, 2.37, 1.74, 7)
    return bake(g)
  })
  for (let j = 0; j < models.length; j++) {
    const count = j < 3 ? 890 : 185
    const pines = new T.InstancedMesh(models[j].geometry, matte, count)
    pines.count = 0
    const temp = new T.Object3D()
    for (let i = 0; i < count; i++) {
      const x = (random() - 0.5) * 1140,
        z = (random() - 0.5) * 1180,
        h = ground(x, z)
      if (
        h < 1 ||
        h > 104 ||
        hypot(x - 119, z - 105) < 26 ||
        hypot(x + 155, z - 100) < 27 ||
        hypot(x + 70, z + 285) < 22 ||
        abs(z + 90) < 9 ||
        hypot(x - 75, z - 402) < 26
      )
        continue
      temp.position.set(x, h - 1, z)
      temp.rotation.y = random() * tau
      temp.scale.setScalar(0.72 + random() * 2.24)
      temp.updateMatrix()
      pines.setMatrixAt(pines.count++, temp.matrix)
    }
    scene.add(pines)
  }
  const fixed = group(scene),
    plaster = 0xffe0aa,
    tile = 0xb6361c,
    wood = 0x653820,
    glass = 0x234458
  function house(x: number, z: number, s: number) {
    const g = group(fixed, x, ground(x, z), z)
    g.scale.setScalar(s)
    g.rotation.y = random() - 0.5
    box(g, plaster, 0, 1, 0, 8, 7, 6)
    for (const side of [-1, 1]) {
      box(g, tile, 0, 5.28, side * 1.78, 9, 0.5, 4.54).rotation.x = side * 0.57
      box(g, glass, side * 2.46, 2.56, 3.02, 1.18, 1.36, 0.12)
    }
    box(g, wood, 0, 1.67, 3.04, 1.42, 3.44, 0.12)
    box(g, plaster, 2, 6, 0, 0.72, 3, 0.74)
  }
  const millY = ground(119, 105)
  const mill = group(fixed, 119, millY, 105)
  mill.rotation.y = -0.43
  tube(mill, plaster, 0, 8, 0, 5.7, 9, 25)
  tube(mill, tile, 0, 24, 0, 0.3, 7.4, 8)
  tube(mill, wood, 0, 11, 0, 7.66, 7.66, 1)
  box(mill, wood, 0, 3, 8.4, 3, 6, 0.8)
  const sail = group(scene, 119, millY + 18, 105)
  sail.rotation.y = -0.43
  const blades = group(sail, 0, 0, 8.6)
  for (let j = 0; j < 4; j++) {
    const arm = group(blades)
    arm.rotation.z = (tau * j) / 4
    box(arm, wood, 0, 8.5, 0, 0.6, 17, 0.65)
    box(arm, 0xffedbc, 1.66, 10.46, 0, 2.84, 12.94, 0.24)
    for (let k = 0; k < 6; k++) box(arm, wood, 1.69, 4.16 + k * 2.47, 0.2, 3.14, 0.17, 0.19)
  }
  oval(blades, tile, 0, 0, 0, 1.65, 1.65, 1.65)
  bake(blades)
  add(
    'mill',
    '风车牧场',
    '山河志',
    '从起点向右看，风车就立在金色的坡地上。',
    '清晨第一阵湖风吹过山坡，磨坊的叶片便开始转动。',
    119,
    millY + 18,
    105,
  )
  for (let i = 0; i < 28; i++) {
    const x = (i % 2 ? 1 : -1) * (172 + random() * 88),
      z = 20 + random() * 220
    if (ground(x, z) > 3) house(x, z, 1 + random() * 0.75)
  }
  const bridge = group(fixed, -36, 0, -90)
  box(bridge, 0xad8360, 0, 23, 0, 306, 3.5, 11)
  for (const s of [-1, 1]) box(bridge, 0xe4ba85, 0, 25, s * 5, 306, 1.68, 1)
  for (let i = -3; i <= 3; i++) {
    const x = i * 44
    box(bridge, 0xb6906f, x - 22, 8, 0, 6, 28, 11)
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) * Math.PI) / 12
      box(
        bridge,
        j % 2 ? 0xe4bd90 : 0xd7af81,
        x + 19 * cos(a),
        3 + 18 * sin(a),
        0,
        5.9,
        4.6,
        11.3,
      ).rotation.z = a - Math.PI / 2
    }
  }
  add(
    'arch',
    '七孔石桥',
    '山河志',
    '沿湖向北飞，石拱横跨两岸。',
    '桥拱在湖中投下七道弯月，老飞行员常在这里练习低空飞行。',
    -36,
    20,
    -90,
  )
  const towerY = ground(-70, -285)
  const tower = group(fixed, -70, towerY, -285)
  for (let j = 0; j < 5; j++)
    tube(tower, j % 2 ? tile : plaster, 0, j * 7, 0, 7 - j * 0.73, 7.73 - j * 0.73, 7.1)
  tube(tower, wood, 0, 32, 0, 6, 6, 1.8)
  tube(tower, 0xffc14c, 0, 35, 0, 3.6, 3.6, 6)
  tube(tower, tile, 0, 40, 0, 0.35, 5.6, 5)
  add(
    'light',
    '白帆灯塔',
    '山河志',
    '越过石桥，向北岸的湖心小岛飞去。',
    '红白相间的塔身，是穿越山雾后最先映入眼帘的航标。',
    -70,
    towerY + 26,
    -285,
  )
  const balloon = group(scene, -118, 158, -25)
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14
    mesh(
      balloon,
      new T.SphereGeometry(14, 3, 16, a, tau / 14),
      i % 2 ? 0xffbc50 : 0xb42b1a,
      0,
      0,
      0,
    ).scale.y = 1.21
  }
  tube(balloon, wood, 0, -16, 0, 6, 2.5, 5)
  box(balloon, wood, 0, -22, 0, 4, 3, 4)
  for (const s of [-1, 1]) rod(balloon, wood, 0.15, [s * 2, -21, 0], [s * 3, -17, 0])
  bake(balloon)
  const aerostat = add(
    'balloon',
    '逐日号气球',
    '山河志',
    '寻找西岸上空的红黄条纹。',
    '逐日号只在风平浪静时升空，吊篮里总带着一张旧航图。',
    -118,
    158,
    -25,
  )
  // Branching antlers distinguish the guardian from the grazing herd.
  function stag(x: number, z: number, s: number) {
    const g = group(fixed, x, ground(x, z), z)
    g.scale.setScalar(s)
    const coat = 0x9c5023,
      gold = 0xffce68
    oval(g, coat, 0, 2.4, 0, 2.16, 0.92, 0.89)
    oval(g, coat, 1.62, 3.2, 0, 0.7, 1.5, 0.63).rotation.z = -0.42
    oval(g, coat, 2.49, 4.42, 0, 1, 0.59, 0.55)
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) rod(g, coat, 0.19, [1.34 * j, 2.12, k * 0.44], [1.55 * j, -0.2, k * 0.55])
      rod(g, gold, 0.13, [2.19, 4.66, 0], [1.12, 6.52, 1.6 * k])
      for (let i = 0; i < 3; i++)
        rod(
          g,
          gold,
          0.085,
          [2 - i * 0.38, 5.04 + i * 0.61, k * (0.34 + i * 0.51)],
          [2.5 - i * 0.38, 6.1 + i * 0.56, k * (0.52 + i * 0.6)],
        )
      oval(g, iron, 2.71, 4.58, 0.48 * k, 0.095, 0.11, 0.115)
    }
  }
  const iron = 0x24252b
  stag(-155, 100, 4.25)
  stag(-138, 103, 1.33)
  stag(-175, 112, 1.56)
  add(
    'deer',
    '金角白尾鹿',
    '万物志',
    '西岸的草坡上，金色的鹿角高过树梢。',
    '头鹿面朝湖面，在它低头饮水前，幼鹿总会先一步跑到岸边。',
    -155,
    ground(-155, 100) + 14,
    100,
  )
  bake(fixed)
  const birds = Array.from({ length: 10 }, (_, i) => {
    const g = group(scene),
      c = i === 9 ? 0x502c19 : 0xfff5da
    oval(g, c, 0, 0, 0, 0.27, 0.29, 1.09)
    oval(g, 0xeb9826, 0, 0, -1.04, 0.19, 0.12, 0.39)
    const wings = [-1, 1].map((k) => {
      const pivot = group(g)
      oval(pivot, c, k * 1.11, 0, 0, 1.28, 0.092, 0.54, 7)
      oval(pivot, iron, k * 2.43, -0.09, 0.27, 0.94, 0.08, 0.36, 7).rotation.y = -k * 0.29
      return pivot
    })
    g.scale.setScalar(i === 9 ? 2.6 : 1.2)
    return { g, wings }
  })
  const gulls = add(
    'gulls',
    '银翼湖鸥',
    '万物志',
    '起飞后直视前方，白色鸟群正在湖面上空盘旋。',
    '银灰色的翼尖掠过水面时，整支队伍会一起改变航向。',
    0,
    0,
    0,
  )
  const eagle = add(
    'eagle',
    '山地金雕',
    '万物志',
    '风车东北方，抬头寻找独自盘旋的褐色大鸟。',
    '金雕在山坡上方展开双翼，乘着暖气流缓缓升高。',
    0,
    0,
    0,
  )
  const ray = group(scene)
  oval(ray, 0x36597c, 0, 0, 0, 7, 2.2, 12)
  oval(ray, 0xffeed0, 0, -0.94, 0, 6.8, 1.56, 11.7)
  for (const s of [-1, 1]) {
    oval(ray, 0x457798, 9 * s, 0, 1, 12, 0.84, 6, 10).rotation.y = -s * 0.31
    oval(ray, 0xffcf7c, 4 * s, -0.05, -8, 0.64, 0.6, 0.67)
    oval(ray, 0xffefcf, 4 * s, 0, -11, 1, 0.99, 4)
  }
  rod(ray, 0x294768, 0.43, [0, 0, 8], [0, 1, 29])
  bake(ray)
  const manta = add(
    'ray',
    '云海飞鳐',
    '万物志',
    '回头朝南飞，南端云下有一道宽阔的蓝色身影。',
    '它的双翼会拨开薄云。湖边渔民把这道影子当作晴天的预兆。',
    0,
    0,
    0,
  )
  return {
    items,
    terrain,
    animate(t: number, camera: T.Camera) {
      sky.position.copy(camera.position)
      water.material.uniforms.clock.value = t
      blades.rotation.z = t * 0.47 + 0.6
      clouds.rotation.y = t * 0.0015
      balloon.position.y = 158 + 4 * sin(t * 0.36)
      aerostat.point.copy(balloon.position)
      birds.forEach(({ g, wings }, i) => {
        const a = t * 0.174 + 0.2
        if (i === 9) {
          g.position.set(158 + 91 * sin(a), 111 + 10 * sin(0.52 * t), -54 + 91 * cos(a))
          g.rotation.y = a - Math.PI / 2
          eagle.point.copy(g.position)
        } else {
          const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2)
          g.position.set(
            -8 + 69 * sin(a - 0.2) + side * 8,
            65 + 4 * sin(i + t * 0.83),
            126 + 54 * cos(a) + abs(side) * 4,
          )
          g.rotation.y = a - Math.PI / 2
          if (!i) gulls.point.copy(g.position)
        }
        wings.forEach(
          (w, j) => (w.rotation.z = (j ? 1 : -1) * (0.18 + 0.48 * sin(t * (i === 9 ? 2.1 : 5.7) + i))),
        )
      })
      const a = t * 0.101
      ray.position.set(95 * sin(a), 123 + 10 * sin(t * 0.45), 422 + 49 * cos(a))
      ray.rotation.set(0.08 * sin(t), a - Math.PI / 2, 0.17 * sin(t * 0.7), 'YXZ')
      manta.point.copy(ray.position)
    },
  }
}
