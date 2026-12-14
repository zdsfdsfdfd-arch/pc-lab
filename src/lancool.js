import * as T from 'three'

// The front folds back 31 mm at the shoulders. I/O and handles share this plane.
// Coordinates across the face are measured from the power key, in millimetres.
const halfPi=Math.PI/2, rise=17.5, run=31, length=Math.hypot(run,rise), slope=Math.atan2(run,rise)
const components={
 color:[7.5,8.6,.85], effect:[7.5,8.6,.85], audio:[6.8,6.8,3.4], reset:[7.4,7.4,3.7],
 usb:[6.7,14,.64], typec:[4.1,10.1,2.04]
}
export const colors3=[
 [0xff909c,'Коралловый'],[0xffae39,'Янтарный'],[0x40efb2,'Зелёный'],[0x47deff,'Голубой'],
 [0x6085ff,'Синий'],[0xc39aff,'Сиреневый'],[0xf6faff,'Белый']
]
export const effects3=['Один цвет','Градиент','Радуга','Дыхание','Бегущие огни','Волна','Перелив','Синхронизация с платой']
// A luminous layer in front of each physical rotor. The rest of the scene
// only needs to redraw over time when an animated effect is selected.
const diffuserMap=new Map()
function dynamicLight(index,pattern,tone){
 const id=[index,pattern,tone].join()
 if(!diffuserMap.has(id)){
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.FrontSide,
   uniforms:{timeSec:{value:.7},index3:{value:index},effect:{value:pattern},tint:{value:new T.Color(colors3[tone][0])}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
    varying vec2 v;
    uniform vec3 tint;
    uniform float timeSec,index3,effect;
    vec3 spectrum(float t){
     vec3 phase=vec3(0.,-2.094395,2.094395)+6.283185*t;
     return .045+.955*pow(max(vec3(0.),.5+.5*cos(phase)),vec3(1.8));
    }
    void main(){
     vec2 p=v-.5;
     float d=length(p);
     float angle=atan(p.y,p.x+.00001);
     float y=index3-v.y;
     float intensity=1.;
     vec3 col=tint;
     if(effect<2.5)col=spectrum(angle*.159155+timeSec*.14+index3*.15);
     else if(effect<3.5)intensity=.1+.9*(.5+.5*sin(timeSec*2.1));
     else if(effect<4.5)intensity=.12+.88*pow(.5+.5*cos(2.*angle-4.7*timeSec+index3),2.);
     else if(effect<5.5)intensity=.1+.9*(.5+.5*cos(y*2.6-timeSec*3.6));
     else col=spectrum(timeSec*.13+y*.22);
     float ring=1.-smoothstep(.003,.115,abs(d-.137));
     col=mix(col,vec3(1.),ring*.94)*intensity;
     float a=mix(.26,.72,smoothstep(.015,.115,d))+.23*ring-.19*smoothstep(.32,.76,d);
     gl_FragColor=vec4(col,a+(1.-intensity)*.18);
     #include <colorspace_fragment>
    }`
  })
  material.userData.order=2
  material.userData.moving=true
  material.onBeforeRender=()=>{material.uniforms.timeSec.value=window.matchMedia('(prefers-reduced-motion: reduce)').matches?.74:performance.now()*.001}
  diffuserMap.set(id,material)
 }
 return diffuserMap.get(id)
}
const shape=pts=>new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
const prism=(path,depth,bevel=0)=>{
 const geo=new T.ExtrudeGeometry(path,{depth,bevelEnabled:!!bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:10})
 geo.userData.temp=true
 return geo
}
const slot=(x,y,w,h,r)=>{
 const p=new T.Shape(),a=x-w/2,b=y-h/2,c=x+w/2,d=y+h/2
 p.moveTo(a+r,b);p.lineTo(c-r,b);p.quadraticCurveTo(c,b,c,b+r)
 p.lineTo(c,d-r);p.quadraticCurveTo(c,d,c-r,d)
 p.lineTo(a+r,d);p.quadraticCurveTo(a,d,a,d-r)
 p.lineTo(a,b+r);p.quadraticCurveTo(a,b,a+r,b)
 return p
}
const cut=(k,x)=>{
 if(k==='power')return shape([[x-12.9,5.7],[x+12.9,5.7],[x+10.25,-3.46],[x,-5.78],[x-10.25,-3.46]])
 if(k==='reset'||k==='audio'){
  const p=new T.Shape()
  p.absarc(x,0,components[k][2],0,2*Math.PI)
  return p
 }
 return slot(x,0,...components[k])
}
const powerProfile=(s=1)=>shape([[-11.55*s,4.6*s],[11.55*s,4.6*s],[9.33*s,-2.67*s],[0,-4.68*s],[-9.33*s,-2.67*s]])
const matt=(color,emissive,specular=0x151516)=>new T.MeshPhongMaterial({color,emissive,specular,shininess:38})
const paints=[
 {enamel:matt(0x343437,0x060607),grip:matt(0x47474a,0x040405,0x343439),key:matt(0x363637,0x070708),inset:0x101114,gap:0x07090e,etch:'#c1c5cc',base:0x15161a},
 {enamel:matt(0xe7e2d5,0x484844),grip:matt(0xf6f1e6,0x8e8b86,0x121212),key:matt(0xe8e4d7,0x7e7a74),inset:0xb1b0b1,gap:0x666870,etch:'#83868b',base:0xafaead}
]
const railWhite=matt(0xc6c5c2,0xb6b3b0,0x080808)
const aluminium=matt(0x9699a2,0x323132,0x77787b)
const voidMat=new T.MeshBasicMaterial({color:0x090b0c})
const ink=0x181a1d
export function lancoolIII({group,box,circ,torus,plane,mesh,label,light,tex,rotor,portNames}){
 function connector(p,k,w,active){
  const {key,inset,gap,etch}=paints[+w]
  if(k==='power'){
   mesh(p,prism(powerProfile(1.105),.63),active?light(w?0xb0d2de:0x79cde7):inset,0,0,-1.32)
   mesh(p,prism(powerProfile(),.97,.21),key,0,0,-.78)
   // Bevel and short status light are separate from the key cap.
   mesh(p,prism(shape([[-8.55,-3.6],[0,-5.44],[8.55,-3.6],[0,-4.85]]),.42),active?light(0xe2fdff):gap,0,0,-.58)
  }else if(k==='color'||k==='effect'){
   box(p,key,0,0,-.08,6.95,8,1.11,.38)
   label(p,k==='color'?'C':'M',0,10,.13,3.7,4.3,etch)
  }else if(k==='reset'){
   circ(p,key,0,0,-.38,3.39,1.18)
  }else if(k==='audio'){
   torus(p,aluminium,0,0,-.18,2.94,.47)
   torus(p,ink,0,0,-.55,2.23,.42)
   circ(p,voidMat,0,0,-2.28,2.16,1.1)
   // Tiny raised headset marking.
   mesh(p,prism(shape([[-.3,0],[.3,0],[.3,2],[-.3,2]]),.13),inset,-2,8,.01)
   box(p,inset,2,9,.08,.6,2,.13)
   const arc=new T.TorusGeometry(2,.22,5,24,Math.PI).toNonIndexed();arc.userData.temp=true
   mesh(p,arc,inset,0,10,.09)
  }else if(k==='usb'){
   // Four metal return walls, black insulator and recessed copper contacts.
   for(const s of [-1,1]){
    box(p,aluminium,3.02*s,0,-3.35,.41,13.36,6.36,.09)
    box(p,aluminium,0,s*6.47,-3.35,5.85,.4,6.36,.08)
    box(p,ink,0,5.96*s,-3.92,5.62,.58,6.2,.08)
   }
   box(p,voidMat,0,0,-6.5,6.2,13,.36)
   box(p,0x222629,-1.34,0,-3.37,1.93,11.47,5.69,.14)
   for(const y of [-3.78,-1.27,1.27,3.78])box(p,0xc4a15f,-.32,y,-2.68,.18,.61,3.1,.06)
  }else if(k==='typec'){
   const socket=slot(0,0,3.86,9.79,1.92)
   socket.holes.push(slot(0,0,3.18,9.08,1.58))
   mesh(p,prism(socket,4.87),aluminium,0,0,-5)
   box(p,voidMat,0,0,-5,3.5,9.44,.4)
   box(p,0x434645,0,0,-2.95,.82,6.78,4.01,.29)
   for(let i=-4;i<=4;i++)box(p,0xc8aa7a,.425,.567*i,-2.34,.09,.21,1.6)
  }
 }
 function io(root,o,d,active){
  const {R,U,Z}=o,w=d.white,rgb=d.lit
  const {enamel,grip,gap,inset}=paints[+w]
  const p=group(root,R+6-run/2,U-rise/2,0)
  p.rotation.set(-slope,halfPi,0,'YXZ')
  const A=length/2,L=71
  const cover=shape([[-96,A],[96,A],[96,A-2.65],[L,2.18-A],[L,-A],[-L,-A],[-L,2.18-A],[-96,A-2.65]])
  const controls=group(p,0,0,0)
  const xs=rgb?[-58,-44.4,-32.1,-20.1,0,27.8,44,60.1]:[-44.1,-27.9,0,20.1,32.1,43.2]
  const ports=[]
  d.switches.forEach((k,i)=>{
   const x=xs[i]
   cover.holes.push(cut(k,x))
   const part=group(controls,x,0,0)
   if(k!=='usb'&&k!=='typec'&&k!=='audio')box(part,k==='power'?inset:gap,0,0,-1.8,k==='power'?28:10,13,.94)
   connector(part,k,w,active)
   const hit=new T.Vector3(x,0,.35).applyQuaternion(p.quaternion).add(p.position)
   ports.push({key:k,label:portNames[k],point:hit.toArray(),radius:k==='power'?11.9:undefined})
  })
  mesh(p,prism(cover,1.32,.12),enamel,0,0,-1.32)
  box(p,ink,0,0,-7.56,140,17.2,1.75)
  // Closures under the two folds keep the socket cavities open to the outside.
  box(p,enamel,0,A-.97,-3.75,192,1.9,7)
  box(p,enamel,0,-A+1.45,-1.09,142,2.28,2.16,.23)
  for(const s of [-1,1]){
   const side=pts=>shape(pts.map(([x,y])=>[s*x,y]))
   mesh(p,prism(side([[96.42,A],[Z-.22,A],[84.1,-A],[71.47,-A],[71.47,2-A],[96.42,A-2.5]]),2.95,.11),grip,0,0,-2.95)
   mesh(p,prism(side([[68,A],[Z-.22,A],[84.1,-A+1.1],[69,-A+1.1]]),1),inset,0,0,-4.02)
  }
  root.userData.strips.push({ports,face:'front',width:176,angle:1.44,tilt:.49,center:p.position.toArray(),normal:new T.Vector3(0,0,1).applyQuaternion(p.quaternion).toArray(),inclined:true})
 }
 // One staggered sheet, with subpixel coverage for distant views. The clearance
 // behind it allows the rotor hubs to shift relative to the holes on rotation.
 const perforated=new Map()
 function sheet(p,x,y,z,width,height,w,kind='front',rx=0){
  const id=[width,height,w,kind].join()
  if(!perforated.has(id)){
   const pitch=kind==='top'?2.13:kind==='side'?1.94:1.98
   const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{dimensions:{value:new T.Vector2(width,height)},pitch:{value:pitch},white:{value:w?1:0},isFront:{value:kind==='front'?1:0}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec2 v;
    uniform vec2 dimensions;
    uniform float pitch,white,isFront;
    void main(){
     vec2 at=v*dimensions/pitch;
     vec2 tile=vec2(1.,1.7320508);
     vec2 p=mod(at,tile)-tile*.5;
     vec2 q=mod(at+tile*.5,tile)-tile*.5;
     if(dot(q,q)<dot(p,p))p=q;
     float r=length(p);
     float aa=max(.002,max(length(dFdx(at)),length(dFdy(at))));
     float farView=smoothstep(.26,.51,aa);
     float metal=mix(smoothstep(.354-aa*.52,.354+aa*.52,r),.545,farView);
     float bevel=(1.-farView)*(1.-smoothstep(.357,.45,r))*(.16+.78*p.y);
     float edge=min(v.x,1.-v.x)*dimensions.x;
     float lightFalloff=1.-(1.-isFront)*.12*pow(abs(v.y-.5)*2.,5.);
     float ao=1.-isFront*(.52*exp(-edge*.20)+.24*exp(-(1.-v.y)*dimensions.y*.23));
     vec3 col=mix(vec3(.069,.074,.087),vec3(.855,.847,.835),white);
     col*=ao*lightFalloff*(1.-bevel)*(.94+.06*v.y);
     gl_FragColor=vec4(col,metal);
     #include <colorspace_fragment>
    }`
   })
   material.userData.order=4
   perforated.set(id,material)
  }
  return plane(p,perforated.get(id),x,y,z,width,height,rx)
 }
 function roof(root,o,d){
  const {W,H,D,U,R,L,Z}=o,w=d.white,{enamel,grip,key,inset,gap}=paints[+w]
  const end=R+6-(d.id==='air216'?22:run),span=end-L
  box(root,enamel,(end+L)/2,U-5,0,span,10,D,1.4)
  const cx=(end+L)/2-3
  box(root,gap,cx,U+.12,0,span-30,.46,184,1)
  box(root,w?0x545861:0x11131a,cx,U+.45,0,span-32,.41,182)
  sheet(root,cx,U+.79,0,span-32,182,w,'top',-halfPi)
  for(let s of [-1,1]){
   box(root,key,cx,U+.69,92*s,span-31,1.13,1.8,.35)
   box(root,inset,cx,U+.13,(Z-9)*s,span-6,.4,.66)
   box(root,key,cx+s*(span-31)*.5,U+.67,0,1.54,1.1,184,.34)
  }
  box(root,inset,end-.29,U-.05,0,.54,.4,D-3)
 }
 function rail(p,s,o,w){
  const {Z,U,B,H}=o,{grip,enamel,gap}=paints[+w]
  // A folded aluminium handle. Its ends meet both diagonal fascia seams.
  const outline=shape([[s*84,0],[s*Z,run],[s*Z,36],[s*84,16.8]])
  let g=prism(outline,H)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){
   const t=Math.min(1,a.getY(i)/run)
   const h=(a.getZ(i)>H/2?1:-1)*(U-rise*(1-t)-.42)
   a.setXYZ(i,a.getX(i),h,-a.getY(i))
  }
  g.computeVertexNormals()
  mesh(p,g,w?railWhite:grip,0,0,0)
  box(p,gap,s*84.34,0,-8.8,1.27,H-2*rise-.6,14.8,.37)
  box(p,enamel,s*84.88,0,-.5,1.8,H-2*rise,1.58,.35)
  box(p,grip,s*(Z-.85),0,-33.47,2,H-1.4,5.4,.5)
  box(p,gap,s*(Z-.6),0,-36.28,1.28,H-2,.72)
 }
 function tabs(p,o,w){
  const {U}=o,{enamel,key,inset,gap}=paints[+w]
  for(let s of [-1,1]){
   const tab=group(p,0,s*(U-rise),-4.25)
   const trap=(a,b,h)=>shape([[-a,0],[a,0],[b,-s*h],[-b,-s*h]])
   mesh(tab,prism(trap(39.4,32,15.2),1.72,.13),inset,0,0,0)
   mesh(tab,prism(trap(39,31.7,14.8),1.42,.14),enamel,0,0,1.5)
   mesh(tab,prism(trap(37.6,30.6,12.75),.77,.1),inset,0,0,2.42)
   mesh(tab,prism(trap(36.97,30.2,12.13),.7,.1),paints[+w].grip,0,0,2.78)
   if(s<0)label(tab,'LIAN LI',0,6.3,3.77,47,8.2,w?'#202125':'#e5e6ec')
  }
 }
 function face(root,o,d,mode){
  const {R,U,B,Z,H}=o,w=d.white,{enamel,base,gap,grip}=paints[+w]
  const p=group(root,R+6,0,0);p.rotation.y=halfPi
  const backed=!!(o.h?.aio&&o.h.front)
  const [color,pattern]=o.lighting3||[0,mode>0?7:0]
  const on=d.lit&&mode>=0&&pattern>=0
  const moving=on&&pattern>=2&&pattern<7
  const lamp=!on||moving?-1:pattern===7?(mode||12):5+color
  for(const s of [-1,1])rail(p,s,o,w)
  // Lower folded sill mirrors the top. The badge is attached to the mesh.
  const sill=group(p,0,B+rise/2,-run/2)
  sill.rotation.x=slope
  mesh(sill,prism(shape([[-Z,-length/2],[Z,-length/2],[84,length/2],[-84,length/2]]),2.54,.16),enamel,0,0,-2.54)
  for(let s of [-1,1]){
   box(p,paints[+w].inset,0,s*(U-rise-.44),-4.59,168,.8,2.05,.33)
   box(p,grip,0,s*(U-rise+.25),-1.72,169,1.41,3.42,.3)
   box(p,base,s*79.9,0,-23,9,H-2*rise-2,28,1)
   box(p,gap,s*83,0,-11,3,H-2*rise,10)
   box(p,enamel,0,s*(U-rise-10.3),-20,165,20.3,26,.79)
  }
  if(!backed){
   box(p,base,0,0,-36,176,H-2*rise,4,1)
   for(let j=0;j<3;j++){
    const y=(1-j)*141.5
    const spin=pattern===1&&on?5+(color+2*j)%colors3.length:lamp
    const fan=rotor(p,0,y,-21.6,140,{w,mode:spin,num:7,offset:.36-.22*j,brand:'LIAN LI',halo:spin>=0})
    if(moving)plane(fan,dynamicLight(j,pattern,color),0,0,9.2,119.6,119.6)
   }
  }
  sheet(p,0,0,-4.6,168.5,H-2*rise-.75,w)
  tabs(p,o,w)
 }
  // LANCOOL 216 uses a much narrower module with horizontal USB ports and a
 // square button on the right. Its mesh continues up the slanted shoulder.
 function io216(root,o,d,active){
  const {U,R}=o,w=d.white,{enamel,inset,key,gap}=paints[+w]
  const p=group(root,R-5,U-8,0)
  p.rotation.set(-Math.atan2(22,16),halfPi,0,'YXZ')
  const points=[-45,-23,-1,17,31,48]
  const ports=[],cover=shape([[-67,12.4],[67,12.4],[67,11.1],[58,-11.1],[58,-12.4],[-58,-12.4],[-58,-11.1],[-67,11.1]])
  d.switches.forEach((k,i)=>{
   const x=points[i],well=group(p,x,0,0)
   if(k==='usb'||k==='typec'){
    const [a,b,r]=components[k]
    cover.holes.push(slot(x,0,b,a,r))
    well.rotation.z=halfPi
    connector(well,k,w,active)
   }else if(k==='power'){
    cover.holes.push(slot(x,0,14.3,14.3,.9))
    box(well,gap,0,0,-1.97,14.6,14.6,1.54)
    box(well,active?light(0x9edce4):inset,0,0,-.97,13.64,13.64,.63,.82)
    box(well,key,0,0,-.23,12.48,12.48,1.3,.52)
   }else{
    cover.holes.push(cut(k,x))
    box(well,gap,0,0,-1.9,8,8,1)
    if(k==='reset')circ(well,key,0,0,-.54,3.24,1.55)
    else{
     torus(well,aluminium,0,0,-.03,2.92,.43)
     circ(well,ink,0,0,-.89,2.52,1)
     circ(well,voidMat,0,0,-.33,1.8,.23)
    }
   }
   ports.push({key:k,label:portNames[k],point:new T.Vector3(x,0,.4).applyQuaternion(p.quaternion).add(p.position).toArray()})
  })
  mesh(p,prism(cover,1.46,.13),enamel,0,0,-1.46)
  box(p,ink,0,0,-7.66,118,18,1.63,1)
  for(const s of [-1,1]){
   box(p,inset,0,s*12.5,-1.36,s>0?136:117,1.32,3.1,.32)
   const side=pts=>shape(pts.map(([x,y])=>[s*x,y]))
   mesh(p,prism(side([[67,13.6],[96,13.6],[96,-13.6],[57.4,-13.6]]),3.7),gap,0,0,-4)
   mesh(p,prism(side([[67.2,13.5],[68.6,13.5],[59.2,-13.5],[57.8,-13.5]]),2.8,.07),inset,0,0,-2.71)
   mesh(p,prism(side([[95.5,13.6],[117,13.6],[105,-13.6],[90,-13.6]]),3.5,.13),enamel,0,0,-3.5)
   const wing=sheet(p,s*77,0,-.14,40,27,w,'wing')
   const patch=new T.PlaneGeometry().toNonIndexed(),pos=patch.attributes.position
   for(let i=0;i<pos.count;i++){
    const high=pos.getY(i)>.1,mid=pos.getX(i)*s<0
    const u=mid?(high?68.8:59.3):(high?95.6:90.2)
    pos.setX(i,s*(u-77)/40);patch.attributes.uv.setX(i,u/40)
   }
   patch.userData.temp=true
   if(wing)wing.geometry=patch
  }
  root.userData.strips.push({ports,face:'front',width:152,angle:1.41,tilt:.63,center:p.position.toArray(),normal:new T.Vector3(0,0,1).applyQuaternion(p.quaternion).toArray(),inclined:true})
 }
 function face216(root,o,d,mode){
  const {R,U,B,Z,H}=o,w=d.white,{enamel,base,gap,grip}=paints[+w]
  const p=group(root,R+6,0,0);p.rotation.y=halfPi
  for(let s of [-1,1]){
   const rail=shape([[s*89,0],[s*104,0],[s*Z,22],[s*Z,39],[s*94,39],[s*89,9]])
   const g=prism(rail,H),a=g.attributes.position
   for(let i=0;i<a.count;i++){
    const t=Math.min(1,a.getY(i)/22),h=a.getZ(i)>H/2?U-16*(1-t):B+11*(1-t)
    a.setXYZ(i,a.getX(i),h,-a.getY(i))
   }
   g.computeVertexNormals()
   mesh(p,g,enamel,0,0,0)
   box(p,gap,s*87.8,-2.5,-7.2,2.6,H-27,12,.72)
   box(p,grip,s*89.5,-2.5,-.7,1.53,H-27,1.59,.27)
   box(p,base,s*83,0,-26,8,H-46,19,1)
   box(p,gap,s*98,U-17,-13,16,2.7,26)
   box(p,enamel,s*96,U-19,-13,14,3,24)
  }
  box(p,base,0,-2.5,-36,178,H-26,5)
  if(!(o.h?.aio&&o.h.front)){
   for(const s of [-1,1]){
    rotor(p,0,9+s*87,-20,160,{w,mode:d.lit&&mode>=0?mode:-1,num:9,offset:.14*s,rim:true,brand:'LIAN LI'})
    box(p,base,0,s*(U-36),-22,174,40,12,1)
   }
  }
  sheet(p,0,-2.5,-1.4,176,H-26.5,w)
  box(p,gap,0,U-16.9,-3.5,179,2,5)
  box(p,enamel,0,B+9,-17,208,9,33,1.4)
  mesh(p,prism(shape([[-43,0],[43,0],[35,13],[-35,13]]),1.27,.31),grip,0,B+27,-.9)
  label(p,'LIAN LI',0,B+33.3,.88,52,8,w?'#595957':'#edeeee')
 }
 return {face,io,roof,sheet,io216,face216}
}
