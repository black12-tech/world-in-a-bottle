import * as T from 'three'

// The reflected eye looks up from below the plinth. Render just the portion
// of its frustum that can reach the visible surface, with no recursive floor.
export function polishedFloor(type){
  const eye=new T.PerspectiveCamera()
  const world=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1)})
  const mirror=new T.WebGLRenderTarget(1,1,{type,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const uniforms={
    reflection:{value:mirror.texture}, sun:{value:new T.Vector3()}, tint:{value:new T.Color()},
    strength:{value:0}, band:{value:.55}, sky:{value:new T.Color()}
  }
  const floor=new T.Mesh(new T.PlaneGeometry(192,192),new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    vertexShader:`varying vec3 point;
    varying vec4 clip;
    void main(){
      point=(modelMatrix*vec4(position,1.)).xyz;
      clip=projectionMatrix*viewMatrix*vec4(point,1.);
      gl_Position=clip;
    }`,
    fragmentShader:`
    varying vec3 point;
    varying vec4 clip;
    uniform sampler2D reflection;
    uniform vec3 sun,tint,sky;
    uniform float strength,band;
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    void main(){
      float r=length(point.xz);
      float d=max(0.,r-17.);
      vec3 V=normalize(cameraPosition-point);
      vec3 view=reflect(-V,vec3(0.,1.,0.));
      float glint=pow(max(0.,dot(normalize(view.xz),normalize(sun.xz))),18.);
      float light=.58+.42*dot(sun.xz,point.xz/max(1.,r));
      vec2 st=point.xz;
      float grain=hash(floor(st*vec2(7.,28.)))-.5;
      float brushed=hash(floor(st*vec2(.52,17.)))-.5;
      float sheen=pow(1.-abs(V.y),4.);
      vec3 c=sky*(.44+sheen*1.6+.62*light);
      c+=tint*(glint*(.11+.36*sheen)+light*exp(-.045*d)*.08);
      c+=tint*.07*exp(-.065*d*d)*pow(.5+.5*cos(atan(st.x,st.y)*6.),6.);
      c*=1.+grain*.044+brushed*.032;
      vec2 uv=clip.xy/clip.w*.5+.5;

      float visible=(1.-smoothstep(band-.09,band,uv.y))*strength;
      if(visible>.001){
        vec2 coord=vec2(uv.x,1.-uv.y/band);
        float lod=.3+min(d*.19,3.1);
        vec4 im=textureLod(reflection,coord,lod);
        vec4 blur=textureLod(reflection,coord,lod+1.35);
        vec4 reflectionColor=mix(im,blur,.29);
        float gloss=(.67+.23*sheen)*visible*exp(-d*.043);
        c=c*(1.-gloss*reflectionColor.a)+gloss*reflectionColor.rgb;
      }
      c*=mix(.08,1.,smoothstep(17.34,19.65,r))*(1.-.24*exp(-.06*d*d));
      gl_FragColor=vec4(c,1.-smoothstep(36.,79.,r));
    }`
  }))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-3.035
  let oldTime=-10,oldQuality=-1
  const lastEye=new T.Matrix4(),lastLens=new T.Matrix4()
  function render(renderer,camera,scene,bottle,updateBottle,copy,flat,light,fade,q,exact){
    const {day,dawn,dusk,phase,t}=light
    uniforms.sun.value.set(-Math.cos(phase)*.49,0,-1).normalize()
    uniforms.sky.value.setRGB(.006+.067*day+.057*dawn+.073*dusk,.01+.078*day+.071*dawn+.032*dusk,.022+.065*day+.095*dawn+.006*dusk)
    uniforms.tint.value.setRGB(.027+.44*day+.21*dawn+.86*dusk,.025+.34*day+.31*dawn+.33*dusk,.042+.19*day+.43*dawn+.066*dusk)
    uniforms.strength.value=fade
    if(fade<.001)return
    const mobile=q===0
    if(mobile&&!exact&&Math.abs(t-oldTime)<.076&&oldQuality===q&&
       lastEye.equals(camera.matrixWorld)&&lastLens.equals(camera.projectionMatrix))return
    oldQuality=q;oldTime=t;lastEye.copy(camera.matrixWorld);lastLens.copy(camera.projectionMatrix)
    const band=uniforms.band.value
    const res=[163,340,620][q]
    const w=Math.ceil(Math.min(res*2,res*camera.aspect)),h=Math.ceil(res*band)
    world.setSize(w,h);mirror.setSize(w,h)
    eye.copy(camera)
    if(mobile)eye.layers.disable(1)
    eye.position.y=2*floor.position.y-camera.position.y
    eye.quaternion.x*=-1;eye.quaternion.z*=-1
    eye.setViewOffset(camera.aspect,1,0,0,camera.aspect,band)
    eye.updateMatrixWorld()
    renderer.setRenderTarget(world)
    renderer.setClearColor(0,0);renderer.clear()
    renderer.render(scene,eye)
    renderer.setRenderTarget(mirror)
    renderer.clear()
    copy.material.uniforms.tex.value=world.texture
    renderer.render(copy,flat)
    updateBottle(eye,1,light,world)
    renderer.render(bottle,eye)
    // The main camera shares the directional shadow pass.
    renderer.shadowMap.autoUpdate=false
  }
  return {floor,render}
}
