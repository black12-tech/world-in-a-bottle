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
    // Preserve the original scene random sequence (shop stock, foliage and
    // lighting cues) independently of how many texels each surface contains.
    const wood=kind==='wood',stone=kind==='stone',roof=kind==='roof',metal=kind==='metal'
    for(let i=0;i<14000*(wood?5:6)+2500;i++)rand()
    let textureSeed=kind.length*617+kind.charCodeAt(0)
    const random=()=>((textureSeed=Math.imul(1664525,textureSeed)+1013904223>>>0)/4294967296)
    const lattice=Float32Array.from({length:65536},()=>random()-.5)
    const cell=(x,y,n,m)=>lattice[((y&(n-1))<<8)+(x&(m-1))]
    // Periodic value noise keeps the join invisible around a rail or pillar.
    function noise(x,y,n,m=n){
      const u=x*m,v=y*n,a=Math.floor(u),b=Math.floor(v)
      const dx=u-a,dy=v-b
      const k=dx*dx*(3-2*dx),l=dy*dy*(3-2*dy)
      return (cell(a,b,n,m)*(1-k)+cell(a+1,b,n,m)*k)*(1-l)
            +(cell(a,b+1,n,m)*(1-k)+cell(a+1,b+1,n,m)*k)*l
    }
    const size=wood||stone?512:256
    const tex=canvas(size,size,(g,w,h)=>{
      const pixels=g.createImageData(w,h),data=pixels.data
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const u=i/w,v=j/h,p=4*(j*w+i)
        const grain=random()-.5,cloud=noise(u,v,8),fine=noise(u,v,64)
        let tint=0,value=232+3*cloud+6*fine+grain*9
        if(wood){
          const warp=v+.018*noise(u,v,4)+.002*noise(u,v,16)
          const latewood=(.5+.5*Math.sin(2*Math.PI*warp*37))**6
          const fibre=noise(u,warp,256,8)
          value=229+18*cloud-26*latewood+42*fibre+15*grain
          tint=3+6*latewood
        }else if(stone){
          const chips=noise(u,v,256)
          value=227+19*cloud+14*noise(u,v,32)+12*fine+27*chips+grain*25
          if(chips<-.32&&grain<-.1)value-=36
        }else if(roof){
          value=232+17*cloud+11*fine+grain*19
          value-=24*Math.exp(-v*11)+12*Math.exp(-u*24)
        }else if(metal){
          const oxide=Math.max(0,cloud+fine*.62+grain*.22-.35)
          value=233+5*cloud+9*fine+grain*16-oxide*68
          tint=oxide*32
        }
        data[p]=value+4+tint;data[p+1]=value;data[p+2]=value-7-tint;data[p+3]=255
      }
      g.putImageData(pixels,0,0)
    })
    tex.name=kind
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
      roughness:shiny?.14:metal?.42:kind==='roof'?.79:kind==='paint'?.48:kind==='leaf'?.55:.84,
      roughnessMap:metal||kind==='roof'?map:null,
      bumpMap:kind==='wood'||kind==='stone'?map:null,bumpScale:.025})
    if(lit){
      m.emissive.set(color).lerp(new T.Color(0xff9d3b),.33)
      if(kind==='light')lights.push([m,rand(),2.42])
      else m.emissiveIntensity=2.25
    }
    return cache[id]=m
  }
  function label(str,w,h,bg,ink,v=false){
    const long=Math.max(w,h),density=(long>2?896:512)/long
    const map=canvas(Math.ceil(density*w),Math.ceil(density*h),(g,W,H)=>{
      if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}
      g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
      const chars=Array.from(str), n=chars.length
      const size=Math.min(v?H/n:W/n,v?W:H)*.89
      g.font='bold '+size+'px "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif'
      chars.forEach((a,i)=>g.fillText(a,W/2+(v?0:(i-(n-1)/2)*size*1.06),H/2+(v?(i-(n-1)/2)*size*1.06:0)+size*.045))
    })
    map.anisotropy=4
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
      const kind=o.material.map?.name
      const board=kind==='wood'&&g.type==='BoxGeometry'
      const masonry=kind==='stone'&&(g.type==='BoxGeometry'||g.type==='CylinderGeometry')
      const vertical=board&&o.scale.y>Math.max(o.scale.x,o.scale.z)
      const shiftU=o.matrixWorld.elements[12]*.31+o.matrixWorld.elements[14]*.17
      const shiftV=o.matrixWorld.elements[13]*.73+shiftU*.25
      for(let i=0;i<a.position.count;i++){
        const j=(i+off)*3
        v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld).toArray(pos,j)
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(nor,j)
        if(o.material.emissive.getHex())col.fill(1,j,j+3)
        else o.material.color.toArray(col,j)
        if(a.uv){
          let u=a.uv.getX(i),v=a.uv.getY(i)
          if(masonry){
            // Maintain the same scale on a 36 m road disc and a narrow curb.
            if(Math.abs(nor[j+1])>.7){
              u=pos[j]/2.8;v=pos[j+2]/2.8
            }else if(g.type==='BoxGeometry'){
              u=(Math.abs(nor[j])>.7?pos[j+2]:pos[j])/2.8
              v=pos[j+1]/2.8
            }else{
              u*=Math.max(1,Math.round(g.parameters.radiusTop*2*Math.PI/2.8))
              v*=Math.max(.1,g.parameters.height/2.8)
            }
          }else if(board){
            const side=Math.abs(a.normal.getX(i))>.5,cap=Math.abs(a.normal.getY(i))>.5
            const width=side?o.scale.z:o.scale.x,height=cap?o.scale.z:o.scale.y
            const alongV=vertical||height>width
            const x=u*width,y=v*height
            u=(alongV?y:x)/2.2+shiftU
            v=(alongV?x:y)/.95+shiftV
          }
          uv[(off+i)*2]=u;uv[(off+i)*2+1]=v
        }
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
