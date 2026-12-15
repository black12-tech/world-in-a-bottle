import {chromium} from 'playwright-core'
export async function launch(width,height,url='http://localhost:5173/?record'){
  const gl=process.env.GL
  const browser=await chromium.launch({
    headless:!gl,executablePath:process.env.CHROME||'/usr/bin/chromium',
    args:[...(gl?['--use-gl=angle','--use-angle=gl','--ozone-platform=x11']:[]),
      '--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist']
  })
  const errors=[]
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:true})
  page.on('console',m=>{
    if(m.type()==='error')errors.push(m.text())
    if(m.type()!=='debug')console.log(m.text().slice(0,1800))
  })
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
  await page.goto(url)
  await page.waitForFunction(()=>!!window.shot||document.querySelector('#loading.done'),null,{timeout:120000})
  console.log(await page.evaluate(()=>{
    const g=document.querySelector('canvas').getContext('webgl2')
    const debug=g.getExtension('WEBGL_debug_renderer_info')
    return debug&&g.getParameter(debug.UNMASKED_RENDERER_WEBGL)
  }))
  const frame=async(...args)=>Buffer.from((await page.evaluate(a=>window.shot(...a),args)).split(',')[1],'base64')
  return {browser,page,frame,errors}
}
