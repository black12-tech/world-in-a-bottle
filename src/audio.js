import {pose} from './tram.js'
export const rate=32000
// One period of the soundscape. No downloads or sampled recordings.
export function soundscape(){
  const data=new Float32Array(rate*30)
  const tau=Math.PI*2
  let seed=1980,slow=0,low=0,rail=0,phase=0,v=0
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1
  for(let i=0;i<data.length;i++){
    const t=i/rate,r=noise()
    if(i%320===0){
      const p=pose(t),next=pose(t+.01)
      v=Math.hypot(p.x-next.x,p.z-next.z)/.10425*(.55+.45*p.z/14.6)
    }
    phase+=tau*(42+62*v)/rate
    slow+=.009*(r-slow); low+=.055*(r-low)
    rail+=.15*(r-rail)
    const wind=.193*slow+.033*low
    const rumble=v*(.11*low+.021*Math.sin(phase)+.012*Math.sin(phase*1.997)+
        .25*rail*Math.exp(-((t*3.8)%1)*14))
    const cicada=.006*Math.sin(t*27+Math.sin(t*2))**6*Math.sin(tau*3970*t+Math.sin(t*337))
    data[i]=(wind+rumble+cicada*Math.max(0,-Math.sin(tau*t/30)))*Math.min(1,t*12,(30-t)*12)
  }
  function tone(start,len,amp,f,g,decay){
    for(let i=0;i<len*rate;i++){
      const t=i/rate,x=t/len
      data[(i+Math.round(start*rate))%data.length]+=amp*Math.sin(tau*(f*t+(g-f)*t*x*.5))*
        Math.min(1,t*175,(1-x)*20)*Math.exp(-x*decay)
    }
  }
  for(const start of [1.64,16.6,25.16]){
    for(const [f,k] of [[941,1],[946,.62],[1568,.37],[2370,.14]]){
      tone(start,1.7,.046*k,f,f,6);tone(start+.19,1.5,.03*k,f,f,7)
    }
  }
  for(const start of [.72,4.3,8.8,28.1]){
    tone(start,.16,.019,1870,2950,1.8);tone(start+.2,.13,.014,2530,1860,1.5)
  }
  return data
}
export function audioControl(){
  let ctx,buffer,source
  return (active,t)=>{
    if(source){source.stop();source.disconnect();source=null}
    if(!active)return
    if(!ctx){
      ctx=new AudioContext()
      buffer=ctx.createBuffer(1,30*rate,rate)
      buffer.copyToChannel(soundscape(),0)
    }
    ctx.resume()
    source=ctx.createBufferSource()
    source.buffer=buffer;source.loop=true;source.connect(ctx.destination);source.start(0,t%30)
  }
}
