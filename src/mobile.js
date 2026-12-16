// The mirror is smaller than the main view. Keep the door panels and lights,
// but omit lettering, fine wind sprites and other subpixel geometry there.
export function detailLayers(scene,camera){
  camera.layers.enable(1)
  const casters=[]
  scene.traverse(obj=>{
    if(!obj.isMesh&&!obj.isSprite&&!obj.isPoints)return
    const m=obj.material
    const isLabel=!!m.emissiveMap
    // Three.js derives shadow visibility from the active camera layers.
    // Keep casters in both views so cached and fresh passes agree.
    if(isLabel||(!obj.castShadow&&(obj.isSprite||obj.isPoints||m.isMeshBasicMaterial)))
      obj.layers.set(1)
    if(isLabel&&obj.castShadow)casters.push(obj)
  })
  return mobile=>{for(const mesh of casters)mesh.castShadow=!mobile}
}

// Adapt only after sustained pressure. Ignore tab switches, startup, paused
// frames and orientation changes. Use separate thresholds to avoid oscillation.
export function resolutionControl(){
  const levels=[.78,.89,1]
  let level=2, elapsed=0, count=0
  function clear(){elapsed=count=0}
  function reset(){level=2;clear()}
  function measure(dt){
    if(dt<=0||dt>.35){clear();return false}
    elapsed+=dt;count++
    if(elapsed<3||count<36)return false
    const fps=count/elapsed
    const previous=level
    if(fps<23&&level>0)level--
    if(fps>46&&level<2)level++
    clear()
    return level!==previous
  }
  return {get scale(){return levels[level]},measure,reset}
}
