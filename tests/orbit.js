import {launch} from '../scripts/browser.js'
import {preview} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Confirm that losing the Canvas filter API has no impact on the WebGL sky.
// This Chromium test does not simulate WebKit's GL implementation.
const server=await preview({preview:{port:4187,strictPort:true}})
const {browser,page,frame,errors}=await launch(600,450,'http://localhost:4187/?record')
try{
  const dir=process.env.OUT||'screenshots/portable'
  mkdirSync(dir,{recursive:true})
  const reference=await frame(7.5,0,'free',{yaw:0})
  writeFileSync(dir+'/filtered.jpg',reference)
  await page.addInitScript(()=>{delete CanvasRenderingContext2D.prototype.filter})
  await page.reload({waitUntil:'load',timeout:90000})
  await page.waitForFunction(()=>!!window.shot,null,{timeout:90000})
  assert.equal(await page.evaluate(()=>'filter' in document.createElement('canvas').getContext('2d')),false)
  let start
  for(let k=0;k<=12;k++){
    const photo=await frame(7.5,0,'free',{yaw:k*Math.PI/6})
    assert.ok(photo.length>10000)
    if(!k){
      start=photo
      assert.ok(reference.equals(start),'Canvas filter availability changed the image')
      console.log('Identical output with and without Canvas filter')
    }
    if(k===12){
      // A complete turn should project the same frame. Compare RGB instead
      // of JPEG bytes so tiny trigonometric rounding errors are harmless.
      const mean=await page.evaluate(async images=>{
        const pixels=await Promise.all(images.map(async data=>{
          const img=new Image()
          img.src='data:image/jpeg;base64,'+data
          await img.decode()
          const canvas=document.createElement('canvas')
          canvas.width=img.width;canvas.height=img.height
          const g=canvas.getContext('2d')
          g.drawImage(img,0,0)
          return g.getImageData(0,0,img.width,img.height).data
        }))
        return pixels[0].reduce((a,v,i)=>a+Math.abs(v-pixels[1][i]),0)/(pixels[0].length*.75)
      },[start,photo].map(b=>b.toString('base64')))
      assert.ok(mean<1)
      console.log('Mean RGB difference at 0 and 360 degrees',mean)
    }else writeFileSync(dir+'/orbit-'+String(k).padStart(2,'0')+'.jpg',photo)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.httpServer.close()
}
