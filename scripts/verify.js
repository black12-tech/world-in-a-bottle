import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const file=process.argv[2]||'video/world-in-a-bottle.mp4'
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file]))
const v=probe.streams.find(s=>s.codec_type==='video')
assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,+v.nb_frames,+v.duration],['h264',1080,1350,'30/1',900,30])
assert.match(v.pix_fmt,/^yuvj?420p$/)
console.log(file, v.codec_name,v.width,v.height,v.avg_frame_rate,v.nb_frames,v.duration,probe.format.tags)
// Decode every frame and compare the end/start cut with the other frame deltas.
const stride=108*135
const data=execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-an','-vf','scale=108:135:flags=area','-pix_fmt','gray','-f','rawvideo','-'],{maxBuffer:16e6})
assert.equal(data.length,900*stride)
const changes=[]
for(let i=0;i<900;i++){
  let change=0,max=0
  for(let j=0;j<stride;j++){
    const k=i*stride+j
    max=Math.max(max,data[k])
    change+=Math.abs(data[k]-data[(k+stride)%data.length])
  }
  assert.ok(max>70,'Dark frame '+i)
  changes.push(change/stride)
}
const peak=Math.max(...changes)
console.log('Luma differences',{mean:changes.reduce((a,b)=>a+b)/900,max:peak,maxAt:changes.indexOf(peak),loop:changes[899]})
assert.ok(changes[899]<4)
