import * as T from 'three'
import { bake, box, group, ring, rod, tube } from './shapes'
import { finish } from './surfaces'
import { pitchedRoof } from './chapter3_houses'

const iron=0x33494a, brass=0xd39947, cable=0x322d28, timber=0x74432d, paint=0xa04b31
function crate(root:T.Group,x:number,y:number,z:number,scale=1) {
  const g=group(root,x,y,z)
  g.scale.setScalar(scale)
  box(g,0xb78048,0,1,0,2.8,2,2.2)
  for(const s of [-1,1]){
    for(const h of [.14,1.86])box(g,0xd6aa6a,0,h,1.13*s,2.84,.23,.1)
    box(g,0x875431,0,1,1.14*s,3.12,.2,.12).rotation.z=s*.55
    box(g,iron,s*1.02,1,0,.13,2.05,2.34)
  }
}

// Local Y=0 is the pier decking. Only the upper works slew. Both falls
// terminate at the travelling sheave, even when photo mode rewinds time.
export function cargoCrane(quay:T.Group, moving:T.Group, x:number,z:number,phase:number) {
  const base=group(quay,x,.4,z)
  for(const s of [-1,1]){
    box(base,iron,0,.13,s*2.65,10,.25,.31)
    box(base,paint,0,.53,s*2.65,7.4,.6,.58)
    for(const k of [-1,1]){
      tube(base,iron,k*3,.45,s*2.65,.5,.5,.54,12).rotation.x=Math.PI/2
      rod(base,iron,.38,[k*2.8,.65,s*2.65],[k*1.56,5.7,s*1.55])
      rod(base,brass,.12,[k*2.7,1,s*2.65],[-k*1.6,5.52,s*1.58])
      rod(base,iron,.14,[k*2,3.8,s*2],[k*1.6,5.7,-s*1.55])
    }
  }
  box(base,iron,0,5.7,0,5.6,.6,5.3)
  tube(base,brass,0,6.15,0,2.45,2.54,.42,24)
  const rotor=group(moving,x,6.55,z)
  rotor.name='harbour-crane'
  const body=group(rotor)
  box(body,paint,-.94,.33,0,8.5,.64,5.2)
  box(body,iron,-4.42,1.36,0,2.2,1.95,4.75)
  for(let i=0;i<4;i++)box(body,brass,-5.54,1.4,i*1.1-1.65,.07,1.52,.35).rotation.x=.36
  // Glazed operator's cab with corner posts, overhanging roof and access ladder.
  box(body,0xe1bc79,-.6,1.38,1.38,3.54,1.56,2.17)
  box(body,0x345461,-.6,2.95,1.38,3.46,1.64,2.08)
  for(const i of [-1,0,1])for(const s of [-1,1])
    box(body,iron,-.6+i*1.71,2.96,1.38+s*1.04,.13,1.76,.13)
  box(body,iron,-.6,3.87,1.38,4.02,.24,2.56)
  for(const x of [-1.19,-.35])rod(body,iron,.06,[x,.36,2.67],[x,2.16,2.67])
  for(let i=0;i<5;i++)rod(body,brass,.05,[-1.19,.5+i*.37,2.67],[-.35,.5+i*.37,2.67])
  // Winch, backstays and tapered lattice jib.
  tube(body,iron,-1.15,1.63,-1.07,.73,.73,1.98,16).rotation.x=Math.PI/2
  for(let j=0;j<8;j++) ring(body,brass,-1.15,1.63,-1.86+j*.22,.74,.064)
  for(const s of [-1,1]){
    const mast=[-1.72,8.5,s*.68]
    rod(body,iron,.19,[-4.4,2.32,s*1.83],mast)
    rod(body,iron,.16,[1.85,.72,s*1.08],mast)
    rod(body,cable,.067,mast,[15,12.3,s*.41])
    rod(body,cable,.064,mast,[9.5,7.9,s*.68])
    const node=(i:number,top:number)=>{
      const t=i/9
      return [1.68+13.32*t,1.2+10.72*t+top*(1.64-.93*t),s*(1.05-.64*t)]
    }
    for(let i=0;i<9;i++){
      for(const k of [0,1])rod(body,brass,.123,node(i,k),node(i+1,k))
      rod(body,paint,.093,node(i,i%2),node(i+1,1-i%2))
      if(s===1) {
        const [a,b,c]=node(i,1)
        rod(body,iron,.083,[a,b,c],[a,b,-c])
      }
    }
    tube(body,iron,15,12.27,s*.41,.51,.51,.3,14).rotation.x=Math.PI/2
  }
  rod(body,iron,.14,[-1.72,8.5,-.8],[-1.72,8.5,.8])
  rod(body,cable,.07,[-1.15,2.3,-1.14],[-1.72,8.5,-.68])
  const falls=group(rotor,15,12.27,0)
  for(const s of [-1,1])tube(falls,cable,0,-.5,s*.41,.054,.054,1,6)
  const load=group(rotor,15,0,0)
  load.name='spice-sling'
  tube(load,brass,0,0,0,.45,.45,1.03,12).rotation.x=Math.PI/2
  ring(load,iron,0,-.57,0,.32,.1)
  for(const a of [-1,1])for(const b of [-1,1])
    rod(load,cable,.045,[0,-.77,0],[a*1.02,-2.53,b*1.06])
  crate(load,0,-4.54,0)
  for(const part of [body,falls,load]){
    const baked=bake(part)
    baked.castShadow=baked.receiveShadow=true
  }
  return (time:number)=>{
    rotor.rotation.y=.265*Math.sin(time*.19+phase)
    load.position.y=1.92+2.9*Math.sin(time*.4+phase)
    falls.scale.y=12.27-load.position.y
  }
}

export function freightWarehouse(q:T.Group) {
  const g=group(q,-20,.6,59)
  g.name='spice-warehouse'
  finish(box(g,timber,0,-.73,0,30,1.45,46),'wood')
  for(const x of [-13,-5,4,13])for(let z=-21;z<=21;z+=7){
    tube(g,timber,x,-5.5,z,.52,.66,10,8)
    if(z<21)rod(g,timber,.22,[x,-4,z],[x,-1,z+7])
  }
  // The transfer apron opens directly onto the southern freight pier.
  finish(box(g,timber,0,-.76,-24.6,20,1.25,3.3),'wood')
  for(const side of [-1,1]){
    const shed=group(g,side*5.9,0,0)
    const wall=side===1?0xdfc89e:0xe6d8b7
    finish(box(shed,wall,0,5,0,11.8,10,36),'plaster')
    pitchedRoof(group(shed,0,10,0),11.8,36,3.7,wall,side===1?0x974d35:0x805042,.03,.86)
    // Ridge lanterns vent the spice lofts.
    box(shed,0x344945,0,13.76,0,2.86,1.76,24)
    for(let j=-11;j<=11;j+=2)box(shed,timber,0,13.92,j,3,.98,.13)
    pitchedRoof(group(shed,0,14.6,0),3,24,.86,wall,0x46716c,.28,.32,true)
    for(const end of [-1,1]){
      const face=group(shed,0,0,end*18)
      if(end<0)face.rotation.y=Math.PI
      box(face,iron,0,3,0,7.8,6,.16)
      for(const k of [-1,1]){
        finish(box(face,0x387067,k*2.16,3,.19,3.7,5.9,.27),'wood')
        box(face,0x99aba0,k*2.16,3,.38,.23,6.62,.13).rotation.z=k*.56
        box(face,paint,k*5.46,5,.15,.65,10,.59)
      }
      box(face,timber,0,6.18,.34,10,.31,.32)
      for(let j=-3;j<=3;j++)box(face,iron,j*1.12,8,.16,.91,1.69,.24)
      ring(face,paint,0,11.23,.16,.78,.16)
      tube(face,iron,0,11.23,.12,.69,.69,.24,18).rotation.x=Math.PI/2
    }
    for(let i=-2;i<=2;i++){
      const bay=group(shed,5.9*side,0,i*7)
      if(side<0)bay.rotation.y=Math.PI
      box(bay,paint,.13,5,-3.47,.64,10,.54)
      box(bay,iron,.03,7.84,0,.24,2,5.1)
      for(let j=-2;j<=2;j++)box(bay,0xd4b888,.2,7.84,j,.16,2,.11)
      finish(box(bay,0x416f63,.16,2.58,0,.36,5.15,4.8),'wood')
      box(bay,0x46665b,1.12,5.89,0,2.96,.23,6.62).rotation.z=-.23
      for(const k of [-2,2])rod(bay,iron,.1,[0,4.34,k],[2.38,5.47,k])
    }
  }
  for(const x of [-11,-7,9])for(const z of [-20.4,20.3]){
    crate(g,x,0,z)
    if(x!==-7)crate(g,x+.12,2.03,z,.84)
  }
  for(const z of [24,-56]) {
    for(const side of [-1,1])for(let i=0;i<3;i++)
      crate(q,-25+i*3.27,.42,z+side*4.61,.96)
    for(let i=0;i<4;i++){
      const x=-12+i*1.71
      tube(q,0x995c37,x,1.5,z-5,.73,.79,2.16,12)
      for(const y of [.85,2.12])tube(q,iron,x,y,z-5,.81,.81,.16,12)
    }
  }
}
