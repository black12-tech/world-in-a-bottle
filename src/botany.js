// Miniature foliage. Each species has four original translucent cutout
// silhouettes. Project them onto bent, tapered shoots in canopy space.
import * as T from 'three'

const tau=Math.PI*2
const vec=(...v)=>new T.Vector3(...v)
const up=vec(0,1,0)
function generator(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

function paintSprays(){
  const rand=generator(871)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const g=canvas.getContext('2d')
  const gray=(v)=>'rgb('+[v,v,v].join(',')+')'
  function line(x,y,u,v,w,color){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  function flower(s){
    g.save()
    g.rotate(rand()*tau)
    g.scale(s,s*(.5+rand()*.52))
    for(let j=0;j<5;j++){
      g.rotate(tau/5)
      g.beginPath()
      g.moveTo(0,0)
      g.bezierCurveTo(-.68,-.45,-.38,-1.21,0,-.84)
      g.bezierCurveTo(.4,-1.16,.67,-.36,0,0)
      const fill=g.createLinearGradient(0,0,0,-1)
      fill.addColorStop(0,'#de8f9f')
      fill.addColorStop(1,gray(Math.floor(230+rand()*25)))
      g.fillStyle=fill;g.fill()
    }
    g.fillStyle='#fff3b3'
    for(let j=0;j<7;j++)g.fillRect(rand()*.38-.19,rand()*.38-.19,.08,.08)
    g.restore()
  }
  function leaf(size,kind){
    g.save()
    g.rotate(rand()*.85-.43)
    g.scale(size*(.65+.45*rand()),size)
    const color=Math.floor(201+54*rand())
    const fill=g.createLinearGradient(-.32,0,.25,0)
    fill.addColorStop(0,gray(color-24));fill.addColorStop(.47,gray(color))
    fill.addColorStop(.52,gray(color-39));fill.addColorStop(1,gray(color))
    g.fillStyle=fill
    if(kind===2){
      // Irregular fans of short evergreen needles.
      for(let i=-8;i<=8;i++){
        const a=i*.101
        const r=.67+.33*rand()
        line(0,0,.6*r*Math.sin(a),-r*Math.cos(a),.063,gray(color-25+Math.floor(rand()*48)))
      }
      g.restore()
      return
    }
    g.beginPath()
    g.moveTo(0,0)
    if(kind===1){
      for(const [x,y] of [[-.6,-.23],[-.23,-.32],[-.58,-.75],[-.13,-.44],[0,-1.1],[.14,-.43],[.59,-.76],[.26,-.33],[.62,-.23]])g.lineTo(x,y)
    }else{
      g.bezierCurveTo(-.32,-.06,-.51,-.41,0,-1)
      g.bezierCurveTo(.19,-.76,.57,-.23,0,0)
    }
    g.fill()
    line(0,0,0,-.94,.022,'#fffef1ca')
    if(kind===0)for(let j=1;j<5;j++)for(const s of [-1,1])
      line(0,-j*.14,s*(.23-j*.02),-j*.14-.16,.016,'#fff8c19c')
    g.restore()
  }
  for(let i=0;i<16;i++){
    const kind=i>>2
    g.save();g.translate(256*(i%4),256*kind)
    g.beginPath();g.rect(5,5,246,246);g.clip()
    const sway=(rand()-.5)*34
    const stemColor=kind===3?'#77463b':'#968558'
    line(128,255,128+sway,34,3.4,stemColor)
    for(let j=0;j<11;j++){
      const k=j/10,x=128+sway*k,y=238-173*k
      const side=j%2?1:-1,dx=side*(1-.5*k)*(60+rand()*44),dy=-27-rand()*43
      line(x,y,x+dx,y+dy,2,stemColor)
      for(let l=1;l<=6;l++){
        const t=l/6
        g.save();g.translate(x+dx*t,y+dy*t);g.rotate(side*(.82+(l%2?1:-1)*.73))
        if(kind===3)flower(10+rand()*12)
        else leaf(20+rand()*21,kind)
        g.restore()
      }
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
  return tex
}

function barkSurface(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const g=canvas.getContext('2d'),rand=generator(812)
  g.fillStyle='#cfbfa9';g.fillRect(0,0,512,512)
  for(let j=0;j<5300;j++){
    const x=512*rand(),y=512*rand(),d=2+90*rand()**3
    g.lineWidth=.3+rand()**3*6
    g.strokeStyle=rand()<.6?'#30191339':'#fffadc3a'
    for(const offset of [0,-512]){
      g.beginPath();g.moveTo(x,y+offset)
      g.bezierCurveTo(x-4,y+offset+d*.3,x+6,y+offset+d*.74,x+rand()*7-3,y+offset+d)
      g.stroke()
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({name:'bark',map,bumpMap:map,bumpScale:.029,roughness:.94,vertexColors:true})
}

function buffer(){
  const position=[],color=[],normal=[],uv=[],index=[]
  return {
    v(p,n,c,u,v){
      position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);uv.push(u,v);color.push(c.r,c.g,c.b)
    },
    base:()=>position.length/3,
    index,
    emit(root,material){
      const g=new T.BufferGeometry()
      for(const [name,data] of Object.entries({position,color,normal,uv}))
        g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3))
      g.setIndex(index)
      const mesh=new T.Mesh(g,material)
      mesh.userData.dynamic=true;mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
      return mesh
    }
  }
}

function canopy(map,time,backlight){
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.27})
  const wind=shader=>{
    shader.uniforms.season=time
    shader.vertexShader='uniform float season;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float gust=sin(7.*season+.85*position.z+.32*position.x);
      float bend=.031*smoothstep(.08,3.,position.y);
      transformed.x+=bend*(gust+.36*sin(13.*season+position.y*1.9));
      transformed.z+=bend*.6*cos(5.*season+position.y+position.z);
      transformed.y+=bend*.26*sin(23.*season+position.x*4.+position.z*3.);
    `)
  }
  mat.onBeforeCompile=shader=>{
    wind(shader)
    shader.uniforms.translucency=backlight
    shader.fragmentShader='uniform float translucency;\n'+shader.fragmentShader
      // Smooth stand-level normals on both faces, with a touch of transmitted
      // sunlight on the underside. The screen-space occlusion pass is separate.
      .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
      .replace('#include <opaque_fragment>',`
        #if NUM_DIR_LIGHTS > 0
          vec3 sunDir=directionalLights[0].direction;
          float rim=pow(max(0.,dot(-sunDir,normalize(vViewPosition))),3.);
          float through=max(0.,dot(-sunDir,normal));
          outgoingLight+=diffuseColor.rgb*translucency*vec3(1.,.95,.71)*(.11+through*(.15+.46*rim));
        #endif
        #include <opaque_fragment>
      `)
  }
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:mat.alphaTest,side:T.DoubleSide})
  depth.onBeforeCompile=wind
  return {mat,depth}
}

export function botany(root,time){
  const rand=generator(1937)
  const wood=buffer(),main=buffer(),fine=buffer()
  const bark=new T.Color(0x735745),twig=new T.Color(0x805d44)
  const backlight={value:1}
  const twigIndices=[]
  let detail,woodMesh,boughCount
  // Hold the same cross section through every bend in the trunk. UVs
  // follow distance along the wood, with no joint at a change in direction.
  function tube(path,sides,shade,phase){
    const start=wood.base()
    const tangent=path[1].p.clone().sub(path[0].p).normalize()
    const u=vec().crossVectors(tangent,Math.abs(tangent.y)<.94?up:vec(1,0,0)).normalize()
    let length=0
    for(let j=0;j<path.length;j++){
      const {p,r}=path[j]
      if(j)length+=p.distanceTo(path[j-1].p)
      const before=path[Math.max(0,j-1)].p,after=path[Math.min(path.length-1,j+1)].p
      tangent.subVectors(after,before).normalize()
      const v=vec().crossVectors(tangent,u).normalize()
      u.crossVectors(v,tangent)
      for(let i=0;i<=sides;i++){
        const angle=i*tau/sides
        const n=u.clone().multiplyScalar(Math.sin(angle)).addScaledVector(v,Math.cos(angle))
        const radius=r*(1+.085*Math.sin(phase+3*angle+length*.69))
        wood.v(p.clone().addScaledVector(n,radius),n,shade,i/sides,phase+length*.49)
        if(i&&j){
          const id=start+j*(sides+1)+i
          wood.index.push(id,id-sides-1,id-1,id-1,id-sides-1,id-sides-2)
        }
      }
    }
    if(sides>4){
      const end=start+(path.length-1)*(sides+1)
      for(let i=1;i<sides-1;i++)wood.index.push(start,start+i,start+i+1,end,end+i+1,end+i)
    }
  }
  function trunk(nodes,radius){
    const path=[]
    const spline=new T.CatmullRomCurve3(nodes)
    const segments=5*(nodes.length-1)
    for(let i=0;i<=segments;i++){
      const t=i/segments
      const flare=.43*Math.exp(-17*t)
      path.push({p:spline.getPoint(t),r:radius*(1-.935*t+flare)})
    }
    tube(path,12,bark,nodes[0].x)
  }
  function stem(a,b,r0,r1){
    const axis=b.clone().sub(a)
    const length=axis.length()
    axis.normalize()
    const u=vec().crossVectors(axis,Math.abs(axis.y)<.94?up:vec(1,0,0)).normalize()
    const k=rand()*tau,arc=(rand()-.5)*length*.17
    const shade=twig.clone().multiplyScalar(.85+.25*rand())
    const path=[{p:a.clone().addScaledVector(axis,-r0*.38),r:r0}]
    if(r0>.05)path.push({p:a.clone().lerp(b,.51).addScaledVector(u,arc),r:(r0+r1)*.5})
    path.push({p:b.clone().addScaledVector(axis,r1*.27),r:r1})
    tube(path,r0>.05?6:4,shade,k)
  }
  function roots(p,r){
    for(let i=0;i<7;i++){
      const a=i*tau/7+rand()*.4
      const dir=vec(Math.cos(a),0,Math.sin(a))
      const start=p.clone().addScaledVector(up,r*(1.2+rand()*.92))
      const knee=p.clone().addScaledVector(dir,r*1.32).addScaledVector(up,r*.43)
      const tip=p.clone().addScaledVector(dir,r*(1.9+rand()*1.33)).addScaledVector(up,-.018)
      stem(start,knee,r*.51,r*.34)
      stem(knee,tip,r*.35,r*.065)
    }
  }
  function spray(c,r,aspect,kind,size,col){
    const row={cherry:3,maple:1,pine:2,sugi:2}[kind]||0
    const n=Math.max(10,Math.round((row===3?31:row===2?18:21)*Math.min(1,r*1.45)))
    const angle0=rand()*tau
    const branch=kind!=='hedge'&&r>.4
    for(let i=0;i<n+6;i++){
      const accent=i>=n
      const out=accent?fine:main
      const a=i*2.399963+angle0+.23*rand()
      const h=accent?.95-1.8*rand():.98-1.89*(i+rand()*.75)/n
      const normal=vec(Math.sin(a)*Math.sqrt(1-h*h),h,Math.cos(a)*Math.sqrt(1-h*h))
      const d=normal.clone().multiply(size)
      const base=c.clone().addScaledVector(d,accent?.64:.04+rand()*.17)
      const tip=c.clone().addScaledVector(d,accent?1.2+rand()*.32:.95+rand()*.42)
      tip.y+=r*(rand()*.24-.03)
      const mid=base.clone().lerp(tip,.61)
      const split=vec(Math.cos(a),0,-Math.sin(a)).applyAxisAngle(normal,tau*rand())
      const curl=vec().crossVectors(split,normal).normalize()
      mid.addScaledVector(curl,r*(rand()-.5)*.31)
      const width=split.multiplyScalar(r*(accent?.23:.37+rand()*.19))
      if(aspect<.7)width.y*=.67
      const light=normal.clone().lerp(up,.37).addScaledVector(curl,.32).normalize()
      const color=col(T.MathUtils.clamp(h*.49+rand()*.58-.05,-1,1)).multiplyScalar(row===3?1.25:1.48)
      const center=color.clone().multiplyScalar(accent?.89:.55)
      const tipColor=color.clone().multiplyScalar(1.22)
      const start=out.base()
      const tile=Math.floor(rand()*4)
      const vertex=(p,w,f,U,V,tone,tilt)=>{
        const p1=p.clone().addScaledVector(width,w).addScaledVector(curl,f*r)
        const n1=light.clone().addScaledVector(split,tilt).normalize()
        out.v(p1,n1,tone,(tile+U)*.25,1-(row+V)*.25)
      }
      vertex(base,-.84,0,0,.997,center,-.48);vertex(base,.84,0,1,.997,center,.48)
      vertex(mid,-1.04,-.06,0,.42,color,-.52);vertex(mid,1.04,.07,1,.42,color,.52)
      vertex(tip,-.76,-.05,0,.003,tipColor,-.34);vertex(tip,.76,.04,1,.003,tipColor,.34)
      for(const j of [start,start+2])out.index.push(j,j+1,j+2,j+1,j+2,j+3)
      if(branch&&i<3){
        const fork=c.clone().lerp(tip,.44)
        const first=wood.index.length
        stem(c,fork,r*.021,r*.009)
        stem(fork,tip.clone().lerp(fork,.44),r*.01,r*.003)
        twigIndices.push(...wood.index.splice(first))
      }
    }
  }
  function finish(){
    // Keep twigs last within the same draw call. At bottle scale and
    // on mobile only the spine, roots and first two forks need drawing.
    boughCount=wood.index.length
    for(const id of twigIndices)wood.index.push(id)
    twigIndices.length=0
    woodMesh=wood.emit(root,barkSurface())
    const {mat,depth}=canopy(paintSprays(),time,backlight)
    main.emit(root,mat).customDepthMaterial=depth
    const accents=mat.clone()
    accents.onBeforeCompile=mat.onBeforeCompile
    detail=fine.emit(root,accents)
    detail.customDepthMaterial=depth
    detail.castShadow=false
  }
  function update(night,camera,quality){
    backlight.value=.12+.88*(1-night)
    // Narrow outer sprays emerge gradually at macro distances. The opacity
    // only adjusts cutout coverage; Z-writing stays enabled to avoid sorting.
    const d=camera?camera.position.length():0
    const far=quality===2?75:62
    detail.material.opacity=1-T.MathUtils.smoothstep(d,32,far)
    detail.visible=quality!==0&&detail.material.opacity>detail.material.alphaTest
    woodMesh.geometry.setDrawRange(0,quality!==0&&d<far?Infinity:boughCount)
  }
  return {trunk,stem,roots,spray,finish,update}
}
