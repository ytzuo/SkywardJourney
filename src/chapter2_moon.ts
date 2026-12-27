import { facingZ,frontage,grade,stairs,planter,wallLight } from './frontage'
import { mark,lantern } from './grounding'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { frond } from './trees'
import * as T from 'three'
import { box, extrude, group, mesh, oval, taperRod, tau, tube } from './shapes'
import { moonFork } from './roads'
import { finish } from './surfaces'

type Height = (x: number, z: number) => number
const { abs, cos, sin, PI, sqrt } = Math
const ivory = 0xffe4b7, sand = 0xe2ae74, wood = 0x714331, shade = 0x442926, green = 0x217776
const walls = [0xbe633e, 0xe38954, 0xc3764e, 0xe79665, 0xab5035, 0xcf724d, 0xeaa271]

export function datePalm(parent: T.Group, x: number, y: number, z: number, scale: number, yaw: number) {
  const g = group(parent, x, y, z)
  mark(g,0,0,0,2.75,2.75,.71,0,.87)
  g.rotation.y = yaw
  g.scale.setScalar(scale)
  taperRod(g, 0x805032, 0.8, 0.52, [0, -0.7, 0], [0.5, 7, 0], 7)
  taperRod(g, 0x95633a, 0.55, 0.63, [0.5, 6.8, 0], [1.8, 13, 0], 7)
  for (let i = 0; i < 15; i++) {
    const leaf = group(g, 1.8, 13, 0)
    leaf.rotation.y = i * 2.4
    leaf.rotation.z = -0.27 + (i % 5) * 0.24
    const c = [0x48612f, 0x6b822c, 0x85943a, 0x54762c, 0x95a647][i % 5]
    frond(leaf,c,6.85,.57)
    if (i < 4) oval(leaf, 0xd98923, 0.8, -0.8, 0, 0.39, 0.85, 0.4, 5)
  }
}

function lamp(g: T.Group, x: number, y: number, z: number) {
  lantern(g,x,y+1.95,z,y)
  tube(g, wood, x, y + 0.7, z, 0.14, 0.23, 1.5, 6)
  finish(tube(g, 0xffbc52, x, y + 1.95, z, 0.43, 0.36, 1.1, 6), 'lit')
  tube(g, 0x95612e, x, y + 2.75, z, 0.06, 0.63, 0.58, 6)
}

// The semi-elliptical soffit and photo-flight challenge share the same opening.
export const moonSpan = { x: -118, z: 1780, radius: 27, rise: 19, spring: 2 }
export function underMoonArch(x: number, y: number) {
  const u = (abs(x - moonSpan.x) + 6) / moonSpan.radius
  return u < 1 && y > 2 && y + 2 < moonSpan.spring + moonSpan.rise * sqrt(1 - u * u)
}

function bridge(parent: T.Group) {
  const g = group(parent, moonSpan.x, 0, moonSpan.z)
  const deck = (x: number) => 5.6 + 18.8 * (0.5 + 0.5 * cos(PI * x / 94))
  // A single extruded web leaves real openings right through both faces.
  const web = new T.Shape()
  web.moveTo(-94, -8)
  for (const i of [-3,-2,-1,0,1,2,3]) {
    const x = i === 0 ? 0 : Math.sign(i) * (40 + (abs(i) - 1) * 21)
    const r = i === 0 ? moonSpan.radius : 8.2
    const rise = i === 0 ? moonSpan.rise : deck(x) - 4
    web.lineTo(x - r, -8)
    for (let j = 0; j <= 20; j++) {
      const a = j * PI / 20
      web.lineTo(x - r * cos(a), moonSpan.spring + rise * sin(a))
    }
    web.lineTo(x + r, -8)
    for (const side of [-1, 1]) {
      const trim = new T.Shape()
      for (const k of [0, 1]) for (let j = 0; j <= 20; j++) {
        const a = (k ? 20 - j : j) * PI / 20
        const px = x - (r + k * 1.1) * cos(a), y = 2 + (rise + k * 1.1) * sin(a)
        if (!k && !j) trim.moveTo(px, y)
        else trim.lineTo(px, y)
      }
      extrude(g, ivory, trim, 0.38, 0, 0, 0, side * 4.45)
    }
  }
  web.lineTo(94, -8)
  for (let i = 40; i >= 0; i--) {
    const x = -94 + 4.7 * i
    web.lineTo(x, deck(x))
    if (!i) continue
    const slope = (deck(x) - deck(x - 4.7)) / 4.7
    for (const side of [-1, 1]) {
      const y = (deck(x) + deck(x - 4.7)) / 2
      box(g, ivory, x - 2.35, y + 0.55, 4.1 * side, 4.78 * Math.hypot(1,slope), 1.35, 0.85).rotation.z = Math.atan(slope)
      if (i % 4 === 2) lamp(g, x, deck(x) + 1.2, side * 4.1)
    }
  }
  extrude(g, 0xd69b61, web, 9)
  for (const x of [-94,-71.5,-50.5,-29.5,29.5,50.5,71.5,94]) {
    tube(g, 0xac734c, x, -2.6, 0, 1, 1.15, 9.2, 8).scale.set(2.35,1,6.5)
    tube(g, sand, x, 2, 0, 1, 1.1, 0.66, 8).scale.set(2.5,1,6.9)
  }
}

function waterGauge(parent: T.Group, height: Height) {
  const g = group(parent, 0, 0, moonSpan.z)
  for (let i = 0; i < 4; i++) {
    const r = 22 - i * 1.1
    tube(g, i % 2 ? ivory : sand, 0, 2.14 + i * 0.46, 0, r, r, 7, 8).rotation.y = PI / 8
  }
  box(g, sand, -21, 2.5, 0, 9, 6.2, 10)
  for (let i = 0; i < 4; i++) box(g, ivory, -21 + i, 5.62 + i * 0.41, 0, 1.15, 0.7, 9)
  for (let i = 0; i < 17; i++) box(g, sand, 0, 3 - i * 0.43, -17 - i * 1.45, 8, 8, 1.6)
  tube(g, green, 0, 7.07, 0, 9, 9, 0.18, 8)
  tube(g, ivory, 0, 7.22, 0, 7.8, 7.8, 0.25, 8)
  tube(g, sand, 0, 8, 0, 4.6, 5.2, 1.6, 8)
  tube(g, ivory, 0, 17.8, 0, 1.5, 2, 18, 8).rotation.y = PI / 8
  for (let i = 0; i < 11; i++) {
    const r = 2.04 - i * 0.044
    tube(g, i % 3 ? wood : green, 0, 10 + i * 1.49, 0, r, r, i % 3 ? 0.14 : 0.36, 8).rotation.y = PI / 8
  }
  tube(g, 0xeaaf44, 0, 27.9, 0, 0.01, 1.75, 2.5, 8)
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4
    const side = group(g)
    side.rotation.y = a
    if (i !== 4 && i !== 6) box(side, sand, 0, 7.8, 16.5, 13.8, 1.6, 1)
    lamp(side, 6.8, 7.1, 16.5)
    if (i === 4 || i === 6) continue
    const x = 27 * sin(a), z = 27 * cos(a)
    datePalm(g, x, height(x, z + moonSpan.z), z, 0.84 + 0.24 * sin(i * 4), i)
  }
}

// Local +Z is the façade. A recessed arched door sits inside its own plaster surround.
// Project metre coordinates on each elevation before baking the district.
// Round the eroded corners and keep the tower faces planar as they taper.
function earth(g:T.Group,c:number,x:number,y:number,z:number,w:number,h:number,d:number,
  kind:'earth'|'lime'|'terrace'='earth', taper=0) {
  const geometry=new RoundedBoxGeometry(w,h,d,1,Math.min(.18,h*.16,w*.11,d*.11))
  const {position:p,normal:n}=geometry.attributes
  const detail=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
  const tag={earth:9,lime:10,terrace:11}[kind]
  for(let i=0;i<p.count;i++) {
    const q=1-taper*p.getY(i)/h
    const u=p.getX(i)*q, v=p.getZ(i)*q
    p.setXYZ(i,u,p.getY(i),v)
    const top=abs(n.getY(i))>.72
    detail.setXYZ(i,abs(n.getX(i))>.72?v+z:u+x,top?v+z:p.getY(i)+y,top?11:tag)
    if(taper) {
      const dy=n.getY(i)+(n.getX(i)*u+n.getZ(i)*v)*taper/h/q
      n.setXYZ(i,n.getX(i),dy,n.getZ(i))
    }
  }
  geometry.setAttribute('finish',detail)
  return mesh(g,geometry,c,x,y,z)
}

function portal(g: T.Group, x: number, y: number, z: number, scale: number) {
  const entry = group(g, x, y, z)
  entry.scale.setScalar(scale)
  for (const inset of [0, 0.3, 0.5]) {
    const shape = new T.Shape()
    const r = 2.25 - inset
    shape.moveTo(-r, 0)
    shape.lineTo(-r, 3.6)
    shape.quadraticCurveTo(-r - 0.45, 5.2 - inset, 0, 6.3 - inset)
    shape.quadraticCurveTo(r + 0.45, 5.2 - inset, r, 3.6)
    shape.lineTo(r, 0)
    extrude(entry, inset === 0 ? ivory : inset === 0.3 ? wood : shade, shape, 0.35, 0, 0, 0, inset * 0.3)
  }
}

function canopy(g: T.Group, x: number, y: number, z: number, w: number, color: number) {
  for (const side of [-1,1]) {
    box(g, wood, x + side * (w / 2 - 0.18), y + 2, z + 4.6, 0.22, 4.2, 0.22)
  }
  for (let i = 0; i < 5; i++) {
    const c = i % 2 ? 0xf5c47a : color
    const u = x + (i - 2) * w / 5
    box(g, c, u, y + 4.5, z + 2.35, w / 5, 0.16, 5).rotation.x = 0.24
    box(g, c, u, y + 3.68, z + 4.72, w / 5, 0.6, 0.15)
  }
}

function tower(g: T.Group, x: number, z: number, h: number, w: number, c: number) {
  const t = group(g, x, 0, z)
  earth(t,c,0,h/2-2,0,w,h+4,w,'earth',.25)
  earth(t, c, 0, h - 3.4, 0, w, 5, w)
  box(t, sand, 0, h - 5.7, 0, w + 0.32, 0.45, w + 0.32)
  for (let i = 0; i < 4; i++) {
    const face = group(t)
    face.rotation.y = i * PI / 2
    // Projecting cedar beam ends below the decorated parapet.
    for(let j=-2;j<=2;j++) {
      finish(box(face,wood,j*1.92,h-6.24,w*.483,.33,.36,1.16),'wood')
      box(face,0xb37850,j*1.92,h-6.24,w*.483+.59,.24,.24,.04)
    }
    for (const j of [-1,0,1]) {
      const u = j * w * 0.27
      box(face, 0x883e2b, u, h - 3.4, w/2, 1.45, 1.45, 0.15).rotation.z = PI/4
      box(face, c, u, h - 3.4, w/2 + 0.11, 0.82, 0.82, 0.12).rotation.z = PI/4
      earth(face, c, u, h - 0.32, w/2 - 0.5, 1.18, 1.65, 1.05)
    }
    for (const j of [-1,1]) {
      box(face, shade, j * w * 0.18, h - 9, w * 0.48, 0.95, 3.2, 0.55)
      finish(box(face, 0xffba56, j * w * 0.18, h - 9, w * 0.51, 0.47, 2.3, 0.12), 'lit')
    }
    earth(face, c, w/2 - 0.5, h, w/2 - 0.5, 1.4, 2.65, 1.4)
  }
}

function town(parent: T.Group, height: Height) {
  const g = group(parent, 0, 0, moonSpan.z)
  // Hand-placed parcels: hillside depth, offset along the shore, width, depth, floors, yaw.
  const parcels = [
    [230,-52,16,14,1,-0.28],[235,-31,19,15,2,-0.13],[229,-13,12,15,1,0.04],
    [231,17,18,15,2,0.14],[238,39,21,18,1,0.24],[239,61,15,16,1,0.31],
    [232,-73,14,13,1,-0.12],[253,-50,18,16,2,-0.16],[257,-27,20,17,3,-0.11],
    [253,-9,12,12,2,-0.1],[255,16,19,14,1,0.12],[261,36,14,18,2,0.2],[259,59,20,15,2,0.23],
    [279,-62,22,18,1,-0.23],[276,-38,17,14,2,0.17],[279,-15,20,19,2,-0.16],
    [277,10,14,16,3,0.14],[280,31,16,13,1,0.1],[284,56,23,19,2,0.32],
    [304,-70,16,17,2,-0.22],[301,-50,16,18,3,-0.22],[303,-29,16,15,2,0.14],
    [303,-7,19,16,2,0.05],[303,20,22,17,1,-0.18],[308,46,17,15,2,0.24],
    [329,-59,23,18,1,-0.27],[330,-37,14,14,2,-0.16],[334,38,17,16,1,0.18],
  ]
  // New wards flank the old citadel. Keep the approach roads and the two
  // stair streets clear, with shorter buildings on the waterfront side.
  for(const side of [-1,1]){
    const blocks=side<0
      ? [[96,274,298,323,351],[117,270,299,325,350],[151,260,283,308,334,358],
         [173,247,273,299,323,348],[194,270,295,318]]
      : [[96,262,286,311,336,358],[117,260,285,310,337],[151,250,275,300,324,348],
         [173,240,265,290,315,340],[194,265,290,314,339]]
    for(const [row,...depths] of blocks) for(const [j,d] of depths.entries()){
      const seed=d*1.77+side*row
      const floors=j===0?1:1+Math.floor((1+sin(seed)) * 1.32)
      parcels.push([d,side*row+sin(seed)*1.4,15+1.8*cos(seed),15+2*sin(seed*.7),floors,
        .16*cos(seed*.45)+side*.05])
    }
    // Paved steps link each approach road to the palm courts.
    for(const row of [83,134]){
      const z=row*side
      const start=row===83?245:side===1?227:241
      for(let d=start;d<=362;d++){
        const top=height(-d,moonSpan.z+z)+.22
        finish(box(g,sand,-d,top-.95,z,1.02,1.9,4.2),'stone')
        if((d-263)%27===0)lamp(g,-d,top,z+side*2.55)
      }
      for(const d of [278,315,356]){
        const v=z-side*3.8
        datePalm(g,-d,height(-d,moonSpan.z+v),v,.88+.17*cos(d),d)
      }
    }
    const plaza=group(g,-362,height(-362,moonSpan.z+side*134),side*134)
    finish(box(plaza,sand,0,-.95,0,15,2.6,13),'stone')
    tube(plaza,ivory,0,.84,0,3.3,3.6,1.1,12)
    tube(plaza,green,0,1.41,0,2.92,2.92,.11,12)
    tube(plaza,wood,0,2,0,.3,.61,1.3,10)
    tower(plaza,-13,0,17,7.5,0xb85a37)
  }
  parcels.forEach(([d,z,w,l,n,a], i) => {
    const home = group(g, -d, height(-d, 1780 + z) + 0.5, z)
    home.name='moon-home'
    home.rotation.y = PI / 2 + a
    const c = walls[(i * 3 + n) % walls.length], h = n * 6 + 1 + sin(i * 4)
    earth(home,c,0,(h-8)/2,0,w,h+8,l,'lime')
    earth(home,sand,0,h,0,w+.45,.42,l+.45,'terrace')
    for (const sign of [-1,1]) {
      earth(home,c,sign*(w-0.66)/2,h+0.7,0,0.7,1.4,l)
      earth(home,c,0,h+0.7,sign*(l-0.66)/2,w,1.4,0.7)
    }
    if (i % 3 === 0) earth(home,walls[(i+2)%7],-w*0.17,h+1.8,-l*0.16,w*0.5,3.6,l*0.5)
    else if (i % 3 === 1) canopy(home, 0,h+0.3,-2, w*0.6,green)
    else for (let j = 0; j < 3; j++) tube(home, wood, j*1.65-2,h+0.9,-2,0.46,0.82,1.7,7)
    const entry=facingZ(home)
    const sill=grade(entry,height,l/2)+.32
    frontage(entry,l/2,sill,w/2)
    stairs(entry,height,l/2,sill,4.6,2.15)
    portal(home,0,sill,l/2,Math.min(.96,(h-sill-.25)/6.3))
    wallLight(entry,l/2+.31,sill+3,2.46,sill)
    if(i%3===1) planter(entry,l/2+.98,grade(entry,height,l/2+.98,-3.1),-3.1)
    for (let f = 0; f < 3; f++) {
      const face = group(home)
      face.rotation.y = (f - 1) * PI/2
      const length = f === 1 ? w : l, offset = (f === 1 ? l : w)/2
      for (let row = 0; row < n; row++) for (const j of [-1,0,1]) {
        if (row === n-1 && j === 0 && f === 1) continue
        const x = j * length * 0.3, y = h - 3.2 - row * 6
        box(face,shade,x,y,offset,1.8,2.9,0.24)
        if ((i + f + row + j) % 3) finish(box(face,0xffbd62,x,y,offset+0.13,1.12,2.2,0.1),'lit')
        finish(box(face,wood,x,y+1.5,offset+.16,2.35,.34,.62),'wood')
        box(face,sand,x,y-1.46,offset+.13,2.02,.21,.48)
        if((i+row+j)%3===0) {
          box(face,wood,x,y,offset+.22,.095,2.28,.1)
          box(face,wood,x,y+.26,offset+.22,1.24,.095,.1)
        }
      }
    }
    if (i % 4 < 2) {
      const canopyBase=sill-.29
      canopy(home,0,canopyBase,l/2,w*.7,i%2 ? green : 0xb04627)
      for(const side of [-1,1]) {
        const px=l/2+4.6,pz=side*(w*.35-.18),foot=grade(entry,height,px,pz)
        const post=canopyBase+4.1-foot
        box(entry,wood,px,foot+post/2-.09,pz,.24,post+.18,.24)
        mark(entry,px,foot,pz,.92,.92,.83,0,.65)
      }
    }
  })
  const fort = group(g,-338,40,0)
  fort.rotation.y = PI/2 + 0.08
  for (const s of [-1,1]) {
    earth(fort,0xb85937,18*s,5,0,8,27,37)
    earth(fort,0xc86c41,0,5,16*s,36,24,7)
    for (const t of [-1,1]) tower(fort,19*s,16*t, t===1 ? 31 : 35,11,0xbe623c)
  }
  box(fort,sand,0,-2,0,32,5,29)
  portal(fort,0,-1,19.6,2.3)
  for(let i=-5;i<=5;i++) {
    const x=i*.72, top=10.9-.16*x*x
    finish(box(fort,i%2?0x603728:0x734532,x,(top-1)/2,20.4,.68,top+1,.22),'wood')
  }
  for(const y of [1.1,5.6,8.1]) for(const s of [-1,1]) {
    box(fort,0x3c2d29,s*1.96,y,20.55,3.65,.29,.15)
    for(let i=0;i<4;i++)oval(fort,0xbf8842,s*(.42+i*.94),y,20.66,.093,.093,.06,6)
  }
  for (let i = -4; i <= 4; i++) box(fort,wood,i*3,15,19.6,1.35,1.8,0.32)
  // Waterfront market, stairs and moored skiffs.
  finish(box(g,sand,-218,-1.2,0,14,13.6,106),'stone')
  for (let i = 0; i < 10; i++) box(g,ivory,-211+i,2.7-i*0.54,-29,2,5.6,17)
  for (const z of [-49,-38,-18,-7,9,20,33,46]) {
    lamp(g,-212,5.6,z)
    if (abs(z) < 10 || z === -38) continue
    const booth = group(g,-218,5.6,z)
    booth.rotation.y = PI/2
    canopy(booth,0,0,-2,8,z%2 ? 0xac3f26 : green)
    box(booth,wood,0,0.72,1.5,7,1.45,2)
    for (let i = -2; i <= 2; i++) oval(booth,i%2 ? 0xffb62e : 0x95a641,i*1.25,1.5,1.4,0.58,0.46,0.6,5)
  }
  for (const z of [-15,16,31]) {
    const boat = group(g,-204,0.4,z)
    boat.rotation.y = sin(z)*0.42
    for (const [y,r,c] of [[0,1,wood],[0.48,0.97,sand],[0.55,0.82,0x613c2d]]) {
      tube(boat,c,0,y,0,2.3*r,1.55*r,0.95,10).scale.z = 2.5
    }
    for (const j of [-2,0,2]) box(boat,sand,0,1.15,j,3.6,0.23,0.52)
  }
  for (const [x,z] of [[-220,-55],[-232,-67],[-248,6],[-218,54],[-228,42],[-268,73],[-282,-79],[-302,62],[-317,34]]) {
    datePalm(g,x,height(x,z+1780),z,1.16 + sin(z)*0.18,z)
  }
}

function hammam(parent: T.Group) {
  const g = group(parent,338,34.8,1758)
  g.rotation.y = -PI/2
  finish(box(g,sand,0,-7,0,77,13,50),'stone')
  finish(box(g,ivory,0,-0.36,0,78,0.72,51),'stone')
  const vents: T.Vector3[] = []
  for (const [x,z,r,h] of [[0,0,12,13],[-23,-5,8,10],[23,-4,8,9],[-23,12,6,7],[24,12,6,7]]) {
    finish(box(g,0xffedcf,x,h/2,z,r*2.2,h,r*2.26),'plaster')
    box(g,sand,x,h-0.65,z,r*2.28,0.52,r*2.34)
    tube(g,ivory,x,h+0.52,z,r,r,1.08,16)
    const ry = r*0.72
    oval(g,0xfff1d3,x,h+1,z,r,ry,r,20)
    // Recessed glass oculi follow the normal of the low ellipsoidal roof.
    for (let i = 0; i < 12; i++) {
      const a = i*tau/12, u = i%2 ? 0.53 : 0.83
      const port = group(g,x+r*u*sin(a),h+1+ry*sqrt(1-u*u),z+r*u*cos(a))
      port.rotation.order = 'YXZ'
      port.rotation.y = a
      port.rotation.x = Math.atan2(ry*u,r*sqrt(1-u*u))
      tube(port,wood,0,0,0,r*0.076,r*0.085,0.22,8)
      finish(tube(port,0xffbf4f,0,0.12,0,r*0.055,r*0.055,0.08,8),'lit')
    }
    for (const sign of [-1,1]) {
      const u = x + sign*r*0.63
      box(g,green,u,h*0.52,z+r*1.13,1.6,3.8,0.24)
      finish(box(g,0xffc669,u,h*0.52,z+r*1.13+0.15,1,3.3,0.12),'lit')
    }
    portal(g,x,0,z+r*1.13,x===0 ? 1.65 : 0.88)
  }
  for (const s of [-1,1]) {
    box(g,ivory,16*s,3.5,-10,12,7,15)
    tube(g,sand,16*s,6,-14,1.25,1.9,12,8)
    tube(g,green,16*s,12,-14,1.65,1.65,0.85,8)
    vents.push(new T.Vector3(352,47.3,1758+16*s))
    lamp(g,s*6,0,21)
    datePalm(g,s*34,0,15,1.1,s*2)
    // Side stairs meet the two lakeside roads at their surveyed elevations.
    const rise = 34.8 - (s < 0 ? 29 : 30)
    const steps = 16
    for (let i = 0; i < steps; i++) {
      const top = -rise * i / steps
      const u = s * (39 + (i + 0.5) * 4 / steps)
      box(g, ivory, u, (top - 7) / 2, 12, 4 / steps, top + 7, 6)
    }
    // Shaded loggia behind the forecourt.
    const arcade = group(g,s*10,0,17)
    box(arcade,ivory,0,6.5,0,10,1.2,6)
    box(arcade,green,0,6.85,0,10.2,0.38,6.2)
    for (const u of [-4.6,0,4.6]) tube(arcade,sand,u,3,2.3,0.48,0.58,6,8)
  }
  return vents
}

// Concave fillets connect the three road ends without overlapping road ribbons.
function passJunction(parent: T.Group) {
  const { x, y, z, radius } = moonFork
  const g = group(parent, x, y, z)
  const apron = new T.Shape()
  const corner = (a: number, side: number) => new T.Vector2(
    (radius + 0.35) * sin(a) + side * 3.1 * cos(a),
    (radius + 0.35) * cos(a) - side * 3.1 * sin(a),
  )
  for (let i = 0; i < 3; i++) {
    const a = PI / 3 + i * tau / 3
    const p = corner(a, -1), q = corner(a, 1), end = corner(a + tau/3, -1)
    if (i === 0) apron.moveTo(p.x,p.y)
    apron.lineTo(q.x,q.y)
    const mid = a + PI/3
    apron.quadraticCurveTo(5.1*sin(mid), 5.1*cos(mid), end.x,end.y)
  }
  extrude(g,0xe3b57e,apron,1.1,0,0,-0.565,0).rotation.x = PI/2
  tube(g, ivory, 0, 0.16, 0, 3.2, 3.45, 0.64, 12)
  tube(g, 0xae7047, 0, 0.49, 0, 2.84, 2.84, 0.09, 12)
  datePalm(g,0,0.53,0,0.93,0.4)
}

export function buildMoonLake(parent: T.Group, height: Height) {
  passJunction(parent)
  town(parent, height)
  bridge(parent)
  waterGauge(parent, height)
  return hammam(parent)
}
