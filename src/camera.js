import {MathUtils} from 'three'
export const initial={yaw:.16,pitch:.207,zoom:1}
export function distance(camera){
  return Math.max(camera.aspect>1.2?(camera.aspect>1.9?115:108):124,77/camera.aspect)
}
export function free(c,{yaw,pitch,zoom}){
  const d=distance(c)/zoom
  const u=1-MathUtils.smoothstep(d,21,98)
  const y=13.55-9.2*u
  const r=d*Math.cos(pitch)
  c.position.set(Math.sin(yaw)*r,y+d*Math.sin(pitch),Math.cos(yaw)*r)
  // Shift focus from the skyline to the near pavement for macro inspection.
  const macro=1-MathUtils.smoothstep(d,22,42)
  const focus=macro*Math.min(10.2,r*.72)
  c.lookAt(Math.sin(yaw)*focus,y-3.12*macro,Math.cos(yaw)*focus)
  return MathUtils.smoothstep(d,25,44)
}
export function tour(c,t){
  const a=t*Math.PI/15-.39,h=10.4-3.9*Math.cos(a)+.8*Math.sin(a*3)
  // Glide inside the glass, above the wire. Look ahead of the carriage.
  c.position.set(17.48*Math.sin(a),h,17.48*Math.cos(a))
  c.lookAt(6*Math.sin(a+.31),4.65-2.2*Math.cos(a),6*Math.cos(a+.31))
  return 0
}
// time, orbit azimuth, radius, lens height, focal point x/y/z
const shots=[
 [0,.16,99,34,0,14,0],
 [3,.53,92,37,0,13,0],
 [5.5,.73,68,32,0,10,1],
 [8,-.35,45,22,-3,6,3],
 [9.5,-.78,34,12,-8,4.4,6.5],
 [10.45,-.53,31,8,-6,3.6,11],
 [11.6,.13,30,6,1,3,12.5],
 [12.6,.34,32,5.1,2.15,2.7,13],
 [15,.58,31,4.3,2.15,2.55,13.4],
 [17,.35,29,5.8,2,3.1,13],
 [18.4,.03,20,6.7,2,3,10],
 [20,-.12,17.55,3.1,-1.25,2.21,7],
 [21.5,-.22,19,3.5,-1.7,2.6,7],
 [23.5,-.38,53,18,-1,9,3],
 [26,-.23,94,35,0,14,0],
 [28,.01,100,34,0,14,0],
 [30,.16,99,34,0,14,0]
]
// Monotone Hermite interpolation avoids overshoot at the stops.
function slope(i,k){
  const a=shots[i-1],b=shots[i],c=shots[i+1]
  if(!a||!c)return k===1?.09:0
  const l=(b[k]-a[k])/(b[0]-a[0]),r=(c[k]-b[k])/(c[0]-b[0])
  return l*r>0?2*l*r/(l+r):0
}
export function film(c,t){
  t=t%30
  const i=shots.findIndex(s=>s[0]>t)-1,a=shots[i],b=shots[i+1]
  const d=b[0]-a[0],u=(t-a[0])/d
  const [,angle,r,y,x,ty,z]=a.map((v,k)=>v+(b[k]-v)*u*u*(3-2*u)+d*u*(1-u)*((1-u)*slope(i,k)-u*slope(i+1,k)))
  // Leave a little more space below the heel on the two wide shots.
  const wide=MathUtils.smoothstep(r,65,97)
  const fit=1+.03*wide+Math.max(0,.8/c.aspect-1)*MathUtils.smoothstep(r,26,85)
  c.position.set(Math.sin(angle)*r*fit,ty+(y-ty)*fit,Math.cos(angle)*r*fit)
  c.lookAt(x,ty-1.15*wide,z)
  return 1-MathUtils.smoothstep(t,6,9)+MathUtils.smoothstep(t,22.4,25)
}
