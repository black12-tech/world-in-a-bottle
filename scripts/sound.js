import {soundscape,rate} from '../src/audio.js'
import {spawnSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'

mkdirSync('frames',{recursive:true})
const audio='frames/ambience.f32'
writeFileSync(audio,Buffer.from(soundscape().buffer))
const compact=process.argv.includes('--compact')
const picture=compact?['-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-color_range','tv','-c:v','libx264','-preset','veryfast','-crf','18','-maxrate','12M','-bufsize','18M','-pix_fmt','yuv420p']:['-c:v','copy']
const output=compact?'video/world-in-a-bottle-x.mp4':'video/world-in-a-bottle-sound.mp4'
const result=spawnSync('ffmpeg',['-y','-nostdin','-loglevel','error','-i','video/world-in-a-bottle.mp4',
  '-f','f32le','-ar',String(rate),'-ac','1','-i',audio,'-map_metadata','-1',...picture,
  '-ar','48000','-ac','2','-c:a','aac','-b:a','160k','-movflags','+faststart',output],{stdio:'inherit'})
if(result.status!==0)throw Error('Sound export failed')
