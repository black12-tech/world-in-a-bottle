import * as T from 'three'

function canvas(w,h,draw) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=1
  return tex
}

export function materials(root){
  let seed=1981
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const maps={}, cache={},lights=[]
  function surface(kind){
    const wood=kind==='wood',stone=kind==='stone'
    const tex=canvas(256,256,(g,w,h)=>{
      g.fillStyle='#eeeae3';g.fillRect(0,0,w,h)
      for(let i=0;i<14000;i++){
        const x=rand()*w,y=rand()*h
        g.fillStyle=rand()<.58?'#351d0d':'#ffffff'
        g.globalAlpha=rand()*(stone?.28:wood?.19:.11)
        if(wood){
          g.beginPath();g.moveTo(x,y)
          g.bezierCurveTo(x+18,y+2,x+23,y-1,x+rand()*70,y+1)
          g.fill()
        }else g.fillRect(x,y,rand()*2.4,rand()*2)
      }
      for(let i=0;i<500;i++){
        g.globalAlpha=rand()*.12
        g.fillStyle='#563822';g.fillRect(rand()*w,rand()*h,rand()*(wood?60:8),rand()*4)
      }
    })
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    return tex
  }
  function mat(color,kind='paint'){
    const id=kind+color
    if(cache[id])return cache[id]
    const shiny=kind==='glass',metal=kind==='metal',lit=kind==='light'||kind==='bulb'
    const map=lit||shiny?null:maps[kind]??=surface(kind)
    const m=new T.MeshStandardMaterial({color,map,
      metalness:metal?.61:shiny?.39:0,
      roughness:shiny?.14:metal?.36:kind==='paint'?.48:kind==='leaf'?.55:.84,
      bumpMap:kind==='wood'||kind==='stone'?map:null,bumpScale:.025})
    if(lit){
      m.emissive.set(color).lerp(new T.Color(0xff9d3b),.33)
      if(kind==='light')lights.push([m,rand(),2.42])
      else m.emissiveIntensity=2.25
    }
    return cache[id]=m
  }
  function label(str,w,h,bg,ink,v=false){
    const map=canvas(Math.ceil(512*w/Math.max(w,h)),Math.ceil(512*h/Math.max(w,h)),(g,W,H)=>{
      if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}
      g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
      const chars=Array.from(str), n=chars.length
      const size=Math.min(v?H/n:W/n,v?W:H)*.89
      g.font='bold '+size+'px "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif'
      chars.forEach((a,i)=>g.fillText(a,W/2+(v?0:(i-(n-1)/2)*size*1.06),H/2+(v?(i-(n-1)/2)*size*1.06:0)+size*.045))
    })
    const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffd195,side:T.DoubleSide,roughness:.31,alphaTest:.35})
    lights.push([m,rand(),1.4])
    return new T.Mesh(new T.PlaneGeometry(w,h),m)
  }
  const soft=canvas(128,128,g=>{
    const a=g.createRadialGradient(64,64,0,64,64,64)
    for(const [p,o] of [[0,1],[.22,.73],[.55,.28],[1,0]])a.addColorStop(p,'rgba(255,255,255,'+o+')')
    g.fillStyle=a;g.fillRect(0,0,128,128)
  })
  const halos=[]
  function glow(x,y,z,size,color=0xff9922,strength=1){
    const m=new T.SpriteMaterial({map:soft,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.setScalar(size)
    root.add(o);halos.push([m,strength]);return o
  }
  function shadow(x,y,z,w,d,opacity=.65){
    const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:soft,color:0x140d0a,depthWrite:false,transparent:true,opacity}))
    o.rotation.x=-Math.PI/2;o.position.set(x,y,z);root.add(o);return o
  }
  function update(t,h,night){
    for(const [m,p,l] of lights)m.emissiveIntensity=.09+l*T.MathUtils.smoothstep(night,p*.56,.44+p*.56)
    for(const [m,k] of halos)m.opacity=k*(.025+.39*night)
  }
  return {mat,rand,root,glow,shadow,label,update,soft}
}

// Flatten static parts by surface family; preserve per-piece paint using vertex colours.
export function batch(root){
  root.updateMatrixWorld(true)
  const bins=new Map()
  const visit=o=>{
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&!o.material.transparent){
      o.castShadow=o.receiveShadow=true
    }
    if(o.userData.dynamic||!o.visible)return
    if(o.isMesh&&o.castShadow&&o.material?.isMeshStandardMaterial&&o.geometry.attributes.normal&&!o.material.vertexColors&&o.material.onBeforeCompile===T.Material.prototype.onBeforeCompile&&!o.isInstancedMesh){
      const m=o.material
      const k=m.emissive.getHex()?m.uuid:[m.map?.uuid,m.bumpMap?.uuid,m.roughness,m.metalness,m.side,m.alphaTest].join('/')
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(o)
    }
    o.children.forEach(visit)
  }
  visit(root)
  for(const list of bins.values()){
    if(list.length<2)continue
    let n=0
    for(const o of list)n+=o.geometry.attributes.position.count
    const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2),indices=[]
    const v=new T.Vector3(),normal=new T.Matrix3()
    let off=0
    for(const o of list){
      const g=o.geometry,a=g.attributes
      normal.getNormalMatrix(o.matrixWorld)
      for(let i=0;i<a.position.count;i++){
        const j=(i+off)*3
        v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld).toArray(pos,j)
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(nor,j)
        if(o.material.emissive.getHex())col.fill(1,j,j+3)
        else o.material.color.toArray(col,j)
        if(a.uv){uv[(off+i)*2]=a.uv.getX(i);uv[(off+i)*2+1]=a.uv.getY(i)}
      }
      for(let i=0;i<(g.index?.count??a.position.count);i++)indices.push(off+(g.index?g.index.getX(i):i))
      off+=a.position.count
      o.removeFromParent()
    }
    const geo=new T.BufferGeometry().setIndex(indices)
    for(const [id,arr] of Object.entries({position:pos,normal:nor,color:col,uv}))geo.setAttribute(id,new T.BufferAttribute(arr,id==='uv'?2:3))
    const original=list[0].material
    const m=original.emissive.getHex()?original:original.clone()
    if(m!==original){m.vertexColors=true;m.color.set(0xffffff)}
    const mesh=new T.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
  }
}
