import * as T from 'three'
import { group, box, tube, rod, ring } from './shapes'
import { finish } from './surfaces'
import { addPerson } from './people'

const {smoothstep,lerp}=T.MathUtils
const {sin,cos,min,abs,hypot}=Math

// The channel stays west of the salt wharf, widens at the headlands and
// divides round the first two reefs. Use the same bed for physics and water.
export function inletBed(x:number,z:number,land:number) {
  if(z<435 || z>1010 || abs(x)>285)return land
  const mouth=smoothstep(z,600,762)
  const centre=-32+34*mouth+9*sin((z-564)*.029)
  const width=53+14*mouth+8*cos(z*.031)
  const distance=abs(x-centre)-width
  const channelWeight=smoothstep(z,435,495)*(1-smoothstep(z,973,1010))
  const bed=-8.8+.65*cos(x*.081+z*.034)
  const bank=bed+Math.max(0,distance)*(.28+.06*sin(z*.051+x*.02))
  const shaped=lerp(min(land,bank),land,smoothstep(distance,32,100))
  const headland=smoothstep(z,835,888)*(1-smoothstep(z,928,978))*smoothstep(x,46,76)
  const water=lerp(land,shaped,channelWeight*(1-headland))
  // A low landing on the lee side. Keep a dry, gently rising approach.
  const apron=Math.max(abs(x-62)-15,abs(z-582)-12)
  return lerp(water,3.65,1-smoothstep(apron,0,17))
}

const track=new T.CatmullRomCurve3([
  [-6,582],[-6,622],[-9,687],[18,765],[46,832],[32,903],[19,958],
  [-26,970],[-58,938],[-48,858],[-55,788],[-69,696],[-70,600],
  [-57,531],[-30,506],[-9,526],[-6,552],
].map(([x,z])=>new T.Vector3(x,0,z)),true)
track.arcLengthDivisions=1024
export const sloopCycle=176
export function sailingCourse(t:number) {
  const f=T.MathUtils.euclideanModulo(t,sloopCycle)/sloopCycle
  // Ease alongside the fenders and pick up speed outside the harbour.
  const u=f-.95*sin(f*2*Math.PI)/(2*Math.PI)
  const point=track.getPointAt(u), tangent=track.getTangentAt(u)
  return {x:point.x,z:point.z,yaw:Math.atan2(-tangent.z,tangent.x)}
}

export function saltWharf(parent:T.Group) {
  const g=group(parent,0,0,582)
  g.name='south-salt-wharf'
  const teak=0x70462a, iron=0x304649, brass=0xc89448
  // 38 m hull, 12 m beam. Leave the entire western face free for mooring.
  for(let i=0;i<52;i++)
    finish(box(g,i%3?0xa66c42:0xb57c4f,10,3.16,i-25.5,12,.72,.98),'wood')
  for(let i=0;i<32;i++)
    finish(box(g,i%3?0xa66c42:0xb57c4f,16.5+i,3.16,0,.98,.72,9),'wood')
  for(const z of [-22,-14,-6,6,14,22]){
    for(const x of [4.65,15.35]){
      tube(g,teak,x,-2.8,z,.54,.7,13.2,10)
      tube(g,iron,x,3.93,z,.44,.5,1.04,10)
      tube(g,brass,x,4.43,z,.64,.64,.19,12)
    }
    ring(g,iron,3.89,2.16,z,.83,.21).rotation.y=Math.PI/2
    rod(g,teak,.29,[4.65,-2,z],[10,2.84,z])
  }
  for(const side of [-1,1]){
    box(g,teak,10,2.38,side*24.5,12,.86,.82)
    for(let i=0;i<5;i++){
      const x=17+i*7.5
      tube(g,teak,x,-2.8,side*4.14,.45,.57,14,9)
      if(i<4)rod(g,teak,.14,[x,4.21,side*4.14],[x+7.5,4.21,side*4.14])
    }
    const x=13,z=side*23
    tube(g,teak,x,6.62,z,.17,.32,6.4,8)
    finish(box(g,0xf3b44c,x,9.86,z,.96,1.34,.96),'lit')
    tube(g,iron,x,10.76,z,.12,1,.65,6)
  }
  for(const z of [-17,-12,11,15]){
    finish(box(g,0xc49456,12.7,4.57,z,3.6,2.1,3.1),'wood')
    for(const s of [-1,1])box(g,iron,12.7,4.58,z+s*.97,3.65,2.15,.12)
  }
  for(let i=0;i<4;i++){
    tube(g,0x8e5430,11.9,4.46,-8+i*1.72,.75,.78,1.88,10)
    for(const y of [3.82,5.01])tube(g,iron,11.9,y,-8+i*1.72,.8,.8,.12,10)
  }
  addPerson(g,9,3.53,4,{coat:0x2b726c,hat:0xf4dc9a,scale:1.42,yaw:-1.4})
  const signal=group(g,39,3.52,-3)
  tube(signal,teak,0,5,0,.15,.29,10,10)
  box(signal,0xb43823,2.2,8.91,0,4.4,2,.16)
  box(signal,0xffdc88,1.3,8.91,0,.47,2.04,.18)
}
