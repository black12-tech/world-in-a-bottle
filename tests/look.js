import {launch} from '../scripts/browser.js'
import fs from 'node:fs'
const {browser,page,frame}=await launch(+process.env.W||600,+process.env.H||750)
for(const t of process.argv.slice(2)){
 console.time(t)
 fs.writeFileSync('/tmp/test'+t+'.jpg',await frame(+t,+process.env.Q||0))
 console.timeEnd(t)
 console.log(await page.evaluate(()=>window.stats()))
}
await browser.close()
