import type { Group } from 'three'
import { bake, box, group, oval, ring, rod, tube, tau } from './shapes'
import { addPerson } from './people'

const iron = 0x243541, steel = 0x87969a, black = 0x16232d, gold = 0xe7ab46
const red = 0xc33821, claret = 0x89291f, ivory = 0xffefc9, teal = 0x297e79
const { sin, cos, PI } = Math
const sides = [-1, 1]

// Axles run across X. The rail tops sit 5 cm above the vehicle origin.
function disc(g: Group, color: number, x: number, y: number, z: number, radius: number, width: number) {
  tube(g, color, x, y, z, radius, radius, width, 16).rotation.z = PI / 2
}

export function bogies(car: Group, spacing: number) {
  for (const sign of sides) {
    const z = spacing * sign
    for (const s of sides) {
      for (const dz of [-0.83, 0.83]) {
        disc(car, black, 1.55*s, 0.72, z+dz, 0.67, 0.38)
        disc(car, steel, 1.75*s, 0.72, z+dz, 0.48, 0.08)
        disc(car, iron, 1.83*s, 0.72, z+dz, 0.27, 0.13)
      }
      box(car, iron, 1.83*s, 0.94, z, 0.22, 0.27, 2.45)
      box(car, steel, 1.91*s, 1.12, z, 0.12, 0.16, 1.05)
    }
  }
}

// Each axle and each coupling rod is one draw. The two crank sets are
// quartered. Using signed track distance also handles stops and reversals.
function drivers(shell: Group) {
  const radius = 1.07, crank = 0.59
  const axles = [-3.65, -0.7, 2.25].map(z => {
    const axle = group(shell, 0, radius+0.05, z)
    axle.name = 'express-axle'
    for (const s of sides) {
      const x = 1.55*s
      ring(axle, black, x, 0, 0, 0.93, 0.14, 6, 20).rotation.y = PI/2
      ring(axle, steel, x+s*0.14, 0, 0, 0.96, 0.052, 5, 20).rotation.y = PI/2
      for (let i=0; i<6; i++) box(axle, red, x, 0, 0, 0.19, 1.88, 0.11).rotation.x = i*PI/6
      disc(axle, gold, x+s*0.08, 0, 0, 0.29, 0.28)
      const phase = s > 0 ? 0 : PI/2
      disc(axle, claret, x+s*0.07, -crank*cos(phase), -crank*sin(phase), 0.36, 0.16)
      disc(axle, gold, x+s*0.22, crank*cos(phase), crank*sin(phase), 0.18, 0.34)
    }
    bake(axle)
    return axle
  })
  const rods = sides.map(s => {
    const bar = group(shell, 1.92*s, 0, 0)
    bar.name = 'express-rod'
    box(bar, steel, 0, 0, -0.7, 0.13, 0.19, 5.9)
    for (const axle of axles) {
      disc(bar, gold, 0, 0, axle.position.z, 0.22, 0.19)
      disc(bar, iron, s*0.11, 0, axle.position.z, 0.1, 0.08)
    }
    bake(bar)
    return bar
  })
  return (distance: number) => {
    const angle = -distance / radius
    for (const a of axles) a.rotation.x = angle
    rods.forEach((bar, i) => {
      const phase = angle + (i === 0 ? PI/2 : 0)
      bar.position.y = radius + 0.05 + crank*cos(phase)
      bar.position.z = crank*sin(phase)
    })
  }
}

export function locomotive(shell: Group) {
  box(shell, iron, 0, 1.64, 0.35, 2.55, 1.04, 12.3)
  box(shell, red, 0, 2.28, 0.35, 4.1, 0.22, 12.5)
  box(shell, iron, 0, 1.3, 6.7, 0.6, 0.48, 2.8)
  box(shell, claret, 0, 1.79, -5.9, 4.15, 0.45, 0.4)
  for (let k=-5; k<=5; k++) {
    const z = -7.54 + Math.abs(k)*0.15
    rod(shell, iron, 0.087, [k*0.37,1.66,-6], [k*0.4,0.39,z])
  }
  for (const s of sides) rod(shell, red, 0.12, [0,0.39,-7.54], [s*2,0.39,-6.79])
  const drum = (c: number, y: number, z: number, r: number, depth: number) =>
    tube(shell, c, 0, y, z, r, r, depth, 20).rotation.x = PI/2
  drum(red, 3.8, -0.84, 1.63, 7.45)
  for (const z of [-3.8,-1.18,1.45]) drum(gold, 3.8, z, 1.7, 0.14)
  drum(iron, 3.8, -4.96, 1.65, 1.22)
  drum(gold, 3.8, -5.6, 1.56, 0.13)
  drum(black, 3.8, -5.7, 1.38, 0.15)
  drum(steel, 3.8, -5.82, 0.47, 0.18)
  drum(claret, 3.8, -5.93, 0.36, 0.1)
  for (let i=0; i<12; i++) {
    const a = i*tau/12
    oval(shell, gold, cos(a)*1.18, 3.8+sin(a)*1.18, -5.81, 0.085, 0.085, 0.08, 5)
  }
  drum(gold, 5.27, -5.69, 0.49, 0.65)
  drum(0xfff5a5, 5.27, -6.04, 0.37, 0.1)
  oval(shell, gold, 0, 5.46, 0.32, 0.73, 0.92, 0.73, 10)
  tube(shell, claret, 0, 5.4, -1.7, 0.63, 0.74, 1.18, 12)
  tube(shell, gold, 0, 5.97, -1.7, 0.7, 0.7, 0.13, 12)
  tube(shell, iron, 0, 6.14, -3.7, 0.74, 0.45, 2.4)
  tube(shell, gold, 0, 7.25, -3.7, 0.83, 0.78, 0.29)
  tube(shell, black, 0, 7.39, -3.7, 0.65, 0.65, 0.05)
  box(shell, red, 0, 4.29, 4.49, 3.91, 3.88, 4.1)
  box(shell, iron, 0, 6.34, 4.49, 4.54, 0.32, 4.89)
  box(shell, teal, 0, 6.55, 4.49, 2.8, 0.38, 4.72)
  for (const s of sides) {
    const x = 1.79*s
    rod(shell, gold, 0.067, [x,3.94,-4.8], [x,3.94,2.58])
    for (const z of [-4.8,-1.2,1.52]) rod(shell, gold, 0.079, [x,3.94,z], [1.5*s,3.94,z])
    tube(shell, iron, 1.55*s, 1.27, -5.24, 0.48, 0.48, 1.04).rotation.x = PI/2
    disc(shell, black, 1.55*s, 0.78, 5, 0.73, 0.37)
    disc(shell, steel, 1.76*s, 0.78, 5, 0.47, 0.11)
    box(shell, gold, 1.96*s, 4.87, 4.49, 0.1, 1.91, 3.28)
    for (const z of [3.74,5.24]) {
      box(shell, iron, 2.03*s, 4.87, z, 0.1, 1.63, 1.34)
      box(shell, 0xffda85, 2.09*s, 4.87, z, 0.07, 1.39, 1.12)
      box(shell, claret, 2.13*s, 5.12, z, 0.08, 0.09, 1.2)
    }
    box(shell, claret, 1.96*s, 3.16, 4.49, 0.13, 0.99, 3.44)
    disc(shell, gold, 2.05*s, 3.16, 4.49, 0.38, 0.1)
    for (let i=0; i<3; i++) box(shell, steel, x, 0.88+i*0.55, 6.02, 0.69, 0.13, 0.76)
  }
  const bakedShell = bake(shell)
  bakedShell.castShadow = bakedShell.receiveShadow = true
  return drivers(shell)
}

export function tender(car: Group) {
  box(car, iron, 0, 2.58, 0, 3.55, 2.36, 5.4)
  box(car, claret, 0, 2.71, 0, 3.65, 1.61, 5.49)
  box(car, gold, 0, 3.72, 0, 3.76, 0.16, 5.56)
  box(car, black, 0, 1.3, 0, 0.5, 0.45, 7)
  oval(car, black, 0, 3.88, 0, 1.61, 0.64, 2.4, 9)
  for (let i=0; i<19; i++) {
    const r = Math.sqrt(i/19)
    oval(car, i%2 ? iron : black, 1.32*r*cos(i*2.4), 4.43-r*r*0.4, 2*r*sin(i*2.4), 0.47, 0.41, 0.58, 5)
  }
  for (const s of sides) {
    for (const z of [-2.3,0,2.3]) box(car, red, 1.84*s, 2.7, z, 0.14, 1.75, 0.15)
    for (const z of [-1.6,1.6]) {
      disc(car, black, s*1.55, 0.77, z, 0.72, 0.38)
      disc(car, steel, s*1.77, 0.77, z, 0.42, 0.1)
    }
  }
  const bakedTender = bake(car)
  bakedTender.castShadow = bakedTender.receiveShadow = true
}

export function coach(car: Group, observation: boolean) {
  box(car, iron, 0, 1.25, 0, 0.56, 0.5, 13.8)
  box(car, iron, 0, 1.45, 0, 3, 0.79, 12)
  bogies(car, 4.1)
  box(car, red, 0, 2.75, 0, 3.85, 2.05, 11.8)
  box(car, gold, 0, 3.68, 0, 3.98, 0.19, 11.85)
  box(car, ivory, 0, 4.35, 0, 3.8, 1.4, 11.6)
  box(car, iron, 0, 5.22, 0, 4.15, 0.39, 12.35)
  box(car, teal, 0, 5.52, 0, 3.84, 0.26, 12.28)
  box(car, iron, 0, 5.77, 0, 2.08, 0.36, 10.4)
  box(car, teal, 0, 5.99, 0, 2.36, 0.2, 10.7)
  for (const s of sides) {
    box(car, claret, s*1.94, 2.56, 0, 0.11, 1.04, 11.8)
    box(car, gold, s*1.95, 2, 0, 0.12, 0.11, 11.84)
    for (let k=-2; k<=2; k++) {
      const z = k*1.86
      box(car, iron, s*1.93, 4.37, z, 0.14, 1.23, 1.57)
      box(car, k%2 ? 0xffdf90 : 0xffc969, s*2.01, 4.37, z, 0.08, 1, 1.35)
      box(car, ivory, s*2.07, 4.37, z, 0.06, 1.05, 0.09)
      box(car, red, s*2, 2.55, z, 0.06, 0.83, 1.65)
      box(car, ivory, s*1.06, 5.77, z, 0.05, 0.19, 1.38)
    }
    for (const z of [-5.29,5.29]) {
      box(car, claret, s*1.94, 3.47, z, 0.11, 3.1, 1.06)
      box(car, 0xffcd73, s*2.01, 4.32, z, 0.06, 1.01, 0.69)
      box(car, gold, s*2.04, 3.11, z+0.39, 0.1, 0.81, 0.08)
      box(car, steel, s*1.88, 1.63, z, 0.69, 0.14, 1.26)
    }
    if (!observation || s<0) box(car, black, 0, 3.31, s*6.18, 2.08, 3.47, 1.26)
  }
  if (observation) {
    box(car, 0x945631, 0, 2, 7, 3.65, 0.4, 2.42)
    box(car, iron, 0, 5.32, 7, 4, 0.39, 2.6)
    for (const s of sides) {
      box(car, ivory, s*1.65, 3.7, 7.95, 0.17, 3.15, 0.17)
      oval(car, 0xff6941, s*1.65, 3.4, 8.12, 0.23, 0.25, 0.18, 6)
      box(car, gold, s*1.65, 3.57, 7, 0.13, 0.13, 2.1)
    }
    for (let i=-3; i<=3; i++) box(car, claret, i*0.43, 2.91, 7.95, 0.09, 1.44, 0.11)
    box(car, gold, 0, 3.57, 7.95, 3.5, 0.14, 0.14)
    addPerson(car, 0, 2.2, 7, { coat: 0x244c6b, hat: 0xf4c862, scale: 1.35 })
  }
  const bakedCoach = bake(car)
  bakedCoach.castShadow = bakedCoach.receiveShadow = true
}
