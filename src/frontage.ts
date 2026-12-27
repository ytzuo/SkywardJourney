import * as T from 'three'
import { box, group, oval, rod, tube } from './shapes'
import { finish } from './surfaces'
import { mark,lantern } from './grounding'

type Height=(x:number,z:number)=>number

// All dimensions below are in the building's own frame, facing +X.
export function facingZ(parent:T.Object3D) {
  const g=group(parent)
  g.rotation.y=-Math.PI/2
  return g
}
export function grade(g:T.Object3D,height:Height,x:number,z=0) {
  const p=g.localToWorld(new T.Vector3(x,0,z))
  return (height(p.x,p.z)-p.y)/g.matrixWorld.elements[5]
}
export function frontage(g:T.Object3D,x:number,y:number,w:number,back=x) {
  for(const edge of [x,-back]) mark(g,edge,y,0,1.65,w*1.35,.72,0,.72)
  for(const side of [-1,1]) {
    mark(g,(x-back)/2,y,side*w,(x+back)*.69,1.4,.65,0,.65)
    mark(g,x+.72,y,side*w*.59,3.7,2.2,0,.53)
  }
  mark(g,x+1.5,y,0,3.75,1.65,0,.26,.96)
}
export function stairs(g:T.Object3D,height:Height,start:number,top:number,width:number,
  run:number,wood=false,clearance=.1) {
  const end=start+run
  const bottom=grade(g,height,end)+clearance
  const count=Math.max(2,Math.ceil(Math.abs(top-bottom)/.21)+1)
  const tread=run/count
  for(let i=0;i<count;i++) {
    const x=start+(i+.5)*tread
    const level=T.MathUtils.lerp(top,bottom,i/(count-1))
    const thick=wood ? .17 : Math.max(.3,level-Math.min(grade(g,height,x,width/2),grade(g,height,x,-width/2))+.35)
    finish(box(g,wood?0x815632:i%2?0xb89c7c:0xcbb493,x,level-thick/2,0,tread+.025,thick,width),wood?'wood':'stone')
  }
  if(wood) for(const s of [-1,1])
    rod(g,0x593929,.105,[start,top-.14,s*width*.41],[end,bottom-.16,s*width*.41])
  mark(g,end,bottom,0,1.1,width*.85,.46,0,.72)
}
export function arcade(g:T.Object3D,x:number,d:number,variant:number,eclectic:boolean) {
  frontage(g,x-(eclectic?1.95:2.8),0,d/2,x)
  if(!eclectic && variant%3!==0)
    for(const s of [-1,1]) lantern(g,x+.8,3.46,s*d*.34,.09)
  if(eclectic) for(const s of [-1,1]) mark(g,x+2.12,0,s*d*.313,.94,d*.21,.68,0,.63)
  const tile=variant%2?0x497270:0x934d37
  for(const s of [-1,1]) mark(g,x-.37,0,s*d*.447,1.45,1.32,.89,0,.73)
  // Covered five-foot way, raised edge, shallow gutter and intermittent iron grates.
  finish(box(g,0xcab699,x+1.47,-.204,0,2.94,.575,d+.14),'stone')
  box(g,tile,x+2.72,.092,0,.16,.025,d+.14)
  for(let i=-2;i<=2;i++)
    box(g,tile,x-.97,.098,i*d/5,.37,.026,.37).rotation.y=Math.PI/4
  finish(box(g,0xa09481,x+3.15,-.27,0,.43,.44,d+.14),'stone')
  box(g,0x484945,x+3.55,-.194,0,.38,.08,d+.14)
  finish(box(g,0x9f9281,x+3.83,-.24,0,.2,.29,d+.14),'stone')
  for(let i=-2;i<=2;i++) box(g,0x726f62,x+3.55,-.123,i*.17,.42,.07,.084)
  mark(g,x+3.55,-.2,0,.86,d*.69,.38,0,1)
  if(!eclectic && variant%3===0) planter(g,x+.21,.09,-d*.32)
}
export function planter(g:T.Object3D,x:number,y:number,z:number) {
  tube(g,0x984f32,x,y+.41,z,.52,.35,.82,8)
  tube(g,0xcc895a,x,y+.78,z,.56,.56,.14,8)
  for(let i=0;i<4;i++) oval(g,i%2?0x527638:0x708d42,x+.33*Math.sin(i*1.57),y+1,z+.33*Math.cos(i*1.57),.4,.37,.39,5)
  mark(g,x,y,z,.98,.98,.58)
}
export function treePit(g:T.Object3D,x:number,y:number,z:number) {
  box(g,0x5c4734,x,y-.12,z,2.5,.39,2.5)
  for(const s of [-1,1]){
    finish(box(g,0xb09b81,x+s*1.32,y-.09,z,.23,.59,2.85),'stone')
    finish(box(g,0xb09b81,x,y-.09,z+s*1.32,2.41,.59,.23),'stone')
    oval(g,s>0?0x57763b:0x798347,x+s*.79,y+.25,z-.6*s,.48,.35,.54,6)
  }
  mark(g,x,y,z,2.65,2.65,.79,0,.82)
}
export function wallLight(g:T.Object3D,x:number,y:number,z:number,floor:number) {
  box(g,0x473827,x-.17,y+.38,z,.62,.13,.59)
  finish(box(g,0xffb64b,x,y,z,.4,.65,.4),'lit')
  box(g,0x493523,x,y-.36,z,.48,.1,.48)
  lantern(g,x,y,z,floor)
}
