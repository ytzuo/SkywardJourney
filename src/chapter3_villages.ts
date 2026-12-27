import * as T from 'three'
import { box, group, rod, tube } from './shapes'
import { finish } from './surfaces'
import { ribbon, type Point } from './chapter3_geometry'
import { pitchedRoof, villageHome } from './chapter3_houses'

export type Style = 'lagoon' | 'bali' | 'malay' | 'flores'
const teak = 0x583521
const rattan = 0xd2ab70

export function deckHeight(style:Style,design:number) {
  return style==='lagoon'?2.15:style==='malay'?1.34+.22*(design%4):.95
}

// Local +X is the entrance. The longest verandah runs parallel to the lane.
export function islandHome(g: T.Group, style: Style, design: number) {
  const variant = design%4
  const wing = Math.floor(design/4)
  const trim = [0x42635b, 0x773e26, 0x394d52, 0x977047][variant]
  if (style === 'bali') {
    // Terracotta pavilion on a raised masonry plinth with a separate garden gate.
    const clay = [0x93462d, 0xb06243, 0x844732, 0x754639][variant]
    finish(box(g, 0x726259, -1, -0.6, 0, 8, 2.5, 7.9), 'stone')
    finish(box(g, 0xc89160, -1.8, 2.42, 0, 5.7, 3.6, 6.5), 'plaster')
    for (const s of [-1,1]) {
      for (const x of [-4.6, 2.45]) {
        box(g, teak, x, 2.4, 3.4*s, 0.31, 3.8, 0.31)
        box(g, rattan, x, 4, 3.4*s, 0.54, 0.45, 0.54)
      }
      finish(box(g, teak, 1.1, 2, s*0.55, 0.16, 2.85, 1.07), 'wood')
      box(g, 0xd09b46, 1.24, 2, s*0.55, 0.09, 1.9, 0.66)
      finish(box(g, 0xa35238, 4.6, 0.49, s*2.58, 0.52, 1.65, 3.1), 'stone')
      box(g, 0x584742, 4.6, 1.36, s*2.58, 0.69, 0.19, 3.18)
      for (let i=0; i<4; i++) {
        const w = 0.96-i*0.17
        box(g, i%2 ? 0x574640 : clay, 4.6, 1.45+i*0.42, s*1.42, w, 0.46, w)
      }
    }
    for (const s of [-1,1]) {
      const edge: Point[] = [[-5.8,4.1,s*4.3],[3.8,4.1,s*4.3]]
      const ridge: Point[] = [[-2.2,7.65,0],[0.2,7.65,0]]
      ribbon(g,clay,edge,ridge,'tile')
      const k = s===1 ? 1 : 0
      ribbon(g,clay,[edge[k],[edge[k][0],4.1,-s*4.3]],[ridge[k],ridge[k]],'tile')
      for (const i of [0,1]) rod(g,0x65372a,0.17,edge[i],ridge[i])
    }
    box(g,teak,-1,7.65,0,2.9,0.31,0.31)
    return
  }

  const malay = style==='malay'
  const lagoon = style==='lagoon'
  const deck = deckHeight(style,design)
  const d = 7.4 + variant*0.19
  const wall = (malay ? [0xb67442,0x74958b,0xd2aa70,0x81513b] :
    lagoon ? [0x8faca5,0x699b97,0xc39d6e,0x95a7b1] : [0x946040,0xb78354,0x815137,0xb79571])[variant]
  const roof = (lagoon ? [0x647981,0x954a31,0x4c6d76,0x845745] :
    malay ? [0x8c4931,0x596568,0x714437,0x504034] : [0x564237,0x72563b,0x654b38,0x4a4034])[variant]
  const frame = group(g,-1,deck,0)
  const pitch = malay ? 2.85 + 0.45*((variant+wing)%4) : lagoon ? 2.1 : 3.25
  villageHome(frame,6.6,d,4.2,pitch,wall,roof,
    lagoon || (malay && variant===1) ? variant : variant*3,'kampung')
  if (malay && wing===1) {
    // Cross gable above the entrance and a second pair of porch posts.
    const porch=group(frame,4,3.63,0)
    porch.rotation.y=Math.PI/2
    pitchedRoof(porch,3.25,3.1,1.66,wall,roof,0.27,0.24)
    for (const s of [-1,1]) box(frame,trim,5.4,1.65,s*1.47,0.17,3.92,0.17)
  } else if (malay && wing===2) {
    // Lower lean-to kitchen with a separate roof and timber lattice.
    const end=variant%2 ? 1 : -1
    const annex=group(frame,-3.95,0,end*1.25)
    finish(box(annex,wall,0,1.39,0,1.65,2.8,3.55),'wood')
    finish(box(annex,trim,-0.06,3,0,2.24,0.2,4.14),'wood').rotation.z=0.34
    for (const s of [-1,1]) box(annex,teak,-0.69,-deck/2,s*1.46,0.21,deck+0.45,0.21)
    for (let j=-3;j<=3;j++) box(annex,teak,-0.85,1.67,j*0.27,0.16,1.04,0.11)
  } else if (malay && wing===3) {
    for (const s of [-1,1]) {
      const shade=group(frame,4.92,3.22,s*2.49)
      for (let j=-2;j<=2;j++)
        box(shade,j%2?rattan:trim,0,0,j*0.47,1.74,0.11,0.48).rotation.z=-0.33
      box(shade,trim,0.79,-0.42,0,0.12,0.42,2.36)
    }
  }
  finish(box(frame,teak,0.8,-0.18,0,8.6,0.34,d+0.2),'wood')
  for (const x of [-3.1,0,3,4.79]) for (const s of [-1,1]) {
    const z = s*(d/2-0.36)
    box(frame,teak,x,-deck/2-1.1,z,0.28,deck+2.2,0.28)
    rod(frame,teak,0.105,[x,-1.54,z],[x,-0.25,z-s*1.52])
  }
  for (const s of [-1,1]) {
    const z = s*(d/4+0.47)
    box(frame,rattan,4.9,0.98,z,0.14,0.14,d/2-1)
    for (let i=0;i<7;i++) box(frame,trim,4.9,0.46,s*(1.1+i*0.4),0.1,0.95,0.17)
    if (malay) {
      for (let i=-7;i<=7;i++) {
        const x=i*0.47
        box(frame,rattan,x,4.07+pitch*(1-Math.abs(x)/3.3),s*(d/2+0.48),0.22,0.51,0.11)
          .rotation.z=Math.PI/4
      }
      box(frame,trim,0,4.2+pitch,s*(d/2+0.36),0.18,1.65,0.2)
    }
  }

}

// Tiered overlapping palm thatch, with the lowest edge just above the door.
export function coneHouse(parent:T.Group,x:number,y:number,z:number,yaw:number) {
  const g=group(parent,x,y,z)
  g.rotation.y=yaw
  finish(tube(g,0x66554b,0,-0.65,0,7.8,8,1.9,20),'stone')
  finish(tube(g,teak,0,1.42,0,6.6,6.8,2.4,20),'wood')
  for (let i=0;i<9;i++) {
    const r=7.9-0.84*i
    const layer=finish(tube(g,i%2 ? 0x584635 : 0x64513e,0,3.12+i*1.47,0,r-1,r,1.68,24),'wood')
    layer.rotation.y=i*0.055
  }
  tube(g,teak,0,16.15,0,0.17,0.47,2,8)
  box(g,0x251d19,0,1.42,6.79,1.9,2.23,0.2)
  for (const s of [-1,1]) box(g,rattan,s,1.42,6.84,0.17,2.4,0.2)
  for (let i=0;i<3;i++) box(g,teak,0,0.26-i*0.16,7+i*0.47,2.4,0.22,0.54)
}
