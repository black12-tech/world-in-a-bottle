import * as T from 'three'

const PI=Math.PI, TAU=2*PI
const ground=.14, ink=0x302422, ivory=0xfff0ce, skin=0xe6a16f, navy=0x203450
const scarlet=0xc32616, chrome=0xaab5ae, rubber=0x232125, denim=0x354556
const sides=[-1,1]
const up=new T.Vector3(0,1,0)

export function build({root,mat,label,shadow,glow}) {
  const animated=new T.Group(), batches=new Map(), updates=[]
  const cube=new T.BoxGeometry(), ball=new T.SphereGeometry(.5,9,6)
  const tube=new T.CylinderGeometry(.5,.5,1,10), taper=new T.CylinderGeometry(.43,.5,1,10)
  const hoop=new T.TorusGeometry(.296,.022,6,30)
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  // Keep a lightweight local skeleton. Only the instanced parts reach the renderer.
  function part(parent,geo,color,x,y,z,w,h,d,kind='paint'){
    let p
    if(kind==='figure'){
      p=group(parent,x,y,z)
      if(!batches.has(geo)) batches.set(geo,[])
      batches.get(geo).push([p,new T.Color(color)])
    }else{
      p=new T.Mesh(geo,mat(color,kind))
      parent.add(p)
      p.position.set(x,y,z)
    }
    p.scale.set(w,h,d)
    return p
  }
  function block(...args){return part(args[0],cube,...args.slice(1))}
  function cyl(p,c,x,y,z,d,h,k){return part(p,tube,c,x,y,z,d,h,d,k)}
  function sign(p,str,x,y,z,w,h,bg,fg,vertical=false){
    const l=label(str,w,h,bg,fg,vertical)
    l.position.set(x,y,z)
    p.add(l)
  }
  const post=group(root,5.9,ground,9.4)
  post.rotation.y=-.42
  shadow(5.9,.153,9.4,.96,.92)
  cyl(post,0x5b5550,0,.05,0,.47,.1,'stone')
  cyl(post,0x40352f,0,.36,0,.18,.58,'metal')
  for(const [y,d,h] of [[.59,.4,.09],[.965,.36,.73],[1.33,.435,.052],[1.365,.41,.043],[1.415,.1,.055]]){
    cyl(post,scarlet,0,y,0,d,h,'metal')
  }
  part(post,ball,scarlet,0,1.39,0,.38,.065,.38)
  block(post,ink,0,1.23,.169,.204,.045,.032)
  block(post,scarlet,0,1.27,.176,.232,.029,.072,'metal')
  sign(post,'〒',0,1.1,.183,.127,.13,'#c32616','#fff5dd')
  sign(post,'POST',0,.985,.183,.157,.053,'#c32616','#fff5dd')
  block(post,ivory,0,.81,.178,.143,.132,.017)
  for(let i=0;i<5;i++)block(post,ink,0,.767+i*.02,.188,.113,.004,.003)

  const soda=group(root,-8.71,ground,5.62)
  soda.rotation.y=-.26
  shadow(-8.71,.152,5.62,1.84,1.32)
  block(soda,scarlet,0,.96,0,1.20,1.72,.74,'metal')
  for(const s of sides)block(soda,ink,s*.44,.05,0,.13,.1,.58,'metal')
  block(soda,ivory,0,1.27,.376,1.15,.976,.05)
  block(soda,0xfceac7,0,1.37,.406,1.05,.639,.025,'light')
  for(const h of [1.14,1.46]){
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.126
      cyl(soda,[0xb23423,0xee982d,0x147c88,0xe2b544][i%4],x,h,.464,.081,.15,'metal')
      cyl(soda,ivory,x,h+.023,.464,.082,.04)
      cyl(soda,chrome,x,h+.079,.464,.079,.011)
      block(soda,0xffd886,x,h-.122,.488,.071,.024,.023,'light')
    }
    block(soda,navy,0,h-.122,.45,1.032,.082,.059)
  }
  block(soda,ink,0,.313,.383,.78,.2,.04)
  block(soda,chrome,0,.388,.411,.78,.041,.021,'metal')
  sign(soda,'ラムネ',-.104,.666,.385,.68,.17,'#b21a09','#fffadd')
  block(soda,chrome,.422,.68,.416,.193,.31,.081,'metal')
  block(soda,rubber,.422,.763,.467,.089,.016,.024)
  glow(-8.95,1.51,6.27,1.73,0xffdb9a,.36)
  const booth=group(root,8.73,ground,5.58)
  booth.rotation.y=.26
  shadow(8.73,.154,5.58,1.64,1.61)
  const frame=0x65766e
  block(booth,frame,0,.044,0,1.04,.088,1.033,'metal')
  block(booth,0xc2d5c8,0,2.216,0,1.15,.139,1.136,'metal')
  block(booth,0xfff7cf,0,2.13,0,.8,.034,.8,'light')
  sign(booth,'公衆電話',0,2.218,.572,.635,.121,'#22614f','#fffcdd')
  for(const h of [.27,1,1.98]){
    block(booth,frame,0,h,-.48,1,.05,.04,'metal')
    for(const s of sides)block(booth,frame,s*.48,h,0,.04,.05,1,'metal')
  }
  const pane=new T.MeshStandardMaterial({color:0x9ab9bb,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide})
  for(const s of sides){
    for(const q of sides)block(booth,frame,s*.48,1.06,q*.48,.052,2.16,.052,'metal')
    const glass=new T.Mesh(cube,pane)
    glass.scale.set(.011,2,.94)
    glass.position.set(s*.48,1.09,0)
    booth.add(glass)
  }
  block(booth,frame,0,1.07,-.44,.081,2.1,.076)
  block(booth,0x756045,0,.969,-.29,.912,.07,.36,'wood')
  block(booth,0x4c923f,0,1.244,-.288,.368,.484,.287)
  block(booth,ink,0,1.4,-.14,.247,.068,.023)
  for(let i=0;i<12;i++)block(booth,ivory,(i%3-1)*.063,1.303-Math.floor(i/3)*.052,-.136,.044,.035,.026)
  block(booth,0x253428,-.222,1.26,-.221,.065,.263,.068)
  for(const s of sides)part(booth,ball,0x253428,-.221,1.26+s*.14,-.191,.109,.116,.119)
  glow(8.73,2.149,5.59,1.58,0xffd98a,.47)

  const piece=(p,g,c,x,y,z,w,h,d)=>part(p,g,c,x,y,z,w,h,d,'figure')
  const oval=(p,c,...a)=>piece(p,ball,c,...a)
  const box=(p,c,...a)=>piece(p,cube,c,...a)
  function span(mesh,a,b){
    const start=new T.Vector3(...a), end=new T.Vector3(...b)
    mesh.position.lerpVectors(start,end,.5)
    const delta=end.sub(start)
    mesh.scale.y=delta.length()+.009
    mesh.quaternion.setFromUnitVectors(up,delta.normalize())
  }
  function rod(p,c,a,b,d,geo=tube){
    const m=piece(p,geo,c,0,0,0,d,1,d)
    span(m,a,b)
    return m
  }
  function bicycle(p,c){
    const wheels=[]
    for(const side of sides){
      const wheel=group(p,0,.323,side*.494)
      wheels.push(wheel)
      piece(wheel,hoop,rubber,0,0,0,1,1,1).rotation.y=PI/2
      piece(wheel,hoop,chrome,0,0,0,.927,.927,.53).rotation.y=PI/2
      rod(wheel,chrome,[-.07,0,0],[.07,0,0],.058)
      for(let i=0;i<9;i++){
        const y=.277*Math.sin(i*PI/9),z=.277*Math.cos(i*PI/9)
        rod(wheel,chrome,[0,y,z],[0,-y,-z],.0067)
      }
      const x=.046*side
      rod(p,c,[x,.32,-.494],[x,.313,0],.025)
      rod(p,c,[x,.32,-.494],[0,.78,-.126],.025)
      rod(p,c,[x,.32,.494],[0,.818,.399],.029)
      rod(p,chrome,[0,1.012,.38],[.217*side,1.014,.277],.025)
      rod(p,ink,[.217*side,1.014,.277],[.217*side,1.014,.169],.031)
      for(let j=0;j<7;j++)rod(p,denim,[side*.132,.786,.48+j*.034],[side*.154,.992,.48+j*.034],.009)
    }
    for(const y of [.786,.986])for(const z of [.476,.697])rod(p,denim,[-.156,y,z],[.156,y,z],.017)
    box(p,0xcaac78,0,.898,.592,.215,.199,.178)
    rod(p,chrome,[0,.765,.41],[0,1.012,.38],.036)
    rod(p,c,[0,.313,0],[0,.768,.41],.043)
    rod(p,c,[0,.313,0],[0,.826,-.143],.039)
    rod(p,c,[0,.698,-.114],[0,.755,.41],.024)
    oval(p,ink,0,.847,-.132,.179,.075,.227)
    oval(p,ivory,0,.692,.511,.11,.11,.126)
    oval(p,scarlet,0,.672,-.511,.056,.062,.073)
    rod(p,chrome,[0,.33,-.494],[0,.672,-.511],.017)
    rod(p,chrome,[0,.672,-.511],[0,.672,-.15],.021)
    rod(p,chrome,[0,.692,.511],[0,.68,.43],.023)
    return wheels
  }
  const parked=group(animated,-6.53,ground,8.23)
  parked.rotation.y=1.15
  parked.rotation.z=.108
  bicycle(parked,0x452e27)
  shadow(-6.53,.158,8.23,2,.8)

  const R=.748, straight=8.7, loop=2*straight+TAU*R
  function street(distance){
    const back=distance>=loop*.5
    const s=distance%(loop*.5),theta=Math.max(0,s-straight)/R,sign=back?-1:1
    return [
      sign*(Math.min(s,straight)-straight*.5+R*Math.sin(theta)),
      8.944-sign*R*Math.cos(theta),
      PI*.5-theta-(back?PI:0)
    ]
  }
  function person({x=0,z=0,yaw=0,height=1,shirt,pants=navy,hair=ink,hat,bag,school,dress,cyclist,offset,chat}){
    const figure=group(animated,x,ground,z)
    figure.scale.setScalar(height)
    const base=shadow(x,.156,z,.91*height,(cyclist?2.45:.84)*height,.74)
    const wheels=cyclist?bicycle(figure,0x27655a):[]
    const hips=group(figure), body=group(hips), head=group(body,0,.661,0)
    body.rotation.x=cyclist?.28:.035
    if(school)head.scale.setScalar(1.11)
    oval(hips,pants,0,.005,0,.328,.214,.224)
    piece(body,taper,shirt,0,.266,0,.363,.49,.266).rotation.z=PI
    oval(body,shirt,0,.456,0,.421,.162,.262)
    piece(body,tube,shirt,0,.041,0,.342,.056,.261)
    piece(body,tube,skin,0,.549,0,.124,.138,.124)
    piece(body,tube,ivory,0,.518,0,.202,.043,.182)
    oval(head,skin,0,.022,.007,.246,.278,.247)
    oval(head,hair,0,.095,-.021,.274,.207,.273)
    oval(head,hair,0,.018,-.072,.253,.207,.154)
    oval(head,hair,-.063,.091,.089,.157,.076,.081).rotation.z=.41
    if(dress){
      oval(head,hair,0,-.027,-.122,.167,.179,.156)
      piece(hips,taper,pants,0,-.102,0,.468,.421,.354)
    }
    if(hat){
      oval(head,hat,0,.157,0,.278,.149,.288)
      oval(head,hat,0,.123,school?.108:0,school?.254:.407,.025,school?.209:.429)
      if(!school)piece(head,tube,navy,0,.15,0,.288,.035,.302)
    }
    if(school){
      box(body,bag,0,.276,-.182,.316,.386,.154)
      box(body,bag,0,.286,-.261,.318,.342,.036)
      box(body,0xe6bb73,0,.131,-.282,.085,.042,.012)
      box(body,scarlet,0,.423,.135,.042,.155,.019)
    }
    for(const side of sides){
      oval(head,ink,side*.05,.023,.121,.022,.027,.019)
      oval(head,skin,side*.119,.014,-.001,.038,.069,.041)
      if(school)box(body,bag,side*.114,.332,.102,.037,.37,.026)
    }
    const limbs=sides.map(s=>{
      const arm=group(body,s*.195,.438,0)
      oval(arm,shirt,0,-.072,0,.122,.243,.136)
      piece(arm,taper,skin,0,-.185,0,.085,.189,.084)
      const elbow=group(arm,0,-.264,0)
      oval(elbow,skin,0,-.099,0,.083,.277,.091)
      oval(elbow,skin,0,-.245,0,.092,.124,.099)
      const thigh=piece(figure,taper,pants,0,0,0,.149,.4,.15)
      const calf=piece(figure,taper,school||dress?ivory:pants,0,0,0,.116,.4,.127)
      const shoe=oval(figure,school?ivory:ink,0,0,0,.131,.106,.242)
      const shopping=bag&&!school&&s===1?group(elbow,0,-.245,0):null
      if(shopping){
        box(shopping,bag,0,-.188,0,.139,.248,.283)
        rod(shopping,ink,[0,0,0],[0,-.104,.089],.014)
        rod(shopping,ink,[0,0,0],[0,-.104,-.089],.014)
      }
      const pedal=cyclist?rod(figure,chrome,[0,0,0],[0,1,0],.023):null
      return {arm,elbow,thigh,calf,shoe,shopping,pedal}
    })
    const moving=offset!=null, steps=Math.round(loop/(height*1.156)), phase=x+offset||z
    updates.push((t,hour,night)=>{
      const dt=t/30, idle=Math.sin(TAU*dt*8+phase)
      const progress=T.MathUtils.clamp(t/17.2,0,1)
      // Short acceleration and braking ramps lead to a stationary evening pose.
      const ramp=.077
      const travel=(progress<ramp?progress**2/(2*ramp):
        progress>1-ramp?1-ramp-(1-progress)**2/(2*ramp):progress-ramp*.5)/(1-ramp)
      const stride=Math.min(progress/ramp,1,(1-progress)/ramp)
      const walking=moving?stride:0
      const cycle=TAU*(cyclist?dt*18:travel*steps)+phase
      if(moving){
        const [px,pz,angle]=street((travel*loop+offset)%loop)
        figure.position.set(px,ground,pz)
        figure.rotation.y=angle+(1-stride)*PI*.5
      }else if(cyclist){
        const theta=TAU*(dt-.29)
        figure.position.set(12.02*Math.sin(theta),ground,12.02*Math.cos(theta))
        figure.rotation.y=theta+PI*.5
        for(const wheel of wheels)wheel.rotation.x=TAU*38*dt
      }else figure.rotation.y=yaw+.04*idle
      base.position.set(figure.position.x,.156,figure.position.z)
      base.rotation.order='YXZ'
      base.rotation.y=figure.rotation.y
      hips.position.set(0,cyclist?.915:.842-.043*walking-.021*Math.cos(2*cycle)*walking+.004*idle,cyclist?-.132:0)
      body.rotation.y=.068*idle*(1-night*.57)+walking*.096*Math.sin(cycle)
      head.rotation.y=.28*Math.sin(TAU*dt*4+phase)
      head.rotation.x=.099*idle
      limbs.forEach(({arm,elbow,thigh,calf,shoe,shopping,pedal},i)=>{
        const side=sides[i], footPhase=(cycle+i*PI)/TAU
        const u=footPhase-Math.floor(footPhase)
        const length=loop/(4*steps*height)
        const swing=u<.5?1-u*4:-Math.cos(TAU*(u-.5))
        const footZ=cyclist?.157*Math.sin(TAU*u):length*swing*walking
        const footY=cyclist?.386+.157*Math.cos(TAU*u):.055+.097*walking*Math.max(0,-Math.sin(u*TAU))
        const sx=side*(cyclist?.138:.087)
        shoe.position.set(sx,footY,footZ+.049)
        if(pedal)span(pedal,[sx,.313,0],[sx,footY-.065,footZ])
        // Solve leg lengths in the sagittal plane so the planted shoe stays on the pavement.
        const dy=hips.position.y-footY-.039, dz=footZ-hips.position.z
        const dist=Math.hypot(dy,dz)
        const bend=Math.sqrt(Math.max(.0008,.377**2-dist*dist*.25))/dist
        const knee=[sx,hips.position.y-.5*dy+bend*dz,hips.position.z+.5*dz+bend*dy]
        span(thigh,[side*.085,hips.position.y,hips.position.z],knee)
        span(calf,knee,[sx,footY+.039,footZ])
        arm.rotation.z=side*(shopping?.18:.087)
        arm.rotation.x=cyclist?-.394:.54*walking*swing
        elbow.rotation.x=cyclist?-1.139:chat&&i===1?-.91-.27*idle:-.19-.052*idle
        if(shopping)shopping.quaternion.copy(body.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion).invert()
      })
    })
  }
  person({x:-5.85,z:7.5,yaw:3.05,shirt:0x8ab4c7,pants:denim,height:1.055,bag:0xc59b6a})
  person({x:6.35,z:7.62,yaw:2.86,shirt:ivory,bag:0x964d24,hat:0xe3c380})
  person({x:2.65,z:7.47,yaw:-1.19,shirt:0x7b9db0,pants:0x865b52,dress:true,height:.959})
  person({x:1.92,z:7.52,yaw:1.25,shirt:0xce5437,pants:0x60463b,dress:true,chat:true})
  person({offset:1.06,school:true,shirt:ivory,bag:scarlet,hat:0xffb92a,dress:true,height:.806})
  person({offset:1.94,school:true,shirt:ivory,bag:0x332825,hat:0xf5ac0f,height:.78})
  person({offset:4.32,shirt:0x97b686,pants:0x823427,dress:true,bag:0xdb984c,height:.974})
  person({offset:6.24,shirt:ivory,pants:denim,hat:0xbb8a48,height:1.07})
  person({offset:8.25,shirt:0xeb9832,pants:navy,hair:0x654033,height:1.03})
  person({cyclist:true,shirt:0xf3dcc3,pants:0x295b77})
  for(const [geometry,entries] of batches){
    const mesh=new T.InstancedMesh(geometry,mat(0xffffff),entries.length)
    mesh.userData.dynamic=true
    mesh.castShadow=mesh.receiveShadow=true
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    entries.forEach(([,color],i)=>mesh.setColorAt(i,color))
    root.add(mesh)
    entries.mesh=mesh
  }
  return (t,hour,night)=>{
    for(const update of updates)update(t,hour,night)
    animated.updateMatrixWorld()
    for(const entries of batches.values()){
      entries.forEach(([p],i)=>entries.mesh.setMatrixAt(i,p.matrixWorld))
      entries.mesh.instanceMatrix.needsUpdate=true
    }
  }
}
