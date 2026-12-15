import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = 2 * Math.PI
const R = 14.6
const offset = .15
const wheelRadius = 2 * R / 98 // an integer number of turns per film
const speed = TAU / 8.8

// Integral of smoothstep. Each segment has zero velocity & acceleration at rest.
function run(s, duration, start, end) {
  const ramp = u => u ** 3 * (1 - .5 * u)
  if (s <= 0) return 0
  const length = duration - .5 * (start + end)
  if (s >= duration) return length
  if (s < start) return start * ramp(s / start)
  if (s > duration - end) return length - end * ramp((duration - s) / end)
  return s - start / 2
}

export function pose(t) {
  const time = (t % 30 + 30) % 30
  const s = time < 1 ? time + 30 : time
  const angle = offset + speed * (
    run(s - 2, 10, 1.4, 1) + run(s - 17, 5.7, 1.4, 1.2) + run(s - 25.5, 5.5, 1.2, 1)
  )
  return { x: R * Math.sin(angle), z: R * Math.cos(angle), angle }
}

// Lathe a series of rounded rectangular sections, used for the steel shell and arched roof.
function coachShape(sections) {
  const vertices = [], uv = [], ix = [], n = 24
  for (const [k, [y, l, w, r]] of sections.entries()) {
    for (let i = 0; i < n; ++i) {
      const c = Math.floor(i / 6)
      const a = Math.PI * .5 * (c + (i % 6) / 5)
      const x = (c === 0 || c === 3 ? 1 : -1) * (l - r) + r * Math.cos(a)
      const z = (c < 2 ? 1 : -1) * (w - r) + r * Math.sin(a)
      vertices.push(x, y, z)
      uv.push(x / 3 + z / 2, y + z * .5)
      const j = n * k + i, next = n * k + (i + 1) % n
      if (k) ix.push(j - n, j, next, next, next - n, j - n)
      if (i > 1 && !k) ix.push(0, j - 1, j)
      if (i > 1 && k === sections.length - 1) ix.push(n * k, j, j - 1)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(ix)
  const geo = shape.toNonIndexed()
  geo.computeVertexNormals()
  return geo
}

// Dynamic subassembly still draws once per shared material.
function weld(group) {
  const batches = new Map()
  group.updateMatrixWorld(true)
  const inverse = group.matrixWorld.clone().invert()
  group.traverse(m => {
    if (!m.isMesh) return
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld))
    if (!batches.has(m.material)) batches.set(m.material, [])
    batches.get(m.material).push(g)
  })
  group.clear()
  batches.forEach((parts, material) => {
    const mesh = new T.Mesh(mergeGeometries(parts, false), material)
    mesh.castShadow = mesh.receiveShadow = !material.transparent
    group.add(mesh)
    for (const g of parts) g.dispose()
  })
}

export function build({ root, mat, label, shadow, glow }) {
  const dark = mat(0x232529, 'metal'), iron = mat(0x545451, 'metal')
  const steel = mat(0xb1b1a6, 'metal'), brass = mat(0xcc9a55, 'metal')
  const teal = mat(0x08644e), green = mat(0x09483c), ivory = mat(0xffe2a1)
  const brown = mat(0x57321d, 'wood'), cable = mat(0x252326)
  const insulator = mat(0xd5d1b7), red = mat(0xbb3423)
  const lamp = mat(0xffdc91, 'bulb'), cabin = mat(0xffce79, 'light')
  const roof = mat(0x837f71, 'metal')
  const win = new T.MeshStandardMaterial({
    color: 0x648e92, transparent: true, opacity: .33, depthWrite: false,
    roughness: .18, metalness: .25, emissive: 0xffac47,
  })
  const cube = new T.BoxGeometry(), sphere = new T.SphereGeometry(1, 10, 7)
  const tube = new T.CylinderGeometry(1, 1, 1, 8)
  function put(p, g, m, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(g, m)
    mesh.position.set(x, y, z)
    p.add(mesh)
    return mesh
  }
  function box(p, m, x, y, z, l, h, w) {
    const mesh = put(p, cube, m, x, y, z)
    mesh.scale.set(l, h, w)
    return mesh
  }
  function ball(p, m, x, y, z, l, h, w) {
    const mesh = put(p, sphere, m, x, y, z)
    mesh.scale.set(l, h, w)
    return mesh
  }
  function rod(p, m, a, b, r) {
    const u = new T.Vector3(...a), v = new T.Vector3(...b)
    const pos = u.clone().lerp(v, .5)
    const seg = put(p, tube, m, pos.x, pos.y, pos.z)
    seg.scale.set(r, u.distanceTo(v), r)
    seg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize())
    return seg
  }
  function along(parent, a, radius = R) {
    const g = new T.Group()
    g.position.set(Math.sin(a) * radius, 0, Math.cos(a) * radius)
    g.rotation.y = a
    parent.add(g)
    return g
  }
  function sign(p, text, w, h, bg, ink, x, y, z, a = 0, vertical = false) {
    const g = label(text, w, h, bg, ink, vertical)
    g.position.set(x, y, z)
    g.rotation.y = a
    p.add(g)
  }

  // Steel heads with a darker foot, individually bolted sleepers and contact line.
  const gauge = .56
  function ring(m, r, bottom, top, width) {
    const h = width / 2
    const points = [[r + h,bottom],[r + h,top],[r - h,top],[r - h,bottom],[r + h,bottom]]
    put(root, new T.LatheGeometry(points.map(([x,y]) => new T.Vector2(x,y)), 320), m)
  }
  for (const s of [-1, 1]) {
    ring(iron, R + s * gauge, .033, .075, .115)
    ring(steel, R + s * gauge, .075, .09, .072)
  }
  for (let i = 0; i < 142; ++i) {
    const p = along(root, i * TAU / 142)
    box(p, i % 3 ? brown : mat(0x714d37, 'wood'), 0,.018,0,.21,.036,1.96)
    for (const s of [-1,1]) box(p, dark, 0,.039,s*gauge,.14,.035,.35)
  }
  ring(cable, R, 4.845, 4.865, .017)
  for (let i = 0; i < 10; ++i) {
    const p = along(root, .53 + i * (TAU - 1.06) / 9, 16.72)
    rod(p, green, [0,0,0],[0,5.34,0],.063)
    rod(p, iron, [0,0,0],[0,.51,0],.115)
    rod(p, brass, [0,.5,0],[0,.58,0],.095)
    rod(p, dark, [0,5.09,.13],[0,5.09,-2.27],.035)
    rod(p, dark, [0,4.01,0],[0,5.09,-1.47],.022)
    for (const z of [-2.12, -.13]) {
      rod(p, dark, [0,4.86,z],[0,5.23,z],.025)
      for (const y of [4.96,5.02,5.17]) rod(p, insulator,[0,y,z],[0,y+.045,z],.057)
    }
    ball(p, brass,0,5.35,0,.078,.082,.078)
  }
  for (let i = 0; i < 2; i++) {
    const stop = along(root, offset + .17 + i * Math.PI, 12.78)
    box(stop,iron,0,.24,0,.31,.2,.28)
    rod(stop,green,[0,.3,0],[0,2.75,0],.044)
    rod(stop,red,[0,2.55,-.04],[0,2.55,.04],.377)
    box(stop,ivory,0,1.65,0,.38,.72,.08)
    for (const s of [-1,1]) {
      const a = s === 1 ? 0 : Math.PI
      sign(stop, i ? '湯の坂' : '朝日町',.59,.29,'#fff0ce','#1d241e',0,2.55,s*.05,a)
      sign(stop,'電車のりば',.23,.66,'#fff0ce','#9a2d16',0,1.65,s*.05,a,true)
    }
  }

  const chassis = new T.Group()
  chassis.userData.dynamic = true
  root.add(chassis)
  const c = new T.Group()
  chassis.add(c)
  const slab = (material,b,t,x=3.86,z=1.1,r=.3) =>
    put(c, coachShape([[b,x,z,r],[t,x,z,r]]), material)
  // Recessed anti-climber, fenders and double belting on a pressed-steel body.
  slab(dark,.49,.71,3.71,.965,.27)
  slab(green,.68,.86)
  slab(teal,.85,1.6)
  slab(brass,.91,.939,3.87,1.113)
  slab(ivory,1.595,1.73)
  slab(green,1.63,1.665,3.874,1.113)
  slab(ivory,2.735,3.15)
  slab(teal,3.112,3.17,3.89,1.13)
  slab(dark,3.165,3.209,3.916,1.154)
  put(c, coachShape([[3.2,3.92,1.15,.36],[3.285,3.9,1.12,.35],[3.362,3.82,.96,.33],[3.433,3.63,.67,.25],[3.45,3.52,.27,.15]]),roof)
  for (const s of [-1,1]) {
    const a = s === 1 ? 0 : Math.PI
    // Window sash, split transoms and sliding door frames.
    put(c,new T.PlaneGeometry(7.21,1.02),win,0,2.23,s*1.062).rotation.y=a
    for (let j = -5; j <= 5; j++) {
      const x = j * .706
      box(c,ivory,x,2.23,s*1.055,.079,1.04,.09)
      for (const k of [-1,1]) box(c,brown,x+.046*k,2.23,s*1.067,.019,1.03,.046)
    }
    for (const [y,h] of [[1.76,.071],[2.49,.047],[2.722,.039]]) {
      box(c,brown,0,y,s*1.074,7.125,h,.04)
      box(c,brass,0,y+h*.5,s*1.078,7.135,.013,.047)
    }
    box(c,ivory,0,2.485,s*1.102,7.2,.032,.025)
    box(c,brass,0,1.89,s*.92,5.1,.033,.033)
    box(c,green,0,1.319,s*1.103,2.53,.446,.033)
    for (let i=-7;i<=7;i++){
      box(c,green,i*.365,1.565,s*1.105,.029,.029,.012)
      box(c,brass,i*.365,1.018,s*1.105,.018,.018,.014)
    }
    sign(c,'朝 日 電 氣 軌 道',2.48,.39,'#0a4f3f','#fff2b1',0,1.32,s*1.123,a)
    sign(c,'ワンマン',.881,.213,'#f0e1b8','#144238',-s*2,1.291,s*1.11,a)
    sign(c,'302',.65,.26,'#08644e','#fff6bd',s*2,1.27,s*1.107,a)
    for (const k of [-1,1]) {
      const x = k*3.145
      box(c,green,x,1.142,s*1.108,.781,.98,.037)
      box(c,teal,x,1.18,s*1.13,.694,.802,.018)
      for (const dx of [-.36,0,.36]) {
        box(c,dx === 0 ? brown : dark,x + dx,1.76,s*1.143,.025,2.14,.031)
        box(c,brass,x + dx,1.475,s*1.167,.022,.355,.028)
      }
      box(c,iron,x,.512,s*1.096,.85,.094,.26)
      box(c,steel,x,.551,s*1.23,.85,.03,.026)
      sign(c,k===s?'出口':'入口',.59,.212,k===s?'#a6341e':'#184f39','#fff5ca',x,2.955,s*1.11,a)
      // Curved corners, front & rear marker lamps.
      box(c,ivory,k*3.684,2.23,s*.945,.448,1.053,.194).rotation.y = s*k*.77
      box(c,ivory,k*3.797,2.23,s*.787,.125,1.046,.126)
      rod(c,brass,[k*3.85,1.21,s*.66],[k*3.92,1.21,s*.66],.096)
      rod(c,k>0?ivory:mat(0xff3621,'bulb'),[k*3.92,1.21,s*.66],[k*3.94,1.21,s*.66],.071)
      rod(c,steel,[k*3.922,1.76,s*.59],[k*3.922,1.76,s*.19],.015)
    }
    // Driver's three front windows and wipers.
    put(c,new T.PlaneGeometry(1.65,1.04),win,s*3.805,2.23,0).rotation.y=s*Math.PI/2
    for (const z of [-.768,-.328,.328,.768]) box(c,ivory,s*3.818,2.23,z,.084,1.06,.062)
    for (const y of [1.747,2.51,2.711]) box(c,brown,s*3.833,y,0,.049,.046,1.57)
    rod(c,dark,[s*3.89,1.76,.25],[s*3.89,2.17,-.135],.014)
    rod(c,dark,[s*3.89,1.9,-.135],[s*3.89,2.379,-.135],.013)
    box(c,dark,s*3.89,2.944,0,.1,.39,1.38)
    sign(c,'③　朝日町',1.289,.318,'#171d1a','#fff4c1',s*3.951,2.944,0,s*Math.PI/2)
    rod(c,dark,[s*3.85,1.32,0],[s*3.96,1.32,0],.218)
    rod(c,brass,[s*3.949,1.32,0],[s*4,1.32,0],.186)
    ball(c,s===1?lamp:ivory,s*4,1.32,0,.051,.147,.147)
    box(c,iron,s*3.883,.65,0,.24,.17,1.944)
    box(c,dark,s*4.01,.43,0,.44,.139,.17)
    box(c,dark,s*4.21,.43,0,.13,.23,.29)
    for (let i = -6; i <= 6; i++) {
      rod(c,iron,[s*3.922,.65,i*.127],[s*4.097,.22,i*.127],.025)
    }
    box(c,iron,s*4.086,.21,0,.087,.057,1.62)
    // Interior, strap handles and passengers.
    box(c,cabin,0,2.771,s*.6,6.9,.099,.19)
    box(c,green,0,1.48,s*.783,5.34,.591,.29)
    for (let k=-3;k<=3;k++) {
      const x = k*.67
      rod(c,brass,[x,2.69,s*.507],[x,2.42,s*.507],.011)
      put(c,new T.TorusGeometry(.077,.013,4,10),ivory,x,2.397,s*.507)
      if ((k+s)%3===0) continue
      const y = 2.032 + .06*Math.sin(k*2+s)
      const uniform = [green,red,iron,brown][(k+s+4)%4]
      ball(c,uniform,x,y-.318,s*.66,.182,.236,.135)
      ball(c,mat(0xd39769),x,y,s*.642,.116,.152,.113)
      ball(c,dark,x,y+.055,s*.692,.128,.128,.112)
      if (k % 2) box(c,ivory,x,y+.117,s*.663,.281,.038,.246)
    }
    // Conduit and ventilators.
    box(c,iron,0,3.366,s*.944,7.12,.033,.04)
    for (const x of [-2.95,-1.86,1.9,2.97]) {
      box(c,roof,x,3.455,s*.52,.76,.203,.436)
      box(c,steel,x,3.575,s*.52,.834,.056,.482)
      for (let i=-3;i<=3;i++) box(c,dark,x+i*.087,3.475,s*.745,.052,.103,.016)
    }
  }
  // Driver.
  box(c,dark,3.067,1.729,-.233,.328,.765,.351)
  ball(c,mat(0xd39769),3.137,2.171,-.233,.119,.152,.129)
  rod(c,dark,[3.13,2.239,-.233],[3.13,2.338,-.233],.157)
  box(c,dark,3.228,2.255,-.233,.21,.031,.231)
  box(c,brown,3.43,1.711,-.164,.259,.331,.853)

  // Diamond pantograph with sprung copper shoe.
  for (const s of [-1,1]) {
    for (const k of [-1,1]) {
      const z = s*.367
      rod(c,insulator,[k*.523,3.394,z],[k*.523,3.618,z],.096)
      rod(c,iron,[k*.523,3.603,z],[0,3.603,z],.036)
      rod(c,dark,[0,3.6,z],[k*.91,4.226,z],.043)
      rod(c,iron,[k*.91,4.226,z],[k*.217,4.781,z],.036)
      rod(c,brass,[k*.915,4.226,z],[k*.915,4.226,0],.028)
      rod(c,dark,[k*.217,4.781,0],[k*.217,4.781,s*.72],.027)
      rod(c,brass,[k*.217,4.824,0],[k*.217,4.824,s*.68],.022)
      rod(c,dark,[k*.217,4.781,s*.72],[k*.217,4.627,s*.865],.027)
    }
  }
  weld(c)

  const wheels = []
  const radius = Math.sqrt(R*R - 2.35**2)
  for (const s of [-1,1]) {
    const truck = new T.Group()
    truck.position.set(s*2.35,.09+wheelRadius,0)
    truck.rotation.y = Math.asin(s*2.35/R)
    chassis.add(truck)
    for (const k of [-1,1]) {
      box(truck,dark,0,.041,k*.72,1.62,.162,.146)
      box(truck,iron,0,.071,k*.811,.59,.181,.057)
      for (let j=-2;j<=2;j++) box(truck,dark,j*.116,.065,k*.844,.041,.134,.034)
    }
    weld(truck)
    for (const x of [-.54,.54]) {
      const wheel = new T.Group()
      wheel.position.set(x,0,0)
      truck.add(wheel)
      for (const k of [-1,1]) {
        const tyre = new T.CylinderGeometry(wheelRadius,wheelRadius,.172,22)
        put(wheel,tyre,steel,0,0,k*gauge).rotation.x = Math.PI/2
        rod(wheel,dark,[0,0,k*.64],[0,0,k*.663],.25)
        for (let j=0;j<4;j++) box(wheel,iron,0,0,k*.665,.463,.028,.03).rotation.z = j*Math.PI/4
        rod(wheel,steel,[0,0,k*.663],[0,0,k*.83],.079)
      }
      weld(wheel)
      wheels.push(wheel)
    }
  }
  chassis.add(shadow(0,.097,0,11.3,3.63,.91))
  chassis.add(glow(4.09,1.32,0,1.58,0xffb448,1.5))
  for (const s of [-1,1]) chassis.add(glow(-3.98,1.21,s*.66,.66,0xff4125,1.3))

  const spot = new T.SpotLight(0xffc479,0,10,.482,.62,1.6)
  spot.position.set(4.09,1.32,0)
  spot.target.position.set(8.77,.13,-1.68)
  chassis.add(spot,spot.target)
  return (t, hour, night) => {
    const {angle} = pose(t)
    chassis.position.set(radius*Math.sin(angle),0,radius*Math.cos(angle))
    chassis.rotation.y = angle
    for (const w of wheels) w.rotation.z = -angle*R/wheelRadius
    win.emissiveIntensity = .02 + 2.73*night
    spot.intensity = 9 + night*116
  }
}
