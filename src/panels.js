import {punch,rearHoles} from './rear'
import * as T from 'three'
const Q=Math.PI/2
function bevel(points,depth,edge=.18){
 const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 const g=new T.ExtrudeGeometry(path,{depth,steps:1,bevelEnabled:edge>0,bevelSize:edge,bevelThickness:edge,bevelSegments:1})
 g.userData.temp=true;return g
}
const powder=(tone,glint=0x121214,base=0)=>new T.MeshPhongMaterial({color:tone,emissive:base,specular:glint,shininess:16})
const black=powder(0x322f2e,0x151416,0x030303),shadow=powder(0x121311,0x030303),silver=powder(0xbcbab2,0x222221,0x161616)
const frontFinish=powder(0x3a3836,0x242425,0x030303)
frontFinish.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 boardUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n boardUv=vec2(position.z/140.+.5,position.y/239.+.5);')
 s.fragmentShader='varying vec2 boardUv;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight *= .68 + boardUv.y*.32 + .44*(1.-smoothstep(.0,.65,length(boardUv-vec2(.46,.68))));\n#include <opaque_fragment>')
}
const cavity=new T.MeshBasicMaterial({color:0x08090a})
const vents=new Map()
function perforation(w,h,kind,tone,pitch){
 const key=[w,h,kind,tone,pitch].join(':')
 if(vents.has(key))return vents.get(key)
 const shader=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{repeats:{value:new T.Vector2(w/pitch,h/pitch)},base:{value:new T.Color(tone)},slots:{value:kind==='slots'?1:kind==='fabric'?2:0}},
  vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 coord;
   uniform vec2 repeats;
   uniform vec3 base;
   uniform float slots;
   void main(){
    vec2 uv=coord*repeats;
    vec2 grid=vec2(1.,1.73205);
    vec2 a=mod(uv,grid)-grid*.5;
    vec2 b=mod(uv+grid*.5,grid)-grid*.5;
    vec2 q=dot(a,a)<dot(b,b)?a:b;
    float r=length(q);
    float aa=max(.001,max(length(dFdx(uv)),length(dFdy(uv))));
    float detail=1.-smoothstep(.28,.57,aa);
    float bevel=detail*(1.-smoothstep(.337,.46,r))*(.14+.82*q.y);
    float mask=mix(.595,smoothstep(.337-.47*aa,.337+.47*aa,r),detail);
    if(slots>.5){
      vec2 t=vec2(fract(uv.x)-.5,abs(coord.y-.5)*repeats.y);
      t.y=max(0.,t.y-repeats.y*.5+.6);
      mask=smoothstep(.212-.46*aa,.212+.46*aa,length(t));
      bevel=.07*cos(t.x*6.283);
    }
    if(slots>1.5){
      mask=.92;
      bevel=detail*(.09*cos(uv.y*6.283)+.13*cos(uv.x*6.283));
    }
    float ao=.85+.13*coord.y+.07*cos(coord.x*3.);
    gl_FragColor=vec4(base*(ao-bevel),mask);
    #include <colorspace_fragment>
   }`})
 shader.userData.order=4;vents.set(key,shader)
 return shader
}
export function panelKit({group,box,circ,torus,mesh,plane,label,light,screw}){
 function skin(p,x,y,z,w,h,kind,tone,pitch=3.85,rx=0){
  plane(p,perforation(w,h,kind,tone,pitch),x,y,z,w,h,rx)
 }
 function grill(g,x,y,z,w,h,kind,tone,pitch=3.85,rx=0){
  const p=group(g,x,y,z);p.rotation.x=rx
  box(p,kind==='fabric'?0x403b36:cavity,0,0,-.82,w,h,1.56)
  skin(p,0,0,0,w,h,kind,tone,pitch)
 }
 function usb(p,x,y,z,c,blue=false){
  const a=c?4.05:7.2,b=c?10:14.4
  const lip=c?1.97:.51
  box(p,0x737574,x,y,z,a,b,.5,lip)
  box(p,cavity,x,y,z+.34,a-.83,b-.93,.35,lip*.8)
  box(p,blue?0x1c5d8e:0x333537,x-(c?0:1.35),y,z+.57,c?.75:1.83,b-2.58,.33,.13)
  for(let i=-1.5;i<=1.5;i++)box(p,0x91816a,x+(c?.42:-.44),y+i*(c?1.32:2.41),z+.78,.18,.5,.14)
 }
 function ioA4(root,o,d,active,names){
  const s=o.H/239,p=group(root,o.R-9.9*s,0,o.Z-2.35*s)
  p.scale.setScalar(s)
  const bright=d.style.tone>0x999999
  const gap=bright?0x777978:0x0c0c0c
  const outline=[[-7,74.5],[7.5,93],[7.5,-93],[-7,-74.5]]
  mesh(p,bevel(outline,1.55),gap,0,0,-1.68)
  mesh(p,bevel([[-6,74],[7.2,90],[7.2,-90],[-6,-74]],1.34),bright?0x919290:0x343431,0,0,-1.23)
  const keys=[['power',63],['typec',-23.7],['mic',-41],['audio',-54.6],['usb',-70.4]]
  const ports=[]
  for(const [k,y] of keys){
   if(k==='power'){
    circ(p,shadow,0,y,.25,5.14,.65,Q,0,48)
    circ(p,bright?0xbfc1c1:0x3b3b37,0,y,.61,4.47,.8,Q,0,48)
    torus(p,active?0x787976:gap,0,y,1,4.27,.13)
    circ(p,active?light(0xaddaf0):gap,0,y-7.1,.5,.44,.38)
   }else if(k==='audio'||k==='mic'){
    torus(p,bright?0x8d8e89:0x42413f,0,y,.38,2.96,.45)
    circ(p,cavity,0,y,.37,2.53,.68)
    torus(p,shadow,0,y,.72,2.31,.21)
   }else usb(p,0,y,.35,k==='typec')
   ports.push({key:k,label:names[k],point:[p.position.x,s*y,p.position.z+s*1.06],radius:s*(k==='power'?6:5.7)})
  }
  root.userData.strips.push({face:'side',width:188*s,normal:[0,0,1],center:p.position.toArray(),ports,angle:.24,tilt:.105,compact:true})
 }
 function a4(g,o,d,open){
  const {H,W,D,U,L,B,R,Z}=o,unit=H/239,w=d.style.tone>0x999999
  const metal=w?silver:black,inner=w?0x999997:0x1b1c1c,tone=w?0xcdcdca:0x353536
  const p=group(g);p.scale.setScalar(unit)
  // Each panel has its own rim. The access cutout runs through the wall.
  box(p,shadow,0,0,0,320,235,3,1)
  box(p,w?metal:frontFinish,161.2,0,0,3.6,238.6,139.8,.53)
  box(p,shadow,159.05,0,0,.94,237.4,139.38,.12)
  for(const t of [-1,1]){
   const edge=t*118.5
   box(p,metal,-1.85,edge,0,322.2,1.96,139.75,.34)
   if(t>0)grill(p,-7,119.88,0,274,115.5,'holes',tone,4.12,-Q)
   else grill(p,-9,-119.88,0,273,101,'holes',tone,4.12,Q)
   for(const i of [-1,1]){
    box(p,inner,i>0?151:-157,0,t*64,9,236,5,.56)
    box(p,inner,-2,i*113.6,t*64,319,7,7,.6)
    box(p,w?0x777979:shadow,i*134,-121.15,t*54,23,4.1,19,1.2)
    box(p,cavity,i*134,-123.16,t*54,22,1.5,18,.6)
   }
   const side=group(p,0,0,t*70)
   if(t<0)side.rotation.y=Math.PI
   const x=-8*t
   if(!open){
    // Two-piece folded side cover with the actual missing triangle at the controls.
    const outline=t>0?[[-162,117.35],[158.57,117.35],[158.57,94],[145,75.4],[145,-75.4],[158.57,-94],[158.57,-117.35],[-162,-117.35]]:
     [[-158.57,117.35],[162,117.35],[162,-117.35],[-158.57,-117.35]]
    mesh(side,bevel(outline,1.88,.17),metal,0,0,-2.05)
    grill(side,x,-2,.55,263,164,'holes',tone,4.04)
    box(side,shadow,t*159.3,0,-1.37,.52,234,1.5,.11)
    for(const y of [-101,102]){
     circ(side,shadow,-163.07*t,y,-3.7,4.15,4.4,0,Q,20)
     box(side,shadow,-163.8*t,y,-3,5.55,6,4,.86)
    }
   }
  }
  const rear=group(p,-162,0,0);rear.rotation.y=-Q
  punch(box,rear,inner,136,235,0,2,rearHoles(o))
  grill(rear,0,89,1.43,121,36,'holes',tone,4.4)
  if(!o.hasBoard)box(rear,cavity,29.2,-20,1.3,46,161,1.24,1)
  if(o.hasGPU)for(const [,y,z] of o.gpuBolts){box(rear,inner,z,y,1,16,10,2);screw(rear,z,y,2,2.8)}
  for(const v of [-1,0,1]){
   if(o.hasGPU&&1-v<o.rear.count)continue
   box(rear,shadow,-35+v*19,-27,1.46,17.7,137,2,.67)
   skin(rear,-35+v*19,-27,2.56,16.4,133,'slots',tone,4)
   screw(rear,-35+v*19,48,2,2.76)
  }
  box(rear,cavity,33,-106,1.5,32,16,2.65,2)
  for(const x of [23,33,43])box(rear,0x9d9d9e,x,-105,3,1.6,6,.62)
  for(const x of [-57,57])for(const y of [-111,111])screw(rear,x,y,2,2.9)
  // Central divider, riser and front SFX carrier remain when covers are off.
  box(p,inner,-57,-22,0,196,178,5,.62)
  for(const [dx,dy] of o.seating)circ(p,0xb59b61,o.left+dx,o.top-dy,3.68,2.46,2.5,Q,0,6)
  psuFrame(p,o,inner)
  box(p,0x212127,-82,-106,-27,128,9,14,1.5)
  box(p,0x08080a,-82,-101,-27,118,1.23,5,.43)
  for(const i of [-1,1])box(p,inner,-4,66,i*59,309,4.8,10,.96)
 }
 function terra(p,o,d,open){
  // Separate SFX / Mini-ITX and vertical GPU chambers around a central spine.
  const {W,H,D,L,R,B,U,Z}=o
  const metal=d.style.tone||0x858782,inner=0x343736
  box(p,inner,0,0,0,W-6,H-7,3)
  box(p,metal,R-2,21,0,4,H-42,D,2)
  box(p,0x97653f,R-2,B+21,0,4,42,D,1.3)
  for(let i=0;i<14;i++)box(p,i%3?0x956039:0x996743,R+.1,B+3+i*2.7,0,.4,.53,D-1)
  for(const t of [-1,1]){
   box(p,metal,0,t*(U-1),0,W-6,2,D-1)
   grill(p,0,t*U,0,W-25,D-23,'slots',metal,4.6,-t*Q)
   const side=group(p,0,0,t*(Z-1))
   if(t<0)side.rotation.y=Math.PI
   if(!open){
    box(side,metal,0,0,0,W-9,H-5,2,1)
    grill(side,0,4,1.6,W-26,H-30,'slots',metal,5.1)
   }
   for(const x of [-1,1]){
    box(side,inner,x*(R-7),0,-5,6,H-5,4)
    box(p,inner,x*(R-27),B-3,t*(Z-18),40,6,21,1)
   }
  }
  const rear=group(p,L+1,0,0);rear.rotation.y=-Q
  punch(box,rear,inner,D-4,H-2,0,2,rearHoles(o))
  for(const [,y,z] of o.hasGPU?o.gpuBolts:[])screw(rear,z,y,2,2.7)
  box(rear,cavity,33,B+13.5,1.5,32,16,2.65,2)
  for(const x of [23,33,43])box(rear,0xa4a5ab,x,B+14,3,1.6,6,.62)
  for(const [x,y] of o.seating)circ(p,0xb59b61,o.left+x,o.top-y,2.88,2.46,3,Q,0,6)
  psuFrame(p,o,inner)
  box(p,inner,L+78,B+14,-27,132,10,14,1)
  box(p,0x111214,L+78,B+19,-27,115,1.4,5)
 }
 function psuFrame(p,o,inner){
  const [x,y,z]=o.psu,[d,w,h]=o.psuSize
  for(const side of [-1,1]){
   const u=x+side*(w/2-5)
   box(p,inner,u,y,(z-h/2)/2,8,d+12,z-h/2,.6)
   for(const j of [-1,1])box(p,inner,u,y+j*(d/2+3),z,10,6,h,.7)
  }
 }
 return {grill,skin,ioA4,a4,terra,usb}
}
