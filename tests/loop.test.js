import assert from 'node:assert/strict'
import {test} from 'node:test'
import {PerspectiveCamera} from 'three'
import {pose} from '../src/tram.js'
import {film,tour} from '../src/camera.js'
import {soundscape} from '../src/audio.js'

test('Tram stays on the circular track with two stations',()=>{
  const stops=[1.4,12.25,23.1]
  for(const t of stops)assert.deepEqual(pose(t),pose(t+.125))
  for(let i=0;i<900;i++){
    const a=pose(i/30),b=pose((i+1)/30)
    assert.ok(Math.abs(Math.hypot(a.x,a.z)-14.6)<1e-6)
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.349)
  }
})
for(const lens of [film,tour])test(lens.name+' closes smoothly at frame 900',()=>{
  for(const aspect of [.46,.8,16/9]){
    const c=new PerspectiveCamera(31,aspect,.18,260)
    const start=lens(c,0),first=c.clone()
    for(let i=1;i<=900;i++){
      const last=c.clone(),opacity=lens(c,i/30)
      assert.ok(opacity>=0&&opacity<=1)
      assert.ok(c.position.distanceTo(last.position)<1.9)
      assert.ok(c.quaternion.angleTo(last.quaternion)<.09)
      if(i===900){
        assert.equal(opacity,start)
        assert.ok(c.position.distanceTo(first.position)<1e-6)
        assert.ok(c.quaternion.angleTo(first.quaternion)<1e-6)
      }
    }
  }
})
test('Audio is bounded and non-silent',()=>{
  let peak=0
  for(const v of soundscape())peak=Math.max(Math.abs(v),peak)
  assert.ok(peak<1&&peak>.01)
})

import {resolutionControl} from '../src/mobile.js'
test('Mobile resolution responds only to a sustained frame-time change',()=>{
  const monitor=resolutionControl()
  const tick=(frames,dt)=>{for(let i=0;i<frames;i++)monitor.measure(dt)}
  tick(1,3)
  tick(36,1/18)
  assert.equal(monitor.scale,1)
  tick(24,1/18)
  assert.equal(monitor.scale,.89)
  tick(80,1/20)
  assert.equal(monitor.scale,.78)
  tick(120,1/30)
  assert.equal(monitor.scale,.78)
  tick(600,1/60)
  assert.equal(monitor.scale,1)
})
