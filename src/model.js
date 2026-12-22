import * as T from 'three'
import {liquidDesign,seats,pipeEnd} from './liquid'
import {look} from './profile'
import {scanOf} from './scan'
import {design,caseShape,caseSizes,caseTools} from './casekit'
import {envelope} from './chassis'
import {relief,tint} from './surface'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI,Q=PI/2,tau=PI*2
const metal=0x424959, dark=0x121622, black=0x070a11, grey=0x777f90, silver=0xb6bac8, gold=0xbe9450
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
 const inv=g.matrixWorld.clone().invert(),bins=new Map()
 g.traverse(m=>{
  if(!m.isMesh||!m.visible)return
  let b=bins.get(m.material)||[];bins.set(m.material,b)
  const geo=m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
  b.push(geo)
  if(m.geometry.userData.temp)m.geometry.dispose()
 })
 g.clear()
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
function fanArt(mode){
 return tex('rotor'+mode,512,512,(c,w,h)=>{
  let rgb=mode>=0;c.translate(256,256)
  let grad=stops(c.createConicGradient(.7,0,0),palettes[mode]||['#596271','#202329','#6e7780','#232634','#596271'])
  circle(c,0,0,254,'#060811')
  if(rgb){
   c.globalAlpha=.24;circle(c,0,0,243,grad);c.globalAlpha=1
   c.lineWidth=14;c.strokeStyle=grad;c.beginPath();c.arc(0,0,232,0,tau);c.stroke()
   c.lineWidth=4;c.strokeStyle='#ffffffac';c.stroke()
  }
  for(let i=0;i<9;i++){
   c.rotate(tau/9)
   c.beginPath();c.moveTo(43,-23);c.bezierCurveTo(79,-82,126,-140,187,-113);c.quadraticCurveTo(225,-72,218,-3);c.quadraticCurveTo(154,-40,52,27);c.closePath()
   c.fillStyle=grad;c.fill()
   let k=stops(c.createLinearGradient(160,-120,177,4),rgb?['#000525ac','#06053160','#ffffff22','#ffffff75']:['#080b17cc','#131924ee','#38404be8','#939aafba']);c.fillStyle=k;c.fill()
   c.strokeStyle='#c5ebff45';c.lineWidth=2;c.stroke()
  }
  let gl=stops(c.createRadialGradient(0,0,33,0,0,230),rgb?['#ffffffac','#fffdff47','#0725a500','#0605321f','#aebfff55']:['#000000a0','#00000044','#00000020'])
  circle(c,0,0,225,gl)
  circle(c,0,0,65,'#111523')
 },{alphaTest:.2,transparent:false,depthWrite:true})
}
function halo(mode){
 return tex('glow'+mode,256,256,(c,w,h)=>{
   c.translate(128,128);circle(c,0,0,128,stops(c.createConicGradient(.7,0,0),palettes[mode]))
   c.globalCompositeOperation='destination-in'
   circle(c,0,0,129,stops(c.createRadialGradient(0,0,0,0,0,128),['#00000015','#00000030','#00000055','#000000b0','#00000028','#00000000','#00000000']))
 },{blending:T.AdditiveBlending,opacity:.38})
}
function fan(p,x,y,z,size,mode,white=false,rot=0,rx=0,rec=null){
 let g=group(p,x,y,z);g.rotation.set(rx,rot,0,'YXZ');g.scale.setScalar(size/120)
 let c=tint(white?0xe3e6ed:dark,rec,.28)
 box(g,c,0,0,-7,119,119,16,5)
 circ(g,black,0,0,1.4,58.3,1.5,Q,0,64)
 if(!relief(g,rec,0,0,2.5,116,116,4.6)){
 plane(g,fanArt(mode),0,0,2.5,115,115)
 torus(g,white?silver:0x303442,0,0,2.6,57,1)
 circ(g,white?0xccccce:metal,0,0,3.2,15,3)
 circ(g,white?0xededed:dark,0,0,5,13.7,1.3)
 torus(g,white?silver:metal,0,0,6,11.7,.4)
 for(let i=0;i<3;i++)box(g,white?metal:0xa7b4c5,(i-1)*3.5,0,6.1,1.9,9-Math.abs(i-1)*3,.4).rotation.z=-.42
 }
 for(let a of [-52,52])for(let b of [-52,52])screw(g,a,b,1.5,2.4)
 if(mode>=0)plane(g,halo(mode),0,0,7,182,182)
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
const bodyKit=caseTools({group,box,circ,torus,plane,light,mesh,label,tex,vent,screw,glass})
export function coords(c,b,gpu,h,disk,extraFan,fixed){
 let mini=c?.mini,xr=c?.xr
 let H=mini?408:xr?431:455,W=xr?450:432,D=xr?230:215
 const plan=fixed||c&&design(c,scanOf(c)),compact=plan?.id==='a4'
 const customSize=c&&(caseSizes[plan.id]||envelope(plan))
 if(customSize)[W,H,D]=customSize
 let L=-W/2,R=W/2,B=-H/2,U=H/2,Z=D/2,back=compact?9:-Z+32,top=compact?U-90:U-30,left=L+14
 const itx=!!b?.itx
 let bh=compact||itx?244:b?.atx?305:244
 let center=[left+122,top-bh/2,back],cx=left+106,cy=top-79,slot=top-165,len=gpu?.length||(gpu?.fans===3?306:235)
  let driveX=R-106,driveY=B+52,driveEdge=driveX+(disk?.hdd?72:50)
 const o={W,H,D,L,R,B,U,Z,back,top,left,bh,center,cx,cy,slot,len,h,extraFan,compact,itx,plan,caseId:c?.id,
  hasDeck:!!(customSize&&['air207','lcd','timber','infinity'].includes(caseShape(c))),
  disk:[driveX,driveY,Z+5],satapwr:[driveEdge,driveY-14,Z+5],sata:[left+235,top-190,back+21],
  fan:[L+27,U-83,15],feedCPU:[L+49,U-26,-Z+8],feedATX:[L+292,U-123,-Z+8],feedGPU:[L+261,B+132,-Z+8],
  radiator:h?.front?[R-39,0,-1]:[-6,U-36,17],pump:[left+146,top-43,back+10],
  ramA:[left+185.4,cy-4,back+8],ramB:[left+204.2,cy-4,back+8],paste:[cx,cy,back+13],case:[0,0,0],board:center,cpu:[cx,cy,back+7],ram:[left+195,cy-4,back+8],ssd:[left+112,top-137,back+8],
  cooler:[cx,cy,back+12],gpu:[left+len/2,slot-14,back+66],psu:[L+84,B+52,8],
  atx:[left+232,top-100,back+14],eps:[left+28,top-10,back+15],panel:[left+219,top-bh+11,back+8],
  audio:[left+34,top-bh+11,back+11],usb:[left+106,top-bh+10,back+12],usb2:[left+67,top-bh+10,back+10],typec:[left+142,top-bh+10,back+12],sysfan:[left+28,top-150,back+10],gpupwr:[left+len*.828,slot,back+128],cpufan:[left+155,top-10,back+8]}
 if(compact){
  const gx=L+len/2+9
  Object.assign(o,{psu:[R-114,-22,47],gpu:[gx,-43,-43],gpupwr:[L+len*.828+9,39,-44],gpuSeat:[L+99,B+38,-41],mains:[L-9,-152,47],video:[L-9,-33,-45],
   feedCPU:[L+49,U-73,-12],feedATX:[L+270,8,-12],feedGPU:[L+295,B+89,-12],radiator:h?.front?[R-35,0,-6]:[-9,U-41,0],disk:[R-117,B+29,35],satapwr:[R-59,B+28,54],hasDeck:true})
 }
 if(h?.aio){
  const kit=liquidDesign(h)
  o.radiator=h.front?[R-kit.depth-11,0,0]:[0,U-kit.depth-10,Math.min(compact?0:13,Z-kit.fan/2-4)]
 }
 return o
}
function tower(p,c,o,mode,open){
 const {W,H,D,L,R,B,U,Z,back}=o
 const rec=scanOf(c),shape=o.plan&&c.id===o.caseId?o.plan:design(c,rec),style=shape.style,studio=open===5,compact=style.short,dual=shape.build.dual
 const m=shape.build,metalSide=['metal','slots','holes','fabric'].includes(m.side)
 const shell=bodyKit.metalwork
 let w=style.w,xr=style.xr,mini=style.mini
 let brand=/lian li/i.test(c.name)?'LIAN LI':c.brand||c.name.split(' ')[0]
 if(studio)open=false
 if(shape.id==='a4'){
  shell.a4(p,o,shape,open)
  bodyKit.io(p,o,shape,0,0,mode>=0)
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
 const trayLeft=L+8,trayRight=R-82,holeL=L+54,holeR=L+183,holeT=U-49,holeB=U-163
 const tray=(x1,x2,y1,y2)=>{if(x2>x1&&y2>y1)box(p,plate,(x1+x2)/2,(y1+y2)/2,back-10,x2-x1,y2-y1,5,1.5)}
 tray(trayLeft,holeL,B+7,U-7);tray(holeR,trayRight,B+7,U-7)
 tray(holeL,holeR,holeT,U-7);tray(holeL,holeR,B+7,holeB)
 box(p,w?0x737e94:dark,(holeL+holeR)/2,(holeT+holeB)/2,back-22,holeR-holeL+24,holeT-holeB+28,2,2)
 for(let i of [holeL,holeR])box(p,edge,i,(holeB+holeT)/2,back-12,3,holeT-holeB,9,1)
 for(const x of [9,166,235])for(const y of [8,151,o.bh-7]){
  if(x===166&&y===8)continue
  const sx=L+14+x,sy=U-30-y
  circ(p,w?0xb49b70:0x927952,sx,sy,back-4.6,3.6,5.7,Q,0,6)
  circ(p,dark,sx,sy,back-1.67,1.44,.34)
 }
 for(let k=0;k<2;k++){
  const x=L+197+k*13
  box(p,edge,x,U-115,back-7.4,4,127,2,1)
  for(const y of [U-58,U-158])box(p,plate,x,y,back-6.5,2,8,1)
 }
 for(let k=0;k<3;k++)box(p,w?0x657489:dark,L+59+k*65,U-305,back-7,50,14,2,2)
 for(let i=0;i<3;i++){
  box(p,black,L+285,U-78-i*112,back-6,31,86,5,2)
  for(let j=0;j<7;j++)box(p,0x292e3a,L+285,U-48-i*112-j*10,back-3,30,1,2)
 }
 for(let i=0;i<5;i++)box(p,black,L+53+i*67,U-15,back-6,42,12,4,2)
 box(p,plate,L+3,0,0,6,H-7,D-5)
 let outside=group(p,L-.7,0,0);outside.rotation.y=-Q
 for(let x of [-Z+11,Z-11]){
  box(outside,frame,x,0,1,14,H-4,3,1)
  for(let y of [B+16,U-15,B+111])screw(outside,x,y,3)
 }
 box(outside,black,23,U-84,1,127,127,3,5)
 plane(outside,vent(28,28,w?'#bac1ce':'#3a414d'),23,U-84,3,126,126)
 for(let x of [-30,76])for(let y of [U-137,U-31])screw(outside,x,y,4)
 box(outside,black,-64,U-104,2,42,166,4,1)
 for(let i=0;i<slots;i++){
  let y=U-193-i*20
  box(outside,black,4,y,2,139,17,3,1)
  plane(outside,vent(32,4,w?'#a9b5c8':'#414958'),4,y,4,134,16)
  screw(outside,80,y,3)
 }
 box(outside,trim,2,B+54,1,157,85,3,2)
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
 if((studio||!o.extraFan)&&shape.rear)bodyKit.rotor(rear,0,0,16,iii||shape.id==='air216'?140:shape.timber||shape.inf?136:120,{w,mode:splitSide&&!shape.inf?-1:lightMode,num:7,brand})
 if(m.twoRear)bodyKit.rotor(rear,0,-121,16,120,{w,mode:lightMode,num:7,brand})
 for(let j=0;j<slots;j++){
  let y=U-202-j*20
  box(p,edge,L+9,y,10,6,17,143,1)
  if(folded){
   box(p,w?0x727883:0x0a0c10,L+12.3,y,6,.8,12.9,125,1)
   plane(p,vent(35,3,w?'#dddde1':'#343840'),L+12.94,y,6,125,13,0,Q)
   const cap=group(p,L+12.9,y,74);cap.rotation.y=Q;screw(cap,0,0,.36,2.72)
  }else for(let n=0;n<3;n++)box(p,black,L+13,y,-34+42*n,1,5,33)
 }
 if(!shape.hasDeck&&!xr&&total>4&&!(o.h?.aio&&!o.h.front))for(let j=0;j<2;j++)fan(p,-78+131*j,U-20,7,118,lightMode,w,0,Q)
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
 let right=front-18
 if(!(dual||compact)){
 const sw=front-L-23, sx=L+sw/2+5
 box(p,frame,sx,B+106,0,sw,6,D-16,2)
 box(p,plate,right-3,B+56,0,5,98,D-17,1)
 box(p,frame,(L+right)/2,B+98,Z-11,right-L,17,6,1)
 box(p,frame,(L+right)/2,B+14,Z-11,right-L,16,6,1)
 box(p,frame,L+17,B+55,Z-11,20,77,6,1)
 box(p,frame,(L+147+right)/2,B+55,Z-11,right-L-147,76,6,1)
 if(open===2){
  for(let child of p.children){if(child.position.z===Z-11&&child.position.y<B+110)child.visible=false}
 }
 box(p,black,sx,B+109.2,-7,sw-20,1,D-65)
 plane(p,vent(80,30,w?'#c6cee0':'#38414f'),sx,B+110,-7,sw-20,D-65,-Q)
 for(let i=0;i<2;i++)box(p,black,L+118+123*i,B+110,56,75,2,19,1)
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
  if(!compact&&!splitSide&&!metalSide&&shape.face!=='solid'){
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

function pcb(){
 return tex('board',768,960,(c,w,h)=>{
  c.fillStyle='#151a22';c.fillRect(0,0,w,h)
  let s=43,ran=()=>((s=s*16807%2147483647)/2147483647)
  for(let i=0;i<260;i++){
   let x=ran()*w,y=ran()*h;c.strokeStyle=ran()<.5?'#34394a':'#262e3a';c.lineWidth=1.6
   c.beginPath();c.moveTo(x,y);c.lineTo(x+19,y+19);c.lineTo(x+76,y+19);c.lineTo(x+129,y+72);c.stroke()
   circle(c,x,y,2.1,'#707070')
  }
  for(let i=0;i<500;i++){
   let x=ran()*w,y=ran()*h
   c.fillStyle='#555866';c.fillRect(x,y,11,4);c.fillStyle='#090c12';c.fillRect(x+2,y,7,4)
  }
 },{transparent:false,depthWrite:true,side:T.FrontSide})
}
function port(p,x,y,w,h,n,z=7){
 box(p,0x303744,x,y,z,w,h,9,1)
 box(p,black,x,y,z+4.5,w-2,h-2,1)
 let vertical=h>w
 for(let i=0;i<n;i++){
  let u=(i+.5)/n-.5
  box(p,0x48505e,x+(vertical?0:u*w),y+(vertical?u*h:0),z+5,vertical?w-1:1,vertical?1:h-1,.6)
 }
}
function board(g,b,o,loose=false){
 let h=o.bh,p=group(g,-122,h/2,0)
 box(p,0x242732,122,-h/2,0,244,h,3,1)
 plane(p,pcb(),122,-h/2,1.52,244,h)
 relief(p,scanOf(b),122,-h/2,1.58,244,h,.38)
 label(p,b.name.slice(0,34),106,-182,2.3,104,6.3,'#c5cbd2')
 let rear=group(p,122,-h/2,-2);rear.rotation.y=PI
 plane(rear,pcb(),0,0,0,243,h)
 box(rear,metal,16,h/2-79,2,85,78,3,3)
 label(rear,b.socket||'CPU',16,h/2-79,4,47,11)
 let highlight=/white|ICE|STEEL LEGEND|серебр/i.test(b.name)?0xe1e5f0:b.socket==='AM5'?0x727989:0x363840
 // VRM, rear I/O, capacitor banks.
 box(p,grey,14,-79,21,25,119,37,2)
 for(let j=0;j<6;j++)box(p,black,0,-32-j*19,22,4,12,26)
 const skin=look(b)
 box(p,tint(skin.w?0xc0c7d2:0x323947,scanOf(b),.46),27,-69,26,37,100,22,2)
 box(p,skin.accent,41,-65,38,2,53,1).rotation.z=-.2
 for(let i=0;i<6;i++)box(p,highlight,25,-27-i*6,38,31,2,3).rotation.z=-.21
 label(p,b.brand||'MSI',34,-91,38.9,31,10,'#ddddde',0,0,Q)
 let ports=group(p,-20,-82,13);ports.rotation.y=-Q
 box(ports,metal,0,0,0,39,140,2,1)
 for(let i=0;i<5;i++)for(let j=0;j<2;j++){
  box(ports,black,-9+j*18,52-i*19,1.7,14,9,2,1)
  box(ports,i<2?0x1c8ac5:i<4?0xc44343:grey,-9+j*18,50-i*19,3,12,3,1)
 }
 for(let i=0;i<3;i++)torus(ports,[0x69d59a,0xd7897b,0x72b4e1][i],-11+i*11,-55,2,3.5,1.6)
 box(p,metal,95,-16,16,92,22,25,1)
 for(let j=0;j<5;j++)box(p,highlight,96,-7-j*4,29,89,1.5,1.9)
 for(let i=0;i<8;i++){
  box(p,0x444a51,54,-34-i*11,6,9,9,9,1)
  circ(p,silver,63,-38-i*11,7,3,9,Q,0,10)
  circ(p,grey,75+i*9,-32,7,3,10,Q,0,10)
 }
 let cast=b.socket==='AM4';box(p,light(0xffd457),82,-53,8,3,3,2)
 box(p,cast?0xbfc3ca:0x89909a,106,-79,4,52,55,5,2)
 box(p,black,106,-79,6.5,43,45,1)
 box(p,cast?metal:gold,106,-79,7.1,37,37,.5)
 plane(p,vent(24,24,cast?'#d1d4d1':'#7c562c'),106,-79,7.4,37,37)
 box(p,silver,136,-79,9,2,57,2)
 for(let i of [-1,1])for(let j of [-1,1])screw(p,106+i*36,-79+j*37,4,2.6)
 for(let j=0;j<4;j++){
  if(o.itx&&!(j%2))continue
  let x=176+j*9.4
  box(p,j%2?0x555c6e:dark,x,-83,6,6,141,9,1)
  box(p,black,x,-83,10.6,3,130,1)
  box(p,0x63687a,x,-84,11,3,4,1)
  for(let s of [1,-1])box(p,j%2?silver:grey,x,-83+s*69,11,6,8,9,1)
  label(p,o.itx?j===1?'A1':'B1':['A1','A2','B1','B2'][j],x,-158,2,7,4.5)
 }
 for(let t of o.itx?[165]:[165,h-44]){
  box(p,t===165?silver:metal,104,-t,7,102,11,11,1)
  box(p,black,104,-t,13,99,4,1)
  box(p,grey,72,-t,13,3,5,1)
  box(p,silver,159,-t,10,11,10,12,1)
 }
 port(p,67,-h+10,20,8,5,6)
 box(p,silver,142,-h+10,5,18,8,9,1)
 box(p,black,142,-h+10,10,16,6,2,.75)
 box(p,grey,142,-h+10,11,12,1,1,.4)
 for(let i=-4;i<=4;i++)box(p,gold,142+i*1.18,-h+10,11.6,.54,.6,.4)
 label(p,'USB 2',67,-h+20,2,19,4.7)
 label(p,'TYPE-E',142,-h+20,2,21,4.7)
 port(p,106,-h+10,32,10,10,7);port(p,34,-h+11,19,8,5,6)
 port(p,28,-150,14,6,4,6)
 label(p,'HD_AUDIO',34,-h+20,2,27,5)
 label(p,'USB 3',106,-h+20,2,25,5)
 label(p,'SYS_FAN',28,-141,2,23,5)
 port(p,232,-100,12,52,12);port(p,28,-10,21,11,4)
 port(p,146,-43,14,6,4,4);label(p,'PUMP',146,-35,2,16,5)
 port(p,155,-10,14,6,4,4);port(p,219,-h+11,22,8,5,4)
 label(p,'CPU_FAN1',154,-19,2,24,5)
 label(p,b.panel||'JFP1',219,-h+19,2,16,5)
 label(p,'M2_1',51,-137,2,23,7)
 box(p,0x363942,152,-137,6,7,23,7,1);if(!loose)screw(p,72,-137,5);else circ(p,gold,72,-137,4,3.4,5)
 for(let j=0;j<3;j++)box(p,black,235,-176-j*14,10,13,12,16,1)
 label(p,'SATA',232,-161,3,20,5)
 box(p,0x242938,198,-201,8,48,43,12,2)
 for(let i=0;i<8;i++)box(p,highlight,182+i*4.4,-201,15,2,33,2).rotation.z=-.19
 label(p,b.brand||'MSI',198,-202,16.5,28,12)
 circ(p,silver,34,-201,6,11,6);circ(p,grey,34,-201,9.3,9,1)
 for(let j=0;j<9;j++)circ(p,j%2?gold:grey,14+(j%2)*9,-162-j*8,7,3,9,Q,0,9)
 for(let i of [9,166,235])for(let j of [8,151,h-7])if(o.itx?i!==166&&j!==151:j!==8||i!==166){if(!loose)screw(p,i,-j,3,3.6);else{circ(p,gold,i,-j,2,4,1.6);circ(p,black,i,-j,3,2.3,1)}}
 if(b.atx){
  if(!scanOf(b)?.canvas)label(p,b.series||'GAMING   PLUS',106,-237,2,76,10)
  for(let j=0;j<7;j++)box(p,0x343942,83+11*j,-196,5,8,10,4)
 }
}
function processor(g,c){
 let h=c.intel?44:40
 box(g,0x135756,0,0,1.4,40,h,2,1)
 box(g,0x999991,0,0,3,36,h-4,2,1)
 box(g,0xe4e4de,0,0,4.6,34,h-6,2,1)
 if(c.socket==='AM5')for(let d of [-1,1])for(let y of [-11,0,11])box(g,0x255151,d*16,y,4.5,5,4,2.8)
 if(!relief(g,scanOf(c),0,0,5.98,39.95,h-.1,.53)){
 label(g,c.intel?'intel':'AMD',0,9,5.71,16,6,'#535459')
 label(g,c.intel?'CORE':'RYZEN',0,1,5.72,25,9,'#34363c')
 label(g,c.name.replace(/ BOX$| OEM$/,'').split(' ').pop(),0,-7,5.76,16,4,'#525454')
 }
 box(g,light(0xffd457),-18,18,3,2.5,2.5,2)
 let bottom=group(g,0,0,.4);bottom.rotation.y=PI
 let pins=c.socket==='AM4'
 for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++)if(Math.abs(i)>4||Math.abs(j)>4)
  box(bottom,gold,1.48*i,j*(h-3)/25,pins?.92:.1,pins?.42:1,pins?.42:1,pins?1.9:.15)
 for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)box(bottom,i%2?grey:dark,2*i,1.45*j,.3,1.5,.82,.5)
}
function memory(g,r,mode,one=false){
 for(let j=0;j<(one?1:r.count||2);j++){
  let p=group(g,one?0:-9.6+18.8*j,0,0)
  box(p,0x13151c,0,0,15,3,133,31)
  box(p,gold,0,0,0,2,130,4)
  for(let z=0;z<125;z++)box(p,dark,0,z*1.03-64,-.7,2.1,.18,2.7)
  box(p,black,0,r.mem==='DDR4'?2:-6,0,3,2,6)
  const rec=scanOf(r)
  if(!relief(p,rec,-3.55,0,18,132,30,1.1,0,-Q,-Q))label(p,r.name.slice(0,31),-3.7,0,18,97,8,r.white?'#161729':'#ecf1fd',0,-Q,-Q)
  box(p,tint(r.white?0xcfd4df:0x2e3039,rec,.46),0,0,19,6.9,132,28,2)
  if(!relief(p,rec,3.55,0,18,132,30,1.1,0,Q,Q)){
  for(let i=0;i<7;i++)box(p,r.white?0xe5e7ed:0x4b5263,3.5,-55+i*17,20,1.1,4,19).rotation.x=.5
  label(p,r.brand||(r.mem==='DDR5'?'XPG':'G.SKILL'),4.3,0,21,35,12,r.white?'#1f262f':'#ebedf5',0,Q,Q)
  }
  box(p,r.rgb?0xe0edfc:rec?.tone||(r.mem==='DDR4'?0x8e313b:metal),0,0,34,6.7,132,5,1)
  if(r.rgb&&mode>=0){plane(p,rgbLine(mode),0,0,37,6.9,130);plane(p,halo(mode),0,0,37.2,39,209)}
 }
}
function ssd(g,s,loose=false){
 box(g,0x172d48,0,0,0,80,22,2)
 box(g,gold,39,0,0,4,19,1)
 for(let j=0;j<4;j++)box(g,black,25-j*17,0,1.7,15,18,2)
 if(!relief(g,scanOf(s),0,0,2.8,79.8,21.8,.81)){
 box(g,0xd6d9e3,-1,0,3,68,19,.6)
 box(g,/samsung/i.test(s.name)?0x71192a:/kingston/i.test(s.name)?0x17569d:/wd black/i.test(s.name)?0x181919:0x30394c,-18,0,3.5,33,19,.5)
 box(g,look(s).accent,-1,0,3.8,1.3,19,.7)
 label(g,s.brand||'Kingston',-18,3,4,28,7,'#ffffff');label(g,s.model||'NV3',-18,-5,4,18,8,'#fff')
 label(g,s.gb+' GB',15,4,4,24,7,'#162c5c')
 for(let i=0;i<17;i++)box(g,black,2+i*1.63,-5,4,.5+i%2*.5,5,.6)
 }
 if(!loose)screw(g,-39,0,3.4,2.7);else circ(g,metal,-39,0,2,2.7,3)
}
function radiator(p,c,mode){
 const v=liquidDesign(c),{fan:f,count,length,depth,span,brand}=v
 const w=c.white,col=w?0xe5e7e8:0x1c2027,side=w?0xb7c1ce:0x414650
 const end=(length-span)/2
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
  circ(p,side,x,depth-1,z,4.5,1,0)
  circ(p,black,x,depth-.35,z,2.25,.55,0)
 }
 label(p,brand,0,depth/2,f/2+2.1,Math.min(83,span*.47),10,w?'#192532':'#e9ecf1')
 for(let i=0;i<count;i++){
  const rotor=group(p,(i-(count-1)/2)*f,-21,0)
  rotor.rotation.x=Q
  bodyKit.rotor(rotor,0,0,0,f-.8,{w,brand,mode:c.rgb?mode:-1,num:v.blades,offset:i*.22,rim:v.ring})
  if(v.ring)for(const j of [-1,1]){
   box(rotor,side,0,j*(f/2-.4),-8,f-11,1.6,12,1)
   box(rotor,mode>=0?light(palettes[mode][i%4]):col,0,j*(f/2+.7),-8,f-20,1,2.5)
  }
 }
}
function pump(p,c,mode){
 const v=liquidDesign(c),[W,H,D]=v.size,{block,round,brand}=v
 const w=c.white,col=w?0xe1e4ea:0x242735,edge=w?0xb4bdc8:0x474d56
 const on=mode>=0,ink=w?'#191f25':'#ebf2fb',glow=on?light(palettes[mode][1]):edge
 const cover=(material,z,width,height,depth,r=6)=>round?circ(p,material,0,0,z,Math.min(width,height)/2,depth,Q,0,56):box(p,material,0,0,z,width,height,depth,r)
 box(p,0xbb774d,0,0,2.2,54,54,4.4,4)
 for(let i of [-1,1])for(let j of [-1,1]){
  box(p,edge,i*31,j*27,7,27,12,4,1.7).rotation.z=i*j*.67
  circ(p,silver,i*37,j*32,12,4.6,10);circ(p,dark,i*37,j*32,17,2.3,1)
  screw(p,22*i,22*j,-.9,1.7)
 }
 cover(col,13,58,55,18)
 for(const j of [-1,1]){
  const tip=W/2+9
  for(const [x,l,r,mat] of [[W/2-4,22,7.5,edge],[tip-3,9,6.7,col],[tip+2,2,6.5,silver]])
   circ(p,mat,x,11*j,21,r,l,Q,Q)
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
function hoses(p,c,o,local=false){
 const v=liquidDesign(c)
 const [x,y,z]=o.cooler,[a,b,d]=local?[x+22,y+153,z+18]:o.radiator
 const front=c.front&&!local,n=pipeEnd(v)
 for(const j of [-1,1]){
  const X=a+(front?-16:n),Y=b+(front?-n:local?14*j:-16),Z=d+(local?16:14*j)
  const inlet=[x+v.size[0]/2+11,y+11*j,z+21]
   if(v.dual){
    const x2=x-101-v.size[0]/2-11
    if(j===-1){
     const loop=[inlet,[inlet[0]+19,y-24,z+26],[x+17,y-65,z+30],[x-120,y-65,z+30],[x2-20,y-24,z+26],[x2,y-11,z+21]]
     wire(p,0x151a20,loop,5.6)
     inlet.splice(0,3,x2,y+11,z+21)
    }
   }
  const path=v.dual&&j===-1?[inlet,[inlet[0]-20,y+36,z+35],[x-147,y+83,z+94],[X-26,Y-40,Z+78],[X,Y,Z+(local?24:0)],[X,Y,Z]].filter((_,i)=>local||i!==4):
    local?[inlet,[inlet[0]+39,y+17*j,z+42],[X-28,y+29*j-4,z+99],[X+16,Y-42,Z+60],[X,Y,Z+21],[X,Y,Z]]:
   o.compact&&!front?[inlet,[inlet[0]+30,y+j*16,z+36],[x+110,23+j*15,76],[x+143,65+j*12,69],[X-33,84+j*10,43+j*14],[X,Y-22,Z],[X,Y,Z]]:
    [inlet,[inlet[0]+27,y+13*j,z+32],[inlet[0]+57,y-27+j*14,z+92],[X-48,Y-(front?-46:59)+j*9,Z+44],[X-(front?26:2),Y-(front?2:24),Z],[X,Y,Z]]
  wire(p,c.white?0xcbd1e0:0x12161d,path,5.6)
  for(const k of [-1,1])wire(p,c.white?0xf3f6fa:0x3a414c,path.map(([x,y,z])=>[x,y+k*2.2,z+4.95]),.54)
 }
}
function cooler(p,c,mode){
 let w=c.white,col=w?0xdfe2ec:0x414655,z=(c.height||150)-10
 if(c.height>0&&c.height<85){
  const d=Math.max(79,Math.min(c.fanSize||92,120)),hi=Math.max(15,c.height-20)
  box(p,0xb87841,0,0,3,42,42,6,1)
  for(let i=-17;i<18;i++)box(p,silver,i*d/36,0,(hi+5)/2,1.05,d*.92,hi-5,.44)
  for(const i of [-1,1])for(const j of [-1,1])screw(p,i*36,j*37,hi,3)
  fan(p,0,0,c.height-5,d,c.rgb?mode:-1,w,0,0,scanOf(c));return
 }
 let dual=/620|720|Assassin|Peerless|Phantom Spirit|FROZN A6/i.test(c.name)
 if(dual){
  for(let j=0;j<31;j++)box(p,w?silver:0x727a88,-69,0,32+j*3.42,42,118,1.55)
  box(p,col,-69,0,z,45,119,5,2)
  fan(p,-42,0,85,117,c.rgb?mode:-1,w,Q)
 }
 label(p,c.name.slice(0,27),16,0,z+4.5,82,6,w?'#131b30':'#a6b1cd',0,0,Q)
 box(p,grey,0,0,4,49,48,9,2)
 for(let i=0;i<4;i++)wire(p,c.old?gold:silver,[[-17+i*10,-54,z+3],[-17+i*10,-54,36],[-17+i*10,0,7],[-17+i*10,54,36],[-17+i*10,54,z+3]],2.8)
 box(p,0x383c49,0,0,85,48,113,104)
 for(let j=0;j<32;j++)box(p,w?silver:0x727a88,0,0,32+j*3.42,55,120,1.65)
 box(p,col,0,0,z,56,120,6,2)
 for(let i=0;i<4;i++)for(let b of [-1,1])circ(p,w?silver:grey,-17+i*11,b*48,z+4,3.6,4)
 for(let j=0;j<23;j++)box(p,w?0xc4c8d0:0x242938,0,-38+j*3.4,z+3,49,1,1)
 label(p,c.brand||(c.old?'ID-COOLING':'DEEPCOOL'),0,0,z+4,65,13,w?'#353e4d':'#d3dbef',0,0,Q)
 if(!c.old)box(p,light(0x39efd2),-16,0,z+4,1.5,56,1)
 fan(p,46,0,85,Math.min(c.fanSize||120,140),c.rgb?mode:-1,w,Q,0,scanOf(c))
}
function gpu(p,g,mode){
 let len=g.length||(g.fans===3?306:235),r=g.label==='RADEON',long=g.fans?g.fans===3:g.power===750,wide=long?50:r?46:40
 const rec=scanOf(g)
 if(rec?.aspect)wide=Math.max(36,Math.min(57,wide+(rec.aspect-2.04)*5))
 let top=15,mid=top-wide/2,bottom=top-wide
 box(p,tint(g.white?0xe5e4ef:0x181b24,rec),0,mid,-1,len-5,wide-4,118,4)
 box(p,metal,0,13,0,len-2,5,119,2)
 box(p,g.white?0xbac3ce:0x171b23,0,16,0,len-10,1,112)
 label(p,g.name.slice(0,44),-len*.126,17.2,17,len*.55,12,g.white?'#1e2b36':'#cbd3de',-Q)
 for(let i of [-1,1])for(let j of [-1,1])circ(p,grey,i*(len/2-13),17,j*48,2.5,2,0)
 for(let j=0;j<5;j++)box(p,g.white?0xe1e7f1:0x323949,-len*.34+j*7,17,-26,3,1,26).rotation.y=.6
 for(let j=0;j<8;j++)box(p,metal,len/2-77+j*8,17,-5,3,1,76).rotation.y=-.3
 for(let i=0;i<Math.floor(len/3.1)-4;i++)box(p,grey,-len/2+7+i*3.1,1,57,1,16,12)
 box(p,tint(g.white?0xa3b0c3:dark,rec),0,mid,62,len-3,wide*.64,7,2)
 box(p,rec?.accent||look(g).accent,0,mid-9,66,len-8,3,2)
 box(p,grey,-len/2,mid,-1,4,wide+10,129,1)
 box(p,gold,-len/2+80,14,-62,89,2.2,12)
 for(let j=0;j<4;j++)box(p,metal,-len/2-9,mid+6,-40+j*26,18,9,23,1)
 box(p,grey,-len/2-10,mid-wide*.4,-1,18,2,116)
 for(let j=0;j<23;j++)box(p,metal,-len/2-10,mid-7,-53+j*4.8,17,13,1.1)
 let ports=group(p,-len/2-21,mid,0);ports.rotation.y=-Q
 box(ports,metal,0,0,0,123,wide-2,3,1)
 for(let j=0;j<4;j++){
  box(ports,silver,-40+j*26,6,2,22,9,3,1)
  box(ports,black,-40+j*26,6,4,19,7,2,1)
  box(ports,grey,-40+j*26,5,5,15,1,1)
 }
 for(let j=0;j<17;j++)box(ports,black,-51+j*6.3,-9,1.8,3,11,1).rotation.z=.23
 label(p,g.brand,-len*.337,mid+1,66,Math.min(47,len*.24),12,r?'#ff765b':'#e3e7ff')
 label(p,g.label,len*.044,mid+1,66,Math.min(96,len*.41),16,'#f6faff')
 for(let n=0;n<5;n++)box(p,r?0xcb4140:metal,len*.342+n*6,mid,66.1,2.6,18,1.2).rotation.z=-.41
 if(mode>=0&&!r&&g.brand==='PALIT')plane(p,rgbLine(mode),-len*.31,mid-8,67,2,69,0,0,Q)
 if(!relief(p,rec,0,bottom+1.9,-1,len-5,118,10,Q))for(let i=0;i<(g.fans|| (long?3:2));i++){
  let num=g.fans||(long?3:2),sz=Math.min(110,len/num-6)
  let at=(i-(num-1)/2)*len/num
  fan(p,at,bottom+1,-2,sz,g.rgb?mode:-1,g.white,0,Q)
    if(/tuf|astral|gaming|proart|suprim|aorus|nitro|prime|dual|ventus|gamerock/i.test(g.name)){
     let slim=/proart|suprim|prime/i.test(g.name)
     for(let k of [-1,1]){
      box(p,slim?0xc2a067:g.white?0xd2d7e4:0x484f64,at,bottom-7,-2+k*sz*.5,sz*.81,3,4,1)
      box(p,slim?0x8a7042:0x555d6c,at+k*sz*.446,bottom-7,-2+k*sz*.398,sz*.25,3.4,6,1).rotation.y=.8
     }
    }
  let tag=group(p,at,bottom-12,-2);tag.rotation.x=Q;label(tag,g.brand,0,0,1,sz*.23,sz*.075,g.white?'#4b5366':'#eeeeff')
  torus(p,/AORUS|Gaming|TUF|ROG|Pulse/i.test(g.name)?r?0xa23227:0x697181:dark,at,bottom-7,-2,sz*.45,1.1,Q)
 }
 if(g.pins!=='нет')box(p,black,len*.328,12,56,22,12,14,2)
}
function compactSupply(p,s){
 const large=/sfx[ -]?l\b/i.test(s.name+' '+s.spec)
 const d=large?130:100,w=s.white,col=w?0xe2e1dc:0x26272b,edge=w?0xbcbec3:0x3e4146
 const g=group(p,0,large?-10:0,0)
 g.scale.setScalar(244/170)
 box(g,col,0,0,0,125,d,63.5,1.7)
 const diam=large?113:89
 bodyKit.rotor(g,0,0,30.5,diam,{w,mode:-1,num:9,brand:''})
 for(let i=1;i<=8;i++)torus(g,edge,0,0,34,diam*(.085+.048*i),.58)
 for(const angle of [-.785,.785])box(g,edge,0,0,34.3,diam*1.12,1.5,1.2).rotation.z=angle
 circ(g,col,0,0,35.2,12,.86)
 label(g,s.brand||s.name.split(' ')[0],0,0,35.85,18,4.2,w?'#272926':'#dfdfda')
 for(const x of [-1,1])for(const y of [-1,1])screw(g,57*x,y*(d/2-6),32,2.05)
 const plate=group(g,0,d/2,0);plate.rotation.x=-Q
 plane(plate,vent(30,13,w?'#999a9a':'#383838'),-20,0,.42,75,52)
 box(plate,black,36,7,1,33,22,3,1.2)
 for(let i=-1;i<=1;i++)box(plate,metal,36+i*9,5+(i===0?6:0),2.4,1.5,5,3)
 box(plate,black,35,-13,1,21,12,4,1);label(plate,'I  O',35,-13,3.2,14,6)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  const socket=group(g,-42+i*28,-d/2,-13+26*j);socket.rotation.x=Q
  port(socket,0,0,23,12,5,1.8)
 }
 const badge=group(g,62.8,0,0);badge.rotation.y=Q
 label(badge,[large?'SFX-L':'SFX',s.watt?s.watt+'W':''].join(' '),0,0,0,46,8,w?'#29292a':'#ceccce')
}
function psu(p,s){
 box(p,tint(s.white?0xdfe5ea:0x1f222d,scanOf(s)),0,0,0,145,86,150,3)
 if(!relief(p,scanOf(s),0,43.1,0,141,145,1.3,-Q))label(p,s.name.slice(0,31),0,43.3,0,116,14,s.white?'#243140':'#b6bece',-Q)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){box(p,black,73,14-25*j,-51+i*33,5,16,24,1);for(let x=0;x<4;x++)for(let y=0;y<2;y++)box(p,grey,76,11-25*j+y*6,-60+i*33+x*6,1,3,3)}
 box(p,black,0,0,75,130,67,1)
 box(p,/gold/i.test(s.cert)?0xe5b543:/bronze/i.test(s.cert)?0xb47444:look(s).accent,34,23,79,53,3,1)
 box(p,metal,0,0,76,124,59,1)
 box(p,dark,0,0,77,121,56,1)
 for(let j=0;j<5;j++)box(p,0x313847,-46+j*8,0,78,4,51,1).rotation.z=-.2
 label(p,s.brand||s.name.split(' ')[0],-30,3,79,39,19)
 label(p,s.watt?s.watt+'W':'PSU',19,1,79,46,19,'#f1f5fb')
 label(p,String(s.cert||'').toUpperCase(),20,-14,79,40,7,'#a3adbd')
 for(let i of [-59,59])for(let j of [-31,31])screw(p,i,j,77)
 fan(p,0,-40,0,119,-1,false,0,Q)
 for(let i=0;i<8;i++)torus(p,grey,0,-47,0,12+i*6,1,Q)
 let back=group(p,-73,0,0);back.rotation.y=-Q
 box(back,metal,0,1,0,147,81,3,2)
 box(back,black,-24,2,2,88,74,2)
 plane(back,vent(22,18,'#38404d'),-24,2,4,88,74)
 box(back,black,44,17,3,37,27,4,2)
 for(let i=0;i<3;i++)box(back,silver,35+i*9,16+i%2*4,6,2,6,2)
 box(back,black,44,-16,3,25,25,6,1)
 label(back,'I  O',44,-16,7,17,11)
}
function drive(g,a){
 const hdd=a.hdd,w=hdd?144:101,h=hdd?101:70,d=hdd?23:8
 box(g,hdd?metal:dark,0,0,0,w,h,d,3)
 box(g,hdd?silver:0x363e52,0,0,d/2,w-3,h-4,2,2)
 if(!relief(g,scanOf(a),0,0,d/2+1.05,w-4,h-4,.72)){
 box(g,0xe4e5eb,0,0,d/2+1,w*.72,h*.72,1)
 box(g,look(a).accent,0,h*.23,d/2+2,w*.72,h*.22,1)
 label(g,a.brand||'SATA',0,h*.23,d/2+3,w*.56,10,'#152433')
 label(g,(a.gb||'')+' GB',0,0,d/2+3,45,9,'#151923')
 label(g,hdd?'HDD  •  SATA':'SSD  •  SATA',0,-h*.2,d/2+3,57,6,'#343e4e')
 }
 for(let i of [-1,1])for(let j of [-1,1])screw(g,i*(w/2-5),j*(h/2-6),d/2+1,3)
 for(let y of [-14,14]){
  box(g,black,w/2,y,0,7,y>0?15:24,8)
  box(g,gold,w/2+4,y,0,1,y>0?10:20,2)
 }
}
function routeBundle(p,k,o){
 const [x,y,z]=o[k],bx=o.L+151,by=o.B+({feedCPU:88,feedATX:63,feedGPU:36}[k])
 const cpu=k==='feedCPU',n=k==='feedATX'?11:7
 if(o.compact){
  const u=o.R-114,v={feedCPU:23,feedATX:-14,feedGPU:-51}[k]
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
  wire(p,i%2?0x2c3649:0x171e2a,[[bx,a,z-1],...bend,[tip,y-9,z-4],[tip,y,z],[tip,y,z+18]],1.35)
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
  box(g,0x171c28,o.R-97,-17,z,144,189,10,3)
  label(g,'SFX',o.R-72,-12,z-6,52,16,'#b6c6d6',0,PI)
 }else{
 box(g,0x171c28,o.L+81,o.B+58,z,151,92,10,3)
 label(g,'PSU',o.L+86,o.B+58,z-6,56,16,'#b6c6d6',0,PI)
 }
 for(let key of ['feedCPU','feedGPU','feedATX']){
  let [x,y,t]=o[key],n=key==='feedATX'?49:37
  box(g,0x4a5667,x,y,t+4,n+8,30,4,3);box(g,black,x,y,t+1,n,21,4,2)
  for(let j=-2;j<=2;j++)box(g,0x242c35,x+j*n/6,y,t-1,3,18,1)
  label(g,key.slice(4),x,y-23,t-2,31,8,'#d4ddee',0,PI)
 }
 for(let i=0;i<5;i++)for(let side of [o.L+19,o.R-25]){
  box(g,dark,side,o.U-63-i*70,z,16,8,7,1)
  box(g,grey,side,o.U-63-i*70,z-4,15,3,3)
 }
}
function cables(p,key,o){
 let [x,y,z]=o[key],col=0x20252d
 if(o.compact&&['gpupwr','eps','atx'].includes(key)){
  const gpu=key==='gpupwr',big=key==='atx',eps=key==='eps',power=gpu||big||eps
  const [a,b,c]=power?o[gpu?'feedGPU':big?'feedATX':'feedCPU']:[o.R-17,-70,o.Z-10]
  const n=big?10:gpu||eps?7:key==='panel'?2:1
  box(p,black,x,y+(gpu?4:0),z+(gpu?0:6),big?13:power?23:key==='usb'?27:16,big?46:11,15,1)
  for(let i=0;i<n;i++){
   const d=(i-(n-1)/2)*2.66,xx=x+(big?0:d),yy=y+(big?d:0)
   const path=gpu?[[xx,y,z],[xx,y+17,z],[xx+10,y+25,z-9],[a+d+24,y+18,z-18],[a+d+30,b+23,z-15],[a+d,b,c-20]]:
    power?[[xx,yy,z+6],[xx,yy,z+27],[xx+(eps?1:19),yy+(eps?18:0),z+31],[a,b+d,z+15],[a,b+d,c+19]]:
    [[xx,y,z+7],[xx,y-5,z+23],[xx+17,o.B+9,z+24],[a-44,o.B+8,z+37],[a-10,o.B+26,c],[a,b,c]]
   wire(p,i%2?0x2a2c33:0x191c23,path,power?1.31:key==='panel'?1:2.17)
  }
  return
 }
 if(key==='sata'||key==='satapwr'){
  let [a,b,d]=o.satapwr
  if(key==='sata'){
   box(p,dark,x,y,z,10,13,16,1)
   box(p,dark,a+6,b+28,d,13,13,8,1)
   wire(p,0x305c73,[[a+10,b+28,d],[a+23,b+37,d-10],[a+19,b+63,d-99],[x+39,y-54,z-14],[x+23,y,z+17],[x,y,z+6]],2.5)
  }else{
   box(p,black,x+4,y,z,12,22,9,1)
   for(let i=-2;i<3;i++)wire(p,dark,[[x+10,y+i*3,z],[x+21,y+i*3,z-11],[x+8,y+i*3,z-60],[o.L+142,y+i*3,0]],1.4)
  }
  return
 }
 if(key==='pump'||key==='cpufan'&&o.h?.aio){
  box(p,metal,x,y,z+3,12,6,8,1)
  let [a,b,d]=key==='pump'?o.cooler:o.radiator
  wire(p,dark,[[x,y,z+4],[x+3,y+6,z+20],[x+15,y+8,z+31],[a+16,b+18,d+26],[a+22,b+11,d+20]],1.9);return
 }
 if(key==='cpufan'){
  wire(p,black,[[x,y,z],[x+11,y+13,z+20],[x+12,y+7,z+57],[x-3,y-19,z+68]],2)
  box(p,metal,x,y,z,12,6,7,1);return
 }
 if(key==='sysfan'){
   box(p,metal,x,y,z+3,13,6,9,1)
   wire(p,0x282a38,[[x,y,z+7],[x-12,y,z+23],[x-19,y+14,z+32],[x-19,y+33,z+54],[x-17,y+39,z+67]],1.8)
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
  const pin=({column:[R-21,U-101-shift,Z-6],bank:[R-9,U-107-shift,-Z+21],rail:[R-104+shift,B+22,Z-6],side:[R-23,B+88-shift,Z-6],
   brow:[R-12,U-16,-shift],foot:[R-12,B+18,-shift],inset:[R-22,-68-shift,Z-6],corner:[R-20,B+60-shift,Z-7],dual:jack==='power'?[R-22,U-34,Z-6]:[R-95+shift,B+18,Z-6]})[d?.loc]||[R-28+slot*1.4,U-9,shift]
  const entryY=Math.max(B+11,y-29)
  const back=o.compact?-1:-Z+12+slot*1.3
  const high=pin[1]>0
  const side=R-42-slot*3.9
  const path=[[x,y,z+11],[x,y-6,z+24],[x+4,entryY+2,z+27],[x+13,entryY,z+7],[x+18,entryY,back],[x+21,entryY+2,back]]
  wire(p,0x1b2028,path,rad)
  // Separate curves preserve tight bends around the tray and clear the CPU socket.
  wire(p,0x20242d,[path.at(-1),[(x+21+side)/2,entryY+3,back],[side-4,entryY+3,back],[side,entryY+5,back]],rad)
  const py=pin[1]+(high?-13:11)
  wire(p,0x20242d,[[side,entryY+5,back],[side,py-(high?13:-12),back],[side+3,py,back],[pin[0],py,(back+pin[2])/2],pin],rad)
  return
 }
 let n=key==='atx'?10:7
 box(p,black,x,y,z+9,key==='atx'?13:23,key==='atx'?46:12,19,2)
 for(let i=0;i<n;i++){
  let dx=x+(i-n/2)*2.65,dy=y+(i-n/2)*3.9
  wire(p,i%3===1?0x343846:col,key==='atx'?[[x,dy,z+11],[x,dy,z+27],[x+17,dy,z+45],[x+42,dy,z+33],[x+52,dy,z-17]]:key==='eps'?[[dx,y,z+12],[dx,y+5,z+25],[dx,y+21,z+13],[dx,y+20,z-20]]:[[dx,y,z+6],[dx,y-5,z+24],[dx,y-24,z+31],[dx+6,y-70,z+31],[dx+(o.hasDeck?69:35),o.B+145,z+4],[dx+(o.hasDeck?76:38),o.B+97,z-14]],key==='atx'?1.92:1.39)
 }
 if(key==='gpupwr')for(let j=0;j<2;j++)box(p,metal,x-1+j*4,y-25-j*28,z+31,23,4,6,1)
}
export function make(k,a,o,mode=0,open=false){
 let g=group(null,...(o[k]||[0,0,0]));g.name=k
 if(k==='case')tower(g,a,o,mode,open)
 else if(k==='cableTray'){g.position.set(0,0,0);routeCase(g,o)}
 else if(k.startsWith('feed')){g.position.set(0,0,0);routeBundle(g,k,o)}
 else if(k==='disk')drive(g,a)
 else if(k==='fan')fan(g,0,0,0,Math.min(132,a.size||120),a.rgb?mode:-1,a.white,Q,0,scanOf(a))
 else if(k==='board')board(g,a,o,open===3)
 else if(k==='cpu')processor(g,a)
 else if(k==='ram')memory(g,a,mode)
 else if(k==='ramA'||k==='ramB')memory(g,a,mode,true)
 else if(k==='paste'){let dot=mesh(g,new T.SphereGeometry(4.1,24,12).toNonIndexed(),0x96b5cb,0,0,0);dot.scale.z=.48}
 else if(k==='cooler'&&a.aio){
  pump(g,a,mode)
  const v=liquidDesign(a)
  if(v.dual){
   const mate=group(g,-101,0,0);mate.rotation.z=PI
   pump(mate,a,mode)
  }
  if(open===4){
   let rad=group(g,22,153,18);rad.rotation.x=-Q;radiator(rad,a,mode)
   let tubes=group(g,...o.cooler.map(v=>-v));hoses(tubes,a,o,true)
  }
 }
 else if(k==='radiator'){let mount=group(g);if(o.h.front)mount.rotation.z=-Q;radiator(mount,o.h,mode)}
 else if(k==='hoses'){g.position.set(0,0,0);hoses(g,o.h,o)}
 else if(k==='cooler')cooler(g,a,mode)
 else if(k==='psu'){
  if(/\bp?sfx(?:\b|\d)/i.test(a.name+' '+a.spec)){
   const unit=group(g);compactSupply(unit,a)
   if(!o.compact){unit.scale.setScalar(170/244);unit.rotation.set(Q,0,0)}
  }else{
   const unit=o.compact?group(g):g
   psu(unit,a)
   if(o.compact){unit.rotation.x=-Q;unit.scale.set(1.17,.97,1.1)}
  }
 }
 else if(k==='gpu'){
  const unit=o.compact?group(g):g
  gpu(unit,a,mode)
  if(o.compact){unit.rotation.x=Q;unit.scale.set(1,1,1.25)}
 }
 else if(k==='ssd')ssd(g,a,open===3)
 else {g.position.set(0,0,0);if(k==='video'||k==='mains')external(g,k,o);else cables(g,k,o)}
 return batch(g)
}

function external(g,k,o){
 const [x,y,z]=o.compact?o[k]:[o.L-12,k==='video'?o.slot-8:o.B+69,k==='video'?o.back+52:52]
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
  if(!relief(g,scanOf(p?.paste),0,37,4.82,10.3,40,2.21))label(g,p?.paste?.name?.replace('Термопаста ','').slice(0,14)||'THERMAL',0,37,6.75,26,5.3,'#fbfcff',0,0,Q)
 }else if(k==='driver'){
  for(let [r,start,length,col] of [[1.4,0,7,metal],[2,7,43,silver],[5.8,50,10,cyan],[8,60,43,dark],[8.5,99,6,cyan],[7,105,4,metal]])circ(t,col,0,0,start+length/2,r,length)
  for(let n=0;n<9;n++)box(t,0x354056,8*Math.cos(n*tau/9),8*Math.sin(n*tau/9),80,2.5,2.5,31,1).rotation.z=n*tau/9
 }else if(k==='typec'){
  box(t,dark,0,0,-2,20,10,17,1.6)
  box(t,silver,0,0,7,16,6.5,6,.82)
  box(t,black,0,0,10,14,4,1,.55)
  box(t,0x696e72,0,0,10.6,12,1.25,.42)
  for(let i=-4;i<=4;i++)box(t,gold,1.25*i,0,10.9,.53,.8,.32)
  wire(t,dark,[[0,0,-10],[0,-3,-15],[0,-8,-18],[0,-19,-19]],3.45)
 }else{
  let num=({usb2:5,atx:12,eps:4,sata:4,satapwr:7,sysfan:4,audio:5,usb:10,cpufan:4,panel:2,gpupwr:6,video:5,mains:3})[k]||4
  if(k==='gpupwr'&&p.gpu.power<750)num=4
  let w=num*4.3+2,h=['panel','cpufan','sysfan','pump','sata','satapwr'].includes(k)?6.5:11
  if(k==='mains'){w=22;h=16}
  box(t,0x272e3b,0,0,-4,w+2,h+1,15,1)
  box(t,0x161c27,0,0,4,w,h,5,1)
  box(t,0x5f7081,0,h/2+.7,0,Math.min(9,w-2),2,11,.4)
  if(k==='video'){
   box(t,silver,0,0,7,w-4,h-4,6,1);box(t,black,0,0,10,w-6,h-6,1)
   box(t,gold,0,0,11,w-7,1,1)
  }else for(let i=0;i<num;i++)for(let y of h<9||k==='mains'?[0]:[-2.3,2.3]){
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
