import * as T from 'three'
export function build({root,mat,glow,shadow,rand}){
  function put(g,m,x,y,z){
    const o=new T.Mesh(g,m);root.add(o);o.position.set(x,y,z);return o
  }
  const cyl=(x,y,z,r,h,m,n=10)=>put(new T.CylinderGeometry(r,r,h,n),m,x,y,z)
  const brass=mat(0xc78a46,'metal'),metal=mat(0x304042,'metal'),clay=mat(0x574334,'wood')
  cyl(0,-.68,0,17.85,1.36,mat(0x665a4d,'stone'),160)
  cyl(0,-1.7,0,17.83,.71,mat(0x39251c,'wood'),160)
  for(const h of [-1.96,-1.4,-1.24,-.28])cyl(0,h,0,17.88,.065,brass,160)
  cyl(0,.06,0,12.95,.12,mat(0xab9782,'stone'),144)
  cyl(0,.13,0,12.79,.02,mat(0x98897b,'stone'),144)
  for(let i=0;i<112;i++){
    const a=2*Math.PI*i/112
    put(new T.BoxGeometry(.706,.14,.22),mat(i%3?0xc9b9a3:0xb9aca1,'stone'),12.86*Math.sin(a),.082,12.86*Math.cos(a)).rotation.y=a
  }
  shadow(0,.15,2,26,18,.85)
  shadow(0,.15,6,24,6,.78)
  // Crossarms and porcelain spools, each span sagging under its own weight.
  const poles=[[-9,7],[8.3,7.42],[11.1,0],[8,-8],[-6.5,-9],[-11,0]]
  const lamps=[]
  for(let i=0;i<poles.length;i++){
    const [x,z]=poles[i], [x2,z2]=poles[(i+1)%poles.length],h=8.6+i%2*.45
    cyl(x,h/2,z,.106,h,clay)
    shadow(x,.155,z,1.4,1.3)
    cyl(x+.2,h-2,z,.255,.75,metal)
    for(let j=0;j<2;j++){
      put(new T.BoxGeometry(1.87,.11,.14),metal,x,h-.3-j*1.14,z)
      for(let k=-1;k<=1;k++){
        const dx=k*.81,y=h-.14-j*1.14
        cyl(x+dx,y,z,.069,.22,mat(0xbec4ba))
        const endY=y+(i%2?-.45:.45)
        const wire=new T.QuadraticBezierCurve3(new T.Vector3(x+dx,y,z),new T.Vector3((x+x2)/2+dx,(endY+y)/2-.72-rand()*1.55,(z+z2)/2),new T.Vector3(x2+dx,endY,z2))
        put(new T.TubeGeometry(wire,14,.018,4,false),metal,0,0,0)
      }
    }
  }
  for(const a of [-.46,.62,1.54,2.45,3.66,4.91]){
    const x=12.69*Math.sin(a),z=12.69*Math.cos(a)
    cyl(x,2.22,z,.064,4.25,metal)
    cyl(x,.5,z,.125,.72,metal)
    cyl(x,4.16,z,.15,.14,brass)
    put(new T.SphereGeometry(.255,12,8),mat(0xffd48a,'light'),x,4.47,z)
    put(new T.ConeGeometry(.335,.22,12),metal,x,4.79,z)
    glow(x,4.47,z,3.4,0xffad43,1.4)
    const l=new T.PointLight(0xff9941,0,7)
    l.position.set(x,4.27,z);root.add(l);lamps.push(l)
  }
  return (t,h,n)=>lamps.forEach((l,i)=>l.intensity=27*T.MathUtils.smoothstep(n,i*.09,.44+i*.09))
}
