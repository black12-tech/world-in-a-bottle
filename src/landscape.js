import * as T from 'three'
import hills from './valley/hills.webp'
import aperture from './valley/aperture.webp'
import trees from './valley/trees.webp'
import roofs from './valley/roofs.webp'
import littleTrees from './valley/trees-small.webp'
import littleRoofs from './valley/roofs-small.webp'
import fragmentShader from './valley/lens.glsl?raw'

// The atlases are radiometric data in RGB channels. Leave color space
// conversion to the final compositing pass. No browser-dependent blur.
async function texture(url){
  const map=await new T.TextureLoader().loadAsync(url)
  map.wrapS=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  return map
}
export function build(maxSize){
  const uniforms={
    lensMatrix:{value:new T.Matrix4()},eye:{value:new T.Vector3()},
    hills:{value:null},town:{value:null},trees:{value:null},aperture:{value:null},
    lens:{value:new T.Vector3()},season:{value:new T.Vector4()},sunDir:{value:new T.Vector3()}
  }
  let loaded=null,requested=null,pending
  const distanceMaps=Promise.all([texture(hills),texture(aperture)]).then(([sky,points])=>{
    uniforms.hills.value=sky
    uniforms.aperture.value=points
  })
  function prepare(q){
    const large=q>0&&maxSize>=8192
    if(requested===large)return pending
    requested=large
    if(loaded===large)return pending=Promise.resolve()
    const job=Promise.all([texture(large?trees:littleTrees),texture(large?roofs:littleRoofs),distanceMaps])
      .then(([forest,homes])=>{
        if(job!==pending){forest.dispose();homes.dispose();return}
        for(const [u,map] of [[uniforms.trees,forest],[uniforms.town,homes]]){
          u.value?.dispose()
          u.value=map
        }
        loaded=large
      })
    return pending=job
  }
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 direction;
      uniform mat4 lensMatrix;
      void main(){
        gl_Position=vec4(position.xy,1.,1.);
        direction=(lensMatrix*gl_Position).xyz;
      }`,
    fragmentShader
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
  mesh.frustumCulled=false
  mesh.renderOrder=-1000
  return {mesh,prepare,update(camera,{day,night,dawn,dusk,phase,elev},q){
    camera.updateMatrixWorld()
    uniforms.lensMatrix.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
    uniforms.season.value.set(day,night,dawn,dusk)
    uniforms.sunDir.value.set(-Math.cos(phase)*.49,.032+Math.max(0,elev)*.7,-1).normalize()
    const focus=camera.position.length()
    uniforms.lens.value.set(1-T.MathUtils.smoothstep(focus,23,102),loaded?0:1,q)
  }}
}
