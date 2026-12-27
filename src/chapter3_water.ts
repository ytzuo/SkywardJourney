import * as T from 'three'
import { bake, group } from './shapes'
import { ch3VolcanoLakes, ch3SurfaceHeight } from './chapter3_terrain'

// The crater lakes share a batch independent of the ocean reflection pass.
export function inlandWater(root:T.Group, weather:Record<string,T.IUniform>) {
  const lakes = group(root)
  const surface = new T.MeshStandardMaterial({
    vertexColors:true, flatShading:true, side:T.DoubleSide, roughness:0.54,
  })
  surface.customProgramCacheKey = () => 'skyward-inland-water'
  surface.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,weather)
    const varyings = 'varying vec3 vBasin; varying vec3 vShore;\n'
    shader.vertexShader = varyings + 'attribute vec3 finish;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vBasin=position; vShore=finish;',
    )
    shader.fragmentShader = varyings + `
      uniform float windTime, daylight, sunset, cloud, rain;
      uniform vec3 sunDir;
      float waveNoise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 n=dot(i,vec2(1.,57.))+vec4(0.,1.,57.,58.);
        vec4 h=fract(sin(mod(n,4096.))*4375.83);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vBasin.xz;
      vec3 eye=normalize(cameraPosition-vBasin);
      float t=windTime*(1.+rain*.38);
      float shoal=1.-smoothstep(0.,8.,vShore.x);
      float bands=waveNoise(p*.083+vec2(.035*t,0.));
      float nearWave=1.-smoothstep(.28,1.6,length(fwidth(p)));
      float swell=sin(dot(p,vec2(.84,.39))+bands*5.-t*1.23);
      float ripple=sin(dot(p,vec2(-.74,3.83))+3.*swell+2.2*t)*nearWave;
      vec3 normalW=normalize(vec3((swell+.48*ripple)*.055,1.,(.5*swell+ripple)*.061));
      vec3 reflected=reflect(-eye,normalW);
      float fresnel=pow(1.-clamp(dot(eye,normalW),0.,1.),3.);
      vec3 sky=mix(vec3(.84,.91,.96),vec3(.20,.49,.81),max(0.,reflected.y));
      sky=mix(sky,vec3(1.,.50,.26),sunset*.65);
      float vapor=waveNoise(reflected.xz*6.+p*.013+vec2(t*.013,0.));
      sky=mix(sky,vec3(.91,.93,.91),smoothstep(.46,.83,vapor)*(.44+.42*cloud));
      float shine=pow(max(0.,dot(reflected,sunDir)),108.)*(1.-cloud*.83);
      vec3 body=diffuseColor.rgb*(.54+.48*bands+.14*swell+.065*ripple);
      body=mix(body,body*1.29+vec3(.09,.14,.10),shoal*.85);
      body*=1.-.25*smoothstep(.52,.96,vShore.y);
      float glint=smoothstep(.83,1.,ripple)*(.04+.08*fresnel);
      vec3 water=mix(body,sky,.12+.48*fresnel);
      water+=vec3(1.,.89,.68)*(shine*1.36+glint);
      outgoingLight=mix(outgoingLight*.66,water*(.045+.95*daylight)*(1.-.3*cloud),.89);
      #include <opaque_fragment>
    `)
  }

  for (const [x,z,r,,color] of ch3VolcanoLakes) {
    // Match the 2.5 m terrain triangles. Depth follows the actual asymmetric
    // shore, including where the two eastern basins share a crest.
    const n = Math.ceil(r/2.5)*2
    const geo = new T.PlaneGeometry(n*2.5,n*2.5,n,n)
    geo.rotateX(-Math.PI/2)
    geo.translate(x,66.1,z)
    const pos = geo.attributes.position
    const finish = new T.BufferAttribute(new Float32Array(3*pos.count),3)
    for (let i=0;i<pos.count;i++) {
      const u=pos.getX(i), v=pos.getZ(i)
      finish.setXYZ(i,66.1-ch3SurfaceHeight(u,v),Math.hypot(u-x,v-z)/r,9)
    }
    geo.setAttribute('finish',finish)
    lakes.add(new T.Mesh(geo,new T.MeshStandardMaterial({color})))
  }
  const lakeMesh=bake(lakes,surface)
  lakeMesh.name='mineral-lakes'
  lakeMesh.receiveShadow=true
}
