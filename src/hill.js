// The hill behind the shopping street. The north stair cuts through two terraces.
import * as T from 'three'

export function build({root,mat,label,rand,glow,shadow}) {
  const pi=Math.PI, tau=pi*2
  const dark=mat(0x34231f,'wood'), cedar=mat(0x74412b,'wood'), faded=mat(0xa08665,'wood')
  const red=mat(0xc83715,'wood'), gold=mat(0xe7ad49,'metal'), bronze=mat(0x385553,'metal')
  const slate=mat(0x364450,'roof'), tile=mat(0x55616c,'roof'), ivory=mat(0xeddeba,'stone')
  const granite=[0x827c70,0x615d54,0x737061,0x625b52,0x908574].map(c=>mat(c,'stone'))
  const lamp=mat(0xffdb9a,'light')
  function set(group,o,x,y,z,yaw=0) {
    group.add(o);o.position.set(x,y,z);o.rotation.y=yaw
    return o
  }
  const group=(...args)=>set(root,new T.Group(),...args)
  const cube=new T.BoxGeometry()
  function box(parent,m,x,y,z,w,h,d,yaw=0) {
    const o=set(parent,new T.Mesh(cube,m),x,y,z,yaw)
    o.scale.set(w,h,d)
    return o
  }
  function post(parent,m,x,y,z,w,h,base=w,n=10) {
    return set(parent,new T.Mesh(new T.CylinderGeometry(w,base,h,n),m),x,y,z)
  }
  function beam(parent,m,a,b,r,n=5) {
    const A=new T.Vector3(...a), B=new T.Vector3(...b)
    const o=set(parent,new T.Mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),n,1,true),m),...A.clone().lerp(B,.5).toArray())
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())
    return o
  }
  function lantern(x,y,z){
    const g=group(x,y,z)
    for(const [height,w,d] of [[.1,.3,.2],[.5,.125,.68],[.9,.29,.14],[1.4,.33,.1]])
      box(g,granite[2],0,height,0,w*2,d,w*2)
    box(g,lamp,0,1.16,0,.4,.39,.4)
    for(const i of [-.2,.2]) for (const k of [-.2,.2]) box(g,dark,i,1.16,k,.055,.39,.055)
    post(g,bronze,0,1.59,0,.06,.32,.5,4).rotation.y=pi/4
    post(g,gold,0,1.79,0,.05,.12,.08)
    glow(x,y+1.16,z,2.3)
  }
  const run=9.52, rise=6.56, nStep=34, start=1.65
  for (const [R,y0,y,cut] of [[11.3,.14,3.5,6.45],[8,3.5,6.7,start]]) {
    const shape=new T.Shape(), end=Math.acos(-.6/R), angle=Math.asin(1.05/R)
    shape.moveTo(-1.05,cut)
    for (let s of [-1,1]){
      const xAt=a=>s*R*Math.sin(a), zAt=a=>-R*Math.cos(a)
      for(let i=0;i<=36;i++) {
        const a=angle+(end-angle)*(s<0?i:36-i)/36
        shape.lineTo(xAt(a),-zAt(a))
      }
      for(let j=0;j<7;j++){
        const k=Math.round((end-angle)*R/(1.05+rand()*.35)), step=(end-angle)/k,h=(y-y0)/7
        for(let i=0;i<k;i++){
          const a=angle+(i+.5)*step
          const brick=box(root,granite[Math.floor(rand()*5)],xAt(a),y0+(j+.5)*h,zAt(a),R*step-.018,h-.014,.19+rand()*.2,-s*a)
          brick.rotation.z=(rand()-.5)*.045
        }
      }
      box(root,granite[1],s*1.04,(y+y0)/2,-(cut+R)/2,.1,y-y0,R-cut)
    }
    shape.lineTo(1.05,cut)
    const geo=new T.ExtrudeGeometry(shape,{depth:y-y0,bevelEnabled:false})
    geo.rotateX(-pi/2)
    set(root,new T.Mesh(geo,granite[1]),0,y0,0)
    const h=(y-y0)/7
    for(let j=0;j<7;j++) {
      const cols=Math.round(1.5*R)+j%3, pitch=2*R/cols
      let edge=-R
      for(let i=0;i<cols;i++) {
        const boundary=i===cols-1?R:(i+1+.19*Math.sin(i*13+j*17))*pitch-R
        const stone=granite[Math.floor(2.5+2.45*Math.sin(i*5.4+j*12.5+j*i))]
        box(root,stone,(edge+boundary)/2,y0+(j+.5)*h,.61,boundary-edge-.025,h-.018,.14+.07*Math.cos(j*i))
        edge=boundary
      }
    }
  }
  for(let i=0;i<nStep;i++) {
    const z=-start-(i+.5)*run/nStep, top=6.7-i*rise/nStep
    box(root,granite[2+i%3],0,(top+.14)/2,z,2.05,top-.14,run/nStep+.004)
    if(i%7===1) for(const s of [-1,1]) {
      post(root,red,s*.92,top+.42,z,.055,.9)
      post(root,gold,s*.92,top+.9,z,.068,.08)
    }
  }
  for(const s of [-1,1]){
    beam(root,red,[s*.92,7.56,-start],[s*.92,1,-start-run],.055)
    lantern(s*1.57,3.5,-10.6)
    lantern(s*1.44,6.7,-6.94)
  }

  // Swept temple eaves. Each hip joins curved ceramic seams and a turned-up fascia.
  function roof(g,y,w,d,h,ridge,clay=slate,bend=.25) {
    const sides=[[-w,d,w,d,-ridge,ridge],[w,d,w,-d,ridge,ridge],[w,-d,-w,-d,ridge,-ridge],[-w,-d,-w,d,-ridge,-ridge]]
    for(const [x,z,X,Z,r,R] of sides) {
      const N=Math.ceil(Math.hypot(x-X,z-Z)/.28), verts=[],uv=[],indices=[]
      const point=(u,t)=>[
        (x+(X-x)*u)*(1-t)+t*(r+(R-r)*u),
        y+h*t*(.57+.43*t)+bend*(2*u-1)**4*(1-t),
        (z+(Z-z)*u)*(1-t)]
      for(let i=0;i<=N;i++) {
        for (let j=0;j<=4;j++){
          const p=point(i/N,j/4)
          verts.push(...p);uv.push(i/N,j/4)
          const k=i*5+j
          if(j&&i) indices.push(k-6,k-1,k,k-6,k,k-5)
          if(j && (i%2===1||i===0)) beam(g,i===0?tile:clay,point(i/N,(j-1)/4),p,i===0?.1:.036)
        }
        if(i===0)continue
        const a=point((i-1)/N,0),b=point(i/N,0)
        beam(g,tile,a,b,.083,7)
        a[1]-=.115;b[1]-=.115
        beam(g,dark,a,b,.086)
        if(i%2===0) {
          const c=point(i/N,.31);c[1]-=.21
          beam(g,red===clay?red:cedar,b,c,.078,4)
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(indices);geo.computeVertexNormals()
      g.add(new T.Mesh(geo,clay))
    }
    if(ridge) {
      beam(g,tile,[-ridge-.13,y+h+.07,0],[ridge+.13,y+h+.07,0],.14,8)
      for (const x of [-ridge,ridge]) post(g,tile,x,y+h+.14,0,.12,.35,.16)
    }
  }
  function panels(g,w,h,d,wood,wall) {
    box(g,wall,0,h*.5,0,w,h,d)
    for(let i=0;i<4;i++) {
      const side=set(g,new T.Group(),0,0,0,i*pi/2)
      const L=i%2?d:w,z=(i%2?w:d)*.5
      const cols=Math.max(2,Math.round(L/1.35))
      for(let j=0;j<=cols;j++){
        const x=L*(j/cols-.5)
        box(side,wood,x,h*.5,z,.13,h,.13)
        if(j===cols) break
        const W=L/cols,c=x+W*.5
        box(side,mat([0xfdd797,0xffe2a1,0xe2ae68,0x677783][Math.floor(rand()*4)],'light'),c,h*.53,z+.023,W*.8,h*.56,.04)
        for(let k=-2;k<=2;k++) box(side,dark,c+k*W*.2,h*.53,z+.06,.038,h*.59,.045)
      }
      for(const k of [.23,.56,.82,.94]) box(side,wood,0,k*h,z+.065,L+.14,k===.56?.045:.105,.11)
    }
  }
  // Three storeys above the stone shrine precinct.
  const pagoda=group(3.78,6.7,-3.04,-.16)
  for(let i=0;i<3;i++) {
    const L=3.07-.41*i,H=i===0?3.05:2.32
    const deck=set(pagoda,new T.Group(),0,i===0?0:3.05+(i-1)*2.32,0)
    panels(deck,L,H,L,red,ivory)
    for(const [y,q,m] of [[.08,.52,dark],[.25,.44,red],[H-.4,.27,red],[H-.22,.34,dark]])
      box(deck,m,0,y,0,L+q,.18,L+q)
    for(let j=0;j<4;j++){
      const side=set(deck,new T.Group(),0,0,0,j*pi/2)
      box(side,red,0,.86,L*.5+.19,L+.55,.075,.11)
      for(let k=-3;k<=3;k++) {
        box(side,red,k*(L+.4)/6,.58,L*.5+.19,.06,.67,.06)
        box(side,red,k*(L+.2)/6,H-.21,L*.5+.19,.12,.26,.62)
      }
      post(side,gold,L*.5+.18,.94,L*.5+.19,.073,.17)
    }
    roof(deck,H+.01,L*.5+.91,L*.5+.91,1.63,0,bronze,.47)
  }
  post(pagoda,gold,0,10.48,0,.025,2.82,.13)
  for(let i=0;i<9;i++) post(pagoda,gold,0,9.56+i*.18,0,.27-.017*i,.067)
  post(pagoda,gold,0,11.65,0,.1,.22,.16)
  glow(3.78,8.4,-1.42,4)
  function torii(x,y,z,S) {
    const g=group(x,y,z);g.scale.setScalar(S)
    for(let s of [-1,1]) {
      post(g,red,s*1.29,1.85,0,.142,3.7,.187).rotation.z=s*.044
      post(g,dark,s*1.364,.29,0,.205,.57,.224)
      post(g,gold,s*1.354,.57,0,.206,.05)
      box(g,red,s*2.02,3.74,0,1.12,.36,.42).rotation.z=s*.16
      box(g,dark,s*2.02,3.97,0,1.2,.15,.5).rotation.z=s*.16
    }
    box(g,red,0,3.63,0,3.17,.39,.409)
    box(g,dark,0,3.88,0,3.08,.15,.512)
    box(g,red,0,2.94,0,3.79,.2,.21)
    box(g,gold,0,3.27,0,.47,.86,.24)
    if(z<0)g.rotation.y=pi
    set(g,label('日枝宮',.412,.8,'#222624','#f7d793',true),0,3.27,.125)
  }
  torii(4.07,6.7,.35,1.12)
  torii(0,.14,-11.25,.84)
  for (const s of [-1,1]){
    const banner=group(s*1.46,3.5,-8.4,pi+s*.22)
    post(banner,faded,0,1.74,0,.035,3.48)
    box(banner,faded,s*.29,3.28,0,.72,.05,.045)
    set(banner,label(s===1?'奉　納':'日枝宮',.53,2.21,'#af2919','#ffead4',true),s*.33,2.16,0)
  }
  lantern(6.05,6.7,.13)
  lantern(2.03,6.7,.13)

  const bath=group(-3.92,6.7,-2.49,.014)
  panels(bath,5.12,3.89,3.8,cedar,ivory)
  roof(bath,3.99,2.96,2.3,1.98,1.71)
  const porch=set(bath,new T.Group(),0,0,1.97)
  roof(porch,2.63,1.95,.92,.89,1.01)
  for(const s of [-1,1]) {
    box(porch,cedar,s*1.38,1.35,.66,.14,2.7,.14)
    post(porch,lamp,s*1.62,1.94,.69,.21,.57)
  }
  for(let i=0;i<4;i++) set(porch,label(['ゆ','日','乃','湯'][i],.627,.87,i===0?'#932f21':'#1a3549','#fff6da'),-.96+i*.64,1.94,.69)
  set(porch,label('日乃湯',2.3,.67,'#ffefc6','#9d251e'),0,3.64,.47)
  glow(-3.91,8.54,.17,3.7)

  // Tapered concrete flue with riveted bands, ladder and painted name.
  const stack=group(-5.42,6.7,-5.44)
  post(stack,granite[2],0,-1.54,0,.99,3.32,1.03,16)
  const shell=mat(0xc0a489,'stone'), rust=mat(0x8f3d2a,'metal')
  post(stack,shell,0,6.6,0,.57,13.2,.86,24)
  for(let i=0;i<12;i++) {
    const radius=.86-(i+1)*.024
    post(stack,i>8?rust:bronze,0,(i+1)*1.09,0,radius+.036,i>8?.38:.065,radius+.036,24)
  }
  post(stack,dark,0,13.21,0,.5,.025,.5,24)
  for(const x of [-.2,.2]) beam(stack,bronze,[x,0,-.96],[x,13.43,-.67],.032)
  for(let i=0;i<36;i++) beam(stack,bronze,[-.2,.37*i,-.96+.008*i],[.2,.37*i,-.96+.008*i],.022)
  set(stack,label('日乃湯',.74,3.05,'#bba187','#42291f',true),0,9.55,.716).rotation.x=.022

  for (const s of [-1,1]) {
    const g=group(9.12*s,3.5,-3.16,s*1.86)
    const small=group(3.74*s,3.5,-8.78,s*2.73)
    for(const [house,width,depth,floors] of [[g,3.53,2.09,s===1?1:2],[small,3.01,2.09,s===1?2:1]]) {
      for(let i=0;i<floors;i++){
        const level=set(house,new T.Group(),0,i*2.7,0)
        panels(level,width,2.7,depth,i?cedar:dark,i?ivory:faded)
        box(level,tile,0,2.31,depth*.5+.24,width+.45,.13,.72).rotation.x=.22
      }
      roof(house,2.7*floors,width*.5+.32,depth*.5+.31,1.29,width*.37,s===1?slate:bronze,.08)
      shadow(house.position.x,3.51,house.position.z,4,4)
    }
  }

  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const c=canvas.getContext('2d'), grad=c.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'#ffffff');grad.addColorStop(.55,'#ffffff77');grad.addColorStop(1,'#ffffff00')
  c.fillStyle=grad;c.fillRect(0,0,96,96)
  const map=new T.CanvasTexture(canvas)
  const steam=Array.from({length:16},(_,i)=>{
    const p=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true}))
    p.userData.dynamic=true;stack.add(p)
    return p
  })
  return (t,hour,night)=>{
    steam.forEach((p,i)=>{
      const u=(t/6+i/steam.length)%1
      p.position.set(3*u*u+u*Math.sin(17*u+i)*.48,13.12+u*6,.3*Math.cos(8*u+i))
      p.scale.setScalar(1.08+2.9*u)
      p.material.opacity=(1-u)*Math.min(1,u*14)*(.32-.15*night)
      p.material.color.setRGB(.94-.59*night,.85-.47*night,.75-.3*night)
    })
  }
}
