import * as T from 'three'
import { detailTexture } from './detailTexture'

// Billboard centres are in emitter space (including the moving locomotive).
// Project the centres first so quads also face the reflected water camera.
export function plume(name: string, count: number, radius: number, color: number, opacity: number, spray=false) {
  const geo = new T.PlaneGeometry(2,2)
  const age = new T.InstancedBufferAttribute(new Float32Array(count).fill(1),1)
  age.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('age',age)
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{ tint:{value:new T.Color(color)}, density:{value:opacity}, radius:{value:radius}, noiseMap:{value:detailTexture} },
    vertexShader:`
      attribute float age;
      uniform float radius;
      varying vec2 local;
      varying float phase,seed,fade;
      void main(){
        seed=fract(float(gl_InstanceID)*.618034);
        phase=age;
        local=position.xy;
        vec4 centre=modelViewMatrix*instanceMatrix[3];
        float scale=length(instanceMatrix[0].xyz)*length(modelMatrix[0].xyz)*radius;
        float turn=seed*6.283+(seed-.5)*phase*2.7;
        vec2 offset=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*local;
        centre.xy+=offset*scale;
        fade=smoothstep(.1,1.25,-centre.z/ max(.1,scale))*(1.-smoothstep(210.,940.,-centre.z));
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      uniform sampler2D noiseMap;
      uniform vec3 tint;
      uniform float density;
      varying vec2 local;
      varying float phase,seed,fade;
      void main(){
        vec2 coord=local*.29+vec2(seed,phase*.17);
        vec4 coarse=texture2D(noiseMap,coord);
        vec4 curl=texture2D(noiseMap,coord*1.89+vec2(coarse.b*.19,-phase*.27));
        float r=length(local)+.31*(coarse.b-.5)+.16*(curl.r-.5);
        float body=1.-smoothstep(.08,1.,r);
        float alpha=fade*density*smoothstep(0.,.09,phase)*(1.-smoothstep(.48,1.,phase));
        float detail=0.57*coarse.b+0.43*curl.r;
        ${spray ? `
        float glint=smoothstep(.67,.88,curl.g);
        body=body*(.27+1.9*glint)+.72*(1.-smoothstep(.0,.19,r));
        ` : `
        body*=.32+1.17*detail;
        `}
        gl_FragColor=vec4(tint*(.77+.36*detail),clamp(alpha*body,0.,1.));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.InstancedMesh(geo, material, count)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return Object.assign(mesh,{ age })
}

// Anchor the rain volume to world coordinates and wrap around the camera.
// Each streak has its own terminal speed, wind shear and a tapered tail.
export function rainField(uniforms:Record<string,T.IUniform>) {
  const geo=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(2,2)
  geo.setIndex(plane.index)
  geo.setAttribute('position',plane.getAttribute('position'))
  geo.instanceCount=3200
  const material=new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, side:T.DoubleSide,
    vertexShader:`
      uniform float windTime,rain;
      varying vec2 vDrop;
      varying float strength;
      void main(){
        float id=float(gl_InstanceID)+1.;
        vec3 seed=fract(sin(id*vec3(11.29,21.48,73.13))*43758.54);
        vec3 velocity=vec3(3.+seed.y*2.,-17.-seed.x*12.,1.8);
        vec3 offset=mod(seed*48.+windTime*velocity-cameraPosition+24.,48.)-24.;
        vec4 eye=viewMatrix*vec4(cameraPosition+offset,1.);
        vec2 projected=(viewMatrix*vec4(velocity,0.)).xy;
        vec2 axis=projected/max(.01,length(projected));
        vDrop=position.xy;
        eye.xy+=axis*position.y*length(projected)*(.009+.012*seed.z)+
          vec2(-axis.y,axis.x)*position.x*max(.008,-eye.z*.0011);
        strength=rain*smoothstep(.9,4.,-eye.z)*(1.-smoothstep(13.,24.,length(offset)))*(.20+.44*seed.y);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 vDrop;
      varying float strength;
      uniform float daylight;
      void main(){
        float head=smoothstep(-1.,.8,vDrop.y)*(1.-smoothstep(.72,1.,vDrop.y));
        float alpha=head*strength*(1.-smoothstep(.0,1.,abs(vDrop.x)));
        gl_FragColor=vec4(mix(vec3(.46,.62,.82),vec3(.85,.93,1.),daylight),alpha);
      }`,
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(geo,material)
  mesh.name='wind-rain'
  mesh.frustumCulled=false
  return mesh
}

// The local seed stays fixed so pausing or rewinding the world does not
// regenerate the particles. Wind bends each trajectory independently.
export function driftingPoints(geometry:T.BufferGeometry, sky:Record<string,T.IUniform>, sparks=false) {
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:sky,
    blending:sparks ? T.AdditiveBlending : T.NormalBlending,
    vertexShader:`
      uniform float windTime,rain,daylight;
      varying float alpha,warmth;
      void main(){
        float id=float(gl_VertexID);
        float seed=fract(id*.618034);
        float t=windTime*(.76+.48*seed);
        vec3 p=position;
        warmth=seed;
        ${sparks ? `
          float age=fract(seed+t*.41);
          p+=vec3(sin(t*4.+id)*age+age*age*1.8,age*(2.8+seed*3.),cos(id+t*3.)*age);
          alpha=(1.-age*age)*smoothstep(0.,.08,age)*(1.-.65*rain);
          float size=86.;
        ` : `
          p+=vec3(15.*sin(t*.31+id),2.5*sin(t*.9+id),6.*cos(t*.42+id));
          alpha=(.24+.24*seed)*daylight*(1.-rain)*(.72+.28*sin(id+2.*t));
          float size=165.;
        `}
        vec4 eye=modelViewMatrix*vec4(p,1.);
        alpha*=smoothstep(.8,4.,-eye.z)*(1.-smoothstep(90.,230.,-eye.z));
        gl_PointSize=clamp(size*(.65+seed)/max(.01,-eye.z),1.3,16.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float alpha,warmth;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r2=dot(p,p);
        float glow=exp(-r2*4.)*(1.-smoothstep(.6,1.,r2));
        gl_FragColor=vec4(mix(vec3(1.,.46,.12),vec3(1.,.93,.62),warmth),alpha*glow);
      }`,
  })
  const field=new T.Points(geometry,mat)
  field.name=sparks?'camp-embers':'saddle-dust'
  return field
}
