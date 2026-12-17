import * as T from 'three'

// Meridian samples in metres. Adjacent Bézier segments share a tangent.
function lathe(r, h, curves, segments = 176) {
  const points = [new T.Vector2(r, h)]
  for (const [count, ax, ay, bx, by, x, y] of curves) {
    const spline = new T.CubicBezierCurve(points.at(-1),
      new T.Vector2(ax, ay), new T.Vector2(bx, by), new T.Vector2(x, y))
    points.push(...spline.getPoints(count).slice(1))
  }
  return new T.LatheGeometry(points, segments)
}

function surface(kind) {
  const cork = kind === 'cork'
  const image = document.createElement('canvas')
  image.width = 1024
  image.height = cork ? 512 : 1024
  const c = image.getContext('2d')
  let seed = 1977
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  c.fillStyle = cork ? '#c28b57' : '#808000'
  c.fillRect(0, 0, image.width, image.height)
  if (cork) {
    // Scales, dark lenticels, and the pale fractured lower lips of the pores.
    for (let i = 0; i < 44000; i++) {
      const x = rand() * 1024, y = rand() * 512
      const size = 1 + 8 * rand() ** 4
      const deep = rand() < .09
      const w = size * (deep ? 1.6 : 1)
      c.save()
      c.translate(x, y)
      c.rotate((rand() - .5) * (deep ? .5 : 3))
      c.globalAlpha = rand() * (deep ? .96 : .33)
      c.fillStyle = '#ffe4af'
      if (deep) c.fillRect(0, size * .5, w, size * .27)
      c.fillStyle = deep ? '#32160b' : rand() > .55 ? '#663615' : '#ffe4af'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(w, size * rand() * .38)
      c.lineTo(.9 * w, size * .57)
      c.lineTo(.1 * w, size * .62)
      c.fill()
      c.restore()
    }
  } else {
    // RG normal noise, B isolated hairline abrasions.
    for (let i = 0; i < 500; i++) {
      const x = rand() * 1024, y = rand() * 1024
      c.strokeStyle = 'rgba(128,128,255,' + rand() + ')'
      c.lineWidth = rand() * .9
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 40 * (rand() - .5), y + 50 * (rand() - .5))
      c.stroke()
    }
  }
  const pixels = c.getImageData(0, 0, image.width, image.height)
  for (let j = 0; j < pixels.data.length; j += 4) {
    const grain = (rand() - .5) * (cork ? 45 : 250)
    pixels.data[j] += grain
    pixels.data[j+1] += cork ? grain : (rand() - .5) * 250
    if (cork) pixels.data[j+2] += grain
  }
  c.putImageData(pixels, 0, 0)
  const tex = new T.CanvasTexture(image)
  if (cork) {
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
  }
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

function stopper(scene) {
  const geo = lathe(.001, 27.65, [
    [1, 2,27.65, 5,27.65, 6.5,27.65],
    [4, 6.8,27.65, 6.9,27.76, 6.94,28.05],
    [2, 7,29, 7.14,32, 7.25,32.3],
    [3, 7.25,32.45, 7.31,32.5, 7.44,32.55],
    [2, 7.48,33, 7.64,35.1, 7.7,35.55],
    [6, 7.73,35.82, 7.56,36, 7.25,36],
    [3, 6,36, 3,36, .001,36]
  ])
  const { position, uv } = geo.attributes
  const colors = []
  for (let i=0; i<position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), y = position.getY(i)
    const ao = .11 + .89 * T.MathUtils.smoothstep(y, 31.5, 33.28)
    colors.push(ao,ao,ao)
    if (y > 35.75) uv.setXY(i, .5 + x/44, .5 + z/22)
    else uv.setY(i, y / 19)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const map = surface('cork')
  const obj = new T.Mesh(geo, new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .055, roughness: .89, vertexColors: true, transparent: true
  }))
  scene.add(obj)
  const key = new T.DirectionalLight(0xffebd3, 2.65)
  key.position.set(-6,6,4)
  const rim = new T.DirectionalLight(0xd8eeff, 3.4)
  rim.position.set(3,1,-3)
  scene.add(key, rim, new T.HemisphereLight(0xfffffe,0xb4a399,.38))
  return {obj,key}
}

const vertexShader = /* glsl */ `
varying vec3 p, n;
varying vec4 clip;
varying vec2 coord;
void main(){
  n = normal;
  p = position;
  coord = vec2(uv.x * 3., p.y / 38.);
  clip = projectionMatrix * viewMatrix * vec4(p, 1.);
  gl_Position = clip;
}
`

const fragmentShader = /* glsl */ `
varying vec3 p, n;
varying vec4 clip;
varying vec2 coord;
uniform sampler2D tWorld, tDepth, tGrain;
uniform float fade;
uniform sampler2D groveMap,houseMap;
uniform float villageLights;
uniform vec3 skyTint,sunTint,sunVector;
uniform mat4 project;
uniform vec2 nearFar;
float panel(float x, float center, float halfWidth, float penumbra) {
  return 1. - smoothstep(halfWidth, halfWidth + penumbra, abs(x - center));
}
vec2 reflectionUV(vec3 dir,float radius,float top,float height){
  float k=dot(p.xz,dir.xz),a=max(1.e-6,dot(dir.xz,dir.xz));
  vec3 hit=p+dir*(sqrt(k*k+a*(radius*radius-dot(p.xz,p.xz)))-k)/a;
  return vec2(.5+.15915494*atan(hit.x,-hit.z),1.-(1024.-1303.79729*hit.y/radius-top)/height);
}
vec3 studio(vec3 r, float rim, float y) {
  vec3 dir = normalize(vec3(cameraPosition.x, .0001, cameraPosition.z));
  vec3 right = vec3(dir.z, 0., -dir.x);
  float a = atan(dot(r, right),dot(r, dir)) + dot(dir, vec3(.19,0.,.1));
  float h = y + r.y * 28.;
  vec3 cool = vec3(.65,.86,1.);
  vec3 amber = vec3(1.,.84,.65);
  // Long side flags and varying falloff from large diffusers.
  float left = panel(h,18.,5.,26.);
  float rightLight = panel(h, 11., 4., 20.);
  vec3 light = cool * left * (
      6.5 * panel(a,-2.04,.009,.018)
    + 1.35 * panel(a,-1.93,.028,.075)
    + .48 * panel(a,-1.8,.07,.42)
    + 2.5 * panel(a,-2.54,.01,.08));
  light += amber * rightLight * (
      .42 * panel(a,1.72,.085,.32)
    + 3.7 * panel(a,2.31,.012,.026)
    + 1.2 * panel(a,2.41,.024,.115));
  float crown = smoothstep(.18,.89,r.y);
  light += vec3(.94,.97,1.) * (
      .16 * crown
    + 5.5 * panel(r.y,.89,.005,.043) * panel(a,-1.37,.22,.74)
    + 8.2 * panel(r.y,.76,.029,.078) * panel(a,1.72,.095,.27)
    + 1.7 * panel(r.y,-.58,.015,.02) * panel(a,-.4,1.1,1.7));
  light += mix(cool, amber, .5+.5*r.x) * (.052 + .061*rim*rim + 1.55*pow(rim,19.));
  float pool=pow(max(0.,dot(r,sunVector)),62.);
  // Intersect reflected rays with the same cylindrical scenery as the direct view.
  vec3 grove=textureLod(groveMap,reflectionUV(r,290.,413.,1024.),3.3).rgb;
  vec3 town=textureLod(houseMap,reflectionUV(r,510.,794.,768.),3.4).rgb;
  float canopy=smoothstep(-.22,.4,r.y)*(1.-grove.r);
  light+=(1.-grove.r)*town.b*villageLights*vec3(1.,.47,.19);
  light=light*(.86+.20*sunTint)+skyTint*(.17+.57*canopy)+sunTint*(3.3*pool);
  return light;
}
void main() {
  vec2 screen = clip.xy / clip.w * .5 + .5;
  float d = texture2D(tDepth,screen).r;
  float depth = nearFar.x * nearFar.y / (nearFar.y * (1.-d) + d * nearFar.x);
  if (depth < clip.w - .015) discard;
  vec3 ray = normalize(p - cameraPosition);
  vec3 noise = texture2D(tGrain,coord).rgb;
  vec2 ripple = (texture2D(tGrain,coord*.021).rg-.5)*.011
              + (texture2D(tGrain,coord*.11).rg-.5)*.004
              + (noise.rg-.5)*.0014;
  vec3 N = normalize(n + vec3(ripple, ripple.y));
  float mu = clamp(dot(-ray,N),0.,1.);
  float rim = 1.-mu;
  float fresnel = .043 + .957*pow(rim,5.);
  vec3 r = reflect(ray,N);
  float foot = 1.-smoothstep(-1.,.12,p.y);
  float neck = smoothstep(26.4,29.2,p.y);
  float thickness = .49 + 1.14 * foot + 1.55 * neck;
  vec3 refl = studio(r,rim,p.y) * fresnel;
  // The thick heel and rolled collar concentrate two studio strips.
  vec3 edgeLight = mix(vec3(.61,.88,1.), vec3(1.,.76,.45), .5 + .5*N.x);
  float arc = .11 + .89*pow(1.-abs(mu-.67), 5.);
  float glint = panel(p.y,-2.46, .025,.105) + .23*panel(p.y,-2.27,.04,.22);
  glint += .36 * panel(p.y,29.59, .007,.109);
  glint += .22 * panel(p.y,32.11, .026,.26);
  refl += edgeLight * glint * arc;
  refl += .16*edgeLight * foot * abs(N.y);
  refl += noise.b*(.017 + .15*refl);
  vec3 teal = vec3(.28,.72,.72);
  // Internal reflections around thick edges, including the apparent inner rim.
  float ring = panel(mu,.228,.0,.018);
  refl += teal * (.12*ring + .004*rim*rim + .007*foot + .009*neck);
  float opacity = fresnel + (1.-fresnel)*(.015*thickness + .25*foot + .16*neck);
  #ifdef INSIDE
    gl_FragColor = vec4(.6*refl * fade, min(1.,opacity) * fade);
  #else
    // Project the exit point of a locally parallel glass slab. Blend the
    // refraction into the rear layer only where the ray hits the miniature.
    vec3 tr = refract(ray, N, 1./1.518);
    vec3 exitPoint = p + tr * thickness / max(.5,dot(tr,-N));
    vec4 hit = project * vec4(exitPoint,1.);
    // Keep the central viewing cone sharp and preserve the contact lighting
    // already accumulated in the target. Ease into refraction before the edge.
    float grazing = rim + foot * .5;
    vec2 offset = (hit.xy / hit.w * .5 + .5 - screen) * smoothstep(.27,.55,grazing);
    vec2 uv = screen + offset;
    vec3 world = texture2D(tWorld, uv).rgb;
    #ifndef LOW
      world.r = texture2D(tWorld, uv - offset*.021).r;
      world.b = texture2D(tWorld, uv + offset*.021).b;
    #endif
    float worldY = cameraPosition.y + (p.y - cameraPosition.y)*depth/clip.w;
    float bend = smoothstep(.23,.32,grazing) * step(-2.96,worldY) * (1.-neck) * (1.-step(.999999,d));
    float transmission = bend * max(0.,1.-opacity);
    vec3 tint = exp(-vec3(.04,.009,.018)*thickness*(1.+2.*rim));
    gl_FragColor = vec4((refl + world * tint * transmission) * fade, min(1., opacity+transmission)*fade);
  #endif
}
`

export function build({scene,vista}) {
  const outer = lathe(15.2,-3,[
    [2,15.7,-3,16.4,-3,16.8,-2.97],
    [12,18.13,-2.86,18.51,-2.03,18.51,-.34],
    [4,18.51,4.45,18.45,14.8,18.46,19.44],
    [12,18.47,23.75,16.77,24.88,12.85,25.99],
    [10,10.8,26.58,8.18,26.82,8.18,28.62],
    [3,8.18,29,8.16,29.14,8.35,29.21],
    [6,8.75,29.35,9.28,29.26,9.34,29.94],
    [4,9.36,30.32,9.36,31.04,9.34,31.66],
    [8,9.32,32.27,9.05,32.48,8.57,32.5],
    [3,8.18,32.52,7.89,32.52,7.6,32.49],
    [5,7.37,32.48,7.27,32.31,7.27,32.11]
  ])
  const inner = lathe(7.27,32.11,[
    [3,7.27,31.3,7.22,29.88,7.26,28.6],
    [9,7.32,26.36,10.6,25.93,12.76,25.33],
    [12,16.12,24.41,18.,23.3,18.,19.55],
    [4,18.,13.33,18.,3.08,18.,.27],
    [8,18.,-.92,17.44,-1.41,16.7,-1.45]
  ])
  const {obj:plug,key}=stopper(scene)
  const uniforms = {
    tWorld:{value:null},tDepth:{value:null},
    groveMap:vista.mesh.material.uniforms.trees,
    houseMap:vista.mesh.material.uniforms.town,
    villageLights:{value:0},
    tGrain: { value: surface('glass') },
    nearFar: { value: new T.Vector2() },
    project: { value: new T.Matrix4() },
    skyTint:{value:new T.Color()},sunTint:{value:new T.Color()},sunVector:{value:new T.Vector3()},
    fade: { value: 1 }
  }
  for (const geo of [inner,outer]) {
    const material = new T.ShaderMaterial({
      uniforms, vertexShader, fragmentShader,
      defines: { INSIDE: geo===inner },
      transparent: true, premultipliedAlpha: true
    })
    const mesh = new T.Mesh(geo,material)
    mesh.renderOrder = geo === inner ? 1 : 2
    scene.add(mesh)
  }
  return (camera, fade, {day,night,dawn,dusk,phase,elev}, source) => {
    uniforms.tWorld.value=source.texture
    uniforms.tDepth.value=source.depthTexture
    uniforms.skyTint.value.setRGB(.016+.24*day+.15*dawn+.32*dusk,.026+.26*day+.25*dawn+.13*dusk,.062+.24*day+.34*dawn)
    uniforms.sunTint.value.setRGB(.18+.65*day+.88*dusk,.22+.57*day+.29*dusk,.37+.27*day+.42*dawn)
    uniforms.sunVector.value.set(-Math.cos(phase)*.49,.032+Math.max(0,elev)*.7,-1).normalize()
    uniforms.villageLights.value=night
    key.color.setRGB(.65+.35*day+.39*dusk,.68+.19*day,.91-.24*day-.46*dusk)
    key.intensity=1.63+.94*day+.8*dawn
    uniforms.fade.value = plug.material.opacity = fade
    uniforms.nearFar.value.set(camera.near, camera.far)
    uniforms.project.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    scene.visible = fade > .001
  }
}
