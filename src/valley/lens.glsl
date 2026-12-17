// WORLD IN A BOTTLE — soft light across the valley
varying vec3 direction;
uniform vec3 eye,sunDir,lens;
uniform vec4 season;
uniform sampler2D hills,town,trees,aperture;

const float scale=1303.79729; // 8192 / tau
// Intersect the sightline with concentric cylinders, returning coordinates
// in the offline camera's 8192-wide raster. A full turn wraps at the seam.
vec2 layer(vec3 d,float radius){
  float a=max(1.e-6,dot(d.xz,d.xz));
  float k=dot(eye.xz,d.xz);
  float s=(sqrt(max(0.,k*k+a*(radius*radius-dot(eye.xz,eye.xz))))-k)/a;
  vec3 hit=eye+s*d;
  return vec2(.5+.159154943*atan(hit.x,-hit.z),1024.-scale*hit.y/radius);
}
vec2 atlas(vec2 hit,float top,float height){
  return vec2(hit.x,1.-(hit.y-top)/height);
}

// The finite aperture is integrated over a prefiltered, premultiplied
// radiance field. Only high frequencies use the second ring of taps.
vec3 disc(sampler2D field,vec2 uv,float height,float radius){
  float base=max(0.,log2(radius*.95)-lens.y);
  vec2 offset=radius/vec2(8192.,height);
  if(lens.z<.5){
    // Rotate the four-tap footprint to keep steep branches free of
    // horizontal and vertical bands, even when the map is magnified.
    vec2 a=offset*vec2(.68,.32), b=offset*vec2(-.32,.68);
    return .25*(textureLod(field,uv+a,base).rgb+textureLod(field,uv-a,base).rgb+
                textureLod(field,uv+b,base).rgb+textureLod(field,uv-b,base).rgb);
  }
  vec3 col=textureLod(field,uv,base).rgb;
  vec2 v=vec2(.96,.28);
  for(int i=0;i<6;i++){
    col+=textureLod(field,uv+offset*v,base).rgb;
    v=mat2(.5,.8660254,-.8660254,.5)*v;
  }
  if(lens.z>1.5){
    v=vec2(.475,.274);
    for(int i=0;i<6;i++){
      col+=textureLod(field,uv+offset*v,base-.25).rgb;
      v=mat2(.5,.8660254,-.8660254,.5)*v;
    }
    return col/13.;
  }
  return col/7.;
}
// Keep the round cores of the precomputed highlights. Scatter a small
// fraction of their energy into a wider skirt in linear light, before
// foreground occlusion. Both samples wrap seamlessly at the meridian.
vec3 highlight(vec2 uv,float lod,float scatter){
  vec3 core=textureLod(aperture,uv,lod).rgb;
  vec3 halo=textureLod(aperture,uv,lod+2.15).rgb;
  return mix(core,halo,scatter);
}

void main(){
  vec3 d=normalize(direction);
  float day=season.x,night=season.y,dawn=season.z,dusk=season.w;
  float light=max(day,.68*dawn+.58*dusk);
  float sun=max(0.,dot(d,sunDir));
  float flare=pow(sun,28.);
  float beam=pow(sun,5.);
  float elevation=smoothstep(-.055,.235,d.y);
  vec3 pearl=mix(vec3(.014,.022,.056),vec3(.81,.78,.65),light);
  pearl=mix(pearl,vec3(.37,.59,.84),dawn);
  pearl=mix(pearl,vec3(1.03,.409,.128),dusk);
  vec3 zenith=mix(vec3(.001,.004,.015),vec3(.099,.292,.478),light);
  zenith=mix(zenith,vec3(.049,.182,.342),dawn);
  zenith=mix(zenith,vec3(.158,.079,.164),dusk);
  vec3 sky=mix(pearl,zenith,elevation);
  vec3 sunlight=light*mix(mix(vec3(1.,.83,.57),vec3(.72,.88,1.),dawn*.82),vec3(1.,.365,.059),dusk);

  // A little more depth of field under the midday sun. The opening
  // changes continuously with the same twilight curves as the town.
  float opening=clamp(.50*dawn+.64*dusk+.84*night,0.,1.);
  float defocus=lens.x;
  vec2 ridge=layer(d,1520.);
  vec3 air=textureLod(hills,atlas(ridge,113.,1536.),1.62+.39*opening+1.31*defocus).rgb;
  sky=mix(sky,pearl*1.23,air.r*.81);
  sky+=sunlight*(.38*flare+.77*pow(sun,360.));
  vec3 haze=mix(vec3(.006,.011,.026),vec3(.093,.15,.154),light);
  haze=mix(haze,vec3(.19,.084,.064),dusk);
  float rangeFade=clamp(air.g*1.1,0.,1.);
  vec3 col=mix(sky,haze,pow(rangeFade,1.05));
  col+=air.b*(.064+.081*beam)*sunlight*rangeFade;

  // Variable circle of confusion: the eye focuses from the whole bottle
  // down to a miniature at street level as the camera comes closer.
  vec2 village=layer(d,510.);
  vec2 woods=layer(d,290.);
  // Keep branches legible against the softer roofs. Ease back into
  // the original close-up blur as the camera travels into the bottle.
  float roofsRadius=mix(6.55+1.93*opening,20.6,defocus);
  float treeRadius=mix(4.21+.64*opening,18.75,defocus);
  vec3 wall=disc(town,atlas(village,794.,768.),768.,roofsRadius);
  vec3 leaf=disc(trees,atlas(woods,413.,1024.),1024.,treeRadius);
  float relight=.75+.25*beam;
  vec3 eave=mix(vec3(.002,.004,.011),vec3(.017,.035,.045),light);
  vec3 plaster=mix(vec3(.011,.022,.05),vec3(.435,.353,.24),light);
  plaster=mix(plaster,vec3(.455,.146,.043),dusk);
  vec3 street=wall.r*eave+wall.g*relight*plaster;
  street=mix(street,haze*wall.r,.14);
  float litWindows=smoothstep(.06,.91,night);
  vec2 windowUV=atlas(village,474.,1024.);
  vec3 city=highlight(windowUV,mix(.8+.23*opening,2.9,defocus),.19);
  vec3 amber=vec3(1.,.367,.094);
  street+=litWindows*amber*pow(max(0.,wall.b-.017),1.25)*.31;
  col=col*(1.-wall.r)+street;
  col+=litWindows*(amber*city.r*.97+vec3(.44,.55,.56)*city.b*.51);

  vec3 shade=mix(vec3(.0009,.002,.006),vec3(.007,.024,.02),light);
  vec3 green=mix(vec3(.002,.007,.014),vec3(.077,.147,.046),light);
  green=mix(green,vec3(.22,.098,.021),dusk);
  // The foreground bank hides the lower rows of houses, even at low
  // elevations where the polished base no longer covers the horizon.
  float bank=smoothstep(1228.,1312.,woods.y);
  vec3 earth=mix(shade*1.55,shade*.64,smoothstep(1280.,1520.,woods.y));
  col=mix(col,earth,bank);
  vec3 forest=shade*leaf.r+green*leaf.g*1.13;
  vec3 gold=mix(vec3(.66,.86,.21),vec3(1.,.48,.077),dusk);
  forest+=gold*leaf.b*(.39+.36*beam)*light;
  forest+=leaf.r*sunlight*(.012+.034*flare);
  col=col*(1.-leaf.r)+forest;
  float glints=highlight(atlas(woods,413.,1024.),mix(.66+.19*opening,2.97,defocus),.12).g;
  col+=sunlight*glints*(.45+.7*beam);
  col+=sunlight*(.141*flare+.027*beam);
  col+=sunlight*(.42*pow(sun,112.)+.043*beam)*smoothstep(-.22,.05,d.y);
  col=mix(shade*.4,col,smoothstep(-.54,-.18,d.y));
  gl_FragColor=vec4(col,1.);
}
