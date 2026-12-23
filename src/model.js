import * as T from 'three'
import {lead,psuPort,contact} from './wiring'
import {fasteners} from './fanParts'
import {fanPort,hubCenter,hubTarget,placeHeaders,viaHub} from './headers'
import {punch,rearLayout,rearHoles} from './rear'
import {socketMount,coolerMounts} from './mounts'
import {liquidDesign,seats,pipeEnd} from './liquid'
import {look} from './profile'
import {scanOf} from './scan'
import {design,caseShape,caseSizes,caseTools} from './casekit'
import {envelope} from './chassis'
import {machine} from './mechanics'
import {internals,rearConnectors} from './boardio'
import {graphics,gpuPorts,supply,storage,processorSize,measurePart,air,motherboard,record} from './hardware'
import {tint} from './surface'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI,Q=PI/2,tau=PI*2
const gun=0x3e444b, al=0xb5bbc3, metal=0x424959, dark=0x121622, black=0x070a11, grey=0x777f90, silver=0xb6bac8, gold=0xbe9450
const materials=new Map(), shapes=new Map()
function cached(map,key,make){if(!map.has(key))map.set(key,make());return map.get(key)}
function mat(c){return c.isMaterial?c:cached(materials,c,()=>new T.MeshPhongMaterial({color:c,specular:0x272b31,shininess:34}))}
function light(color){return cached(materials,'L'+color,()=>new T.MeshBasicMaterial({color,side:T.DoubleSide}))}
function tex(key,w,h,draw,params={}){
 return cached(materials,key,()=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d')
  draw(ctx,w,h)
  let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,...params})
 })
}
function group(p,x=0,y=0,z=0){let g=new T.Group();p?.add(g);g.position.set(x,y,z);return g}
function mesh(p,geo,col,x,y,z,rx=0,ry=0,rz=0){
 let m=new T.Mesh(geo,mat(col));p.add(m);m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');return m
}
function box(p,col,x,y,z,w,h,d,r=0){
 let geo=r?cached(shapes,'r'+[w,h,d,r],()=>new RoundedBoxGeometry(w,h,d,1,r)):cached(shapes,'box',()=>new T.BoxGeometry().toNonIndexed())
 let m=mesh(p,geo,col,x,y,z);if(!r)m.scale.set(w,h,d);return m
}
function plane(p,col,x,y,z,w,h,rx=0,ry=0,rz=0){
 let m=mesh(p,cached(shapes,'plane',()=>new T.PlaneGeometry().toNonIndexed()),col,x,y,z,rx,ry,rz);m.scale.set(w,h,1);return m
}
function circ(p,col,x,y,z,r,d,rx=Q,ry=0,n=32){
 let m=mesh(p,cached(shapes,'circ'+n,()=>new T.CylinderGeometry(1,1,1,n).toNonIndexed()),col,x,y,z,rx,ry);m.scale.set(r,d,r);return m
}
function torus(p,col,x,y,z,r,t,rx=0,ry=0){
 return mesh(p,cached(shapes,'O'+[r,t],()=>new T.TorusGeometry(r,t,6,64).toNonIndexed()),col,x,y,z,rx,ry)
}
function wire(p,col,pts,r=1.4){
 let path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
 let geo=new T.TubeGeometry(path,24,r,7,false).toNonIndexed();geo.userData.temp=true
 return mesh(p,geo,col,0,0,0)
}
function leadWire(o,id,p,col,pts,r){
 const points=lead(o,id,pts,r)
 const curve=new T.CatmullRomCurve3(points)
 const geo=new T.TubeGeometry(curve,Math.max(26,Math.ceil(points.length*.78)),r,8,false).toNonIndexed()
 geo.userData.temp=true
 return mesh(p,geo,col,0,0,0)
}
function label(p,s,x,y,z,w,h,color='#c4cbda',rx=0,ry=0,rz=0){
 let a=tex('T'+s+color,512,96,(c,W,H)=>{
  c.fillStyle=color;c.font='900 78px Arial';c.textAlign='center';c.textBaseline='middle'
  c.scale(490/c.measureText(s).width,1);c.fillText(s,256*c.measureText(s).width/490,52)
 },{side:T.FrontSide})
 return plane(p,a,x,y,z,w,h,rx,ry,rz)
}
function screw(p,x,y,z,r=2.8){
 circ(p,grey,x,y,z,r,1.5,Q,0,10);box(p,dark,x,y,z+0.84,r*1.55,r*.38,.35).rotation.z=.6;box(p,dark,x,y,z+.85,r*.38,r*1.55,.35).rotation.z=.6
}
function batch(g){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),bins=new Map(),rotors=[]
 // Keep each fan's frame, motor, grille and impeller together. The mounting
 // bracket stays on the case when the unit is flipped or removed.
 const units=[]
 if(['case','fan','radiator'].includes(g.name)){
  g.traverse(m=>{if(m.userData.ventDiameter)units.push(m)})
  for(const unit of units){
   const local=inv.clone().multiply(unit.matrixWorld)
   unit.removeFromParent()
   local.decompose(unit.position,unit.quaternion,unit.scale)
   batch(unit)
  }
 }
 g.traverse(m=>{
  if(!m.isMesh||!m.visible)return
  if(m.userData.rotor){
   const rotor=new T.Mesh(m.geometry.clone(),m.material)
   inv.clone().multiply(m.matrixWorld).decompose(rotor.position,rotor.quaternion,rotor.scale)
   rotor.userData.rotor=true;rotors.push(rotor);return
  }
  let b=bins.get(m.material)||[];bins.set(m.material,b)
  const geo=m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
  b.push(geo)
  if(m.geometry.userData.temp)m.geometry.dispose()
 })
 g.clear()
 for(const unit of units)g.add(unit)
 for(const blade of rotors)g.add(blade)
 for(let [material,geos] of bins){
  let geo=mergeGeometries(geos);geos.forEach(x=>x.dispose());let m=new T.Mesh(geo,material);g.add(m)
  if(material.userData.order)m.renderOrder=material.userData.order
 }
 return g
}
export function dispose(g){g.traverse(o=>{if(o.isMesh)o.geometry.dispose()
 if(o.isMesh&&o.material?.userData?.photoGenerated){o.material.map.dispose();o.material.dispose()}
 if(o.isFileMesh)for(const mat of [o.material].flat()){for(const t of Object.values(mat))if(t?.isTexture)t.dispose();mat.dispose()}});g.removeFromParent()}
function vent(nx,ny,color,alpha=1){
 const a=tex('ven'+[nx,ny,color,alpha],nx*9,ny*9,(c,w,h)=>{
  c.fillStyle=color;c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out'
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   c.beginPath();c.arc((x+.5)*9,(y+.5)*9,3.64,0,tau);c.fill()
  }
 },{opacity:alpha})
 a.userData.order=4;return a
}
function circle(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
function stops(gradient,arr){arr.forEach((v,i)=>gradient.addColorStop(i/(arr.length-1),v));return gradient}
export const palettes=[
 ['#51fff4','#22cdff','#376dff','#bb49ff','#7b47ff','#258bff','#51fff4'],
 ['#beffff','#22fbd4','#0ed6fc','#4573ff','#24d8ff','#41f6ee','#beffff'],
 ['#fff0e2','#ffbd58','#ff4e52','#fc337b','#ff3661','#ff8655','#fff0e2'],
 ['#fcffff','#acdfff','#779cee','#f7f9ff','#97bcff','#b0eaff','#fcffff']
]
function halo(mode){
 return tex('glow'+mode,256,256,(c,w,h)=>{
   c.translate(128,128);circle(c,0,0,128,stops(c.createConicGradient(.7,0,0),palettes[mode]))
   c.globalCompositeOperation='destination-in'
   circle(c,0,0,129,stops(c.createRadialGradient(0,0,0,0,0,128),['#00000015','#00000030','#00000055','#000000b0','#00000028','#00000000','#00000000']))
 },{blending:T.AdditiveBlending,opacity:.38})
}
function fan(p,x,y,z,size,mode,white=false,rot=0,rx=0){
 const g=group(p,x,y,z)
 g.rotation.set(rx,rot,0,'YXZ')
 bodyKit.rotor(g,0,0,0,size,{w:white,mode,num:9})
 return g
}
export function extraCaseFan(size,white,a,rgb=false){
 const num=/arctic.*p1[24]\b/i.test(a?.name)?5:/thermalright|toughfan/i.test(a?.name)?7:9
 const unit=bodyKit.rotor(new T.Group(),0,0,0,size,{w:white,mode:rgb?0:-1,num,brand:a?.brand,rim:rgb})
 unit.removeFromParent()
 // Keep the mounting posts in contact with the panel in either orientation.
 for(const x of [-50.8,50.8])for(const y of [-50.8,50.8]){
  circ(unit,white?0xb4b9c1:0x363b44,x,y,-14,3.2,9,Q,0,10)
  circ(unit,white?0xb4b9c1:0x363b44,x,y,7,3.2,9,Q,0,10)
 }
 return batch(unit)
}
export function fanHarness(o,sites,hub,accessories=[]){
 const g=group(null),screws=group(null)
 for(const s of sites){
  const {points,face}=fasteners(s,o)
  points.forEach((q,i)=>{
   if(!(s.bolts&(1<<i)))return
   const bolt=boltModel(face,'fanfix')
   bolt.position.set(...q);screws.add(bolt)
  })
 }
 const [hx,hy,hz]=hubCenter(o)
 if(hub){
  box(g,0x222631,hx,hy,hz,101,43,8,2)
  label(g,'SC790',hx+8,hy,hz+4.4,25,5)
  for(const kind of ['fan','argb'])for(let n=101;n<=106;n++){
   const [x,y,z]=fanPort(o,n,kind).point
   port(g,x,y,12,6,4,z-3,kind==='fan'?'sysfan':'argb')
  }
  const [x,y,z]=hubTarget(o,'sata').point
  box(g,black,x,y,z-5,23,7,7,1)
  box(g,gold,x,y,z-1.2,18,2,1)
  if(hub.sata&&o.hasPSU){
   box(g,metal,x,y,z+3,24,7,9,1)
   const [a,b,c]=o.psu
   wire(g,0x252a34,[[x,y,z+5],[x-4,y-2,z+14],[x-23,y-17,z+13],[x-28,b,z+10],[a,b,c]],2)
  }
 }
 if(o.hasBoard){
  const leads=[]
  for(const s of sites){
   if(!s.port)continue
   const q=s.pos.slice(),b=(s.axis+1)%3,c=(s.axis+2)%3
   q[b]+=s.size*.42;q[c]-=s.size*.42
   if(s.axis===1){q[2]=s.pos[2]-s.size*.42;q[0]=s.pos[0]+s.size*.42}
   leads.push([s.port,'fan',q])
   if(s.led){const v=q.slice();v[b]-=5;leads.push([s.led,s.light,v])}
  }
  for(const a of accessories)if(a.led){
   const start=a.id==='$case'?[o.R-22,o.U-38,-o.Z+22]:[o.cx+15,o.cy+23,o.back+31]
   leads.push([a.led,a.light,start])
  }
  if(hub?.port)leads.push([hub.port,'fan',[hx+47,hy+5,hz+5]])
  if(hub?.led)leads.push([hub.led,'argb',[hx+47,hy-5,hz+5]])
  if(hub?.rearWired)leads.push([101,'fan',[o.fan[0]+7,o.fan[1]-48,o.fan[2]-38]])
  for(const [index,[n,kind,q]] of leads.entries()){
   const [x,y,z]=fanPort(o,n,kind).point
   const lighting=kind!=='fan'
   box(g,lighting?0x423645:0x3d4147,x,y,z+4,12,6,10,1)
   const behind=Math.max(-o.Z+4,o.back-9-(index%5)*2.4)
   const edge=x<o.left+o.bw*.25?o.left-6:x>o.left+o.bw*.75?o.left+o.bw+5:x
   const lift=y>o.top-o.bh*.34?o.top+6+index%4*3:y<o.top-o.bh*.67?o.top-o.bh-5-index%4*3:y
   const run=[q[0],q[1],behind]
   const path=viaHub(n)?[[x,y,z+8],[x,y+(lighting?-11:11),z+14],[x,y+(lighting?-16:16),behind],run,q]:
    [[x,y,z+8],[x,y,z+15],[edge,lift,z+16],[edge,lift,behind],[run[0],lift,behind],run,q]
   // Route along the tray with short bends, avoiding overshoot into the fan.
   const route=new T.CurvePath()
   const v=path.map(t=>new T.Vector3(...t))
   let start=v[0]
   for(let i=1;i<v.length-1;i++){
    const m=v[i],a=m.clone().lerp(v[i-1],Math.min(.4,5/m.distanceTo(v[i-1]))),b=m.clone().lerp(v[i+1],Math.min(.4,5/m.distanceTo(v[i+1])))
    if(start.distanceTo(a)>.01)route.add(new T.LineCurve3(start,a))
    if(a.distanceTo(b)>.01)route.add(new T.QuadraticBezierCurve3(a,m,b))
    start=b
   }
   route.add(new T.LineCurve3(start,v.at(-1)))
   const tube=new T.TubeGeometry(route,128,1.32,7,false).toNonIndexed()
   tube.userData.temp=true;mesh(g,tube,lighting?0x43394f:0x222935,0,0,0)
  }
 }
 batch(g)
 if(screws.children.length){
  screws.userData.fanScrews=true
  g.add(batch(screws))
 }
 return g
}
function rgbLine(mode,axis=0){
 return tex('line'+mode+axis,32,128,(c,w,h)=>{
  c.fillStyle=stops(c.createLinearGradient(0,0,0,h),palettes[mode]);c.fillRect(0,0,w,h)
  c.fillStyle=stops(c.createLinearGradient(0,0,w,0),['#ffffff00','#ffffffc0','#ffffff00']);c.fillRect(0,0,w,h)
 },{transparent:false,depthWrite:true})
}
function shade(p,x,y,z,w,h,rx=0,ry=0){
 const a=tex('ao',128,128,(c,w,h)=>circle(c,64,64,64,stops(c.createRadialGradient(64,64,0,64,64,64),['#00020aff','#000107bd','#00000000'])))
 plane(p,a,x,y,z,w,h,rx,ry)
}
function glass(p,x,y,z,w,h,ry=0,rec=null){
 const shade=rec?.glassTone>159?'pearl':rec?.glassTone<68?'smoke':'normal'
 const g=tex('glass'+shade,256,256,(c,w,h)=>{
  if(shade!=='normal'){c.fillStyle=shade==='smoke'?'#0c101923':'#d5e0fe1d';c.fillRect(0,0,w,h)}
  let a=c.createLinearGradient(0,0,w,h)
  for(let [f,col] of [[0,'#bed5ff22'],[.29,'#e4f3ff08'],[.292,'#15254b09'],[.64,'#6688bb09'],[.92,'#deeaff11'],[1,'#e4f4ff25']])a.addColorStop(f,col)
  c.fillStyle=a;c.fillRect(0,0,w,h)
 })
 g.userData.order=6;plane(p,g,x,y,z,w,h,0,ry)
}
const fixture=coolerMounts({group,box,circ,torus,screw,wire,label})
const bodyKit=caseTools({group,box,circ,torus,plane,light,mesh,label,tex,vent,screw,glass})
const {graphicsCard,powerSupply,chip,memory,m2}=machine({group,box,plane,circ,torus,wire,label,mesh,screw,vent,rotor:bodyKit.rotor,light,rgbLine})
export function coords(c,b,gpu,h,disk,extraFan,fixed,parts={}){
 let mini=c?.mini,xr=c?.xr
 let H=mini?408:xr?431:455,W=xr?450:432,D=xr?230:215
 const plan=fixed||c&&design(c,scanOf(c)),terra=plan?.build?.family==='terra',compact=plan?.id==='a4'||terra
 const customSize=c&&(caseSizes[plan.id]||envelope(plan))
 if(customSize)[W,H,D]=customSize
 if(terra)[W,H,D]=[343,212,153]
 let L=-W/2,R=W/2,B=-H/2,U=H/2,Z=D/2,back=compact?4.9:-Z+32,top=terra?U-18:compact?U-59:U-30,left=L+(compact?7:14)
 // Allow a thicker top radiator to clear the pump housing and memory latches.
 if(!compact&&h?.aio&&!h.front)top-=Math.min(Math.max(0,H-465),Math.max(0,liquidDesign(h).depth-29))
 const mb=motherboard(b||{}),itx=mb.itx,two=mb.slots===2
 const card=graphics(gpu||{}),[gLen,gHeight,gDepth]=card.dims
 const unit=supply(parts.psu||{}),[pd,pw,ph]=unit.dims
 const len=gpu?gLen:235,ml=storage(parts.ssd||{}).dims[0]
 const [bw,bh]=mb.dims,tiny=itx
 const dimm=two?[bw-39,bw-29.6]:[176,185.4,194.8,204.2]
 const m2x=tiny?118:152,m2y=tiny?109:137
 let center=[left+bw/2,top-bh/2,back],cx=left+(tiny?71:106),cy=top-(tiny?65:79),slot=top-(tiny?151:165)
 const seating=[[9,8],[bw-9,bh-7],[bw-9,8],[9,bh-7],...(itx?[]:[[9,151],[bw-9,151]]),...(mb.atx?[[151,8],[151,bh-7],[151,151]]:[])]
 const [dw,dh,dd]=measurePart(disk)?.dims||[100.5,69.85,7]
 const driveX=R-74-dw/2,driveY=B+54,driveEdge=driveX+dw/2+4,driveZ=Z-9-dd/2
 const o={terra,modular:unit.modular,mount:socketMount(b?.socket),ports:gpuPorts(gpu),hasBoard:!!b,hasGPU:!!gpu,hasPSU:!!parts.psu,W,H,D,L,R,B,U,Z,back,top,left,bh,bw,mb,tiny,m2x,m2y,ml,dimm,two,seating,center,cx,cy,slot,len,gHeight,gDepth,h,extraFan,compact,itx,plan,caseId:c?.id,
  hasDeck:!!(customSize&&['air207','lcd','timber','infinity'].includes(caseShape(c))),
  tray:disk?[driveX,driveY,driveZ,dw,dh,dd]:null,disk:[driveX,driveY,driveZ],satapwr:[driveEdge,driveY-14,driveZ],sata:[left+235,top-190,back+21],
  fan:[L+27,U-83,15],feedCPU:[L+49,U-26,-Z+8],feedATX:[L+292,U-123,-Z+8],feedGPU:[L+261,B+132,-Z+8],
  radiator:h?.front?[R-39,0,-1]:[-6,U-36,17],pump:[left+146,top-43,back+10],
  ramA:[left+dimm[two?0:1],top-83,back+8],ramB:[left+dimm[two?1:3],top-83,back+8],paste:[cx,cy,back+13],case:[0,0,0],board:center,cpu:[cx,cy,back+7],
  ram:[left+(parts.ram?.count===1?dimm[two?0:1]:(dimm[two?0:1]+dimm[two?1:3])/2),top-83,back+8],ssd:[left+m2x-ml/2,top-m2y,back+8],
  cooler:[cx,cy,back+12],gpu:[L+2+len/2,slot-12,back+gHeight/2+7],psu:[L+pd/2+2,B+ph/2+9,Math.min(28,Z-pw/2-6)],psuSize:[pd,pw,ph],
  atx:[left+bw-12,top-100,back+14],eps:[left+28,top-10,back+15],panel:[left+bw-25,top-bh+(tiny?37:11),back+8],
  audio:[left+(tiny?16:34),top-bh+(tiny?36:11),back+11],usb:[left+(tiny?77:106),top-bh+(tiny?36:10),back+12],usb2:[left+(tiny?43:67),top-bh+(tiny?36:10),back+10],typec:[left+(tiny?106:142),top-bh+(tiny?36:10),back+12],sysfan:[left+28,top-(tiny?110:150),back+10],
  gpupwr:[L+2+len*.828,slot-12+19-gDepth/2,back+gHeight+8],cpufan:[left+(tiny?111:155),top-10,back+8]}
 if(tiny)o.pump=[left+39,top-14,back+10]
 // Pick the lowest available side-facing port below the card on full ATX.
 o.sataBank=tiny?53:bh>=280?196:176
 const sataY=o.sataBank+(tiny?0:14*Math.min(bh>=280?3:1,(record(b).sata||3)-1))
 o.sata=[left+bw-1.6,top-sataY,back+13]
 if(!compact){
  // All bends and cutouts refer to the same centres in the tray.
  const side=Math.min(R-42,left+bw+23),exitZ=back-20
  const base=top-bh-12
  o.feedCPU=[o.eps[0],U-16,exitZ]
  o.feedATX=[side,o.atx[1],exitZ]
  o.feedGPU=[Math.min(side,o.gpupwr[0]+15),B+56,exitZ]
  o.sataExit=[side,o.sata[1]-(tiny?0:7),exitZ]
  if(tiny)o.sataExit[1]=top-39
  o.baseExit=base
  o.gpuExit=[Math.min(o.feedGPU[0],R-106),B+107,Math.min(Z-42,54)]
  o.ioExit={audio:left+26,usb2:left+65,usb:left+104,typec:left+139,panel:left+bw-23}
  if(tiny)o.ioExit={audio:left+14,usb2:left+45,usb:left+78,typec:left+111,panel:left+bw-22}
 }
 if(compact){
  // The A4 uses a vertical card on the reverse side of the spine.
  const gx=L+len/2+3,gy=B+19+gHeight/2,gz=-20
  // The cable face stays just below the cable channel. An SFX-L extends
  // downwards, keeping the same clearance under the top radiator.
  const psu=[terra?86:81,(terra?39:32)-pd/2,terra?36:35]
  const psuBolts=[[1,1],[-1,-1],[1,-1],[-1,1]].map(([i,j])=>[psu[0]+i*(pw/2-5),psu[1]+j*(pd/2+3),psu[2]+ph/2])
  Object.assign(o,{psu,psuBolts,gpu:[gx,gy,gz],gpupwr:[L+len*.828+3,gy+gHeight/2+1,gz+19-gDepth/2],
   gpuSeat:[L+88,B+15,-23],mains:[L-4,B+13.5,33],video:[L-4,gy,-33],
   feedCPU:[31,43,15],feedATX:[23,-22,20],feedGPU:[139,32,-17],
   disk:[R-73,B+22,35],satapwr:[R-19,B+22,54],hasDeck:true})
 }
 if(h?.aio){
  const kit=liquidDesign(h)
  o.radiator=h.front?[R-kit.depth-11,Math.max(0,U-23-kit.length/2),0]:[0,U-kit.depth-(compact?3:5),compact?0:Z-kit.fan/2-4.5]
 }
 placeHeaders(o,b)
 o.rear=rearLayout(o,card)
 return o
}
function tower(p,c,o,mode,open){
 const {W,H,D,L,R,B,U,Z,back}=o
 const rec=scanOf(c),shape=o.plan&&c.id===o.caseId?o.plan:design(c,rec),style=shape.style,studio=open===5,compact=style.short,dual=shape.build.dual
 const m=shape.build,metalSide=['metal','slots','holes','fabric'].includes(m.side)
 const shell=bodyKit.metalwork
 let w=style.w,xr=style.xr,mini=style.mini
 let brand=/lian li/i.test(c.name)?'LIAN LI':c.brand||c.name.split(' ')[0]
 if(studio){open=false;o={...o,hasGPU:false,hasBoard:false,hasPSU:false}}
 if(o.terra){
  shell.terra(p,o,shape,open)
  bodyKit.io(p,o,shape,0,0,mode>=0)
  o.strips=p.userData.strips
  return
 }
 if(shape.id==='a4'){
  shell.a4(p,o,shape,open)
  bodyKit.io(p,o,shape,0,0,mode>=0)
  o.strips=p.userData.strips
  return
 }
 let frame=tint(c.tint||style.tone,rec,w?.21:.43),plate=w?0xaab3c7:0x191d28,edge=w?0xd1d5df:0x485262,trim=w?0xffffff:0x0e1119
 const iii=shape.id==='air3',folded=iii||shape.id==='air216',splitSide=shape.hasDeck||folded||m.side==='split'
 const slots=Math.min(m.slots||(iii?8:mini?4:7),Math.max(1,Math.floor((H-211)/20)+1))
 const bend=xr&&m.roundGlass?Math.round(Math.min(60,D*.2)):0
 if(iii){frame=w?0xece8de:0x242527;plate=w?0xcac7c5:0x1b1c20;edge=w?0xe4e2de:0x3e4045}
 let total=iii?4:style.fans
 if(m.color&&!w)frame=m.color
 if(!shape.fixedLC&&!w&&!m.color&&m.side!=='glass'){frame=0x292a2c;edge=0x353638;trim=0x242426}
 let front=xr?(bend?R-bend:R-6):R-28
 let lightMode=c.id==='3_0'&&mode>=0?1:mode
 if(!shape.lit&&c.mapped)lightMode=-1
 let led=lightMode<0?grey:light(palettes[lightMode][1])
 for(let i of [L+37,R-38])for(let j of [-Z+27,Z-30]){
  if(folded){
   box(p,frame,i,B-7.8,j,51,16.2,38,2.8)
   box(p,edge,i,B-15.2,j,46,4,35,1.45)
   box(p,w?0x999da1:black,i,B-18.22,j,41,4.1,31,1.6)
  }else{
   box(p,black,i,B-10,j,45,21,33,5)
   box(p,edge,i,B-7,j,46,13,34,3)
  }
 }
 box(p,frame,folded?-12.5:0,B+5,0,folded?W-25:W,10,D,3)
 if(lightMode>=0&&!studio&&!iii&&!metalSide&&shape.lit){
   let l=lightMode,rad=tex('wash'+l,128,128,(c)=>circle(c,64,64,64,stops(c.createRadialGradient(64,64,0,64,64,64),[palettes[l][2]+'7c',palettes[l][3]+'32','#00000000'])),{blending:T.AdditiveBlending})
   plane(p,rad,L+95,U-91,back-2,189,179)
   plane(p,rad,R-92,B+111,0,162,D-9,-Q)
   plane(p,rad,R-59,22,back-2,116,H-56)
 }
 box(p,plate,folded?-14:0,0,-Z+4,folded?W-32:W-4,H,8,2)
 // Form the motherboard tray around the opening for the CPU cooler backplate.
 const trayLeft=L+8,trayRight=Math.min(R-13,Math.max(R-82,o.feedATX[0]+21))
 const rect=(path,x,y,w,h,r)=>{
  const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2
  path.moveTo(a+r,c);path.lineTo(b-r,c);path.quadraticCurveTo(b,c,b,c+r)
  path.lineTo(b,d-r);path.quadraticCurveTo(b,d,b-r,d);path.lineTo(a+r,d);path.quadraticCurveTo(a,d,a,d-r)
  path.lineTo(a,c+r);path.quadraticCurveTo(a,c,a+r,c)
  return path
 }
 const sheet=rect(new T.Shape(),(trayLeft+trayRight)/2,0,trayRight-trayLeft,H-12,2)
 const slot=(x,y,width,height,r=4,trim=true)=>{
  if(y-height/2<B+6||y+height/2>U-6||x+width/2>=trayRight||x-width/2<=trayLeft)return
  sheet.holes.push(rect(new T.Path(),x,y,width,height,r))
  if(!trim)return
  const rim=rect(new T.Shape(),x,y,width+3,height+3,r+1)
  rim.holes.push(rect(new T.Path(),x,y,width-2,height-2,r-1))
  const rubber=new T.ExtrudeGeometry(rim,{depth:2.8,bevelEnabled:false,curveSegments:4})
  rubber.userData.temp=true
  mesh(p,rubber,0x252932,0,0,back-8)
  box(p,black,x,y,back-12,width,height,1,.55)
 }
 const plateW=o.tiny?90:112,holeX=o.cx,holeY=o.cy-15
 slot(holeX,holeY,plateW,103,5,false)
 box(p,w?0x737e94:dark,holeX,holeY,back-22,plateW+12,114,2,1)
 slot(o.feedCPU[0],o.feedCPU[1],36,12)
 slot(o.feedATX[0],o.feedATX[1],22,64)
 slot(o.sataExit[0],o.sataExit[1],22,34)
 for(const [key,x] of Object.entries(o.ioExit))slot(x,o.baseExit,key==='usb'?26:20,12)
 const trayGeo=new T.ExtrudeGeometry(sheet,{depth:3.5,bevelEnabled:false,curveSegments:4})
 trayGeo.userData.temp=true
 mesh(p,trayGeo,plate,0,0,back-11)
 for(const [x,y] of o.seating){
  const sx=o.left+x,sy=o.top-y
  circ(p,w?0xb49b70:0x927952,sx,sy,back-4.5,3.6,7,Q,0,6)
  circ(p,dark,sx,sy,back-1,1.44,.34)
 }
 let outside=group(p,L-.7,0,0);outside.rotation.y=-Q
 punch(box,outside,plate,D-5,H-7,-3.7,6,rearHoles(o))
 for(let x of [-Z+11,Z-11]){
  box(outside,frame,x,0,1,14,H-4,3,1)
  for(let y of [B+16,U-15,B+111])screw(outside,x,y,3)
 }
 box(outside,black,23,U-84,1,127,127,3,5)
 plane(outside,vent(28,28,w?'#bac1ce':'#3a414d'),23,U-84,3,126,126)
 for(let x of [-30,76])for(let y of [U-137,U-31])screw(outside,x,y,4)
 if(!o.hasBoard)box(outside,black,...o.rear.io.slice(0,2),.6,...o.rear.io.slice(2),1,1)
 for(let i=0;i<slots;i++){
  if(o.hasGPU&&i<o.rear.count)continue
  let y=o.rear.slot-i*20.32
  box(outside,black,4,y,2,139,17,3,1)
  plane(outside,vent(32,4,w?'#a9b5c8':'#414958'),4,y,4,134,16)
  screw(outside,80,y,3)
 }
 if(!o.hasPSU)box(outside,trim,2,B+54,1,157,85,3,2)
 if(o.hasGPU)for(const [,y,z] of o.gpuBolts){
  box(outside,grey,z-3,y,1,14,13,2,1);screw(outside,z,y,3,3.1)
 }
 let other=group(p,folded?-14:0,0,-Z-1);other.rotation.y=PI
 if(folded){
  const span=W-35
  box(other,frame,0,54,0,span,H-116,3,1)
  glass(other,0,54,2,span-8,H-124,0,rec)
  box(other,w?0x60646b:dark,0,B+55,0,span,104,3,1)
  bodyKit.lc3.sheet(other,0,B+55,2,span,103,w,'side')
  for(const y of [B+109,B+2])box(other,edge,0,y,.4,span,3,4,1)
 }else{
 box(other,frame,0,0,0,W-6,H-8,3,1)
 if(m.side==='holes'||m.side==='slots'||m.side==='fabric')shell.grill(other,0,0,2.7,W-54,H-64,m.side,w?0xe1e4e6:m.color||0x3c3d40,m.side==='slots'?10:4)
 for(let x of [L+8,R-8]){
  box(other,edge,x,0,2,2,H-22,1)
  for(let y of [B+12,U-12])screw(other,x,y,2)
 }
 if(xr){
  box(other,black,L+85,U-170,2,135,273,1,1)
  plane(other,vent(38,72,w?'#bdc6d6':'#454d5b'),L+85,U-170,3,135,273)
 }
 }
 let rear=group(p,L+8,U-83,15);rear.rotation.y=Q
 box(rear,black,0,0,-3,136,140,4)
 plane(rear,vent(32,33,w?'#abb5cd':'#50566b'),0,0,0,135,139)
 // Standoffs bridge the sheet metal to the actual fan frame.
 const stockSize=iii||shape.id==='air216'?140:shape.timber||shape.inf?136:120
 const attachRear=(y,z,size)=>{
  const pitch=50.8*size/120,dist=z-10.46*size/120
  for(const i of [-1,1])for(const j of [-1,1]){
   circ(rear,frame,pitch*i,y+pitch*j,dist/2-1,4,dist+3,Q,0,8)
   screw(rear,pitch*i,y+pitch*j,-4,2.3)
  }
 }
 if((studio||!o.extraFan)&&shape.rear)attachRear(0,16,stockSize)
 if(o.extraFan&&!studio)attachRear(0,o.fan[0]-L-8,measurePart(o.extraFan).dims[0])
 if(m.twoRear)attachRear(-121,16,120)
 if((studio||!o.extraFan)&&shape.rear)bodyKit.rotor(rear,0,0,16,stockSize,{w,mode:splitSide&&!shape.inf?-1:lightMode,num:7,brand})
 if(m.twoRear)bodyKit.rotor(rear,0,-121,16,120,{w,mode:lightMode,num:7,brand})
 for(let j=0;j<slots;j++){
  if(o.hasGPU&&j<o.rear.count)continue
  let y=o.rear.slot-j*20.32
  box(p,edge,L+9,y,10,6,17,143,1)
  if(folded){
   box(p,w?0x727883:0x0a0c10,L+12.3,y,6,.8,12.9,125,1)
   plane(p,vent(35,3,w?'#dddde1':'#343840'),L+12.94,y,6,125,13,0,Q)
   const cap=group(p,L+12.9,y,74);cap.rotation.y=Q;screw(cap,0,0,.36,2.72)
  }else for(let n=0;n<3;n++)box(p,black,L+13,y,-34+42*n,1,5,33)
 }
 if(!shape.hasDeck&&!xr&&total>4&&!(o.h?.aio&&!o.h.front)){
  for(let j=0;j<2;j++){
   const x=-78+131*j
   fan(p,x,U-20,7,118,lightMode,w,0,Q)
   for(const a of [-50,50])for(const b of [-50,50])circ(p,frame,x+a,U-6,7+b,4,12,0)
  }
 }
 if(folded)bodyKit.lc3.roof(p,o,shape)
 else{
 const glassTop=m.roofGlass||m.family==='vision'||/vision compact/i.test(c.name)
 if(glassTop){
  for(const z of [Z-5,-Z+5])box(p,frame,0,U-4,z,W,8,8)
  for(const x of [L+5,R-5])box(p,frame,x,U-4,0,8,8,D)
  plane(p,tex('glassRoof',128,128,(c,n)=>{const grad=c.createLinearGradient(0,0,n,n);grad.addColorStop(0,'#bbc9de3d');grad.addColorStop(.55,'#9bb3ce12');grad.addColorStop(1,'#dce3ef43');c.fillStyle=grad;c.fillRect(0,0,n,n)}),0,U+.4,0,W-12,D-14,-Q)
 }else{
  box(p,frame,0,U-5,0,W,10,D,1.8)
  const roof=m.style==='bay'&&m.family==='officeBox'||m.family==='quietBox'&&m.side==='metal'
  if(!roof){
   const margin=shape.loc==='top'||shape.loc==='corner'?62:19
   shell.grill(p,(19-margin)/2,U+.64,0,W-19-margin,D-35,m.family==='terra'?'slots':'holes',w?0xe4e5e5:m.color||0x3a3c41,m.family==='terra'?8.6:4.05,-Q)
  }
  if(m.handle){
   for(const t of [-1,1])box(p,frame,t*W*.239,U+12,0,14,22,29,2)
   box(p,w?0xe2e3e2:0x272829,0,U+24,0,W*.48+15,10,30,3)
  }
 }
 }
 bodyKit.io(p,o,shape,edge,frame,mode>=0)
 o.strips=p.userData.strips
 for(let i of (bend?[L+6]:[L+6,front-4])){
  box(p,frame,i,0,Z-9,12,H,16,1)
  box(p,edge,i,0,Z+.5,10,H-4,3,1)
 }
 for(let y of [U-8,B+8]){
  box(p,trim,(L+front)/2,y,Z-6,front-L,16,12,1.6)
  box(p,edge,(L+front)/2,y+6,Z+1,front-L-2,1,2)
 }
 if(!open&&metalSide){
  const sw=front-L-5,x=(front+L)/2,kind=m.side
  box(p,frame,x,0,Z+1,sw,H-9,3.8,1.2)
  const tone=w?0xe3e6e8:m.color||0x37393b
  if(kind==='metal'){
   if(shape.family==='officeBox'||shape.family==='slim'){
    const h=shape.family==='slim'?118:90
    shell.grill(p,x-sw*.19,24,Z+3.3,98,h,'holes',tone,4.2)
    for(const t of [-1,1])box(p,edge,x,t*(H*.41),Z+3.12,sw-49,1.1,1)
   }
  }else{
   const pad=shape.loc==='rail'?49:kind==='slots'?16:24
   const tw=sw-(shape.loc==='side'||shape.loc==='column'?82:kind==='slots'?21:40)
   shell.grill(p,x-(shape.loc==='side'||shape.loc==='column'?20:0),(pad-18)/2,Z+3.3,tw,H-pad-18,kind,tone,kind==='slots'?8.4:kind==='fabric'?2.15:4.5)
  }
 }else if(!open){
  let kick=splitSide?108:0
  glass(p,(L+front)/2+(bend?2.5:0),kick/2,Z+2,front-L-(bend?4:9),H-14-kick,0,rec)
  if(folded){
   const sx=(L+front)/2,sw=front-L-7
   const tintPanel=tex('panel-reflection'+w,384,384,(c,n)=>{
    const rim=c.createRadialGradient(n*.45,n*.42,n*.05,n*.45,n*.42,n*.75)
    for(const [at,alpha] of [[0,'10'],[.56,'1a'],[.87,'35'],[1,'56']])rim.addColorStop(at,(w?'#e1e4eb':'#0b0f15')+alpha)
    c.fillStyle=rim;c.fillRect(0,0,n,n)
   })
   tintPanel.userData.order=7
   plane(p,tintPanel,sx,54,Z+2.18,sw-3,H-124)
   box(p,w?0x797b7c:0x101319,sx,B+55,Z-3,sw,105,8,1)
   bodyKit.lc3.sheet(p,sx,B+55,Z+2,sw,105,w,'side')
   for(let y of [B+2,B+109,B+115,U-7])box(p,frame,sx,y,Z+1,sw,4.9,4.8,1)
   for(let x of [L+6,front-5])box(p,frame,x,56,Z+1,10,H-126,5,1.32)
   for(let y of [U-30,B+141]){
    circ(p,edge,L+2,y,Z+1,3,27,0)
    for(let side of [-1,1])circ(p,frame,L+2,y+side*9,Z+1,3.3,8,0)
   }
  }else if(kick){
   box(p,frame,(L+front)/2,B+56,Z-4,front-L-8,107,8,1.5)
   plane(p,vent(142,34,w?'#e0e1e7':'#292c32',.85),(L+front)/2,B+55,Z+1,front-L-13,100)
   box(p,edge,(L+front)/2,B+111,Z,front-L-6,3,6,1)
   if(/ch[35]60 digital/i.test(m.name)){
    box(p,0x11151e,front-73,B+55,Z+2,110,51,2.4,3)
    for(const [dx,part,degree] of [[-25,'CPU','36°'],[25,'GPU','41°']]){
     label(p,part,front-73+dx,B+67,Z+3.4,22,6,'#bbcad8')
     if(mode>=0)label(p,degree,front-73+dx,B+49,Z+3.5,32,17,'#c0fff6')
    }
   }
  }
 }
 if(!splitSide&&!metalSide&&!xr)for(let i of [L+9,front-9])for(let y of [U-11,B+11]){
  circ(p,black,i,y,Z+3,5,3);screw(p,i,y,Z+5,3.5)
 }
 // Нижний отсек с отдельным окном блока питания.
 const intake=o.h?.aio&&o.h.front&&!studio
 let right=intake?Math.min(front-18,o.radiator[0]-30):front-18
 if(!(dual||compact)){
 const sw=right-L-5, sx=L+sw/2+5
 const lid=group(p,sx,B+106,0),exit=o.gpuExit
 lid.rotation.x=-Q
 const cut=[[exit[0]-sx,-exit[2],52,18]]
 punch(box,lid,frame,sw,D-16,0,6,cut)
 box(p,plate,right-3,B+56,0,5,98,D-17,1)
 const tray=studio?null:o.tray,edgeX=tray?Math.max(L+149,tray[0]-tray[3]/2-6):right
 box(p,frame,(L+edgeX)/2,B+98,Z-11,edgeX-L,17,6,1)
 box(p,frame,(L+edgeX)/2,B+14,Z-11,edgeX-L,16,6,1)
 if(tray){
  const [dx,dy,dz,dw,dh,dd]=tray
  const bracket=group(p,dx,dy,dz)
  box(bracket,trim,0,0,-dd/2-3,dw+8,dh+3,4,2)
  for(const j of [-1,1]){
   box(bracket,frame,-dw/2-2,j*dh*.36,-1,3,dh*.25,dd+4,1)
   box(bracket,trim,dw/2+2,j*dh*.39,-1,3,dh*.2,dd+4,1)
   box(bracket,metal,0,j*(dh/2-3),-dd/2-18,dw-4,4,30)
  }
 }
 box(p,frame,L+17,B+55,Z-11,20,77,6,1)
 box(p,frame,(L+147+edgeX)/2,B+55,Z-11,edgeX-L-147,76,6,1)
 if(open===2){
  for(let child of p.children){if(child.position.z===Z-11&&child.position.y<B+110)child.visible=false}
 }
 // The vent texture and the cover share the same physical cable pass-through.
 const meshLayer=group(lid,0,7,0)
 punch((g,c,x,y,z,w,h)=>{
  box(g,black,x,y,z-.8,w,h,1)
  plane(g,vent(Math.max(1,Math.round(w/4)),Math.max(1,Math.round(h/4)),c),x,y,z,w,h)
 },meshLayer,w?'#c6cee0':'#38414f',sw-20,D-65,4,1,[[cut[0][0],cut[0][1]-7,52,18]])
 const rim=group(lid,cut[0][0],cut[0][1],4)
 punch(box,rim,metal,58,24,.5,1.5,[[0,0,52,18]])
 punch(box,rim,black,54,20,1.2,1.4,[[0,0,49,15]])
 }else{
   box(p,trim,0,B+11,0,W-44,7,D-12)
   plane(p,vent(100,42,w?'#e1e4ed':'#555e68'),0,B+15,0,W-51,D-26,-Q)
   for(let j of [-1,1])for(let i=-1;i<=1;i++)box(p,metal,i*112,B+15,j*(Z-34),83,3,4,1)
   if(compact){
    box(p,plate,R-90,U-93,back+30,111,165,42,3)
    for(let i=0;i<6;i++)box(p,trim,R-90,U-46-i*16,back+53,81,7,1)
    if(/b4[wx]/i.test(c.name))for(let i of [-1,1])fan(p,i*68,U-24,0,119,-1,w,0,Q)
   }
 }
 if(!xr){
  if(!compact&&!splitSide&&!metalSide&&shape.face!=='solid'&&(!o.tray||studio)){
  for(let i=0;i<10;i++)box(p,trim,L+182+i*9,B+54,Z-7,4,43,1).rotation.z=-.4
  label(p,brand,right-57,B+48,Z-7,74,14,w?'#464a5b':'#a6adc0')
  box(p,led,right-57,B+34,Z-7,75,1.25,1)
  }
  bodyKit.frontPanel(p,studio?{...o,h:null}:o,shape,rec,mode,brand,frame,edge,trim)
  if(shape.hasDeck){
   const deck=group(p,0,B+121,19);deck.rotation.x=-Q
   for(let j=0;j<2;j++)bodyKit.rotor(deck,L+74+j*122,0,0,119,{w,mode:-1,num:11,brand})
  }
 }else{
  const stacks=m.count??Math.min(3,Math.max(0,total-1))
  for(let j=0;j<stacks;j++){
   const diameter=Math.min(m.diameter||120,(H-(dual?26:105))/stacks-1)
   const rail=group(p,R-diameter/2-24,(dual?0:45)+((stacks-1)/2-j)*(diameter+1.1),back+(m.diagonal?56:17))
   if(m.diagonal)rail.rotation.y=-PI/4
   const post=50.8*diameter/120
   for(const a of [-post,post])for(const b of [-post,post]){
    const base=rail.position.z-a*Math.sin(rail.rotation.y)-10*diameter/120*Math.cos(rail.rotation.y)
    const end=-Z+6
    const x=rail.position.x+a*Math.cos(rail.rotation.y)-10*diameter/120*Math.sin(rail.rotation.y)
    if(base>end)circ(p,frame,x,rail.position.y+b,(base+end)/2,3.7,base-end+3,Q,0,8)
   }
   bodyKit.rotor(rail,0,0,0,diameter,{w,mode:shape.lit?mode:-1,rim:true,brand,num:9})
  }
  if(m.deck){
   const shelf=group(p,0,B+(dual?27:126),9);shelf.rotation.x=-Q
   for(let j=0;j<m.deck;j++)bodyKit.rotor(shelf,L+86+j*121,0,0,118,{w,mode:shape.lit?mode:-1,rim:true,num:9})
  }
  glass(p,R-1,0,-bend/2,D-bend,H-10,Q,rec)
  if(bend){
   // Tangential sections keep the corner open to the view through the door.
   const n=18,step=Q/n,arc=2*bend*Math.sin(step/2)
   for(let i=0;i<n;i++){
    const angle=step*(i+.5),x=R-bend-1+bend*Math.sin(angle),z=Z-bend+bend*Math.cos(angle)
    glass(p,x,0,z,arc+.08,H-14,angle,rec)
    for(const y of [U-7,B+7])box(p,frame,x,y,z,arc+.2,13,6).rotation.y=angle
   }
  }
  for(let j of (bend?[-1]:[-1,1]))box(p,edge,R-4,0,j*(Z-3),6,H,5)
  if(!dual){
   box(p,plate,R-4,B+52,0,7,99,D-5)
   label(p,brand,R+.3,B+52,0,72,16,w?'#505566':'#aeb6c8',0,Q)
  }else{
   const strip=shape.family==='vision'?7:m.photometry?.bar?D*m.photometry.bar:rec?.bar?D*rec.bar:46
   box(p,frame,R-3,0,-Z+strip/2,9,H-10,strip,1)
   box(p,edge,R+2,0,-Z+strip,1.3,H-18,2)
   if(strip>19)label(p,brand,R+2.6,B+26,-Z+strip/2,Math.min(30,strip-3),8,w?'#505566':'#aeb6c8',0,Q)
   if(style.rgb&&mode>=0)for(let sign of [-1,1]){
    plane(p,rgbLine(mode),0,sign*(U-8),Z+4,4,W-8,0,0,Q)
    plane(p,rgbLine(mode),R+2,sign*(U-8),0,4,D-12,0,Q,Q)
   }
  }
 }
}

function pcb(white){
 return tex('board'+white,768,960,(c,w,h)=>{
  c.fillStyle=white?'#c0c5ca':'#15191b';c.fillRect(0,0,w,h)
  let s=43,ran=()=>((s=s*16807%2147483647)/2147483647)
  for(let i=0;i<260;i++){
   let x=ran()*w,y=ran()*h;c.strokeStyle=white?'#a9afb1':ran()<.5?'#343738':'#242a29';c.lineWidth=1.6
   c.beginPath();c.moveTo(x,y);c.lineTo(x+19,y+19);c.lineTo(x+76,y+19);c.lineTo(x+129,y+72);c.stroke()
   circle(c,x,y,2.1,'#707070')
  }
  for(let i=0;i<500;i++){
   let x=ran()*w,y=ran()*h
   c.fillStyle='#555866';c.fillRect(x,y,11,4);c.fillStyle='#090c12';c.fillRect(x+2,y,7,4)
  }
 },{transparent:false,depthWrite:true,side:T.FrontSide})
}
function port(p,x,y,w,h,n,z,slot){
 const vertical=h>w,power=slot==='atx'||slot==='eps',led=slot==='argb'||slot==='rgb',fan=led||slot.endsWith('fan')||slot==='pump'
 const dim=vertical?h:w,height=power?10:slot==='usb'?7:3
 const plastic=slot==='usb'?0x273a53:0x23282e
 box(p,plastic,x,y,z-4+height/2,w,h,height,.62)
 const top=z-4+height
 if(fan&&!led)box(p,plastic,x,y+2,top+2,w-3,1,5,.35)
 if(power)box(p,grey,x+(vertical?w/2:0),y+(vertical?0:h/2),top-3,vertical?2:6,vertical?6:2,3)
 for(let i=0;i<n;i++)for(let j=0;j<(fan?1:2);j++){
  if(slot==='argb'&&i===2)continue
  const pitch=(dim-1)/n,u=(i-(n-1)/2)*pitch,v=fan?0:(j-.5)*(power?4.6:3.1)
  const X=x+(vertical?v:u),Y=y+(vertical?u:v)
  if(power){
   box(p,black,X,Y,top,pitch-.48,pitch-.48,.37)
   box(p,gun,X,Y,top+.24,1.86,1.86,.21)
   box(p,black,X,Y,top+.37,1.1,1.1,.12)
  }else{
   if(!fan&&j===1&&i===n-(slot==='audio'?2:1))continue
   if(slot==='usb')box(p,black,X,Y,top,pitch-.24,2.77,.42)
   box(p,gold,X,Y,top+1.77,.72,.72,3.9)
  }
 }
}
function board(g,b,o,loose=false){
 const {mb,bw:w,bh:h,tiny,m2x,m2y,ml}=o
 const p=group(g,-w/2,h/2,0),brand=(b.brand||b.name.split(' ')[0]).toUpperCase()
 const base=mb.white?0xc2c9cd:0x15191c,shield=mb.white?0xdbdcdd:0x363b41,rib=mb.white?0x8c9199:0x555c62
 const accent=mb.accent,ink=mb.white?'#252729':'#d9e1e5'
 const x=o.cx-o.left,y=o.cy-o.top
 const quality=/gaming|rog|aorus|tomahawk|steel legend|mag |tuf|taichi|prime|mpg|proart/i.test(b.name)
 const intel=/LGA/.test(b.socket),am4=b.socket==='AM4'
 const rear=group(p,w/2,-h/2,-1.1);rear.rotation.y=PI
 box(p,base,w/2,-h/2,0,w,h,1.8,.7)
 plane(p,pcb(mb.white),w/2,-h/2,.96,w-.9,h-.9)
 plane(rear,pcb(mb.white),0,0,0,w-1,h-1)
 fixture.backing(p,x,y,o.mount)
 // Solder pads, controllers and small passive components on the front.
 for(let i=0;i<(tiny?26:63);i++){
  const px=9+(i*67+13)%(Math.floor(w)-18),py=-13-(i*43+7)%(Math.floor(h)-27)
  if(px>42&&px<127&&py>-119||py<-h+23)continue
  box(p,0x24272a,px,py,1.72,6,5,1.33,.3)
  for(let j=-2;j<=2;j++){
   box(p,0x8b9295,px+1.12*j,py-2.9,1.6,.55,1.33,.61)
   box(p,0x888781,px+1.12*j,py+2.9,1.6,.55,1.33,.61)
  }
 }
 // VRM heatsink fins and the rear panel, including real connector openings.
 const ioWidth=tiny?22:38,ph=tiny?90:116
 box(p,gun,10,-ph/2-19,14,19,ph,25,1)
 const offset=loose&&!o.installed?0:o.left-o.L
 if(offset)box(p,grey,-offset/2,-ph/2-18,14,offset,ph-1,28)
 const io=group(p,-offset,-ph/2-18,14);io.rotation.y=-Q
 box(io,shield,0,0,0,29,ph,2.3,1.2)
 g.userData.boardPanels=[rearConnectors(io,o,b,offset,ph,{box,circ,torus,label}),internals(o,b)]
 if(quality||!tiny){
  box(p,shield,ioWidth/2+3,-ph/2-20,26,ioWidth,ph+2,13,1.8)
  for(let i=0;i<12;i++)box(p,i===2?accent:rib,ioWidth/2+3,-27-i*3.6,33,ioWidth-5,1.6,3).rotation.z=-.17
  box(p,accent,ioWidth-1,-ph+2,32.9,2.5,33,1).rotation.z=-.08
  label(p,brand,ioWidth/2+2,-ph+7,33,Math.min(36,ph*.37),tiny?6:10,ink,0,0,Q)
 }
 const phases=quality&&!tiny?9:6
 for(let i=0;i<phases;i++){
  box(p,0x454950,x-(tiny?39:51),y+31-i*9,5,7,7,7,.6)
  circ(p,0xaab0ad,x-(tiny?32:42),y+32-i*9,5,3.05,8,Q,0,12)
  circ(p,0x4f5959,x-(tiny?32:42),y+32-i*9,9.15,2.5,.3,Q,0,12)
 }
 const auxCPU=/b650m? gaming plus/i.test(b.name)
 if(auxCPU){
  port(p,51,-10,21,11,4,6,'eps')
  label(p,'CPU_PWR2',51,-21,1.35,19,3.6,ink)
 }
 // Reserve the top strip for the two training fan headers.
 const vrm=group(p,x,tiny?-19.5:-24,0)
 if(quality){
  box(vrm,shield,0,0,10,tiny?43:80,tiny?11:20,17,1.7)
  const count=tiny?1:2
  for(let j=-count;j<=count;j++)box(vrm,rib,0,j*3.9,20,tiny?41:78,1.55,5)
 }
 for(let i=-3;i<=3;i++)box(p,gun,x+i*9,y+36,5,7.45,7.2,7,1)
 // Socket key, contact field, latch and retention hardware.
 const sh=intel?51:45
 box(p,am4?0x646564:al,x,y,4,52,sh+7,5,2)
 box(p,black,x,y,6.5,43,sh,1)
 box(p,am4?metal:0x926e3c,x,y,7.1,36,sh-8,.5)
 plane(p,vent(32,34,am4?'#c9c8c1':'#f9cc80'),x,y,7.4,36,sh-8)
 box(p,0x202122,x,y,7.5,13,17,.6)
 for(let i of [-1,1]){
  box(p,am4?grey:silver,x+i*22,y,7.7,3,sh-4,2.1,.65)
  for(let j of [-1,1]){
   screw(p,x+i*23,y+j*sh/2,8.1,1.6)
  }
 }
 box(p,gold,x-21,y+sh/2+1,9,3,3,1)
 wire(p,silver,[[x+19,y+sh/2,8],[x+28,y+sh/2,8],[x+28,y,7],[x+28,y-sh/2-2,9],[x+24,y-sh/2-5,10]],1.1)
 for(const [i,dx] of o.dimm.entries()){
  box(p,i%2?rib:dark,dx,-83,6,6,140,9,.75)
  box(p,black,dx,-83,10.59,3,130,.65)
  box(p,grey,dx,-84,11,3,3,1)
  for(let side of [1,-1])box(p,i%2?al:grey,dx,-83+side*68,11,6,8,9,1)
  label(p,o.two?i?'B1':'A1':['A1','A2','B1','B2'][i],dx,-158,1.42,7,4.5,ink)
 }
 const pcies=record(b).pcie||(o.itx?1:2)
 for(let i=0;i<(o.itx?1:Math.min(3,pcies));i++){
  const t=i?i===1?h-44:h-87:o.top-o.slot,px=i?104:76.5
  box(p,i?metal:al,px,-t,7,102,10,11,1)
  box(p,black,px,-t,13,99,3.8,1)
  box(p,grey,px-31,-t,13,3,5,1)
  box(p,al,px+55,-t,10,10,10,12,1)
 }
 for(const [tag,slot,ww,hh,n] of [['USB 2','usb2',18,8,5],['HD_AUDIO','audio',18,8,5],['USB 3','usb',29,10,10],['TYPE-E','typec',18,8,0],[b.panel||'JFP1','panel',21,8,5],['','eps',21,11,4],['','atx',12,52,12]]){
  const [a,z]=o[slot],x=a-o.left,y=z-o.top
  if(n)port(p,x,y,ww,hh,n,6,slot)
  else{
   box(p,silver,x,y,5,18,8,9,1)
   box(p,black,x,y,10,16,6,2,.75)
   box(p,grey,x,y,11,12,1,1,.4)
  }
  if(tag)label(p,tag,x,y+(y>-25?-10:9),1.35,Math.min(tag.length*3.22,26),4.6,ink)
 }
 for(const h of o.headers.list){
  const [a,z]=h.point,x=a-o.left,y=z-o.top
  port(p,x,y,12,6,4,6,['argb','rgb'].includes(h.kind)?h.kind:'sysfan')
  label(p,h.name,x,y+(y>-25?-7:7),1.39,Math.min(h.name.length*2.1,21),3,ink)
 }
 const post=m2x-ml+2.75
 label(p,'M.2',post-14,-m2y,1.35,14,5,ink)
 box(p,0x303438,m2x,-m2y,6,6.5,23,7,1)
 for(let j=0;j<17;j++)box(p,gold,m2x-3.2,-m2y-8+j,7.8,1,.56,.5)
 circ(p,gold,post,-m2y,4,3,5)
 circ(p,dark,post,-m2y,6.6,1.45,.4)
 if(!loose)screw(p,post,-m2y,7.6,2.3)
 for(let i=0;i<(tiny?1:Math.min(4,record(b).sata||3));i++){
  const sy=o.sataBank+i*14
  box(p,0x232629,w-9,-sy,10,14,12,16,.55)
  for(const z of [7,13])box(p,black,w-1.8,-sy,z,.6,9,3.51)
 }
 if(!tiny){
  const sx=w-47
  box(p,shield,sx,-201,8,48,43,12,2)
  for(let i=0;i<10;i++)box(p,rib,sx-18+i*4,-201,15,2,33,2).rotation.z=-.19
  box(p,shield,sx,-201,16.4,46,13,1.4,.4)
  label(p,brand,sx,-201,17.21,29,8,ink)
  circ(p,gun,34,-194,4,12.25,6);circ(p,al,34,-194,7.3,10.7,1)
  label(p,'+',34,-194,7.88,5,5,'#424242')
  for(let j=0;j<(mb.atx?11:7);j++)circ(p,j%2?gold:grey,13+(j%2)*9,-167-j*8,6,3,9,Q,0,10)
  if(mb.atx&&quality){
   box(p,shield,106,-229,6,113,25,8,1)
   for(let j=0;j<4;j++)box(p,rib,106,-222-j*4.5,10.4,107,1.7,1)
   label(p,'M.2',145,-229,11.24,14,6,ink)
  }
  label(p,b.name.slice(0,34),104,-182,1.4,102,5,ink)
 }
 for(const [i,j] of o.seating){
  circ(p,gold,i,-j,1.38,4,.69);circ(p,black,i,-j,1.78,2.3,.22)
  if(!loose)screw(p,i,-j,3,3.6)
 }
}
function radiator(p,c,mode){
 const v=liquidDesign(c),{fan:f,count,length,depth,span,brand}=v
 const w=c.white,col=w?0xe5e7e8:0x1c2027,side=w?0xb7c1ce:0x414650
 const end=(length-span)/2
 for(const k of [-1,1])box(p,col,0,-3.9,k*(f/2-2.5),span,8,4,1)
 // Open field of fins between two machined rails. Tank edges sit outside fan footprints.
 box(p,w?0xbcc4c8:0x101217,0,depth/2-1,0,span,depth-6,f-7)
 for(let j=0;j<span/3;j++)box(p,side,3*j-span/2+1.4,depth/2-1,0,.85,depth-2,f-9)
 for(const i of [-1,1]){
  box(p,col,0,depth/2-1,i*f/2,length-3,depth,3,1.4)
  box(p,col,i*(span+end)/2,depth/2-1,0,end+2,depth,f-1,3)
  box(p,side,i*(length-3)/2,depth/2-1,0,1.4,depth-5,f-9,.65)
  for(const a of [-1,1])box(p,col,0,a*(depth/2-1)+depth/2-1,i*(f/2-5),length-4,2,10,.7)
  for(const [radius,y,h,tone] of [[8.3,-3,7,side],[7.4,-10,9,col],[7,-15,2,silver]])circ(p,tone,pipeEnd(v),y,14*i,radius,h,0)
 }
 for(const [x,z] of seats(v)){
  box(p,col,x,-4.1,z,11.6,9.4,11.6,1.5)
  circ(p,silver,x,-10,z,1.8,20,0)
  circ(p,side,x,depth-1,z,4.5,1,0)
  circ(p,black,x,depth-.35,z,2.25,.55,0)
 }
 label(p,brand,0,depth/2,f/2+2.1,Math.min(83,span*.47),10,w?'#192532':'#e9ecf1')
 for(let i=0;i<count;i++){
  const rotor=group(p,(i-(count-1)/2)*f,-16.7,0)
  rotor.rotation.x=Q
  bodyKit.rotor(rotor,0,0,0,f-.8,{w,brand,mode:c.rgb?mode:-1,num:v.blades,offset:i*.22,rim:v.ring})
  if(v.ring)for(const j of [-1,1]){
   box(rotor,side,0,j*(f/2-.4),-8,f-11,1.6,12,1)
   box(rotor,mode>=0?light(palettes[mode][i%4]):col,0,j*(f/2+.7),-8,f-20,1,2.5)
  }
 }
}
function pump(p,c,mode,up=false,service=false){
 const v=liquidDesign(c),[W,H,D]=v.size,{block,round,brand}=v
 const w=c.white,col=w?0xe1e4ea:0x242735,edge=w?0xb4bdc8:0x474d56
 const on=mode>=0,ink=w?'#191f25':'#ebf2fb',glow=on?light(palettes[mode][1]):edge
 const cover=(material,z,width,height,depth,r=6)=>round?circ(p,material,0,0,z,Math.min(width,height)/2,depth,Q,0,56):box(p,material,0,0,z,width,height,depth,r)
 if(!service){
  box(p,0xbb774d,0,0,2.2,54,54,4.4,4)
  cover(col,13,58,55,18)
 }
 for(const j of [-1,1]){
  const tip=W/2+9
  for(const [x,l,r,mat] of [[W/2-4,22,7.5,edge],[tip-3,9,6.7,col],[tip+2,2,6.5,silver]])
   if(up)circ(p,mat,11*j,x,21,r,l,0);else circ(p,mat,x,11*j,21,r,l,Q,Q)
 }
 if(service){
  // Keep the hydraulic connections intact while the screw heads are accessible.
  const shell=cached(materials,'pumpCutaway',()=>new T.MeshPhongMaterial({
   color:0x89bddc,specular:0x466e91,transparent:true,opacity:.24,depthWrite:false
  }))
  cover(shell,(D+4)/2,W,H,D-4,8)
  const rim=cached(materials,'pumpRim',()=>new T.MeshPhongMaterial({
   color:0xc5e3ed,transparent:true,opacity:.42,depthWrite:false
  }))
  if(round)torus(p,rim,0,0,D-.6,Math.min(W,H)/2-1,1)
  else{
   for(const j of [-1,1]){
    box(p,rim,0,j*(H/2-2),D-.6,W-8,1,1)
    box(p,rim,j*(W/2-2),0,D-.6,1,H-8,1)
   }
  }
  return
 }
 cover(col,D/2+9,W-6,H-6,D-23,9)
 cover(edge,D-10,W,H,9,5)
 cover(c.rgb||block==='frost'||block==='mirror'?glow:col,D-5,W-1,H-1,2.4)
 cover(block==='frost'?w?0xd6dfea:0x444e5a:black,D-2,W-2,H-2,4.4)
 if(round)for(let i=0;i<54;i++){
  const a=tau*i/54
  box(p,edge,(W/2-2.6)*Math.cos(a),(W/2-2.6)*Math.sin(a),D/2+2,1.4,1.4,D-28)
 }
 if(block==='vrm'){
  const fan=group(p,0,0,D+3)
  bodyKit.rotor(fan,0,0,0,61,{w,mode:c.rgb?mode:-1,num:11,brand})
  torus(p,edge,0,0,D+5,35,4)
  for(let i=0;i<56;i++){
   let t=i*tau/56
   box(p,col,38*Math.cos(t),38*Math.sin(t),D+1,9,2.3,10,.5).rotation.z=t+.4
  }
 }else if(block==='screen'||block==='wrap'){
  if(block==='wrap'){
   box(p,col,-W/2,0,D-22,6,H-3,49,3)
   box(p,black,-W/2-3,0,D-22,1,H-9,43)
   if(on)label(p,brand,-W/2-4,0,D-21,32,9,'#b3d3e8',0,-Q)
  }
  if(on){
   const screen=tex('liquid-panel-'+brand+mode,256,256,(ctx,s)=>{
    let grad=ctx.createLinearGradient(0,0,s,s)
    grad.addColorStop(0,'#172233');grad.addColorStop(.7,'#07111d');grad.addColorStop(1,'#241b36')
    ctx.fillStyle=grad;ctx.fillRect(0,0,s,s)
    ctx.translate(128,128)
    for(let i=0;i<=56;i++){
     const t=2.35+i/56*4.72
     ctx.fillStyle=i<32?'#7de5ed':'#394054'
     ctx.save();ctx.rotate(t);ctx.fillRect(i%4?92:84,-1.5,i%4?8:16,3);ctx.restore()
    }
    ctx.textAlign='center';ctx.fillStyle='#acc3da';ctx.font='bold 17px Arial';ctx.fillText('CPU',0,-37)
    ctx.font='bold 70px Arial';ctx.fillStyle='#f7fcff';ctx.fillText('36°',4,25)
    ctx.font='bold 14px Arial';ctx.fillStyle='#87e0e7';ctx.fillText(brand,0,63)
   })
   if(!screen.userData.setTemperature){
    const ctx=screen.map.image.getContext('2d')
    let last=36
    screen.userData.setTemperature=value=>{
     if(value===last)return
     last=value;ctx.save();ctx.setTransform(1,0,0,1,0,0)
     ctx.fillStyle='#0b1520';ctx.fillRect(59,98,142,65)
     ctx.font='bold 66px Arial';ctx.fillStyle=value>=90?'#ff9174':'#f7fcff'
     ctx.textAlign='center';ctx.fillText(value+'°',130,152,140);ctx.restore();screen.map.needsUpdate=true
    }
   }
   if(round)mesh(p,new T.CircleGeometry(1,56).toNonIndexed(),screen,0,0,D+.55).scale.setScalar(W*.44)
   else plane(p,screen,0,0,D+.55,W-10,H-10)
  }
 }else if(block==='mirror'){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const tile=group(p,17*i+7*j,15*j,D+.8)
   tile.rotation.z=.5
   box(tile,edge,0,0,0,12,12,1)
   box(tile,glow,0,0,.9,11,11,1)
   box(tile,col,0,0,1.5,9,9,.6)
  }
  label(p,'DEEPCOOL',0,-29,D+.8,38,7,'#bdebe8')
 }else{
  if(round&&on&&c.rgb)torus(p,glow,0,0,D+.7,W/2-7,1.8)
  if(block==='frost'){
   cover(w?0xf0f3f6:0x303941,D+.45,W-12,H-12,1.6)
   for(let j=0;j<2;j++)box(p,on?glow:edge,j*5-2,3,D+1.7,3.5,13,1).rotation.z=.52
  }
  label(p,brand,0,block==='frost'?-14:0,D+1.7,Math.min(W*.61,43),8,block==='frost'?ink:'#e8f0ff')
 }
}
function tableLoop(g,c,v,mode){
 const rx=-38,rz=-72,px=v.dual?48:0,pz=85
 const radiatorSeat=group(g,rx,v.depth,rz)
 radiatorSeat.rotation.x=PI
 radiator(radiatorSeat,c,mode)
 const pumps=group(g,px,.95,pz);pumps.rotation.x=-Q
 pump(pumps,c,mode)
 if(v.dual){
  const mate=group(pumps,-108,0,0);mate.rotation.z=PI
  pump(mate,c,mode)
 }
 const t=c.white?0xd4d9dc:0x191c21
 for(const j of [-1,1]){
  const x=rx+pipeEnd(v),y=v.depth+16,z=rz-14*j
  const start=px+v.size[0]/2+11, offset=pz-11*j
  const edge=Math.max(x+48,start+49)+16*j
  // Resting tube centre stays at least one sleeve radius above the mat.
  let path=[[start,22,offset],[start+20,20,offset],[edge-21,9,offset-11],[edge,8,offset-34],[edge+7,9,rz+40],[x+20,y+17,z+14],[x+4,y+20,z],[x,y,z]]
  if(v.dual&&j<0){
   const left=px-108-v.size[0]/2-11
   wire(g,t,[[start,22,offset],[start+13,21,pz+30],[px+23,12,pz+61],[left+11,8,pz+60],[left-20,18,pz+30],[left,22,offset]],5.6)
   path=[[left,22,pz-11],[left-18,18,pz-26],[left+7,10,22],[edge-12,11,26],...path.slice(4)]
  }
  wire(g,t,path,5.65)
  wire(g,c.white?0xf6f5f2:0x393c40,path.map(([x,y,z])=>[x,y+5.22,z+1]),.56)
 }
}
function hoses(p,c,o,local=false){
 const v=liquidDesign(c)
 const [x,y,z]=o.cooler,[a,b,d]=local?[x+22,y+153,z+18]:o.radiator
 const front=c.front&&!local,n=pipeEnd(v)
 for(const j of [-1,1]){
  const X=a+(front?-16:n),Y=b+(front?n:local?14*j:-16),Z=d+(local?16:o.compact?-14*j:14*j)
  const inlet=o.compact&&!local?[x+11*j,y+v.size[0]/2+11,z+21]:[x+v.size[0]/2+11,y+11*j,z+21]
   if(v.dual){
    const x2=x-101-v.size[0]/2-11
    if(j===-1){
     const loop=[inlet,[inlet[0]+19,y-24,z+26],[x+17,y-65,z+30],[x-120,y-65,z+30],[x2-20,y-24,z+26],[x2,y-11,z+21]]
     if(local)wire(p,0x151a20,loop,5.6)
     else leadWire(o,'hoseLink',p,0x151a20,loop,5.6)
     inlet.splice(0,3,x2,y+11,z+21)
    }
   }
  const path=v.dual&&j===-1?[inlet,[inlet[0]-20,y+36,z+35],[x-147,y+58,z+94],[X-72,Y-64,Z+65],local?[X,Y,Z+24]:front?[X-36,Y,Z]:[X,Y-36,Z],[X,Y,Z]]:
    local?[inlet,[inlet[0]+39,y+17*j,z+42],[X-28,y+29*j-4,z+99],[X+16,Y-42,Z+60],[X,Y,Z+21],[X,Y,Z]]:
   o.compact?[inlet,[inlet[0]+2,47,z+24],[inlet[0]+11,50,49-j*9],[-19,51.4,51-j*8],[31,50,50-j*10],[X-28,48,23-j*15],[X-10,48,Z],[X,56,Z],[X,Y,Z]]:
   front?[inlet,[inlet[0]+5,y+11*j,z+23],[inlet[0]+9,y+12*j,z+44],[inlet[0]+32,y-6+j*13,z+78],[X-88,Y-65+j*11,Z+62],[X-51,Y-23+j*8,Z+23],[X-21,Y,Z],[X,Y,Z]]:
    [inlet,[inlet[0]+6,y+11*j,z+24],[inlet[0]+10,y+12*j,z+44],[inlet[0]+46,y-23+j*15,z+83],[X-78,Y-66+j*11,Z+38],[X-24,Y-42+j*6,Z+10],[X,Y-21,Z],[X,Y,Z]]
  if(local)wire(p,c.white?0xcbd1e0:0x12161d,path,5.6)
  else leadWire(o,'hose'+j,p,c.white?0xcbd1e0:0x171c24,path,5.6)
 }
}
function cooler(p,c,mode){
 const spec=air(c)
 let w=c.white,col=w?0xdfe2ec:0x414655,z=spec.dims[2]-10
 const h=spec.dims[2],fanD=Math.min(spec.fan,140)
 if(h<100){
  const d=fanD,fanH=Math.min(15,h*.35),hi=h-fanH
  box(p,0xb87841,0,0,3,42,42,6,1)
  for(let i=-17;i<=17;i++)box(p,silver,i*d/36,0,(hi+5)/2,1.05,d*.92,hi-5,.44)
  for(const i of [-1,1])for(const j of [-1,1])screw(p,i*d*.42,j*d*.42,hi,3)
  const cage=fan(p,0,0,hi+fanH*.68,d,c.rgb?mode:-1,w)
  cage.scale.z=fanH/(14.4*d/120)
  return
 }
 // A tower consists of a continuous fin pack, cap, sprung clips and pads.
 // Position the actual frame (its origin is the blade plane) against the fins.
 const dual=spec.two,half=dual?21:28,span=spec.dims[0],stackTop=h-7
 const fanThickness=25,offset=half+fanThickness*10.46/14+1
 const contacts=[]
 const level=stackTop-fanD/2
 const towers=dual?[0,-2*half-fanThickness-2]:[0]
 box(p,grey,dual?-24:0,0,4,dual?100:49,48,8,2)
 const pipes=Math.min(8,spec.pipes),pitch=(2*half-11)/Math.max(pipes,4)
 for(const center of towers){
  const t=group(p,center,0,0),gap=span*.38
  for(let i=0;i<pipes;i++){
   const x=(i-(pipes-1)/2)*pitch
   wire(t,c.old?gold:silver,[[x,-gap,stackTop+3],[x,-gap,36],[x,0,5],[x,gap,36],[x,gap,stackTop+3]],Math.min(2.8,pitch*.41))
   for(const j of [-1,1])circ(t,w?silver:grey,x,j*gap,stackTop+4,Math.min(3.6,pitch*.46),4)
  }
  const bottom=Math.max(13,Math.min(32,level-fanD*.36)),n=Math.ceil((stackTop-bottom)/2.6)
  const fins=group(t)
  for(let j=0;j<=n;j++)box(fins,w?0xcad2dd:0x727a88,0,0,bottom+j*(stackTop-bottom)/n,2*half,span-2,1.15)
  box(t,col,0,0,stackTop+2.6,2*half,span,5.6,2)
  for(let j=-11;j<=11;j++)box(t,w?0xc4c8d0:0x242938,0,j*3.4,stackTop+5.4,2*half-5,1,1)
  label(t,c.brand||(c.old?'ID-COOLING':'DEEPCOOL'),0,0,stackTop+6.3,65,13,w?'#303640':'#d3dbef',0,0,Q)
  if(!c.old)box(t,light(0x39efd2),-half*.64,0,stackTop+6,1.5,56,1)
  const frame=fan(t,offset,0,level,fanD,c.rgb?mode:-1,w,Q)
  frame.scale.z=fanThickness/(14*fanD/120)
  const bolt=fanD*50.8/120,lip=half+fanThickness+1
  for(const sign of [-1,1]){
   const edge=sign*(span/2+.6)
   const pads=[]
   for(const v of [-1,1])pads.push(box(t,w?0xa7b1bf:dark,half+.5,sign*bolt,level+v*bolt,1.8,12,12,.5))
   contacts.push({pads,fins,frame})
   const clip=[[lip,sign*bolt,-bolt],[lip+1,edge,-bolt],[half-4,edge,-bolt*.66],
    [half-6,edge,-12],[half-11,edge,-7],[half-11,edge,7],[half-6,edge,12],
    [half-4,edge,bolt*.66],[lip+1,edge,bolt],[lip,sign*bolt,bolt]]
   wire(t,0x8c969f,clip.map(([x,y,z])=>[x,y,level+z]),1.04)
  }
 }
 return contacts
}
// Measure the four actual pads before batch() merges the fixed hardware.
// World-space distances include the final scale of the product.
function contactGap(stack,contacts){
 if(!contacts)return 0
 stack.updateWorldMatrix(true,true)
 const bounds=new Map()
 const extent=m=>{
  if(!bounds.has(m))bounds.set(m,new T.Box3().setFromObject(m,true))
  return bounds.get(m)
 }
 const gap=(a,b)=>Math.max(...['x','y','z'].map(k=>Math.max(a.min[k]-b.max[k],b.min[k]-a.max[k])))
 let worst=0
 for(const {pads,fins,frame} of contacts){
  let shell
  frame.traverse(m=>{if(m.userData.fanFrame)shell=m})
  if(!shell)return 25
  for(const pad of pads)worst=Math.max(worst,gap(extent(fins),extent(pad)),gap(extent(shell),extent(pad)))
 }
 return worst
}
function drive(g,a){
 const hdd=a.hdd,[w,h,d]=measurePart(a).dims
 box(g,hdd?metal:dark,0,0,0,w,h,d,3)
 box(g,hdd?silver:0x363e52,0,0,d/2-.45,w-3,h-4,.95,2)
 if(hdd){
  const back=group(g,0,0,-d/2);back.rotation.y=PI
  circ(back,gun,18,0,1,43,2)
  circ(back,al,18,0,2.6,14,2)
  for(let j=0;j<6;j++)screw(back,18+9*Math.cos(j*PI/3),9*Math.sin(j*PI/3),4,1.4)
  box(back,0x183e35,-41,0,1,61,h-6,2,1)
  for(let j=-1;j<2;j++){
   box(back,dark,-41,27*j,3,22,17,2)
   for(let n=0;n<9;n++)box(back,al,-40,27*j-7+n*1.6,2,27,.73,.7)
  }
  for(const k of [-1,1])for(const j of [-1,0,1])circ(g,black,k*(w/2-10),j*(h/2-17),d/2+.1,2.7,.55)
 }
 {
 box(g,0xe4e5eb,0,0,d/2+1,w*.72,h*.72,1)
 box(g,look(a).accent,0,h*.23,d/2+2,w*.72,h*.22,1)
 label(g,a.brand||'SATA',0,h*.23,d/2+3,w*.56,10,'#152433')
 label(g,(a.gb||'')+' GB',0,0,d/2+3,45,9,'#151923')
 label(g,hdd?'HDD  •  SATA':'SSD  •  SATA',0,-h*.2,d/2+3,57,6,'#343e4e')
 }
 for(let i of [-1,1])for(let j of [-1,1])screw(g,i*(w/2-5),j*(h/2-6),d/2+1,3)
 for(let y of [-14,14]){
  box(g,black,w/2,y,0,7,y>0?15:24,8)
  for(let j=0,n=y>0?7:15;j<n;j++)box(g,gold,w/2+3.7,y+(j-(n-1)/2)*1.35,0,.6,.84,2.2)
 }
}
function routeBundle(p,k,o){
 const [x,y,z]=o[k],bx=o.L+151,by=o.B+({feedCPU:88,feedATX:63,feedGPU:36}[k])
 const cpu=k==='feedCPU',n=k==='feedATX'?11:7
 if(o.compact){
  const u=o.psu[0],v={feedCPU:23,feedATX:-14,feedGPU:-51}[k]
  for(let i=0;i<n;i++){
   const d=(i-(n-1)/2)*2.43
   wire(p,i%2?0x303237:0x181b22,[[u,v+d,z],[u-28,v+d,z-6],[u-40,v+d+(cpu?28:0),z-10],[x+22,y+d,z-9],[x,y+d,z-6],[x,y+d,z+(k==='feedGPU'?-20:19)]],1.23)
  }
  return
 }
 for(let i=0;i<n;i++){
  const d=(i-(n-1)/2)*2.55,a=by+d,X=x-d
  let bend=cpu?[[bx+32,a,z-3],[bx+45-d,by+23,z-4],[bx+31,by+48-d,z-4],[x+30,by+66-d,z-4],[X,by+96,z-4],[X,y-35,z-4]]:[[x-34,a,z-3],[x-12-d*.68,by+10+d*.68,z-4],[X,by+35,z-4],[X,y-30,z-4]]
  const tip=X
  const path=k==='feedATX'?[[bx,a,z],[x-42,a,z],[x-19+d*.7,a+19,z],[x+d*.6,y-47,z],[x,y+d*1.5,z]]:
   k==='feedGPU'?[[bx,a,z],[bx+28,a,z],[tip-20,y+d*.4,z],[tip,y,z]]:
   [[bx,a,z-1],...bend,[tip,y-9,z-4],[tip,y,z]]
  wire(p,i%2?0x2c3649:0x171e2a,path,1.26)
 }
 box(p,0x313947,bx+4,by,z-3,10,n*2.55+3,7,1)
 const min=by+(cpu?99:37)
 for(let t of (k==='feedGPU'?[.55]:[.24,.74])){
  let yy=min+(y-26-min)*t
  box(p,0x606d80,x,yy,z-5,n*2.55+6,4.2,5,1)
  box(p,0x353e52,x+n*1.27,yy,z-7,4.6,6.8,4,1)
 }
}
function routeCase(g,o){
 const z=o.compact?-5:-o.Z+12
 box(g,0x303745,0,0,z+4,o.W-15,o.H-17,4,2)
 box(g,0x111724,-93,o.U-115,z,127,124,3,2)
 plane(g,vent(35,36,'#454e5c'),-93,o.U-115,z-2,126,120,0,PI)
 if(o.compact){
  box(g,0x171c28,o.psu[0],-17,z,100,150,10,3)
  label(g,'SFX',o.psu[0],-12,z-6,52,16,'#b6c6d6',0,PI)
 }else{
 box(g,0x171c28,o.L+81,o.B+58,z,151,92,10,3)
 label(g,'PSU',o.L+86,o.B+58,z-6,56,16,'#b6c6d6',0,PI)
 }
 for(let key of ['feedCPU','feedGPU','feedATX']){
  let [x,y,t]=o[key],n=key==='feedATX'?49:37
  const vertical=key==='feedATX'&&!o.compact
  box(g,0x4a5667,x,y,t+4,vertical?29:n+8,vertical?58:30,4,3);box(g,black,x,y,t+1,vertical?21:n,vertical?49:21,4,2)
  for(let j=-2;j<=2;j++)box(g,0x242c35,vertical?x:x+j*n/6,vertical?y+j*n/6:y,t-1,vertical?18:3,vertical?3:18,1)
  label(g,key.slice(4),x,y-23,t-2,31,8,'#d4ddee',0,PI)
 }
 for(let i=0;i<5;i++)for(let side of [o.L+19,o.R-25]){
  box(g,dark,side,o.U-63-i*70,z,16,8,7,1)
  box(g,grey,side,o.U-63-i*70,z-4,15,3,3)
 }
}
function cables(p,key,o){
 const wire=leadWire.bind(null,o,key)
 const port=o.ports.find(t=>t.id===key)
 if(port)key='gpupwr'
 let [x,y,z]=o[key],col=0x20252d
 const shift=port?.dx||0,wide=port?(port.pins===16?27:port.pins===8?19:15):23
 x+=shift
 if(o.compact&&['gpupwr','eps','atx'].includes(key)){
  const gpu=key==='gpupwr',big=key==='atx',eps=key==='eps',power=gpu||big||eps
  const [a,b,c]=psuPort(o,key,Math.round(shift/22))
  box(p,black,a,b+2,c,17,8,11,1)
  const n=big?10:gpu?Math.floor(wide/3):7
  box(p,black,x,y+(gpu?4:0),z+(gpu?0:6),big?13:wide,big?46:11,15,1)
  for(let i=0;i<n;i++){
   const d=(i-(n-1)/2)*2.66,xx=x+(big?0:d),yy=y+(big?d:0)
   const path=gpu?[[xx,y,z],[xx,y+9,z],[xx+5,y+15,z-4],[xx+20,44,-44+d],[a+22,46,-24+d],[a+17,47,4+d],[a+d*.6,b+10,c],[a+d*.6,b,c]]:
    big?[[xx,yy,z+6],[xx,yy,z+21],[x+10,yy,z+24],[10,yy,32],[10,42+d*.28,29],[30,43+d*.39,24],[a-8,46,c+d*.46],[a+d*.6,b+8,c],[a+d*.6,b,c]]:
    o.terra?[[xx,y,z+6],[xx,y,z+16],[xx+10,o.U-14,25+d],[14,o.U-14,25+d],[23,76,29+d],[a+d*.6,b+12,c],[a+d*.6,b,c]]:
    [[xx,y,z+6],[xx,y,z+17],[xx+12,54,34],[xx+21,54,17+d],[22,53,16+d],[a+d*.6,b+11,c],[a+d*.6,b,c]]
   wire(p,i%2?0x2a2c33:0x191c23,path,1.15)
  }
  return
 }
 if(key==='sata'||key==='satapwr'){
  let [a,b,d]=o.satapwr
  if(key==='sata'){
   box(p,dark,x+4,y,z,10,10,5.6,1)
   box(p,dark,a+6,b+28,d,13,13,8,1)
   const [sx,sy,sz]=o.sataExit||[x+26,y,z-20]
   const low=o.B+51,far=-o.Z+5
   wire(p,0x324e60,[[a+10,b+28,d],[a+17,b+28,d-9],[a+17,low,d-34],[a+16,low,far+30],[a+7,low,far],[sx-23,low,far],[sx-23,sy,far],[sx,sy,far],[sx,sy,sz+5]],2.2)
   wire(p,0x324e60,[[sx,sy,sz+5],[sx,sy,z-11],[sx-2,sy,z-4],[sx-5,y,z],[x+7,y,z]],2.2)
  }else{
   box(p,black,x+4,y,z,12,22,9,1)
   const [u,v,q]=psuPort(o,key)
   for(let i=-2;i<3;i++)wire(p,dark,[[x+8,y+i*3,z],[x+20,y+i*3,z-10],[x+12,y+i*3,z-43],[u+44,v+i*2.7,q],[u,v+i*2.7,q]],1.23)
  }
  return
 }
 if(key==='pump'&&!o.headers.pump)return
 if(key==='pump'||key==='cpufan'||key==='sysfan'){
  box(p,metal,x,y,z+4,12,6,10,1)
  const [fx,fy,fz]=o.fan,[rx,ry,rz]=o.radiator,[cx,cy,cz]=o.cooler
  const tip=key==='sysfan'?[fx+7,fy-48,fz-38]:key==='pump'?[cx+18,cy+24,cz+27]:
   [cx+36,cy+40,cz+Math.min(121,air(o.h||{}).dims[2]*.74)]
  if(key==='cpufan'&&o.h?.aio){
   // Connect to the fixed edge of the fan frame. Route outside the blade sweep.
   const fan=liquidDesign(o.h).fan
   const anchor=o.h.front?[rx-17,ry+o.h.mm/2-9,rz-fan/2+1]:[rx-13,ry-17,rz-fan/2+1]
   const [u,v,w]=anchor
   const steps=o.compact?[[x+7,o.top+1.7,z+14],[x+12,o.top+1.8,z+4],[x+15,o.top+1.8,w+15],[u,o.top-2,w]]:
    o.h.front?[[x+8,o.U-12,z+9],[u-29,o.U-12,w-8],[u-10,v+8,w-8]]:
    [[x+5,y+8,z+21],[x+6,Math.min(o.U-6,y+9),w-6],[u,Math.min(o.U-6,y+9),w-6],[u,v,w-6]]
   wire(p,black,[[x,y,z+7],[x,y,z+13],...steps,anchor],1.65)
   return
  }
  if(key==='sysfan'){
   // Stay in the space above the top edge, around the DIMMs and the
   // cooler rather than crossing diagonally over the CPU socket.
   const rise=Math.min(o.U-6,o.top+6)
   const rear=o.left+3
   const over=x>o.left+o.bw*.45
   const turns=over?[[x,rise,z+9],[rear,rise,z+9]]:[[rear,y+4,z+9]]
   wire(p,black,[[x,y,z+7],[x,y,z+10],...turns,[rear,tip[1]+8,z+13],tip],1.65)
   return
  }
  if(key==='pump'&&x>=o.left+o.dimm[0]-5){
   const edge=o.top+3
   wire(p,black,[[x,y,z+7],[x,y,z+12],[x,edge,z+14],[o.cx+40,edge,z+14],[o.cx+28,edge-14,z+22],tip],1.65)
   return
  }
  const middle=key==='pump'?[x-20,y-10,z+29]:
   [x-6,y+8,z+30]
  wire(p,black,[[x,y,z+7],[x,y,z+15],middle,[tip[0]-4,tip[1]+5,tip[2]-3],tip],1.65)
  return
 }
 if(['panel','usb2','audio','usb','typec'].includes(key)){
  const d=o.plan,ports=d?.switches||[],jack=key==='panel'?'power':key
  const slot=Math.max(0,ports.indexOf(jack)),shift=(slot-(ports.length-1)/2)*19
  const {R,U,B,Z}=o
  const plug=({usb:[29,10,3.5],typec:[17,7,3],usb2:[18,8,2.3],audio:[17,8,2.2],panel:[10,6,1.45]})[key]
  const [pw,ph,rad]=plug
  box(p,key==='usb'?0x334763:black,x,y,z+4,pw,ph,12,1)
  box(p,metal,x,y-1,z+11,pw-3,ph-2,3,.7)
  if(key==='panel')label(p,'PWR',x,y,z+12.8,6,2.2)
  const pin=contact(o,jack)||[R-23,U-9,shift]
  const face=o.strips?.flatMap(s=>s.ports).find(node=>node.key===jack)
  if(face){
   const end=face.point
   box(p,black,...pin.map((v,i)=>(v+end[i])/2),...pin.map((v,i)=>Math.max(5,Math.abs(end[i]-v))),.65)
  }
  const lanes=['audio','usb2','usb','typec','panel'].filter(k=>ports.includes(k==='panel'?'power':k))
  const lane=Math.max(0,lanes.indexOf(key)),n=lanes.length-1-lane
  if(o.compact){
   const edge=B+9+lane*5.6,track=R-12,layer=31+lane*7.2
   if(o.terra){
    wire(p,black,[[x,y,z+11],[x,y-6,z+21],[x+3,edge,layer],[R-30,edge,layer],[R-20,edge,pin[2]],[R-13,pin[1],pin[2]],pin],rad)
    return
   }
   wire(p,black,[[x,y,z+11],[x,y-6,z+21],[x+3,edge,layer],[track-21,edge,layer],[track,edge+2,layer],[track,pin[1]-8,layer],[pin[0],pin[1],pin[2]-6],pin],rad)
   return
  }
  const entryY=o.baseExit,gx=o.ioExit[key],high=pin[1]>0
  const depth=-Z+17.5+lane*1.55,side=R-26-lane*8
  const row=entryY-10-n*8
  const py=pin[1]+(high?-9:9)
  const route=[[x,y,z+11],[x,y-4,z+19],[gx,entryY+1,z+19],[gx,entryY,z+7],[gx,entryY,o.back-10],[gx,entryY,depth],
   [gx,row,depth],[side,row,depth],[side,py,depth]]
  if(d.loc==='bank'||d.loc==='column'){
   const bank=d.loc==='bank'
   const z0=bank?pin[2]+11+lane*9:pin[2]-17-lane*9
   route.pop()
   // Keep the vertical runs parallel and enter the switch along its normal.
   route.push([side,pin[1]-48,depth],[side,pin[1]-31,z0],[side,pin[1],z0])
   if(bank)route.push([side,pin[1],pin[2]],[pin[0]-6,pin[1],pin[2]])
   else route.push([pin[0],pin[1],z0],[pin[0],pin[1],pin[2]-6])
   wire(p,black,[...route,pin],rad)
   return
  }else if(d.loc==='rail'){
   route.pop()
   const start=pin[1]+12+lane*9
   route.push([side,start,depth],[pin[0],start,depth],[pin[0],start,pin[2]-14],[pin[0],pin[1],pin[2]-9])
   wire(p,black,[...route,pin],rad)
   return
  }else if(o.h?.front&&high){
   route.pop()
   const xx=R-17-lane*8
   route.push([side,U-42,depth],[xx,U-10,depth],[xx,U-10,pin[2]],[pin[0],U-10,pin[2]])
  }
  else if(o.h?.aio&&high){
   const edge=Math.min(R-7,liquidDesign(o.h).length/2+5+lane*6.7)
   const rowY=py-5-lane*9
   route.pop()
   route.push([side,rowY,depth],[edge,rowY,depth],[edge,rowY,pin[2]])
  }else{
   const rowY=py+(high?-1:1)*(8+lane*9)
   route.pop()
   route.push([side,rowY,depth],[side,rowY,pin[2]],[pin[0],rowY,pin[2]])
  }
  route.push([pin[0],py,pin[2]],pin)
  wire(p,0x20242d,route,rad)
  return
 }
 const main=key==='atx',eps=key==='eps'
 const n=main?10:port?Math.floor(wide/3):7
 const [sx,sy,sz]=psuPort(o,key,Math.max(0,o.ports.indexOf(port)))
 if(o.modular)box(p,black,sx+3,sy,sz,8,12,20,1)
 const [a,b,d]=o[main?'feedATX':eps?'feedCPU':'feedGPU']
 box(p,black,x,y,z+8,main?13:wide,main?46:12,17,1.5)
 for(let i=0;i<n;i++){
  const off=i-(n-1)/2,dx=x+off*2.65,dy=y+off*3.9
  const [gx,gy,gz]=o.gpuExit
  const path=main?[[x,dy,z+12],[x+3,dy,z+23],[x+14,dy,z+31],[a-6,dy,z+26],[a,dy,z+12],[a,dy,o.back-10],[a,dy,d]]:
    eps?[[dx,y,z+12],[dx,y+2,z+21],[dx,b-7,z+24],[dx,b,z+14],[dx,b,o.back-10],[dx,b,d]]:
    [[dx,y,z+4],[dx,y-4,z+17],[dx,y-20,Math.min(o.Z-13,z+27)],[dx,y-42,Math.min(o.Z-14,z+26)],[gx+off*2.2+shift*.68,gy+28,gz+4],[gx+off*2.2+shift*.68,gy-4,gz],[gx+off*2.2+shift*.68,b+17,gz-24],[a+off*2.2+shift*.68,b,d]]
  const dz=off*1.95,offset=off*2.5
  // Leave the tray below the front-panel lanes on low, wide chassis.
  const turn=Math.max(o.B+14,Math.min(sy+7,o.baseExit-48))
  if(main)path.push([a+14+offset,b-33,d-4],[a+14+offset,sy+42,d-4],[a+3+offset,sy+14,d-4],[sx+34+offset,turn,d-4],[sx+29+offset,Math.min(turn,sy+4),sz+dz-26],[sx+24,sy+2,sz+dz],[sx+13,sy,sz+dz],[sx,sy,sz+dz])
  else if(eps)path.push([dx,b-20,d-9],[dx,sy+81,d-9],[dx+27,sy+65+offset,d-9],[sx+8,sy+65+offset,d-9],[sx+13,sy+43+offset,d-9],[sx+13,sy+13,d-9],[sx+15,sy+12,sz+dz],[sx+13,sy,sz+dz],[sx,sy,sz+dz])
  else{
   path.splice(-2,2,[gx+off*2.2+shift*.68,gy-18,gz-4],[gx+off*2.2+shift*.68,sy+14,gz-16],[sx+53,sy+(o.modular?(o.ports.indexOf(port)>1?9:-10):-10-6*Math.max(0,o.ports.indexOf(port))),sz+dz],[sx+18,sy,sz+dz],[sx,sy,sz+dz])
  }
  wire(p,i%3===1?0x343846:col,path,main?1.24:1.03)
 }
 if(key==='gpupwr')box(p,metal,x,y-29,Math.min(o.Z-12,z+27),wide,4,6,1)
}
export function make(k,a,o,mode=0,open=false,placement='mounted'){
 const loose=placement!=='mounted'
 let g=group(null,...(o[k]||[0,0,0]));g.name=k
 if(k==='case')tower(g,a,o,mode,open)
 else if(k==='cableTray'){g.position.set(0,0,0);routeCase(g,o)}
 else if(k.startsWith('feed')){g.position.set(0,0,0);routeBundle(g,k,o)}
 else if(k==='disk')drive(g,a)
 else if(k==='fan')fan(g,0,0,0,measurePart(a).dims[0],a.rgb?mode:-1,a.white,loose?0:Q)
 else if(k==='board')board(g,a,loose&&o.compact&&o.itx?coords(null,a):o,open===3||loose)
 else if(k==='cpu')chip(g,a)
 else if(k==='ram')memory(g,a,mode,false,loose,o.two)
 else if(k==='ramA'||k==='ramB')memory(g,a,mode,true)
 else if(k==='paste'){let dot=mesh(g,new T.SphereGeometry(4.1,24,12).toNonIndexed(),0x96b5cb,0,0,0);dot.scale.z=.48}
 else if(k==='cooler'&&o.serviceMount){
  // Remove the housing for access to the spring screws and retention bridge.
  box(g,0xc28452,0,0,1,43,43,2,3)
  box(g,0x636d79,0,0,3,39,39,3,3)
  if(a.aio&&o.installed)pump(g,a,mode,o.compact,true)
  fixture.clamp(g,o.mount,!!a.aio,false)
 }
 else if(k==='cooler'&&a.aio){
  const v=liquidDesign(a)
  if(placement==='desk'){tableLoop(g,a,v,mode);return batch(g)}
  pump(g,a,mode,o.compact&&!loose)
  fixture.clamp(g,o.mount,true,loose)
  if(v.dual){
   const mate=group(g,-101,0,0);mate.rotation.z=PI
   pump(mate,a,mode)
   fixture.clamp(mate,o.mount,true,loose)
  }
  if(open===4){
   let rad=group(g,22,153,18);rad.rotation.x=-Q;radiator(rad,a,mode)
   let tubes=group(g,...o.cooler.map(v=>-v));hoses(tubes,a,o,true)
  }
 }
 else if(k==='radiator'){let mount=group(g);if(o.h.front)mount.rotation.set(0,PI,-Q,'ZYX');radiator(mount,o.h,mode);const kit=liquidDesign(o.h);fixture.radiatorFrame(mount,o,kit,seats(kit))}
 else if(k==='hoses'){g.position.set(0,0,0);hoses(g,o.h,o)}
 else if(k==='cooler'){
  const stack=group(g),contacts=cooler(stack,a,mode)
  const [width,depth,height]=air(a).dims
  const localBox=new T.Box3().setFromObject(stack,true),extent=localBox.getSize(new T.Vector3())
  stack.scale.set(depth/extent.x,width/extent.y,height/extent.z)
  stack.position.z=-localBox.min.z*stack.scale.z
  g.userData.contact=stack.position.z
  g.userData.fanGap=contactGap(stack,contacts)
  fixture.clamp(g,o.mount,false,loose)
 }
 else if(k==='psu'){
  const unit=o.compact&&!loose?group(g):g
  powerSupply(unit,a,loose)
  if(o.compact&&!loose)unit.rotation.set(-Q,0,Q,'ZYX')
 }
 else if(k==='gpu'){
  const unit=o.compact&&!loose?group(g):g
  graphicsCard(unit,a,mode)
  if(o.compact&&!loose){unit.rotation.x=-Q;unit.scale.y=-1}
 }
 else if(k==='ssd')m2(g,a,open===3||loose)
 else {g.position.set(0,0,0);if(k==='video'||k==='mains')external(g,k,o);else cables(g,k,o)}
 return batch(g)
}

function external(g,k,o){
 const [x,y,z]=o[k]
 box(g,0x222837,x-13,y,z,29,k==='video'?12:20,k==='video'?21:28,2)
 wire(g,0x121622,[[x-20,y,z],[x-60,y,z],[x-86,y-16,z+5],[x-113,y-67,z+8],[x-150,o.B-10,k==='video'?-60:74]],3.2)
}
export function toolModel(k,p,o){
 const t=new T.Group(),cyan=0x30e3d1,blue=0x1888ac
 if(k==='paste'){
  // Local origin is the nozzle tip.
  let g=group(t);g.rotation.z=-.82
  for(let [r,start,length,col] of [[1.25,0,10,silver],[3,10,6,metal],[6.4,16,43,0xe6ecf7],[6.55,20,31,0x172538],[6.66,23,3,cyan],[6.66,48,2,cyan],[9,59,3,grey],[3.8,62,17,0xe6ecf7],[8,79,4,0xbabec4]])circ(g,col,0,start+length/2,0,r,length,0)
  for(let i=0;i<4;i++)box(g,metal,0,52+i*1.6,6.5,3+(i%2)*2,.55,.5)
  label(g,p?.paste?.name?.replace('Термопаста ','').slice(0,14)||'THERMAL',0,37,6.75,26,5.3,'#fbfcff',0,0,Q)
 }else if(k==='driver'){
  for(let [r,start,length,col] of [[1.4,0,7,metal],[2,7,43,silver],[5.8,50,10,cyan],[8,60,43,dark],[8.5,99,6,cyan],[7,105,4,metal]])circ(t,col,0,0,start+length/2,r,length)
  for(let n=0;n<9;n++)box(t,0x354056,8*Math.cos(n*tau/9),8*Math.sin(n*tau/9),80,2.5,2.5,31,1).rotation.z=n*tau/9
 }else if(k==='satapwr'){
  box(t,0x252831,0,0,-3,35,9,16,1)
  box(t,black,0,0,5,32,6,3,.6)
  box(t,grey,-15,-1,7,1.3,4,3)
  for(let i=-7;i<=7;i++)box(t,gold,i*1.85,1.2,7,.95,1.3,2.3)
  for(let i=-2;i<=2;i++)wire(t,dark,[[i*5,0,-10],[i*4,0,-15],[i*3,-10,-20],[i*1.6,-19,-20]],1.15)
 }else if(k==='typec'){
  box(t,dark,0,0,-2,20,10,17,1.6)
  box(t,silver,0,0,7,16,6.5,6,.82)
  box(t,black,0,0,10,14,4,1,.55)
  box(t,0x696e72,0,0,10.6,12,1.25,.42)
  for(let i=-4;i<=4;i++)box(t,gold,1.25*i,0,10.9,.53,.8,.32)
  wire(t,dark,[[0,0,-10],[0,-3,-15],[0,-8,-18],[0,-19,-19]],3.45)
 }else{
  let num=({usb2:5,atx:12,eps:4,sata:4,satapwr:7,sysfan:4,audio:5,usb:10,cpufan:4,panel:2,gpupwr:6,video:5,mains:3})[k]||4
  if(k==='sysfan'&&o?.fanPins===3&&o.fanLight!=='argb')num=3
  if(k.startsWith('gpupwr')){
   const pins=o.ports.find(t=>t.id===k)?.pins||8
   num=pins===16?6:pins/2
  }
  let w=num*4.3+2,h=['panel','cpufan','sysfan','pump','sata','satapwr'].includes(k)?6.5:11
  if(k==='mains'){w=22;h=16}
  box(t,0x272e3b,0,0,-4,w+2,h+1,15,1)
  box(t,0x161c27,0,0,4,w,h,5,1)
  box(t,0x5f7081,0,h/2+.7,0,Math.min(9,w-2),2,11,.4)
  if(k==='video'){
   box(t,silver,0,0,7,w-4,h-4,6,1);box(t,black,0,0,10,w-6,h-6,1)
   box(t,gold,0,0,11,w-7,1,1)
  }else for(let i=0;i<num;i++)for(let y of h<9||k==='mains'?[0]:[-2.3,2.3]){
   if(k==='sysfan'&&o.fanLight==='argb'&&i===2)continue
   let x=(k==='mains'?6:4.25)*(i-(num-1)/2)
   if(y>0&&((k==='audio'&&i===3)||(k==='usb2'&&i===4)||(k==='usb'&&i===9)||(k==='atx'&&i===7))){
    box(t,0x394252,x,y,7,3.8,3.8,2,.45)
    continue
   }
   box(t,0x657384,x,y,7,3.8,3.8,2,.45)
   box(t,0x080a10,x,y,8,2.94,2.94,1)
   box(t,gold,x,y,8.5,1.1,1.1,.15)
  }
  for(let i=0;i<Math.min(num,8);i++){
   let x=(i-(Math.min(num,8)-1)/2)*2
   wire(t,i%3?dark:metal,[[x,0,-9],[x,-1,-14],[x*.95,-5,-17],[x*.55,-14,-20],[x*.54,-21,-19]],.95)
  }
  box(t,blue,0,-14,-19,Math.min(num,8)+4,2,4,1)
 }
 return batch(t)
}
export function boltModel(rear=false,part=""){
 let g=group(null),base=group(g)
 if(rear==='rear')base.rotation.y=-Q
 if(rear==='front')base.rotation.y=Q
 if(rear==='roof')base.rotation.x=-Q
 if(rear==='bottom')base.rotation.x=Q
 if(rear==='side')base.rotation.y=Math.PI
 const small=part==='m2fix',fan=part==='fanfix',rad=part==='radfix',thumb=part==='gpufix'||part==='psufix'
 const radius=small?1.9:fan?4.6:rad?3.1:thumb?4.4:3.55
 const len=small?3:rad?5:fan?9:6,shaft=small?1:fan?2.25:1.65
 const tint=small?0xceae6d:rad?0x40454c:0x91999f
 circ(base,metal,0,0,-len/2,shaft,len)
 for(let i=.6;i<len;i+=fan?1.45:.8)circ(base,tint,0,0,-i,shaft*1.16,.24,Q,0,14)
 if(!small)torus(base,rad?dark:silver,0,0,.3,radius*.87,.47)
 circ(base,tint,0,0,1,radius,1.65,Q,0,thumb?6:22)
 circ(base,rad?0x20242c:0x697380,0,0,2,radius*.86,1.2)
 for(let i=0;i<2;i++)box(base,black,0,0,2.64,radius*.29,radius*1.4,.25).rotation.z=i*Q
 return batch(g)
}

export function lights(scene){
 scene.add(new T.HemisphereLight(0xf3f6ff,0xadb3d6,1.18))
 for(let [x,y,z,col,s] of [[2,6,3,0xffffff,1.65],[-4,1,3,0xb4caff,1.32],[1,3,-4,0x9db6ff,1.7]]){
  let l=new T.DirectionalLight(col,s);l.position.set(x,y,z);scene.add(l)
 }
}
export function floor(o,mode){
 const g=new T.Group()
 if(o.compact)g.position.y=15
 shade(g,0,o.B-22,0,o.W*1.9,o.D*2.35,-Q)
 shade(g,0,o.B-21.8,0,o.W*1.56,o.D*1.7,-Q)
 for(let i of [o.L+37,o.R-38])for(let j of [-o.Z+27,o.Z-30])shade(g,i,o.B-21.6,j,133,100,-Q)
 if(mode>=0)plane(g,halo(mode),o.R-10,o.B-21.5,0,320,330,-Q)
 return batch(g)
}
