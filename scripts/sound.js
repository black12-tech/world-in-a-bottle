import {soundscape,rate} from '../src/audio.js'
import {spawnSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'

mkdirSync('frames',{recursive:true})
const audio='frames/refined-ambience.f32'
writeFileSync(audio,Buffer.from(soundscape().buffer))
const output='video/refined-x.mp4'
const result=spawnSync('ffmpeg',['-y','-nostdin','-loglevel','error','-i','video/refined-silent.mp4',
  '-f','f32le','-ar',String(rate),'-ac','1','-i',audio,'-map_metadata','-1','-c:v','copy',
  '-ar','48000','-ac','2','-c:a','aac','-b:a','160k','-movflags','+faststart',output],{stdio:'inherit'})
if(result.status!==0)throw Error('Sound export failed')
