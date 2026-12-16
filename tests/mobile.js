import {launch} from '../scripts/browser.js'
import {preview,build} from 'vite'
import assert from 'node:assert/strict'

// Inspect the real camera and renderer without exporting debugging hooks in dist.
const options={
  build:{outDir:'node_modules/.mobile-review',emptyOutDir:true},
  preview:{port:4186,strictPort:true},
  plugins:[{name:'mobile-inspection',transform(code,id){
    if(id.endsWith('/src/main.js'))return code.replace('const view=create(canvas)','const view=create(canvas);window.inspectView=view')
  }}]
}
await build(options)
const server=await preview(options)
const {browser,page,errors}=await launch(390,844,'http://localhost:4186/')
try{
  assert.equal(await page.locator('#level').textContent(),'Mobile')
  const cdp=await page.context().newCDPSession(page)
  const send=(type,x)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:x?[{x,y:397,id:1}]:[]
  })
  const turn=async dx=>{
    await send('touchStart',50)
    await send('touchMove',50+dx)
    await send('touchEnd')
  }
  const angle=()=>page.evaluate(()=>{
    const p=window.inspectView.camera.position
    return Math.atan2(p.x,p.z)
  })
  const start=await angle()
  const travel=390*Math.PI/4.5
  for(let i=1;i<=2;i++){
    await turn(travel)
    await page.waitForFunction(({i,start})=>{
      const {x,z}=window.inspectView.camera.position
      return Math.cos(Math.atan2(x,z)-start+i*Math.PI)>.9998
    },{i,start},{timeout:90000})
    console.log('Yaw after swipe',i,await angle())
  }
  // A series of fixed-time samples measures submitted work rather than
  // estimating a device frame rate from a software renderer.
  const frames=await page.evaluate(()=>{
    const {renderer,draw}=window.inspectView
    return [0,1,2,3,4,5].map(step=>{
      draw(7.5+step/60)
      const {calls,triangles}=renderer.info.render
      return {calls,triangles}
    })
  })
  console.log('Mobile draw calls and triangles',frames)
  assert.ok(frames[0].calls>frames[3].calls&&frames[3].calls>frames[1].calls)
  // The third tick updates just the shadow, the fifth just the mirror.
  // Counts can vary a little when a moving subject enters the frustum.
  for(const k of ['calls','triangles']){
    const first=frames[0][k],base=frames[1][k]
    assert.ok(frames[5][k]>base)
    assert.ok(Math.abs(first-(frames[3][k]+frames[5][k]-base))<first*.02)
  }
  assert.ok(frames[1].triangles>0&&frames[1].triangles<frames[0].triangles/2)
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.httpServer.close()
}
