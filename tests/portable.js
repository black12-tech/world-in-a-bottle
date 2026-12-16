import {launch} from '../scripts/browser.js'
import {preview} from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const server=await preview({preview:{port:4182,strictPort:true}})
const url='http://localhost:4182/world-in-a-bottle.html?record'
const {browser,page,frame,errors}=await launch(1240,1000,url)
try{
  await page.context().setOffline(true)
  for(const [name,t,q,mode,params] of [
    ['glass',.8,2,'free',{yaw:-.22,pitch:.146,zoom:1.13}],
    ['back',6.75,1,'free',{yaw:3.42,pitch:.48,zoom:2.23}],
    ['bridge',7.4,1,'free',{yaw:1.31,pitch:.29,zoom:5.55}],
    ['tram',14.375,2,'film'],
    ['people',19.45,1,'film'],
    ['night',28.6,2,'free',{yaw:-.09,pitch:.261,zoom:1.09}]
  ]){
    if(process.env.STILL&&name!==process.env.STILL)continue
    fs.mkdirSync('screenshots/portable',{recursive:true})
    fs.writeFileSync('screenshots/portable/'+name+'.jpg',await frame(t,q,mode,params))
    console.log(name,await page.evaluate(()=>window.stats()))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
