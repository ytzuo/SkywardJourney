import * as T from 'three'
import { group } from './shapes'

// Two opposed lenses. The shell only bounds the pixels to shade, never the
// brightness: integrate scattered light along the viewer's ray inside it.
export function straitBeacon(parent:T.Object3D, x:number, y:number, z:number) {
  const pivot=group(parent,x,y,z)
  pivot.name='strait-beacon'
  const power={value:0}, haze={value:0}
  const additive={
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    uniforms:{power,haze},
  }
  const beam=new T.ShaderMaterial({
    ...additive, side:T.BackSide,
    vertexShader:`
      varying vec3 exitPoint,eye;
      void main(){
        exitPoint=position;
        eye=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 exitPoint,eye;
      uniform float power,haze;
      void main(){
        vec3 delta=eye-exitPoint;
        float distanceToEye=length(delta);
        vec3 ray=delta/max(distanceToEye,.001);
        // Bound the integration by both lens planes and a conservative
        // cylinder. This also works when flying through the beam.
        float axial=ray.x>0.?156.-exitPoint.x:exitPoint.x-2.;
        float span=min(distanceToEye,max(0.,axial)/max(abs(ray.x),.00001));
        span=min(span,36./max(length(ray.yz),.001));
        // Tighten broadside rays near the source so even a narrow shaft
        // receives enough samples instead of breaking into dotted bands.
        float radial=length(ray.yz)-.098*ray.x;
        float reach=length(exitPoint.yz)+1.12+.098*exitPoint.x;
        span=min(span,reach/max(.001,radial));
        float stepLen=span/20.;
        float light=0.;
        for(int i=0;i<20;i++){
          vec3 p=exitPoint+ray*((float(i)+.5)*stepLen);
          float width=1.12+.098*p.x;
          float r2=dot(p.yz,p.yz)/(width*width);
          float profile=exp(-5.8*r2)*(1.-smoothstep(.42,.94,r2));
          float fade=(1.-smoothstep(58.,152.,p.x))*exp(-p.x*(.013+.009*haze));
          light+=profile*fade*stepLen/width;
        }
        float facing=pow(max(0.,ray.x),12.);
        float strength=power*(.27+.22*haze)*(.88+.73*facing);
        float alpha=(1.-exp(-light*strength))*exp(-distanceToEye*.0012);
        gl_FragColor=vec4(1.,.83,.54,alpha);
      }`,
  })
  const shell=new T.CylinderGeometry(17.1,1.45,154,32).rotateZ(-Math.PI/2).translate(79,0,0)
  for(const side of [0,Math.PI]){
    const sweep=new T.Mesh(shell,beam)
    sweep.rotation.y=side
    pivot.add(sweep)
  }

  // A small camera-facing halo just in front of the lantern glazing.
  const glow=new T.ShaderMaterial({
    ...additive,
    vertexShader:`
      varying vec2 offset;
      varying float flash,visibility;
      void main(){
        vec3 toward=cameraPosition-modelMatrix[3].xyz;
        vec3 view=toward/max(.001,length(toward));
        visibility=exp(-length(toward)*.0015);
        flash=pow(clamp(abs(dot(view,modelMatrix[0].xyz)),0.,1.),160.);
        offset=position.xy*2.;
        vec4 center=modelViewMatrix[3];
        center.xyz+=mat3(viewMatrix)*view*2.45;
        center.xy+=offset*(9.+6.*flash);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying float flash,visibility;
      uniform float power,haze;
      void main(){
        float r2=dot(offset,offset);
        float halo=.34*exp(-5.*r2)+.46*exp(-30.*r2);
        gl_FragColor=vec4(1.,.84,.55,power*visibility*halo*(.67+flash+.18*haze));
      }`,
  })
  const halo=new T.Mesh(new T.PlaneGeometry(1,1),glow)
  halo.geometry.boundingSphere=new T.Sphere(new T.Vector3(),16)
  pivot.add(halo)
  return (time:number,daylight:number,mist:number)=>{
    pivot.rotation.y=time*.45
    power.value=1-T.MathUtils.smoothstep(daylight,.03,.72)
    haze.value=T.MathUtils.clamp(mist,0,1)
    pivot.visible=power.value>.001
  }
}
