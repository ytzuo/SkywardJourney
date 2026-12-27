import { MathUtils } from 'three'

const { sin, cos, abs, max, min } = Math
const { smoothstep, lerp } = MathUtils

// An erosion remnant is a tilted, rounded rectangle in plan. Broad mesas
// share shoulders with narrower fins; small isolated blocks mark retreating edges.
// x, z, half length, half width, strike (radians), summit, cap fraction
const remnants = [
  [923,-344,174,78,-.93,145,.48], [1004,-420,91,41,-.84,163,.29],
  [893,-186,72,43,-.35,157,.49], [930,-127,35,28,-.5,180,.36],
  [1153,-225,144,91,.24,181,.67], [1259,-160,73,45,.7,149,.32],
  [1112,-346,45,33,.18,139,.44], [1159,-366,27,24,.17,125,.27],
  [1331,-504,211,92,.36,150,.52], [1459,-398,141,39,.54,168,.22],
  [1468,-214,154,64,-.69,161,.56], [1543,-184,94,31,-.73,185,.27],
  [1685,-469,73,43,-.45,132,.35], [1774,-315,155,112,.8,177,.68],
  [1722,-112,51,41,.63,155,.38], [1821,-115,66,37,.81,144,.23],
  [897,390,138,60,.87,140,.42], [950,237,90,46,1.1,158,.36],
  [1050,188,53,37,.75,175,.5], [1094,232,31,26,.61,151,.32],
  [1202,427,198,114,-.37,173,.6], [1095,500,75,48,-.35,147,.42],
  [1240,283,123,33,-.34,153,.18], [1302,205,79,29,-.26,139,.24],
  [1424,159,108,80,.94,184,.57], [1505,254,66,52,.58,156,.39],
  [1445,460,60,42,.39,137,.27], [1595,441,126,74,-.86,164,.42],
  [1697,266,56,38,-.72,182,.42], [1741,227,32,25,-.66,143,.38],
  [1820,453,166,71,.97,151,.56],
].map(([x,z,a,b,angle,top,cap])=>({
  x,z,a,b,top,cap,c:cos(angle),s:sin(angle),
  span:abs(a*cos(angle))+abs(b*sin(angle))+34,
}))

// Restrict the number of profiles evaluated per terrain sample during flight.
const strips = Array.from({length: 32},(_,i) =>
  remnants.filter(m=>abs(m.x-(i+.5)*64)<=m.span+32))

export function danxiaHeight(x:number,z:number,riverZ:number) {
  const bank = z-riverZ
  const d = abs(bank)
  const fold = sin(x*.011+z*.005)+.53*cos(z*.019-x*.007)
  const ripple = 2.4*sin(x*.072+z*.052)+1.6*cos(z*.113-x*.034)
  // Warp the strata together so neighbouring cliffs have related fracture lines.
  const u=x+12*sin(z*.031+x*.009)+ripple
  const v=z+11*cos(x*.025-z*.014)+4*sin(z*.061+x*.04)
  let upland=79+12*fold+6*sin(v*.027)+ripple
  for(const m of strips[Math.floor(x/64)] ?? []){
    const dx=u-m.x, dz=v-m.z
    const a=abs(dx*m.c+dz*m.s)/m.a, b=abs(dz*m.c-dx*m.s)/m.b
    const r=max(a,b)+.22*min(a,b)
    if(r>=1)continue
    const shoulder=1-smoothstep(r,m.cap,1)
    const scarp=1-smoothstep(r,m.cap,m.cap+.39*(1-m.cap))
    const cap=m.top+2.3*fold+.035*dx+.41*ripple
    upland=max(upland,lerp(65+7*fold,cap,.42*shoulder+.58*scarp))
  }
  // Dry tributaries cut back from opposite banks at different angles.
  const gully=bank<0
    ? min(abs(u-1058-.32*v),abs(u-1340+.24*v),abs(u-1608+.07*v))
    : min(abs(u-1130+.4*v),abs(u-1328-.15*v),abs(u-1572-.36*v))
  const cut=(1-smoothstep(gully,3,52))*(1-smoothstep(d,290,530))
  upland=lerp(upland,35+.061*d,cut)

  // Retain a navigable river, fixed abutments and the natural arch's feet.
  const bridge=1-smoothstep(min(abs(x-984),abs(x-1462)),31,87)
  const arch=1-smoothstep(abs(x-1235),13,45)
  const falls=bank<0?1-smoothstep(abs(x-1142),9,36):0
  const fixed=max(bridge,arch,falls)
  const toe=lerp(39+7*fold+4*sin(z*.033)+ripple,42+6*falls,fixed)
  const rim=lerp(88+14*fold+4*ripple,107+4*falls,fixed)
  const bluff=lerp(12,rim*(1-.65*cut*(1-fixed)),smoothstep(d,toe,toe+33-15*falls))
  const river=-5+17*smoothstep(d,12,35)
  const ledge=lerp(bluff,134,smoothstep(d,87,103)*bridge)
  return lerp(lerp(river,ledge,smoothstep(d,29,39)),upland,
    smoothstep(d,74+50*bridge,127+56*bridge))
}
