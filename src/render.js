import {build as landscape} from './landscape.js'
import {detailLayers} from './mobile.js'
import {polishedFloor} from './floor.js'
import * as T from 'three'
import {build as glass} from './glass.js'
import {materials,batch} from './materials.js'
import {build as street} from './street.js'
import {build as hill} from './hill.js'
import {build as life} from './life.js'
import {build as shops} from './shops.js'
import {build as tram} from './tram.js'
import {build as garden} from './garden.js'
import {build as nature} from './nature.js'

const vertexShader='varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
function screen(fragmentShader,uniforms={}){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader,fragmentShader:'varying vec2 v;\n'+fragmentShader,uniforms,depthWrite:false,depthTest:false
  }))
}

function studio(){
  // Linear radiance, with narrow strip lights for specular reflections.
  const w=256,h=128,data=new Float32Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,y=j/h
    const light=(Math.abs(u-.23)<.021||Math.abs(u-.71)<.036)&&y>.47&&y<.81?6:0
    data.set([.25+.62*y+light,.13+.8*y+light,.09+1.1*y+light,1],4*(i+w*j))
  }
  const m=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  m.mapping=T.EquirectangularReflectionMapping;m.needsUpdate=true;return m
}

export function create(canvas){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false})
  renderer.autoClear=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.info.autoReset=false
  const camera=new T.PerspectiveCamera(31,1,.18,260)
  const scene=new T.Scene(),bottle=new T.Scene(),root=new T.Group()
  scene.add(root)
  const ctx=materials(root)
  const animate=[ctx.update,...[street,shops,hill,nature,tram,life,garden].map(f=>f(ctx))]
  batch(root)
  scene.environment=studio()
  const sun=new T.DirectionalLight(0xffffff,4),sky=new T.HemisphereLight(),rim=new T.DirectionalLight(0xffdd99,2)
  rim.position.set(5,9,-12)
  scene.add(sun,sky,rim)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:24,bottom:-16,near:1,far:105})
  sun.shadow.bias=-.00035;sun.shadow.normalBias=.045
  const windowBounce=[]
  for(let i=0;i<4;i++){
    const l=new T.PointLight(0xff903f,0,5)
    l.position.set(-6+i*4,2.34,7.39);scene.add(l);windowBounce.push(l)
  }
  const vista=landscape(renderer.capabilities.maxTextureSize)
  let fixed=false
  const points=[]
  for(let i=0;i<520;i++){
    const r=16*Math.sqrt(ctx.rand()),a=ctx.rand()*6.28
    points.push(r*Math.cos(a),ctx.rand()*22,r*Math.sin(a))
  }
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),
    new T.PointsMaterial({map:ctx.soft,size:.13,color:0xffd286,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(dust)
  const tune=detailLayers(scene,camera)
  let lastShadow=-10
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const surface=polishedFloor(type)
  const copy=screen('uniform sampler2D tex;void main(){gl_FragColor=texture2D(tex,v);}',{tex:{value:null}})
  const a=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1)})
  const b=new T.WebGLRenderTarget(1,1,{type,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  const updateBottle=glass({scene:bottle,vista})
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={base:{value:a.texture},dep:{value:a.depthTexture},pixel:{value:new T.Vector2()},quality:{value:1},mist:{value:0}}
  const resolve=screen(`
    uniform sampler2D base,dep;
    uniform vec2 pixel;
    uniform int quality;
    uniform float mist;
    float z(vec2 p){return .18/(1.-texture2D(dep,p).x*(1.-.18/260.));}
    void main(){
      float d=z(v);
      vec3 c=texture2D(base,v).rgb;
      if(d<144. && quality>0){
        float ao=0.;
        vec3 bounce=vec3(0.);
        vec2 dir=vec2(1.,0.);
        for(int i=0;i<12;i++){
          if(i==6 && quality==1)break;
          float r=(.13+.139*float(i));
          vec2 p=v+dir*pixel/pixel.y*(r*1.8/d);
          float h=d-z(p);
          float w=smoothstep(.03, .34,h/r)*(1.-smoothstep(.3,2.4,h));
          ao+=w;
          bounce+=min(texture2D(base,p).rgb,vec3(3.))*w;
          dir=mat2(-.737,.675,-.675,-.737)*dir;
        }
        float gain=quality==1?.16667:.08333;
        c=c*(1.-.82*ao*gain)+sqrt(max(c,0.))*.24*bounce*gain;
      }
      c+=mist*vec3(.094,.072,.053)*smoothstep(.014,.22,dot(c,vec3(.333)));
      gl_FragColor=vec4(c,1.);
    }`,uniforms)
  const post=screen(`
    uniform sampler2D frame;
    uniform vec2 pixel;
    uniform int quality;
    #include <tonemapping_pars_fragment>
    void main(){
      vec3 c=textureLod(frame,v,0.).rgb;
      vec3 soft=textureLod(frame,v,1.).rgb;
      float contrast=length(soft-c);
      // Filter subpixel branches and cables without softening flat paint.
      if(quality>0&&contrast>.025){
        vec2 d=pixel*.58;
        vec3 taps=textureLod(frame,v+d,0.).rgb+textureLod(frame,v-d,0.).rgb+
                  textureLod(frame,v+vec2(d.x,-d.y),0.).rgb+textureLod(frame,v+vec2(-d.x,d.y),0.).rgb;
        soft=mix(soft,taps*.25,.68);
      }
      c=mix(c,soft,.48*smoothstep(.025,.34,contrast));
      vec3 fog=textureLod(frame,v,4.).rgb*.65+textureLod(frame,v,5.6).rgb*.35;
      c+=.19*max(fog-.13,0.);
      c*=1.-.83*dot(v-.5,v-.5);
      c=ACESFilmicToneMapping(c);
      c=pow(c,vec3(.4545));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(c+.014*grain,1.);
    }`,{...uniforms,frame:{value:b.texture},toneMappingExposure:{value:1.05}})
  function resize(w,h,q,exact=false,scale=1){
    lastShadow=-10
    tune(q===0)
    fixed=exact
    const ratio=exact?1:scale*Math.min([1,1.5,2][q],devicePixelRatio||1,Math.sqrt([800000,2300000,5000000][q]/w/h))
    w=Math.round(w*ratio);h=Math.round(h*ratio)
    renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    const samples=q===2?Math.min(renderer.capabilities.maxSamples,4):0
    if(samples!==a.samples){
      // Changing MSAA without changing dimensions still needs a new framebuffer.
      a.dispose()
      a.samples=samples
    }
    a.setSize(w,h);b.setSize(w,h)
    uniforms.pixel.value.set(1/w,1/h);uniforms.quality.value=q
    windowBounce.forEach((light,i)=>{light.visible=q>0||i%2===1})
    const size=[768,1536,3072][q]
    if(sun.shadow.mapSize.width!==size){
      sun.shadow.mapSize.setScalar(size);sun.shadow.map?.dispose();sun.shadow.map=null
    }
  }
  const smooth=T.MathUtils.smoothstep, color=c=>new T.Color(c)
  function draw(t,fade=1){
    const h=(t*.8+6)%24,phase=(h-6)*Math.PI/12,elev=Math.sin(phase)
    const day=smooth(elev,-.18,.4),night=1-smooth(elev,-.31,.22),gold=1-smooth(elev,0,.62)
    const light=day*.87+.13
    sun.position.set(-42*Math.cos(phase),10+44*Math.max(0,elev),19)
    sun.color.copy(color(0x94bcff)).lerp(color(0xfff0d7).lerp(color(0xffa04c),gold),day)
    sun.intensity=1.04+day*(2.8+gold*1.4)
    sky.color.copy(color(0x628efa)).lerp(color(0xd6e6ff),day)
    sky.groundColor.copy(color(0x69547a)).lerp(color(0xffb063),day)
    sky.intensity=.52+day*.8
    rim.intensity=1.12+day
    rim.color.copy(color(0x699fff)).lerp(color(0xffd89e),day)
    scene.environmentIntensity=.085+.32*light
    windowBounce.forEach((l,i)=>l.intensity=14*smooth(night,i*.14,.48+i*.14))
    dust.rotation.y=t*Math.PI/15;dust.material.opacity=.3+.54*gold
    uniforms.mist.value=Math.exp(-((h-6)**2)/1.9)
    const dawn=Math.exp(-((h-6)**2)/2.55),dusk=Math.exp(-((h-17.9)**2)/2.65)
    const lightState={t,h,phase,elev,day,night,gold,dawn,dusk}
    const q=uniforms.quality.value
    sky.color.lerp(color(0xffc890),dusk*.49)
    sky.groundColor.lerp(color(0xa9c6f0),dawn*.48)
    rim.color.lerp(color(0xff923c),dusk*.8)
    camera.updateMatrixWorld()
    animate.forEach(fn=>fn?.(t,h,night,camera,q))
    vista.update(camera,lightState,q)
    scene.background=null
    renderer.info.reset()
    // Directional shadow coordinates are independent of the viewer's orbit.
    // Mobile may reuse one map for several displays of nearly the same time.
    const refresh=q>0||fixed||Math.abs(t-lastShadow)>=1/24
    renderer.shadowMap.autoUpdate=refresh
    if(refresh)lastShadow=t
    surface.render(renderer,camera,scene,bottle,updateBottle,copy,flat,lightState,fade,q,fixed)
    renderer.setRenderTarget(a);renderer.setClearColor(0x090b10);renderer.clear()
    renderer.render(vista.mesh,camera)
    renderer.render(surface.floor,camera)
    renderer.render(scene,camera)
    renderer.shadowMap.autoUpdate=true
    renderer.setRenderTarget(b);renderer.clear();renderer.render(resolve,flat)
    if(fade>.001){updateBottle(camera,fade,lightState,a);renderer.render(bottle,camera)}
    renderer.setRenderTarget(null);renderer.render(post,flat)
  }
  return {camera,draw,resize,renderer,prepare:vista.prepare}
}
