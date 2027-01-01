/**
 * Programmes graphiques du globe (GLSL) : la Terre, les villes, les rayons de contact et le vaisseau.
 * Les teintes reprennent la palette du thème (bleu nuit, or), en valeurs de lumière 0 à 1.
 */
const HEAD = 'precision highp float;';
export const QUAD_VS = `${HEAD}
attribute vec2 a; uniform vec4 rect; uniform vec2 res; varying vec2 p;
void main(){ p=a; vec2 c=(rect.xy+(a*.5+.5)*rect.zw)/res; gl_Position=vec4(c*2.-1.,0.,1.); }`;

export const EARTH_FS = `${HEAD}
varying vec2 p;
uniform sampler2D zones, surface, lut;
uniform mat3 view;          // colonnes : est, nord, vers nous
uniform float isMap, zoom, line, lineOn, time, warm, px;
uniform vec2 latRange;
uniform vec3 hit;           // point éclairé par le vaisseau
uniform float ray;          // force de sa lumière
const float PI=3.14159265;
const vec2 S=vec2(2048.,1024.);
vec4 zone(vec2 uv){ float id=floor(texture2D(zones,uv).r*255.+.5); return texture2D(lut,vec2((id+.5)/256.,.5)); }
vec4 smoothZone(vec2 uv){
  vec2 t=uv*S-.5,i=floor(t),f=t-i;
  return mix(mix(zone((i+.5)/S),zone((i+vec2(1.5,.5))/S),f.x),mix(zone((i+vec2(.5,1.5))/S),zone((i+1.5)/S),f.x),f.y);
}
float hash(vec2 v){ return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 uv; float z=1., lat, lon, r=0., ang=9.;
  if(isMap>.5){
    lon=p.x*PI; lat=mix(latRange.x,latRange.y,p.y*.5+.5);
  } else {
    vec2 q=p*zoom; r=length(q);
    if(r>1.){
      float d=r-1.;
      vec3 halo=mix(vec3(.16,.42,1.),vec3(1.,.74,.36),warm*.55);
      float g=exp(-d*11.)*.62+exp(-d*70.)*.75;
      g*=smoothstep(zoom,1.05,r);
      vec3 c=halo*g; gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))); return;
    }
    z=sqrt(1.-r*r);
    vec3 e=view*vec3(q,z);
    lon=atan(e.y,e.x); lat=asin(clamp(e.z,-1.,1.));
    ang=acos(clamp(dot(e,hit),-1.,1.));
  }
  uv=vec2(lon/(2.*PI)+.5,.5-lat/PI);
  vec4 s=smoothZone(uv);
  vec3 tex=texture2D(surface,uv).rgb;
  float w=isMap>.5?1.5:1.3;
  vec4 a=zone(uv+vec2(w,0.)/S),b=zone(uv-vec2(w,0.)/S),c=zone(uv+vec2(0.,w)/S),d=zone(uv-vec2(0.,w)/S);
  vec4 hi=max(max(a,b),max(c,d)), lo=min(min(a,b),min(c,d)), edge=hi-lo;
  float land=s.b, past=land>.01?s.r/land:0., live=land>.01?s.g/land:0.;
  float relief=.62+tex.g*.78;

  vec3 sea=mix(vec3(.010,.026,.095),vec3(.022,.062,.205),z)+vec3(.035,.06,.13)*tex.b*(isMap>.5?.3:1.5);
  vec3 blue=vec3(.065,.185,.44)*(relief*1.25-.2);
  vec3 gold=vec3(.60,.385,.15)*(relief*1.25-.22);
  vec3 hot=vec3(.98,.70,.28)*(.25+.72*relief);
  vec3 ground=mix(mix(blue,gold,past),hot,live*.88);
  vec3 col=mix(sea,ground,land);

  // côtes et frontière lumineuse des pays en contact
  col+=mix(vec3(.13,.32,.72),vec3(.75,.48,.16),hi.r)*edge.b*(isMap>.5?.35:.5);
  col+=vec3(1.,.82,.45)*edge.g*.75;

  // lumières des villes, scintillement très lent
  float cell=hash(floor(uv*S/2.)), tw=.72+.28*sin(time*(.6+cell*1.3)+cell*40.);
  float l=(tex.r*.75+tex.r*tex.r*.8)*land*tw;
  col+=mix(vec3(.75,.84,1.),vec3(1.,.86,.55),max(past,live))*l*(isMap>.5?.1:.9+live*1.2);

  // méridien de la vague et voile doré qu'elle laisse derrière elle
  float m=mod(lon-line+PI,2.*PI)-PI, k=isMap>.5?1.:max(cos(lat),.02);
  float dist=abs(m)*k;
  col+=vec3(1.,.80,.46)*lineOn*(exp(-dist/(px*.9))*.95+exp(-dist*26.)*.20);
  // lumière diffusée par le vaisseau : tache chaude, ondes qui s'ouvrent, méridien ravivé
  if(ray>.01&&ang<1.7){
    vec3 w=vec3(1.,.74,.34)*ray;
    col+=w*(exp(-ang*ang*34.)*.34+exp(-dist/(px*1.6))*exp(-ang*2.6)*.7);
    for(int i=0;i<4;i++){ float f=fract(time*.13+float(i)*.25),R=f*1.25; col+=w*exp(-pow((ang-R)/(.010+.014*f),2.))*(1.-f)*(1.-f)*smoothstep(0.,.08,f)*.62; }
  }
  if(m>0.) col+=vec3(.55,.33,.10)*lineOn*exp(-m*2.6)*.30*(1.-land*.6);

  if(isMap<.5){
    float rim=1.-z;
    col*=mix(1.,.55,smoothstep(.45,1.,r*r));
    col+=mix(vec3(.12,.38,1.),vec3(1.,.70,.32),warm*.5)*(pow(rim,3.2)*.85+pow(rim,14.)*.7);
    col+=vec3(.05,.09,.2)*pow(max(dot(vec3(p*zoom,z),normalize(vec3(-.5,.65,.6))),0.),5.);
    gl_FragColor=vec4(col,1.);
    float aa=smoothstep(1.,1.-px*1.5,r); gl_FragColor.rgb=mix(vec3(.25,.55,1.),gl_FragColor.rgb,aa);
  } else {
    float f=smoothstep(1.,.93,abs(p.x))*smoothstep(1.,.86,abs(p.y));
    float al=max(land*.95,max(max(col.r,col.g),col.b)*.8); col*=mix(.8,1.,land);
    gl_FragColor=vec4(col*f,clamp(al,0.,1.)*f);
  }
}`;

const PLACE = `
uniform mat3 view; uniform vec2 res, center; uniform float radius, isMap; uniform vec4 mapRect; uniform vec2 latRange;
vec3 place(vec2 ll,float h,out vec3 n){
  vec3 e=vec3(cos(ll.y)*cos(ll.x),cos(ll.y)*sin(ll.x),sin(ll.y));
  n=vec3(dot(e,view[0]),dot(e,view[1]),dot(e,view[2]));
  vec2 c=center+n.xy*radius*h;
  if(isMap>.5) c=mapRect.xy+vec2(ll.x/6.2831853+.5,(ll.y-latRange.x)/(latRange.y-latRange.x))*mapRect.zw;
  return vec3(c/res*2.-1.,n.z);
}`;

export const CITY_VS = `${HEAD}
attribute vec3 city; attribute float state; uniform float dpr, time, scale; varying vec3 vn; varying vec2 v; varying float size, seed;${PLACE}
void main(){ vec3 q=place(city.xy,1.,vn); seed=city.z;
  float show=isMap>.5?1.:smoothstep(.02,.22,q.z);
  size=mix(9.,isMap>.5?30.:72.,smoothstep(0.,.15,state)); v=vec2(state,show);
  gl_PointSize=size*dpr*scale; gl_Position=vec4(q.xy,0.,show>0.?1.:0.); if(show<=0.) gl_Position=vec4(9.,9.,0.,1.); }`;
export const CITY_FS = `${HEAD}
uniform float isMap,time,crowd; varying vec3 vn; varying vec2 v; varying float size, seed;
void main(){
  vec2 q=(gl_PointCoord-.5)*size; q.y=-q.y;
  float r=length(q), live=v.x, tw=.72+.28*sin(time*(.8+seed)+seed*30.);
  // point permanent : une ville de la liste = un point net, toujours visible
  float R0=isMap>.5?1.25:1.9, dot0=smoothstep(R0+.6,R0-.5,r)*(1.-live);
  float core=exp(-r*r/(isMap>.5?1.1:1.9))*live+exp(-r*r/(isMap>.5?4.:11.))*.28*tw*(1.-live);
  vec3 c=mix(vec3(.80,.87,1.)*tw,vec3(1.,.93,.74)*1.3,live)*core*mix(1.,(isMap>.5?.6:.85)*(.35+.65*crowd),live);
  if(live>.01){
    float k=isMap>.5?.42:1.;
    c+=vec3(1.,.76,.36)*live*(exp(-r*r/(20.*k*k))*.55*crowd+exp(-r/(8.*k))*.26*crowd);
    // ondes qui s'ouvrent, posées à plat sur la sphère
    float t=isMap>.5?0.:dot(q,vn.xy)/max(vn.z,.25), e=sqrt(r*r+t*t), R=size*.47;
    for(int i=0;i<2;i++){ float a=fract(time*.24+seed+float(i)*.5);
      c+=vec3(1.,.83,.5)*live*crowd*exp(-pow((e-a*R)/(1.1+a),2.))*(1.-a)*(1.-a)*.75; }
    c*=smoothstep(size*.5,size*.36,r);
  }
  c+=vec3(.93,.96,1.)*dot0; gl_FragColor=vec4(c,dot0)*v.y;
}`;

export const BEAM_VS = `${HEAD}
attribute vec4 beam; attribute float state; uniform float dpr; varying vec3 v;${PLACE}
void main(){ vec3 n; vec3 q=place(beam.xy,1.+beam.w*.24*state,n);
  vec2 side=normalize(vec2(-n.y,n.x)+1e-5)*beam.z*2.2*dpr/res*2.;
  v=vec3(beam.z,beam.w,state*smoothstep(.0,.2,q.z)); gl_Position=vec4(q.xy+side,0.,1.); if(v.z<=.01) gl_Position=vec4(9.,9.,0.,1.); }`;
export const BEAM_FS = `${HEAD}
uniform float crowd; varying vec3 v;
void main(){ float a=exp(-v.x*v.x*5.)*pow(1.-v.y,1.6)*v.z*(.3+.4*crowd); gl_FragColor=vec4(vec3(1.,.86,.56)*a,0.); }`;

/** Vaisseau : image prise dans ship.png (8 x 4 inclinaisons, couleurs déjà multipliées par l'opacité), puis son faisceau. */
export const SHIP_VS = `${HEAD}
attribute vec2 a; uniform vec2 res, at, spin; uniform float size; varying vec2 v;
void main(){ v=a; vec2 q=a*size; gl_Position=vec4((at+vec2(q.x*spin.x-q.y*spin.y,q.x*spin.y+q.y*spin.x))/res*2.-1.,0.,1.); }`;
export const SHIP_FS = `${HEAD}
varying vec2 v; uniform sampler2D atlas; uniform float pose;
vec4 cell(float i){ vec2 c=vec2(mod(i,8.),floor(i/8.)); return texture2D(atlas,(c+clamp(vec2(v.x,-v.y)*.5+.5,.01,.99))/vec2(8.,4.)); }
void main(){ float i=floor(pose); gl_FragColor=mix(cell(i),cell(min(i+1.,31.)),pose-i); }`;
export const RAY_FS = `${HEAD}
varying vec2 v; uniform vec2 from, to; uniform float span, ray, time;   // en rayons du globe
void main(){
  vec2 p=v*span, d=to-from; float len=max(length(d),.001); d/=len;
  float t=dot(p-from,d)/len, s=abs(dot(p-from,vec2(-d.y,d.x)));
  float w=mix(.045,.17,clamp(t,0.,1.)), body=exp(-pow(s/w,2.)*1.6)*.62+exp(-pow(s/(w*.36),2.))*.55;
  float pulse=.82+.30*sin(t*16.-time*4.2);
  float a=body*pulse*smoothstep(-.03,.06,t)*pow(max(1.-t*.8,0.),.8)*(1.-smoothstep(.8,1.12,t));
  a+=exp(-dot(p-from,p-from)*420.)*.55;
  gl_FragColor=vec4(vec3(1.,.85,.54)*a*ray,0.);
}`;
