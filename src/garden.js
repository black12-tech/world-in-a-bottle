import * as T from 'three'

// A tiny arched footbridge and a spring beside the cherry tree.
export function build({root,mat}){
  const cx=10.48,cz=2.77
  const red=mat(0xb72f19,'wood'),gold=mat(0xfac764,'metal')
  const stone=[0x786d5c,0x9e9a8f,0x564e45].map(v=>mat(v,'stone'))
  const water=new T.MeshStandardMaterial({color:0x256760,roughness:.175,metalness:.46})
  const phase={value:0}
  water.onBeforeCompile=s=>{
    s.uniforms.flow=phase
    s.vertexShader='varying vec2 spring;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n spring=position.xy;')
    s.fragmentShader='varying vec2 spring; uniform float flow;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 p=spring;
      vec2 d=vec2(sin(16.*p.x+3.*flow+sin(p.y*14.)),cos(p.y*37.-7.*flow));
      normal=normalize(normal+vec3(.06*d,.02*sin(p.x*11.)));
    `)
  }
  function add(g,m,x,y,z){
    const o=new T.Mesh(g,m)
    o.position.set(cx+x,y,cz+z);root.add(o);return o
  }
  const pool=add(new T.CircleGeometry(1,56),water,0,.173,0)
  pool.scale.set(.79,1.83,1);pool.rotation.x=-Math.PI/2
  // World-space coordinates let the ripples keep their phase when the lens moves.
  pool.userData.dynamic=true
  for(let i=0;i<44;i++){
    const a=i*Math.PI/22
    const rock=add(new T.DodecahedronGeometry(.158+.046*Math.sin(19*a)),stone[i%3],.79*Math.cos(a),.195,1.83*Math.sin(a))
    rock.rotation.set(i*.1,i*.639,i*.485);rock.scale.y=.66
  }
  const plank=new T.BoxGeometry(.17,.063,.79)
  const y=u=>.24+.195*(1-u*u)
  for(let j=-6;j<=6;j++){
    const u=j/6
    add(plank,red,u*1.08,y(u),0).rotation.z=-.33*u
    if(j%3!==0)continue
    for(const s of [-1,1]){
      add(new T.CylinderGeometry(.035,.045,.58,8),red,u*1.08,y(u)+.28,s*.39)
      add(new T.SphereGeometry(.055,8,5),gold,u*1.08,y(u)+.58,s*.39)
    }
  }
  for(const s of [-1,1])for(const h of [.22,.49]){
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(-1.08,.24+h,.39*s),new T.Vector3(0,.63+h,.39*s),new T.Vector3(1.08,.24+h,.39*s))
    add(new T.TubeGeometry(curve,14,.034,6,false),red,0,0,0)
  }
  return t=>{phase.value=t*Math.PI/15}
}
