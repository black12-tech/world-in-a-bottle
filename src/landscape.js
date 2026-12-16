import * as T from 'three'

// Cylindrical layers store coverage, illumination and a
// separate luminous channel. Their palettes can follow the sun independently.
const width=2048, height=416, margin=128
function paper(){
  const c=document.createElement('canvas')
  c.width=width+2*margin
  c.height=height
  const g=c.getContext('2d')
  g.translate(margin,0)
  return g
}
function finish(g,blur){
  const w=width, h=height, m=margin
  // Carry paint past both ends of the panorama before applying lens blur.
  const a=paper()
  for(const offset of [-w,0,w])a.drawImage(g.canvas,offset-m,0)
  a.drawImage(a.canvas,w,0,m,h,-m,0,m,h)
  a.drawImage(a.canvas,m,0,m,h,w,0,m,h)
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const b=c.getContext('2d',{alpha:false})
  if('filter' in b){
    b.filter='blur('+blur+'px)'
    b.drawImage(a.canvas,-m,0)
  }else{
    // Canvas filters are absent on older WebKit builds. Blur the masks once
    // at startup. Keep the padded sides until both passes have finished.
    // Resample to keep adjacent taps a pixel apart and draw onto opaque
    // black before averaging. Transparent source pixels must contribute zero.
    const scale=Math.min(1,Math.SQRT2/blur)
    const scratch=()=>{
      const tmp=document.createElement('canvas')
      tmp.width=Math.ceil(a.canvas.width*scale);tmp.height=Math.ceil(h*scale)
      return tmp.getContext('2d',{alpha:false})
    }
    const layer=scratch(),horizontal=scratch()
    const {width:sw,height:sh}=layer.canvas
    layer.drawImage(a.canvas,0,0,sw,sh)
    function soften(ctx,source,vertical){
      const weights=[1,8,28,56,70,56,28,8,1]
      let total=0
      for(let i=0;i<weights.length;i++){
        const offset=(i-4)*Math.min(1,blur*Math.SQRT1_2)
        total+=weights[i]
        ctx.globalAlpha=weights[i]/total
        ctx.drawImage(source,vertical?0:offset,vertical?offset:0)
      }
      ctx.globalAlpha=1
    }
    soften(horizontal,layer.canvas,false)
    soften(layer,horizontal.canvas,true)
    b.drawImage(layer.canvas,-m,0,w+2*m,h)
  }
  const map=new T.CanvasTexture(c)
  map.wrapS=T.RepeatWrapping
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  return map
}
function drawLandscape(){
  let seed=1976
  function random(){seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/4294967296}
  const range=(a,b)=>a+(b-a)*random()
  const hill=paper(), town=paper(), grove=paper()
  const light=[]
  function tone(g,b=0){return 'rgb(255,'+Math.floor(g*255)+','+Math.floor(b*255)+')'}
  function oval(g,x,y,w,h){
    g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill()
  }
  function line(g,x,y,X,Y,r){
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=r;g.stroke()
  }
  // Cloud banks, then receding wooded ridgelines.
  hill.fillStyle='rgba(0,0,255,.15)'
  for(let k=0;k<52;k++){
    const x=range(0,width),y=range(55,185)
    for(let i=0;i<18;i++)
      oval(hill,x+range(-52,52),y+range(-4,4),range(10,56),range(1,9))
  }
  for(let k=0;k<3;k++){
    hill.fillStyle=tone(1-.43*k)
    for(let i=0;i<width;i++){
      const a=i*2*Math.PI/width
      const y=169+k*14+Math.sin(a*7+k*2)*13+Math.sin(a*17-k*3)*5+Math.cos(a*41)*2
      hill.fillRect(i,y+random()*4,1,height)
    }
  }
  // Timber houses with long dark hipped roofs, lit paper windows, aerials.
  function house(g,x,y,w,h,shade){
    g.fillStyle=tone(shade)
    g.fillRect(x-w*.5,y,w,h)
    g.fillStyle=tone(shade*.34)
    g.fillRect(x+w*.24,y,w*.26,h)
    g.strokeStyle=tone(.08)
    if(random()<.32){
      line(g,x,y,x,y-h*.61,1)
      line(g,x-w*.13,y-h*.51,x+w*.13,y-h*.51,1)
    }
    g.fillStyle=tone(.05)
    g.beginPath()
    const ridge=y-h*(.33+.06*Math.cos(x*.3))
    g.moveTo(x-w*.68,y-1)
    g.quadraticCurveTo(x-w*.48,y-1,x-w*.29,ridge)
    g.lineTo(x+w*.24,ridge)
    g.quadraticCurveTo(x+w*.5,y,x+w*.65,y-1)
    g.lineTo(x+w*.58,y+h*.07)
    g.lineTo(x-w*.61,y+h*.07)
    g.fill()
    g.fillRect(x-w*.34,ridge-1,w*.64,2.5)
    g.fillRect(x-w*.58,y+h*.46,w*1.16,h*.103)
    for(let row=0;row<2;row++){
      for(let i=0;i<4;i++){
        const X=x+w*(i*.225-.395),Y=y+h*(.21+.51*row)
        const lit=random()<.36
        g.fillStyle=tone(shade*.18,lit?range(.12,.54):0)
        g.fillRect(X-w*.08,Y-h*.11,w*.16,h*.22)
        if(lit&&random()<.6)light.push([X,Y,range(1.4,4.5),range(.2,.95)])
      }
    }
  }
  for(let row=0;row<2;row++){
    for(let x=0;x<width;){
      const w=range(21,48)*(1+row*.35)
      house(town,x,range(184,218)+row*28+9*Math.sin(x*.041),w,range(22,36)+row*11,range(.3,.96))
      x+=w*range(.87,1.6)
    }
  }
  // Utility poles and sagging cables, softened with the same optical depth as the roofs.
  town.strokeStyle=tone(.03)
  const posts=Array.from({length:16},(_,i)=>[i*128+range(-28,29),range(166,198)])
  for(let i=0;i<posts.length;i++){
    const [x,y]=posts[i],[X,Y]=posts[(i+1)%posts.length]
    line(town,x,y,x,284,2.1);line(town,x-7,y+4,x+7,y+4,1.8)
    const end=X<x?X+width:X
    for(let k=0;k<2;k++){
      town.lineWidth=1
      town.beginPath();town.moveTo(x,y+4+k*6)
      town.quadraticCurveTo((x+end)*.5,(y+Y)*.5+18+k*7,end,Y+4+k*6)
      town.stroke()
    }
  }
  for(const [x,y,r,power] of light){
    town.fillStyle='rgba(0,0,255,'+power+')'
    town.globalCompositeOperation='lighter'
    oval(town,x,y,r,r)
  }
  function tree(x,base,h,r){
    const g=grove
    g.strokeStyle=tone(.022)
    const p=x+range(-.12,.12)*h
    line(g,x,base,p,base-.93*h,h*.034)
    for(let i=0;i<17;i++){
      const a=range(0,Math.PI*2),d=r*Math.sqrt(random())
      const X=p+Math.cos(a)*d,Y=base-h+Math.sin(a)*d*1.2
      line(g,x*.4+p*.6,base-.56*h,X,Y,h*.014)
      const lit=range(.09,.8)*(1-.45*Math.sin(a))
      for(let k=0;k<14;k++){
        g.fillStyle=tone(Math.min(1,lit*range(.33,1.14)))
        const s=r*range(.075,.31)
        oval(g,X+range(-.47,.47)*r,Y+range(-.47,.47)*r,s,s*range(.65,1.5))
      }
    }
  }
  for(let x=0;x<width;x+=range(6,22)){
    tree(x,321,range(32,69),range(11,27))
  }
  // Preserve a gap across the village on the initial sightline.
  for(let x=0;x<width;x+=range(41,98)){
    if(x<820||x>1120)tree(x,310,range(77,190),range(13,37))
  }
  tree(845,316,164,32)
  tree(1101,311,181,36)
  // Pinpoint lights bloom into a diffuse halo and a distinct aperture disc.
  const bokeh=paper()
  for(let i=0;i<258;i++){
    const x=range(0,width),y=range(208,284)
    const r=range(1.3,6.6),v=range(.06,.62)
    const grad=bokeh.createRadialGradient(x,y,0,x,y,r*3)
    grad.addColorStop(0,'rgba(0,0,255,'+v+')')
    grad.addColorStop(.30,'rgba(0,0,255,'+v*.78+')')
    grad.addColorStop(.36,'rgba(0,0,255,'+v*.23+')')
    grad.addColorStop(1,'#0000')
    bokeh.fillStyle=grad
    oval(bokeh,x,y,r*3,r*3)
  }
  return [finish(hill,5),finish(town,2.45),finish(grove,3.2),finish(bokeh,.78)]
}

export function build(){
  const maps=drawLandscape()
  const uniforms={
    lensMatrix:{value:new T.Matrix4()},eye:{value:new T.Vector3()},
    hills:{value:maps[0]},town:{value:maps[1]},trees:{value:maps[2]},bokeh:{value:maps[3]},
    season:{value:new T.Vector4()},sunDir:{value:new T.Vector3()}
  }
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 direction;
      uniform mat4 lensMatrix;
      void main(){
        gl_Position=vec4(position.xy,1.,1.);
        direction=(lensMatrix*gl_Position).xyz;
      }
    `,
    fragmentShader:`
      varying vec3 direction;
      uniform vec3 eye,sunDir;
      uniform vec4 season;
      uniform sampler2D hills,town,trees,bokeh;

      // Ray / vertical cylinder intersection gives the right horizon
      // and depth-dependent parallax on both dolly and orbit moves.
      vec2 projectLayer(vec3 dir,float radius){
        vec2 d=dir.xz;
        float k=dot(eye.xz,d);
        float a=max(.00001,dot(d,d));
        float s=(sqrt(max(.0,k*k+a*(radius*radius-dot(eye.xz,eye.xz))))-k)/a;
        vec3 hit=eye+s*dir;
        return vec2(.5+.15915494*atan(hit.x,-hit.z),.56+.783532*hit.y/radius);
      }
      void main(){
        vec3 dir=normalize(direction);
        float day=season.x, night=season.y, dawn=season.z, dusk=season.w;
        float light=max(day,.62*dawn+.52*dusk);
        float back=max(dot(sunDir,dir),0.);
        float glint=pow(back,24.);
        float high=smoothstep(-.062,.19,dir.y);
        vec3 clouds=textureLod(hills,projectLayer(dir,1280.),0.).rgb;
        vec3 roofs=textureLod(town,projectLayer(dir,480.),0.).rgb;
        vec3 leaves=textureLod(trees,projectLayer(dir,280.),0.).rgb;
        float bulbs=textureLod(bokeh,projectLayer(dir,349.),0.).b;
        vec3 horizon=mix(vec3(.014,.023,.056),vec3(.55,.52,.395),light);
        horizon=mix(horizon,vec3(.29,.47,.65),dawn);
        horizon=mix(horizon,vec3(.69,.29,.105),dusk);
        vec3 top=mix(vec3(.002,.004,.016),vec3(.066,.198,.293),light);
        top=mix(top,vec3(.08,.22,.42),dawn);
        top=mix(top,vec3(.19,.109,.118),dusk);
        vec3 sky=mix(horizon,top,high);
        sky+=clouds.b*light*vec3(.102,.082,.073);
        vec3 sun=light*mix(vec3(.87,.72,.48),vec3(1.,.39,.06),dusk);
        sky+=sun*(.41*glint+.67*pow(back,310.));
        vec3 mist=mix(vec3(.007,.014,.036),vec3(.057,.105,.113),light);
        mist=mix(mist,vec3(.15,.066,.042),dusk);
        vec3 col=mix(sky,mist,clouds.r*.85-clouds.g*.4);
        vec3 wood=mix(vec3(.003,.006,.013),vec3(.029,.043,.048),light);
        col=mix(col,wood,roofs.r)+roofs.g*horizon*.32;
        col+=roofs.b*vec3(1.,.38,.1)*night*.97;
        vec3 shadow=mix(vec3(.001,.003,.007),vec3(.012,.029,.022),light);
        vec3 green=mix(vec3(.003,.007,.017),vec3(.074,.121,.032),light);
        green=mix(green,vec3(.168,.068,.01),dusk);
        col=mix(col,shadow,leaves.r)+leaves.g*green;
        col+=bulbs*(.065*light+.88*night)*vec3(.92,.393,.119);
        col+=glint*sun*(.063+.17*leaves.g);
        col=mix(shadow*.42,col,smoothstep(-.48,-.12,dir.y));
        gl_FragColor=vec4(col,1.);
      }
    `
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
  mesh.frustumCulled=false
  mesh.renderOrder=-1000
  return {mesh,update(camera,{day,night,dawn,dusk,phase,elev},q){
    camera.updateMatrixWorld()
    uniforms.lensMatrix.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
    uniforms.season.value.set(day,night,dawn,dusk)
    uniforms.sunDir.value.set(-Math.cos(phase)*.49,.032+Math.max(0,elev)*.7,-1).normalize()
  }}
}
