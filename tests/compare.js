import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const server=await preview({preview:{port:4188,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const page=await browser.newPage({viewport:{width:1200,height:930}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto('http://localhost:4188/comparison.html')
  await page.context().setOffline(true)
  const selector=page.locator('select')
  const n=await page.locator('option').count()
  assert.equal(n,21)
  for(let i=0;i<n;i++){
    await selector.selectOption(String(i))
    const sizes=await page.evaluate(async()=>Promise.all(Array.from(document.images,async img=>{
      await img.decode()
      return [img.naturalWidth,img.naturalHeight]
    })))
    assert.deepEqual(sizes[0],sizes[1])
    assert.ok(sizes[0][0]>0&&sizes[0][1]>0)
  }
  await page.locator('#next').click()
  assert.equal(await selector.inputValue(),'0')
  for(const pos of [0,100,50]){
    await page.locator('[data-pos="'+pos+'"]').click()
    assert.equal(await page.locator('#range').inputValue(),String(pos))
  }
  mkdirSync('screenshots/controls',{recursive:true})
  await page.screenshot({path:'screenshots/controls/comparison.jpg',quality:95})
  await page.setViewportSize({width:390,height:844})
  await page.locator('#prev').click()
  await page.locator('figure.tall').waitFor()
  await page.locator('#range').focus()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator('#range').inputValue(),'49')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  assert.deepEqual(errors,[])
  console.log(n,'matched photographs per version, navigation, split and mobile layout OK')
}finally{
  await browser.close()
  server.httpServer.close()
}
