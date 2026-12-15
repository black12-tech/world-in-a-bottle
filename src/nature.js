// Botanical miniatures. Each spray is made of individually tinted folded leaves,
// with crown-scale normals to keep the masses readable through the glass.
import * as T from 'three'

const V = (x,y,z) => new T.Vector3(x,y,z)
const TAU = 2 * Math.PI
const radial = (a,r,h=0) => V(Math.sin(a)*r,h,Math.cos(a)*r)
const crown = new T.IcosahedronGeometry(1).attributes.position
const colors = {
  pine: [0x254937,0x547637,0x90a84b],
  sugi: [0x0f3432,0x31624b,0x759153],
  maple: [0x445725,0x91ae36,0xe6d862],
  oak: [0x243b1e,0x598023,0xacc23d],
  cherry: [0x9c454b,0xf59b98,0xffefd4],
  hedge: [0x153f24,0x50792b,0xaab933]
}

function foliageBatch(root,mat) {
  const vertices=[], normals=[], colors=[], uvs=[]
  const time={value:0}
  function point(p,n,c) {
    vertices.push(...p.toArray())
    normals.push(...n.toArray())
    colors.push(...c.toArray())
    uvs.push(p.x+.46*p.z,p.y)
  }
  function finish() {
    const geometry = new T.BufferGeometry()
    for (const [key, values] of Object.entries({ position:vertices, normal:normals, color:colors, uv:uvs }))
      geometry.setAttribute(key,new T.Float32BufferAttribute(values,key==='uv'?2:3))
    const leaf = mat(0xffffff,'leaf').clone()
    leaf.vertexColors = true
    leaf.side=T.DoubleSide
    leaf.onBeforeCompile = shader => {
      shader.uniforms.season = time
      shader.vertexShader = 'uniform float season;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float sway = .034 * smoothstep(.0,1.,position.y);
        transformed.x += sway*(sin(7.*season+position.z+.26*position.x) + .4*cos(position.y*2.+season*13.));
        transformed.z += sway*.56*cos(position.y+position.z+5.*season);
      `)
    }
    const leaves = new T.Mesh(geometry,leaf)
    leaves.castShadow=leaves.receiveShadow=true
    leaves.userData.dynamic=true
    root.add(leaves)
  }
  return {point,finish,time}
}

export function build({root,mat,rand,shadow}) {
  const range=(a,b)=>a+rand()*(b-a)
  const {point,finish,time}=foliageBatch(root,mat)
  const up=V(0,1,0)
  const bark=mat(0x62402d,'wood')
  const trunk=mat(0x4c3527,'wood')
  function stem(a,b,r0,r1,m=bark,count=5) {
    const diff=b.clone().sub(a)
    const item=new T.Mesh(new T.CylinderGeometry(r1,r0,diff.length(),count,1,true),m)
    item.position.lerpVectors(a,b,.5)
    item.quaternion.setFromUnitVectors(up,diff.normalize())
    root.add(item)
  }
  function blade(base,offset,w,color,n,tilt) {
    const mid=base.clone().addScaledVector(offset,.52)
    const edge=radial(tilt,w)
    const tip=base.clone().add(offset)
    const right=mid.clone().add(edge)
    const left=mid.clone().sub(edge)
    const dark=color.clone().multiplyScalar(.52)
    const light=color.clone().multiplyScalar(1.24)
    point(base,n,dark); point(right,n,color); point(tip,n,light)
    point(tip,n,light); point(left,n,color); point(base,n,dark)
  }
  function clump(c,r,shape,palette,density=23) {
    const [low,mid,high]=colors[palette].map(hex=>new T.Color(hex))
    const tint=range(.76,1.15)
    function col(level) {
      return (level>0?mid.clone().lerp(high,level):mid.clone().lerp(low,-level)).multiplyScalar(tint)
    }
    const size=V(r,r*shape,r*range(.76,1.1))
    for(let i=0;i<crown.count;i++) {
      const n=V().fromBufferAttribute(crown,i)
      const p=n.clone().multiply(size).add(c)
      point(p,n,col(n.y*.67-.26))
    }
    for(let i=0;i<density;i++) {
      const a=TAU*rand()
      const h=range(-.86,1)
      const normal=radial(a,Math.sqrt(1-h*h),h)
      const start=normal.clone().multiply(size).multiplyScalar(range(.66,.97)).add(c)
      const d=normal.clone().multiply(size).multiplyScalar(range(.32,.55))
      d.y+=range(-.12,.26)*r
      const color=col(Math.min(1,Math.max(-1,h*.7+range(-.21,.41))))
      const lighting=normal.clone().lerp(up,.29).normalize()
      blade(start,d,r*range(.10,.24),color,lighting,a+1.57)
    }
  }

  // Trees with a crooked main axis, three levels of taper and staggered boughs.
  function tree(x,y,z,h,kind) {
    const pine=kind==='pine', conifer=kind==='sugi', blossom=kind==='cherry'
    const width = conifer?.14:pine?.25:blossom?.32:.285
    const rootPos=V(x,y,z)
    shadow(x,y+.012,z,Math.min(h*.44,2.1),Math.min(h*.42,1.5),.65)
    let p=rootPos.clone()
    const radius=h*(pine?.036:.027)
    for(let i=0;i<6;i++){
      const base=radial(i*1.05,radius*range(1.5,2.6),.02).add(p)
      stem(base,p.clone().add(V(0,radius*2,0)),.02,radius*.63,trunk)
    }
    const segments=conifer?8:6
    const dir=rand()*TAU
    for(let j=0;j<segments;j++) {
      const k=j/(segments-1)
      const rise=conifer?.14:pine?.30:.28
      const next=radial(dir+j*1.4,h*(conifer?.009:.045),h*(rise+k*(.98-rise))).add(rootPos)
      stem(p,next,(1-k*.85)*radius,Math.max(.013,(.83-k*.88)*radius),trunk,8)
      p=next
      const n=conifer?4:pine?2:3
      for(let i=0;i<n;i++) {
        const angle=dir+TAU*i/n+j*2.4+rand()*.37
        // Prune lower limbs along the tram right of way.
        const clearance=y<1&&k<=.4&&Math.sin(angle)*x>1 ? .56 : 1
        const length=clearance*h*width*(conifer?(1-.94*k):(.22+Math.sin((k*.87+.18)*Math.PI)*.8))*range(.75,1.21)
        const lift=conifer?-.04:pine?.065:.165
        const bend=radial(angle-.24,length*.56,h*lift*range(.44,.88)).add(p)
        stem(p,bend,radius*.53,radius*.28)
        for(let b=0;b<(pine?3:2);b++){
          const tip=radial(angle+(b-.5)*.84,length*.54,h*(lift*.52+range(-.02,.036))).add(bend)
          stem(bend,tip,radius*.3,.016)
          const radiusScale=conifer?.094:pine?.107:.125
          const r=h*radiusScale*range(.77,1.21)*(conifer?1-.74*k:1-.28*k)
          clump(tip,r,pine?.39:conifer?.66:.8,kind,blossom?48:conifer?14:26)
        }
      }
    }
    clump(p,h*(conifer?.06:.115),pine?.45:conifer?1.75:.9,kind)
  }
  tree(-9.4,.14,3.65,7.45,'maple')
  tree(9.16,.14,3.76,8.2,'cherry')
  tree(-9,3.5,-.15,9.2,'sugi')
  tree(9,3.5,-.15,7.9,'pine')
  tree(-6.75,3.5,-7.1,8.5,'oak')
  tree(6.75,3.5,-7.1,9.8,'sugi')
  tree(6.95,6.7,-2.4,8.5,'sugi')
  tree(-7.2,6.7,-1,8.6,'pine')
  tree(5.1,6.7,-5.9,11.3,'pine')
  tree(1.4,6.7,-.2,4.4,'maple')

  function tuft(base,h,flower) {
    for(let i=0;i<8;i++){
      const a=range(0,TAU)
      const size=range(.48,1.04)*h
      const delta=radial(a,h*rand()*.68,size)
      const grass=new T.Color(i%2?0x94ac34:0x41753a)
      blade(base,delta,.089*h,grass,up,a+1.57)
      if(i===0&&flower) {
        const center=delta.add(base)
        for(let j=0;j<5;j++) blade(center,radial(j*1.256,h*.155,h*.05),h*.058,new T.Color(flower),up,j*1.256+1.57)
      }
    }
  }

  const petals=[0xfefff8,0xff9955,0xffd333,0xfa7782]
  for(let i=0;i<26;i++){
    const a=TAU*(i+.44*rand())/26
    const count=3+Math.floor(rand()*7)
    const flower=petals[i%4]
    for(let j=0;j<count;j++){
      const base=radial(a+range(-.11,.11),range(16.99,17.37))
      tuft(base,range(.12,.37),j%3?flower:null)
      if(j===1) clump(base,range(.18,.38),range(.8,1.44),'hedge',13)
    }
  }

  for(const side of [-1,1]) {
    for(let i=0;i<14;i++){
      const c=V(side*range(8.45,side===1?9.23:10.1),.27,range(1,4.07))
      clump(c,range(.39,.73),range(.83,1.49),'hedge',21)
      tuft(c,range(.6,1.08),petals[i%4])
    }
    for(let i=0;i<19;i++) {
      const c=radial(side*(1.64+i*.073),range(9.22,10.65),3.64)
      clump(c,range(.36,.75),range(.68,1.6),i%4?'hedge':'oak',17)
    }
  }

  function pot(x,z,r,id) {
    const a=V(x,.14,z)
    shadow(x,.148,z,3.3*r,3.3*r,.72)
    const terracotta=mat([0xa54f2c,0xd68f56,0x698583,0xc7b595][id%4])
    const b=a.clone().add(V(0,r*1.52,0))
    stem(a,b,.67*r,r,terracotta,12)
    stem(b.clone().add(V(0,-r*.28,0)),b,r*1.075,r*1.075,terracotta,12)
    const soil=new T.Mesh(new T.CylinderGeometry(r,r*.92,r*.18,12),mat(0x442618,'stone'))
    soil.position.copy(b); soil.position.y-=r*.14
    root.add(soil)
    for(let j=0;j<6;j++) tuft(radial(j,r*.54).add(b),r*range(1.42,3.04),petals[id%4])
  }

  const pots=[-7.96,-7.54,-4.48,-4.06,-.27,.15,3.69,4.15,7.76]
  pots.forEach((x,i)=>pot(x,6.97+rand()*.18,range(.124,.182),i))
  finish()

  // A flock of swallows. Single dynamic buffer, periodic wingbeats and flight.
  const data = new T.BufferAttribute(new Float32Array(5*8*3*3),3)
  data.setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry().setAttribute('position',data)
  const birds=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x33313a,side:T.DoubleSide}))
  birds.frustumCulled=false
  birds.userData.dynamic=true
  root.add(birds)
  return function update(t,hour,night){
    const phase=TAU*t/30
    time.value=phase
    const activity=1-T.MathUtils.smoothstep(night,.42,.9)
    birds.visible=activity>.01
    if(!birds.visible)return
    let index=0
    for(let i=0;i<5;i++){
      const a=phase*2+i*.22
      const radius=8+i*1.18
      const p=radial(a,radius,18+i*.86+Math.sin(phase*4+i)*1.5)
      const flap=Math.sin(phase*(95+i*4)+i)*.58
      const bank=.32*Math.sin(a*3+i)
      const scale=activity*(.88+.14*Math.cos(i))
      function vertex(x,y,z){
        const local=V(z,y+bank*x,x).multiplyScalar(scale).applyAxisAngle(up,a).add(p)
        data.setXYZ(index++,local.x,local.y,local.z)
      }
      for(const s of [-1,1]){
        vertex(0,0,.27); vertex(.07*s,-.07,0); vertex(0,0,-.24)
        vertex(.07*s,-.07,0); vertex(0,0,-.14); vertex(.11*s,.04,-.41)
        vertex(0,0,.1); vertex(.25*s,.07+flap*.25,.14); vertex(0,0,-.13)
        vertex(0,0,-.13); vertex(.25*s,.07+flap*.25,.14); vertex(.57*s,flap*.72,-.19)
      }
    }
    data.needsUpdate=true
  }
}
