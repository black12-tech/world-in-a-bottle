import {launch} from '../scripts/browser.js'
import {preview, build} from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const tag=process.env.TAG||'refined', base=tag==='original'
assert.match(tag,/^[A-Za-z0-9_-]+$/)
const root=process.cwd(), outDir=root+'/node_modules/.review-'+tag
const options={configFile:false,root:base?root+'/../original-3423e0d':root,resolve:{alias:{'three/addons':root+'/node_modules/three/examples/jsm',three:root+'/node_modules/three'}},
  build:{outDir,emptyOutDir:true,chunkSizeWarningLimit:730},preview:{port:4184,strictPort:true},
  plugins:[{name:'inspection-lens',transform(code,id){
    if(id.endsWith('/src/main.js'))return code.replace('draw(t,mode===',`
      if(params.eye){
        camera.position.set(...params.eye)
        camera.lookAt(...params.target)
        camera.fov=params.fov||31
        camera.updateProjectionMatrix()
        draw(t,params.fade??0)
      }else draw(t,mode===`)
  }}]}
await build(options)
const server=await preview(options)
const w=Number(process.env.W||1280), h=Math.round(w*Number(process.env.ASPECT||.75))
const {browser,page,frame,errors}=await launch(w,h,'http://localhost:4184/?record')
const dir='screenshots/'+tag
fs.mkdirSync(dir,{recursive:true})
const q=+(process.env.Q||1)
const shots=[
 ...[0,1.55,3,5,7.7,11.6,15.2,22.6,24,26,28,29.7].map(t=>["film"+t,t,null,"film"]),
 ['dawn',0],['noon',7.5],['dusk',14.5],['night',22.5],
 ['blossom',5.45,{eye:[16.8,8.7,9.2],target:[9.16,5.65,3.76],fov:37}],
 ['cedar',10.8,{eye:[14.5,11.3,-10.1],target:[6.3,9.7,-6.7],fov:38}],
 ['twilight',15.25,{pitch:.137,zoom:.98,yaw:.016}],
 ['moonlight',27.7,{pitch:.115,zoom:.9,yaw:-.12}],
 ['reflection',15.2,{pitch:.022,zoom:.85,yaw:.06}],
 ['east',3.8,{yaw:1.57}],['north',11,{yaw:3.14}],['west',17,{yaw:4.71}],
 ['cherry',5.6,{eye:[14.25,6.75,6.9],target:[9.05,5.7,3.8]}],
 ['bark',4.4,{eye:[12,3.15,5.3],target:[9.15,2.75,3.76]}],
 ['maple',8.5,{eye:[-13.4,7.25,6.6],target:[-9.4,5.82,3.65]}],
 ['pine',13,{eye:[9.6,16.1,-10],target:[5.1,14.35,-5.9]}],
 ['tram',14.375,null,'film'],['shops',19.4,null,'film'],
 ['glass',.55,{yaw:-.17,pitch:.14,zoom:1.26}],
 ['mobile',14.4],['low',1.1,{pitch:.05,zoom:1.06}]
]
try{
 for(const [name,t,params,mode='free'] of shots){
   if(args.length?!args.includes(name):name.startsWith('film'))continue
   const mobile=name==='mobile'
   await page.setViewportSize(mobile?{width:390,height:844}:{width:w,height:h})
   const start=performance.now()
   fs.writeFileSync(dir+'/'+name+'.jpg',await frame(t,mobile?0:q,mode,params||{}))
   console.log(name,Math.round(performance.now()-start),await page.evaluate(()=>window.stats()))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
