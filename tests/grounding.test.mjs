import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
const {mark,lantern,finishGrounding}=await server.ssrLoadModule('/src/grounding.ts')
const {stairs,grade}=await server.ssrLoadModule('/src/frontage.ts')
const {surfaceHeight}=await server.ssrLoadModule('/src/world.ts')
const {chaletSites}=await server.ssrLoadModule('/src/frontier.ts')
const {villageLots,addDoorPath}=await server.ssrLoadModule('/src/lakeside.ts')
await server.close()

test('street lighting crosses negative tile boundaries and survives a static bake',()=>{
  const scene=new T.Scene(),lot=new T.Group()
  scene.add(lot)
  lot.position.set(-30,4,15)
  lot.rotation.y=Math.PI/2
  mark(lot,0,0,0,5,2,.86,0,.7)
  lantern(lot,0,4,0,0)
  scene.clear()
  const u={daylight:{value:0}}
  finishGrounding(scene,u,2)
  const positions=scene.getObjectByName('street-lanterns').geometry.attributes.position
  assert.deepEqual(Array.from(positions.array),[-30,8,15])
  const idx=u.streetIndex.value.image.data,atlas=u.streetMap.value.image
  const sample=(tx,col)=>{
    const k=(96*192+96+tx)*4
    assert.equal(idx[k+2],255)
    const j=((idx[k+1]*64+32)*atlas.width+idx[k]*64+col)*4
    return [...atlas.data.slice(j,j+4)]
  }
  const left=sample(-2,61)
  assert.deepEqual(left,sample(-1,2))
  assert.ok(left[0]>180 && left[1]>160 && left[2]>130 && left[3]===12)
})
test('wooden flights start at the deck and end at sampled grade under rotation and scaling',()=>{
  const lot=new T.Group()
  lot.position.set(1,9,3)
  lot.rotation.y=.83
  lot.scale.set(1.2,1.4,.78)
  const terrain=(x,z)=>8+.1*x+.15*z
  stairs(lot,terrain,4,1.6,1.8,2.4,true)
  const levels=lot.children.filter(o=>o.geometry.isBufferGeometry && o.geometry.type==='BoxGeometry')
    .map(o=>o.position.y+o.geometry.parameters.height/2)
  assert.ok(Math.abs(levels[0]-1.6)<1e-6)
  assert.ok(Math.abs(levels.at(-1)-grade(lot,terrain,6.4)-.1)<1e-6)
  for(let i=1;i<levels.length;i++) assert.ok(Math.abs(levels[i]-levels[i-1])<=.211)
})
test('valley door landings start flush and chalet decks clear the rendered ground',()=>{
  const lots=villageLots(surfaceHeight)
  assert.ok(lots.length>=25)
  for(const lot of lots){
    const path=new T.Group()
    addDoorPath(path,lot,surfaceHeight)
    const first=path.children[0]
    assert.ok(Math.abs(first.position.y+first.geometry.parameters.height/2-lot.y)<.05)
  }
  for(const [x,z,yaw] of chaletSites){
    const porch=surfaceHeight(x+7.5*Math.sin(yaw),z+7.5*Math.cos(yaw))
    for(const side of [-1,1]) for(const end of [-1,1]){
      const h=surfaceHeight(x+side*10*Math.cos(yaw)+end*7.5*Math.sin(yaw),
        z-side*10*Math.sin(yaw)+end*7.5*Math.cos(yaw))
      assert.ok(h<porch+.6 && h>porch-1.5,JSON.stringify({x,z,h,porch}))
    }
  }
})
