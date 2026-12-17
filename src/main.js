import {MathUtils} from 'three'
import {create} from './render.js'
import {initial,film,free,tour,distance} from './camera.js'
import {resolutionControl} from './mobile.js'
import {icon} from './icons.js'
import {audioControl} from './audio.js'

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const canvas=$('canvas'), loading=$('#loading')
async function init(){
  const view=create(canvas)
  let quality=matchMedia('(pointer:coarse) and (max-width: 1100px)').matches?0:1
  await view.prepare(quality)
  const {draw,camera,resize}=view
  if(new URLSearchParams(location.search).has('record')){
    document.body.classList.add('record')
    let last=-1
    window.shot=async (t,q=1,mode='film',params={})=>{
      if(last!==q){await view.prepare(q);resize(innerWidth,innerHeight,q,true);last=q}
      camera.fov=mode==='tour'?49:31;camera.updateProjectionMatrix()
      draw(t,mode==='film'?film(camera,t):mode==='tour'?tour(camera,t):free(camera,{...initial,...params}))
      return canvas.toDataURL('image/jpeg',.97)
    }
    window.stats=()=>view.renderer.info.render
    return
  }
  let t=0,mode='free',paused=matchMedia('(prefers-reduced-motion: reduce)').matches
  let sound=false,dirty=true,last=0,fade=1,transition=null,dragged=false
  const goal={...initial},orbit={...initial}, touches=new Map()
  const play=$('#play'),seek=$('#seek'),menu=$('#menu'),speaker=$('#sound'),full=$('#full')
  const sync=audioControl(), audio=()=>sync(sound&&!paused&&!document.hidden,t)
  const modes=all('[data-mode]'),periods=all('[data-t]')
  const pressed=(el,val)=>el.setAttribute('aria-pressed',String(val))
  all('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
  const resolution=resolutionControl()
  function fit(){
    resize(innerWidth,innerHeight,quality,false,quality===0?resolution.scale:1)
    goal.zoom=MathUtils.clamp(goal.zoom,.84,distance(camera)/18.5)
    dirty=true
  }
  function choose(q){
    resolution.reset()
    if(q!==quality)view.prepare(q).then(()=>{dirty=true}).catch(console.error)
    quality=q;menu.hidden=true;$('#quality').setAttribute('aria-expanded','false')
    $('#level').textContent=['Mobile','High','Ultra'][q]
    all('[data-q]').forEach(b=>pressed(b,+b.dataset.q===q))
    fit()
  }
  choose(quality)
  $('#quality').onclick=()=>{
    menu.hidden=!menu.hidden
    $('#quality').setAttribute('aria-expanded',String(!menu.hidden))
  }
  all('[data-q]').forEach(el=>el.onclick=()=>choose(+el.dataset.q))
  function overlay(){
    document.body.classList.toggle('clean')
    document.querySelector('main').inert=document.body.classList.contains('clean')
  }
  $('#hide').onclick=overlay
  speaker.onclick=()=>{
    sound=!sound
    audio()
    icon(speaker,sound?'sound':'mute',sound?'消音':'音をオンにする')
    pressed(speaker,sound)
  }
  const root=document.documentElement
  const fs=()=>document.fullscreenElement||document.webkitFullscreenElement
  const fsChange=()=>icon(full,fs()?'shrink':'full',fs()?'全画面を終了':'全画面表示')
  full.onclick=async()=>{
    try{
      if(fs())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
      else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
    }catch{overlay()}
  }
  document.addEventListener('fullscreenchange',fsChange)
  document.addEventListener('webkitfullscreenchange',fsChange)
  function setTime(value,resync=true){
    t=value%30;dirty=true
    if(resync)audio()
  }
  play.onclick=()=>{
    paused=!paused
    icon(play,paused?'play':'pause',paused?'再生':'一時停止')
    audio()
  }
  if(paused)icon(play,'play','再生')
  seek.oninput=()=>setTime(+seek.value,false)
  seek.onchange=audio
  let scrubbing=false
  seek.onpointerdown=()=>{scrubbing=true}
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{scrubbing=false})
  periods.forEach(el=>{
    el.style.left=+el.dataset.t/30*100+'%'
    el.onclick=()=>setTime(+el.dataset.t)
  })
  function switchMode(next){
    if(next!==mode){
      transition={pos:camera.position.clone(),rot:camera.quaternion.clone(),fade,start:performance.now()}
      mode=next
      modes.forEach(el=>pressed(el,el.dataset.mode===mode))
    }
    dirty=true
  }
  modes.forEach(el=>el.onclick=()=>{
    switchMode(el.dataset.mode)
    if(mode==='film')setTime(0)
  })
  $('#reset').onclick=()=>{
    switchMode('free')
    orbit.yaw=MathUtils.euclideanModulo(orbit.yaw-initial.yaw+Math.PI,2*Math.PI)-Math.PI+initial.yaw
    Object.assign(goal,initial)
  }
  function zoom(f){
    switchMode('free')
    goal.zoom=MathUtils.clamp(goal.zoom*f,.84,distance(camera)/18.5)
  }
  $('#plus').onclick=()=>zoom(1.3)
  $('#minus').onclick=()=>zoom(1/1.3)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(Math.exp(-MathUtils.clamp(e.deltaY*(e.deltaMode===1?16:1)*.0013,-.34,.34)))
  },{passive:false})
  const span=()=>{
    const [a,b]=touches.values()
    return Math.max(2,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
  }
  canvas.onpointerdown=e=>{
    menu.hidden=true;$('#quality').setAttribute('aria-expanded','false')
    if(!touches.size)dragged=false
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,e)
  }
  canvas.onpointermove=e=>{
    const prev=touches.get(e.pointerId)
    if(!prev)return
    const old=touches.size>=2?span():0
    touches.set(e.pointerId,e)
    const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY
    if(!dx&&!dy)return
    dragged=true
    if(old)zoom(span()/old)
    else{
      switchMode('free')
      goal.yaw-=dx*4.5/Math.min(innerWidth,innerHeight)
      goal.pitch=MathUtils.clamp(goal.pitch+dy*.004,-.025,1.19)
    }
  }
  canvas.onpointerup=canvas.onpointercancel=e=>{
    touches.delete(e.pointerId)
    if(!dragged&&document.body.classList.contains('clean'))overlay()
  }
  window.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();play.click()}
    if(e.code==='KeyH'||(e.code==='Escape'&&document.body.classList.contains('clean')))overlay()
    if(e.code==='KeyR')$('#reset').click()
  })
  document.addEventListener('visibilitychange',()=>{last=0;audio()})
  window.addEventListener('resize',()=>{resolution.reset();fit()})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loading.className='';loading.textContent='描画を復旧しています'})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
  function tick(now){
    requestAnimationFrame(tick)
    if(document.hidden)return
    const dt=last?Math.max(0,(now-last)/1000):0;last=now
    if(!paused&&!scrubbing)setTime(t+dt,false)
    if(!dirty)return
    dirty=false
    for(const key of ['pitch','yaw','zoom']){
      orbit[key]=MathUtils.damp(orbit[key],goal[key],13,dt)
      if(Math.abs(orbit[key]-goal[key])>.0001)dirty=true
    }
    fade=mode==='film'?film(camera,t):mode==='tour'?tour(camera,t):free(camera,orbit)
    if(transition){
      const w=1-MathUtils.smoothstep(now-transition.start,0,850)
      // Move around the town even when the two shots face opposite directions.
      const eye=camera.position,from=transition.pos
      const theta=Math.atan2(eye.x,eye.z)
      const delta=Math.atan2(from.x,from.z)-theta
      const heading=theta+w*Math.atan2(Math.sin(delta),Math.cos(delta))
      const radius=MathUtils.lerp(Math.hypot(eye.x,eye.z),Math.hypot(from.x,from.z),w)
      eye.set(radius*Math.sin(heading),MathUtils.lerp(eye.y,from.y,w),radius*Math.cos(heading))
      camera.quaternion.slerp(transition.rot,w)
      fade=MathUtils.lerp(fade,transition.fade,w)
      if(!w)transition=null
      dirty=true
    }
    const fov=mode==='tour'?49:31
    if(Math.abs(camera.fov-fov)>.01){
      camera.fov=MathUtils.damp(camera.fov,fov,6,dt)
      camera.updateProjectionMatrix()
      dirty=true
    }
    if(quality===0&&!paused&&!scrubbing&&resolution.measure(dt))fit()
    draw(t,fade)
    const minutes=Math.floor((t*48+360)%1440)
    const clock=[Math.floor(minutes/60),minutes%60].map(v=>String(v).padStart(2,'0')).join(':')
    $('time').textContent=clock
    seek.setAttribute('aria-valuetext',clock)
    if(!scrubbing)seek.value=t
    $('.strip').style.setProperty('--progress',t/30*100+'%')
    const active=t<3.75?0:t<11.25?1:t<18.75?2:t<26.25?3:4
    periods.forEach((el,i)=>pressed(el,i===active))
    if(!loading.className){
      loading.className='done'
      last=0
    }
  }
  requestAnimationFrame(tick)
}
init().catch(error=>{
  loading.textContent='WebGL 2 対応のブラウザで再読み込みしてください'
  console.error(error)
})
