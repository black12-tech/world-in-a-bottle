import * as T from 'three'

// Eaves at different heights break up the roof line. Local Z points out to the road.
export function build({root,mat,label,rand,glow,shadow}) {
  const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(1,1,1,10)
  const ball=new T.SphereGeometry(1,10,8), drum=new T.CylinderGeometry(1,1,1,14,1,false,0,Math.PI)
  drum.rotateY(-Math.PI/2)
  const awnings=[], PI=Math.PI
  const iron=0x464039, wood=0x693f26, cedar=0x9f6338, dark=0x42291d, cream=0xfee7b7, milk=0xfff3d1, red=0xc73720
  const jars=[0xb9311c,0xe3a734,0xe8733a,0x5b96a4,0x87aa4a,0xeee1bd]
  const pick=a=>a[Math.floor(rand()*a.length)]
  let house, ox, oz
  function prop(geo,x,y,z,w,h,d,c,k,parent=house){
    const o=new T.Mesh(geo,mat(c,k))
    o.scale.set(w,h,d); o.position.set(x,y,z); parent.add(o)
    return o
  }
  function box(x,y,z,w,h,d,c,k='wood',p){return prop(cube,x,y,z,w,h,d,c,k,p)}
  function pole(x,y,z,r,h,c,k='metal'){return prop(tube,x,y,z,r,h,r,c,k)}
  function sign(text,x,y,z,w,h,bg,fg,v=false,angle=0,parent=house){
    const o=label(text,w,h,bg,fg,v)
    parent.add(o);o.position.set(x,y,z);o.rotation.y=angle
    return o
  }
  function halo(x,y,z,size,strength=.55){
    glow(ox+x,y+.14,oz+z,size,0xff9c39,strength)
  }
  function windowFrame(x,y,z,w,h,n,sash=dark,lit=0x9f744d){
    box(x,y,z,w,h,.08,sash)
    const pw=(w-.08)/n, face=z < -2 ? -1:1
    for(let i=0;i<n;i++){
      const dx=x+pw*(i-(n-1)/2)
      box(dx,y,z+face*.046,pw-.05,h-.12,.026,lit,'light')
      box(dx,y+h*.28,z+face*.071,pw,.033,.035,sash)
      if(i>0){
        box(dx-pw*.5,y,z+face*.068,.047,h-.076,.04,sash)
        if(h>1.3)box(dx-pw*.5,y-.13,z+face*.092,.026,.122,.013,0xa7814c,'metal')
      }
      if(sash===dark){
        box(dx,y-h*.2,z+face*.07,pw,.024,.035,sash)
        box(dx,y,z+face*.066,.02,h,.032,sash)
      }
    }
    box(x,y-h*.5,z+face*.036,w+.09,.085,.18,sash)
    box(x,y+h*.5,z+face*.036,w+.09,.089,.16,sash)
    box(x,y-h*.5+.046,z+face*.112,w+.12,.021,.038,0x96633b)
  }
  function balcony(y,w) {
    box(0,y,.245,w,.1,.56,dark)
    box(0,y+.73,.51,w,.052,.057,iron,'metal')
    box(0,y+.12,.51,w,.035,.035,iron,'metal')
    for(let i=0;i<=20;i++) box(w*(i/20-.5),y+.38,.51,.028,.68,.03,iron,'metal')
    for(const s of [-1,1])box(w*s*.5,y+.73,.25,.05,.05,.5,iron,'metal')
  }
  function cloth(x,y,z,w,h,c,text,tee=false){
    const group=new T.Group()
    house.add(group)
    group.position.set(x,y,z);group.userData.dynamic=true
    awnings.push([group,rand()*2+x*2])
    box(0,-h*.5,0,w,h,.025,c,'fabric',group)
    if(text) sign(text,0,-h*.52,.016,w*.94,h*.58,'#'+c.toString(16).padStart(6,'0'),'#ffebbf',false,0,group)
    if(tee)for(const s of [-1,1])box(s*w*.56,-h*.16,0,w*.25,h*.25,.035,c,'fabric',group).rotation.z=-s*.35
  }
  function striped(w,y,d,colors,n){
    const a=.39
    for(let i=0;i<n;i++){
      const c=colors[i%colors.length],x=w*((i+.5)/n-.5)
      box(x,y,d*.47,w/n+.002,.046,d,c,'fabric').rotation.x=a
      box(x,y-d*.2-.074,d*.93,w/n,.17,.032,c,'fabric')
      prop(drum,x,y-d*.2-.155,d*.93,w/n*.5,.035,.098,c,'fabric').rotation.x=PI/2
    }
    for(const s of [-1,1])box(s*w*.48,y-.32,d*.45,.03,.042,d,iron,'metal').rotation.x=-.28
  }
  function lantern(x,y,z,col,text){
    pole(x,y+.5,z,.012,.48,iron)
    prop(ball,x,y,z,.23,.342,.23,col,'light')
    for(let j=-4;j<=4;j++){
      const r=.235*Math.sqrt(1-(j*.21)**2)
      pole(x,y+j*.071,z,r,.012,0xa12c16)
    }
    for(const s of [-1,1])pole(x,y+s*.309,z,.123,.075,iron)
    if(text)sign(text,x,y,z+.232,.19,.42,'#db3920','#fff4c8',true)
    halo(x,y,z+.12,1.7)
  }
  function blade(x,y,text,bg,ink,wide,tall){
    for(const s of [-1,1]){
      box(x,y+s*tall*.37,.34,.1,.065,.76,iron,'metal')
      sign(text,x+s*.095,y,.63,wide,tall,bg,ink,true,s*PI*.5)
    }
    box(x,y,.63,.18,tall+.09,wide+.075,iron,'metal')
    box(x,y,wide*.5+.675,.143,tall,.02,0xdd5336,'light')
    halo(x,y,.79,1.5)
  }
  // A shallow S-section over a rolled edge, overlapping the course below.
  const tile=new T.BufferGeometry(), positions=[], uv=[], indices=[]
  for(let j=0;j<2;j++)
    for(const [u,h] of [[0,.17],[.07,.26],[.16,.235],[.23,.105],[.57,0],[.85,.028],[1,.14]]){
      positions.push(u-.5,h+j*.075,j-.5)
      uv.push(u,j)
    }
  for(let i=0;i<6;i++)indices.push(i,i+7,i+1,i+7,i+8,i+1)
  tile.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  tile.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  tile.setIndex(indices);tile.computeVertexNormals()
  function roof(x,y,z,w,d,rise,facing=false,sides=2){
    const group=new T.Group()
    house.add(group);group.position.set(x,y,z)
    if(facing)group.rotation.y=PI/2
    const a=Math.atan2(rise,d),len=Math.hypot(d,rise)
    const n=Math.round(w/.235),m=Math.ceil(len/.31)
    for(const dir of sides===1?[1]:[-1,1]){
      const slope=new T.Group()
      group.add(slope)
      slope.rotation.y=dir<0?PI:0
      slope.rotateX(a)
      box(0,-.085,len*.5,w,.145,len,dark,'wood',slope)
      box(0,-.082,len,w+.035,.19,.11,wood,'wood',slope)
      for(let i=0;i<n;i++){
        const tx=((i+.5)/n-.5)*w
        for(let j=0;j<m;j++){
          prop(tile,tx,.006+rand()*.009,(j+.51)*len/m,w/n+.003,w/n,len/m+.047,pick([0x47535a,0x526070,0x404a51,0x39474e]),'roof',slope)
        }
        prop(tube,tx-w/n*.435,.073,len+.019,.034,.08,.034,0x59676e,'roof',slope).rotation.x=PI/2
        if(i%2===1)box(tx,-.175,len-.16,.068,.09,.38,cedar,'wood',slope)
      }
      if(sides===2){
        const gable=new T.Shape()
        gable.moveTo(0,0);gable.lineTo(0,-rise-.12);gable.lineTo(d,-rise-.12);gable.lineTo(0,0)
        const block=new T.ExtrudeGeometry(gable,{depth:w-.52,bevelEnabled:false})
        const panel=prop(block,(w*.5-.26)*dir,-.07,0,1,1,1,cream,'stone',group)
        panel.rotation.y=-dir*PI/2
        for(const s of [-1,1])box(s*(w*.5-.045),-.14,len*.5,.105,.15,len+.07,cedar,'wood',slope)
      }
    }
    if(sides===2){
      box(0,.089,0,w+.08,.188,.21,0x485565,'roof',group)
      prop(tube,0,.205,0,.094,w+.17,.094,0x32414a,'roof',group).rotation.z=PI/2
      for(const s of [-1,1])box(s*w*.5,.165,0,.12,.48,.38,0x425365,'roof',group)
    }
  }
  function shell(x,z,w,h,c,wooden=false){
    ox=x;oz=z;house=new T.Group()
    house.position.set(x,.14,z);root.add(house)
    const d=z-1.33
    shadow(x,.153,z-d*.5,w+1.74,d+2.1,.9)
    box(0,h*.5,-d*.5-.56,w-.05,h,d-1.12,c,wooden?'wood':'stone')
    box(0,(h+2.83)*.5,-.59,w-.05,h-2.83,1.18,c,wooden?'wood':'stone')
    box(0,.048,-.54,w,.096,1.29,0x898079,'stone')
    box(0,1.4,-1.105,w-.18,2.6,.056,0x774c2f,'light')
    for(const s of [-1,1]){
      box(s*(w*.5-.07),1.42,-.54,.11,2.84,1.12,c,wooden?'wood':'stone')
      box(s*(w*.5-.071),h*.5,.036,.142,h,.158,wooden?dark:cream)
      pole(s*(w*.5-.175),h*.5,.114,.043,h,0x615545)
      for(let j=0;j<4;j++)pole(s*(w*.5-.175),.4+j*1.38,.114,.054,.053,iron)
    }
    for(const y of [2.72,h-.1]) box(0,y,.033,w,.168,.18,wooden?dark:cream)
    if(wooden){
      for(let y=2.95;y<h-.1;y+=.154)
        box(0,y,.019,w-.28,.142,.065,pick([0x98633e,0x8d532a,wood,cedar]))
      for(let y=.2;y<h;y+=.187){
        box(0,y,-d-.019,w-.07,.17,.055,pick([wood,cedar,0x805335]))
        for (const s of [-1,1])box(s*(w*.5-.021),y,-d*.5,.066,.17,d-.08,pick([wood,cedar,0x805335]))
      }
    }
    windowFrame(0,h-1.46,-d-.083,w*.6,1.12,4,dark,0x725440)
    box(0,h-.779,-d-.143,w*.717,.073,.278,0x375659,'metal').rotation.x=.12
    pole(w*.436,h*.5,-d-.093,.059,h,0x674837)
    box(-w*.239,1.11,-d-.072,.892,2.174,.091,dark)
    for(let j=-3;j<4;j++)box(-w*.239+j*.117,1.083,-d-.123,.107,2.132,.044,j%3===0?wood:0x6b3f25)
    box(-w*.239,2.29,-d-.141,1.129,.145,.271,0x47565a,'metal')
    windowFrame(.632,1.47,-d-.083,.882,.801,2,dark,0x897550)
    for(const i of [-1,1]){
      box(i*.83,2.625,-.47,.54,.082,.22,0xf7cb76,'bulb')
      halo(i*.83,1.45,.109,2.86)
    }
  }

  // Tin parapet, tube sets and the rooftop aerial of the electrical dealer
  shell(-6.08,6.23,3.76,6.22,0xcac4a7)
  box(0,6.21,-2.46,3.77,.12,5,0x4e6365,'metal')
  box(0,6.45,.027,3.74,.51,.14,0x327072,'metal')
  box(0,6.704,.033,3.8,.064,.2,cream,'metal')
  for(let i=-7;i<=7;i++)box(i*.222,6.44,.105,.046,.445,.047,0x345c62,'metal')
  pole(-.85,6.98,-2,.022,1.55,iron)
  box(-.85,7.59,-2,.04,.045,1.6,iron,'metal')
  for(let i=0;i<6;i++) box(-.85,7.59,-2.77+.293*i,.65+i*.085,.024,.027,iron,'metal')
  windowFrame(-.78,5.06,.041,1.48,1.48,3,0x396a70,0x766249)
  windowFrame(.81,5.06,.041,1.48,1.48,3,0x396a70,0xb88d4b)
  box(0,3.49,.12,3.73,.979,.22,0xe4d8b7,'metal')
  sign('七瀬電器',0,3.49,.235,3.61,.867,'#006272','#fff2c7')
  striped(3.59,2.77,.92,[0xe2a426,0xffd45c],12)
  blade(-1.68,4.81,'電器','#b72a1b','#fff2b6',.51,1.52)
  windowFrame(1.056,1.34,-.14,1.08,2.51,2,0x78685a)
  for(let j=0;j<3;j++){
    const h=.25+.69*j
    box(-.537,h,-.19,1.876,.123,.82,wood)
    for(let i=0;i<2;i++){
      const x=-.988+.938*i
      box(x,h+.348,-.143,.848,.564,.562,pick([dark,wood,iron]))
      box(x-.085,h+.35,.14,.598,.455,.074,0xb9a37c,'metal')
      prop(ball,x-.085,h+.35,.169,.291,.213,.056,pick([0x394649,0x607c82,0x475d65]),'glass')
      for(let a=0;a<2;a++)pole(x+.3,h+.45-.158*a,.154,.061,.032,0xb7ad8b).rotation.x=PI*.5
      for(let a=0;a<4;a++)box(x+.3,h+.113+.023*a,.158,.143,.012,.017,0xad9e89,'metal')
    }
  }
  sign('カラーテレビ',-.61,.25,.232,1.047,.147,'#bf3420','#fff4cf')
  sign('修理承ります',1.071,1.508,-.069,.927,.195,'#fff2d1','#005461')

  // Sweets, bottled soda, indigo noren and washing on the veranda
  shell(-2.25,6.305,3.67,5.64,wood,true)
  roof(0,6.75,-2.52,3.876,2.827,1.11)
  roof(0,3.15,0,3.82,.81,.305,false,1)
  windowFrame(0,4.303,.085,2.934,1.837,5)
  balcony(3.39,3.16)
  for(const x of [-1.525,1.525])pole(x,4.112,.484,.026,1.614,iron)
  pole(0,4.87,.483,.026,3.443,0xaa7848).rotation.z=PI/2
  for(const [i,c] of [0xece9d0,0x75a1a8,0xfff3e7,0xc85434].entries()){
    cloth(-1.167+i*.7,4.87,.489,.47,i===1?.826:.62,c,'',i!==1)
  }
  box(0,2.712,.813,3.375,.43,.189,wood)
  sign('駄菓子 こまや',0,2.712,.912,3.265,.39,'#f2d89d','#9f2e22')
  pole(0,2.507,.386,.037,3.21,dark).rotation.z=PI/2
  for(let i=0;i<5;i++)cloth((i-2)*.601,2.5,.387,.571,.527,0x203e52,'おかしの店'[i])
  // candy crates & glass jars
  for(let j=0;j<3;j++){
    const y=.6+j*.486
    box(0,y,-.87,3.34,.07,.422,cedar)
    for(let i=-7;i<=7;i++){
      const h=.142+rand()*.26
      box(i*.207,y+h*.5+.033,-.79,.174,h,.179,pick(jars),'paint')
      box(i*.207,y+h*.67,-.691,.115,.056,.02,cream,'paint')
    }
  }
  for(const x of [-1.087,1.087]){
    box(x,.481,.073,1.127,.783,.786,cedar)
    for(let i=-3;i<=3;i++)box(x+i*.155,.498,.481,.135,.712,.049,pick([wood,cedar,0xb7763f]))
    for(const j of [0,1]){
      box(x,.9+j*.297,.278-j*.39,1.151,.085,.402,wood)
      for(let i=-2;i<=2;i++){
        const dx=x+i*.213,y=1.079+j*.297,z=.278-j*.39
        pole(dx,y,z,.095,.288,pick(jars),'paint')
        pole(dx,y+.143,z,.094,.035,red)
        box(dx,y,z+.094,.116,.077,.016,cream,'paint')
        pole(dx,y+.119,z,.097,.011,0xa27e4c)
        box(dx,y-.017,z+.104,.087,.009,.004,0xb3562b,'paint')
        if(j===1)pole(dx,.979,z,.048,.42,wood)
      }
    }
    sign(x<0?'ラムネ':'あめ玉',x,.65,.52,.65,.225,x<0?'#146887':'#cd361b','#fff6d6')
  }
  blade(-1.596,4.29,'たばこ','#cf3528','#fff5d6',.478,1.451)
  lantern(1.516,1.953,.681,0xee6840,'氷')

  // Coffeehouse with glazed transoms, brass handrails and a striped canopy
  shell(2.034,6.153,3.328,6.76,0x904f3e)
  box(0,6.751,-2.308,3.439,.189,4.87,0x5b4440,'metal')
  box(0,6.93,0,3.319,.552,.179,0x854734,'stone')
  box(0,7.227,.009,3.451,.132,.284,cream,'stone')
  for(const x of [-1.32,0,1.32])box(x,6.91,.105,.165,.584,.107,cream,'stone')
  for(let j=0;j<3;j++){
    const x=(j-1)*.948
    windowFrame(x,4.926,.045,.845,1.763,2,0x42362c,0x986644)
    prop(drum,x,5.831,.115,.439,.142,.439,cream,'stone').rotation.x=-PI*.5
    prop(drum,x,5.831,.168,.341,.076,.341,0xb88b57,'light').rotation.x=-PI*.5
    box(x,6.018,.212,.031,.349,.032,dark)
    box(x,5.831,.212,.785,.076,.037,dark)
    for(const s of [-1,1])box(x+s*.429,4.934,.106,.063,1.788,.133,cream,'stone')
  }
  box(0,3.543,.146,3.24,.768,.235,0x41271e)
  sign('純喫茶 白樺',0,3.54,.28,3.114,.644,'#491e1b','#ffda89')
  for(const s of [-1,1]){
    box(0,3.54+s*.348,.26,3.139,.014,.022,0xb28852,'metal')
    for(const k of [-1,1])pole(k*1.531,3.54+s*.291,.283,.014,.018,0xccac66).rotation.x=PI/2
  }
  blade(1.453,5.15,'珈琲','#451e1b','#ffce74',.583,1.517)
  striped(3.264,2.826,1.023,[0xc53523,0xffeaca],13)
  windowFrame(-.916,1.37,-.155,.979,2.538,2,wood)
  pole(-.609,1.148,-.038,.027,.359,0xceac63)
  sign('営業中',-.917,1.75,-.075,.642,.197,'#672211','#ffdeaa')
  for(const s of [-1,1])pole(-.609,1.148+s*.138,-.077,.021,.084,0xa58443).rotation.x=PI/2
  box(.584,.472,-.156,1.75,.8,.46,wood)
  windowFrame(.584,2.162,-.018,1.869,.472,4,wood)
  for(const x of [-.302,1.467])box(x,1.365,-.004,.089,1.181,.09,wood)
  for(const y of [.921,1.405]){
    box(.587,y,-.128,1.843,.066,.623,0xb08d51,'metal')
    for(let i=0;i<4;i++){
      const dx=-.049+.436*i
      pole(dx,y+.065,-.012,.146,.042,milk,'paint')
      prop(ball,dx,y+.138,-.014,.112,.077,.112,pick(jars),'paint')
      pole(dx,y+.225,-.02,.032,.039,red)
      box(dx,y+.114,.151,.129,.075,.012,milk,'paint').rotation.x=-.28
    }
  }
  for (const x of [-1.34,1.34]){
    pole(x,2.01,.15,.034,.359,0xa27748)
    prop(ball,x,2.187,.144,.131,.144,.131,0xffca74,'bulb')
    halo(x,2.18,.3,.974)
  }

  // Soba house with a dark gable facing the tracks
  shell(5.934,6.317,3.595,6.21,0x61402c,true)
  roof(0,7.433,-2.414,5.357,1.947,1.224,true)
  box(0,6.769,.148,.131,1.195,.187,dark)
  for(const s of [-1,1]) {
    box(s*.872,6.702,.158,.136,2.157,.171,dark).rotation.z=s*1.022
    windowFrame(s*.778,4.798,.057,1.491,1.883,3,dark,s<0?0x825534:0xae7447)
  }
  balcony(3.841,3.276)
  roof(0,3.395,-.014,3.872,.761,.334,false,1)
  box(0,2.774,.749,2.758,.536,.167,wood)
  sign('そば処 まつ葉',0,2.774,.838,2.61,.449,'#59331d','#ffdd96')
  windowFrame(-.489,1.31,-.227,2.13,2.411,4)
  windowFrame(1.055,1.31,-.052,.907,2.428,2)
  for(let i=0;i<9;i++)box(.669+.098*i,1.294,.047,.044,2.415,.072,dark)
  pole(-.484,2.489,.223,.038,2.141,dark).rotation.z=PI/2
  for(let i=-1;i<=1;i++)cloth(i*.684-.484,2.456,.213,.662,.78,0x244539,'生そば'[i+1])
  for(const x of [-1.352,1.352])lantern(x,2.162,.575,0xdb381a,'そば')
  for(let i=0;i<4;i++)sign(['天ぷら','ざるそば','きつね','たぬき'][i],.804+i*.161,1.564,.108,.136,.69,'#ffdfa1','#45261a',true)
  box(1.043,.344,.358,1.183,.079,.532,red)
  for(const x of [.561,1.539])box(x,.172,.358,.105,.339,.486,dark)
  return (t)=>{
    for(const [o,offset] of awnings){
      o.rotation.x=-.081+.064*Math.sin(2*PI*t*13/30+offset)+.045*Math.sin(2*PI*t*27/30+offset*.5)
      o.rotation.z=.027*Math.sin(2*PI*t*19/30+offset)
    }
  }
}
