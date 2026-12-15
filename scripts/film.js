import {launch} from './browser.js'
import {build,preview} from 'vite'
import {existsSync,writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const folder='frames'
const outDir='node_modules/.film'
const options={build:{outDir},preview:{port:4175,strictPort:true}}
mkdirSync(folder,{recursive:true})
mkdirSync('video',{recursive:true})
if(!process.env.ENCODE_ONLY){
 await build(options)
 const server=await preview(options)
 const {browser,frame}=await launch(1080,1350,'http://localhost:4175/?record')
 try{
  for(let i=0;i<900;i++){
   const file=folder+'/'+String(i).padStart(4,'0')+'.jpg'
   if(existsSync(file)&&process.env.RESUME)continue
   writeFileSync(file,await frame(i/30,+(process.env.QUALITY||1)))
   if(i%15===0)console.log(i,new Date().toISOString())
  }
 }finally{await browser.close();server.httpServer.close()}
}
const result=spawnSync('ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate','30','-i','frames/%04d.jpg','-frames:v','900','-an','-map_metadata','-1','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','video/world-in-a-bottle.mp4'],{stdio:'inherit'})
if(result.status!==0)throw Error('FFmpeg failed')
