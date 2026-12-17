// Test-only view of the skies before the bottle, street and floor passes.
// The graded full view follows the production rendering path unchanged.
import {launch} from '../scripts/browser.js'
import {preview,build} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.env.OUT||'screenshots/valley'
const options={
  build:{outDir:'node_modules/.valley',emptyOutDir:true},
  preview:{port:4193,strictPort:true},
  plugins:[{name:'isolate-background',transform(code,id){
    if(id.endsWith('/src/render.js'))return code
      .replace('surface.render(renderer','if(!window.skyOnly)surface.render(renderer')
      .replace('renderer.render(surface.floor,camera)','if(!window.skyOnly)renderer.render(surface.floor,camera)')
      .replace('renderer.render(scene,camera)','if(!window.skyOnly)renderer.render(scene,camera)')
      .replace('if(fade>.001)','if(!window.skyOnly&&fade>.001)')
  }}]
}
await build(options)
const server=await preview(options)
const {browser,page,errors}=await launch(390,844,'http://localhost:4193/?record')
const poses={front:[.16,.207],grove:[.645,.103],back:[3.14,.158],west:[4.73,.154],east:[1.57,.164],turn:[.16+2*Math.PI,.207]}
const times={dawn:0,noon:7.5,dusk:14.375,night:22.5}
const sizes={Mobile:[390,844,0],Ultra:[1280,960,2],Retina:[780,1688,2],Wide:[844,390,0]}
try{
 for(const mode of (process.env.MODES||'Mobile Ultra').split(' ')){
  const [width,height,q]=sizes[mode]
  await page.setViewportSize({width,height})
  // Invalidate the record harness dimensions even at equal quality.
  await page.reload({waitUntil:'domcontentloaded',timeout:120000})
  await page.waitForFunction(()=>!!window.shot,null,{timeout:120000})
  mkdirSync(out+'/'+mode,{recursive:true})
  for(const view of (process.env.POSES||'front grove east back west turn').split(' ')){
   const [yaw,pitch]=poses[view]
   for(const time of (process.env.TIMES||'dawn noon dusk night').split(' ')){
    for(const pass of ['sky','full']){
      const data=await page.evaluate(async ([t,q,yaw,pitch,sky])=>{
        window.skyOnly=sky
        await window.shot(t,q,'free',{yaw,pitch})
        return document.querySelector('canvas').toDataURL('image/png')
      },[times[time],q,yaw,pitch,pass==='sky'])
      const bytes=Buffer.from(data.split(',')[1],'base64')
      assert.equal(bytes.readUInt32BE(16),width)
      assert.equal(bytes.readUInt32BE(20),height)
      assert.ok(bytes.length>30000)
      writeFileSync(out+'/'+mode+'/'+view+'-'+time+'-'+pass+'.png',bytes)
      assert.deepEqual(errors,[])
    }
    console.log(mode,view,time)
   }
  }
 }
}finally{await browser.close();server.httpServer.close()}
