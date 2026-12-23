import * as T from 'three'
import {lancoolIII,colors3} from './lancool'
import {look,storedImage} from './profile'
import {panelKit} from './panels'
import {portsFor} from './catalogGeometry'
import {isA4} from './chassis'
export {envelope} from './chassis'
const PI=Math.PI,Q=PI*.5,TAU=2*PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const steel=0x8992a1,dark=0x161b25,black=0x090c11
const nameOf=a=>[a?.name,storedImage(a)?.name,(a?.url||'').split('/').at(-2)?.replaceAll('-',' ')].join(' ').toLowerCase()
export function caseShape(a){
 const name=nameOf(a)
 if(isA4(a))return 'a4'
 if(/lancool 217\b/.test(name))return /217 inf/.test(name)?'infinity':'timber'
 if(/lancool 207\b/.test(name))return /207 digital/.test(name)?'lcd':'air207'
 if(/lancool 216\b/.test(name))return 'air216'
 if(/lancool 215\b/.test(name))return 'air215'
 if(/lancool (iii|3)\b/.test(name))return 'air3'
 if(/lian li b4[wx]/.test(name))return 'b4'
 if(/\ba3[ -]?m/.test(name))return 'a3'
 if(/torrent/.test(name))return 'torrent'
 if(/air 903/.test(name))return 'air903'
 if(/\bnzxt h[5679]/.test(name))return 'nzxt'
 if(/(?:exegate|ginzzu|chieftec).*\b(?:office|business|ba|ev|evo|xp|baa|aa|cl|ba[a-z]|qa)\b/.test(name)&&!/rgb|glass|mesh|air|tg\b/.test(name))return 'office'
 if(/corsair (?:frame )?[3457]\d\d\d[dxt]/.test(name))return 'corsair'
 if(/ch360|ch370/.test(name))return 'chmini'
 if(/\b(?:zalman s[234]|zalman t[68]|matrexx 30|vers[a] h1[78])\b/.test(name))return 'ribbed'
 if(/meshify|masterbox|td500|geometric future/.test(name))return 'angled'
 if(/silent|define (?:r|7)|be quiet! pure base/.test(name)&&!/rgb|mesh/.test(name))return 'quiet'
 if(/cc560/.test(name)&&!/cc560 mesh/.test(name))return 'center'
 if(/ch560|ck560/.test(name))return 'ch'
 if(/o11 air/.test(name))return 'airmini'
 if(/o11|o 11/.test(name))return 'o11'
 if(/king 95/.test(name))return 'king'
 if(/montech xr/.test(name))return 'xr'
 if(/v100/.test(name))return 'v100'
 if(/ch1[67]0/.test(name))return 'cube'
 if(/fractal design north/.test(name))return 'north'
 return 'standard'
}
// Depth of the metal enclosure, height without feet and width in scene units.
export const caseSizes={air207:[449,437,219],lcd:[449,437,219],timber:[475,484,238],infinity:[475,484,238],air216:[475,474,235],air215:[455,462,215],air3:[515,503,238]}
export function design(a,r){
 const id=caseShape(a),name=nameOf(a),style=look(a,r),build=style.build
 const text=(a.spec||'')+' '+(storedImage(a)?.spec||'')
 const hasC=build.hasC||/type[\s-]?c|usb[\s-]?c/i.test(text)
 const rgb=style.rgb||/argb|frgb|подсветк/i.test(text)
 const timber=id==='timber',inf=id==='infinity',short207=id==='air207'||id==='lcd'
 const hasDeck=short207||timber||inf
 let loc='top',switches=['power','usb','usb',...(hasC?['typec']:[]),'audio',...(!hasC?['mic']:[])],cap='round'
 if(/reset|сброс/i.test(text))switches.push('reset')
 if(short207){switches=['typec','audio','usb','usb','power'];cap='square'}
 if(timber||inf){loc='corner';switches=[...(timber?['power']:[]),'audio','usb','usb','typec'];cap='square'}
 if(id==='air3'){
  loc='fold';cap='trapezoid'
  switches=/\brgb\b|\bargb\b/i.test(name+' '+text)?['color','effect','audio','reset','power','usb','usb','typec']:['usb','usb','power','reset','audio','typec']
 }
 if(id==='air216'){loc='fold';switches=['typec','usb','usb','audio','reset','power'];cap='square'}
 if(id==='air215')switches=['power','reset','audio','mic','usb','usb','led']
 if(id==='b4'){loc='top';switches=['usb','usb','power','audio','typec']}
 if(id==='torrent'){switches=['audio','mic','usb','power','usb','typec','reset']}
 if(id==='air903'){switches=['power','reset',...(/max/.test(name)?['led']:[]),'usb','usb','typec','audio','mic'];cap='square'}
 if(id==='chmini'){switches=['power','usb',...(hasC||/ch360/.test(name)?['typec']:['usb']),'audio','led'];cap='square'}
 if(id==='nzxt'){switches=['power','usb',...(/h[79]/.test(name)?['usb']:[]),'typec','audio']}
 if(id==='corsair'){switches=['power','usb',...(/5000|7000|frame/.test(name)?['usb']:[]),'typec','audio','reset'];cap='square'}
 if(id==='office'||id==='ribbed'){loc=id==='office'?'brow':'top';switches=['power','usb','usb','audio','mic','reset'];cap='square'}
 if(id==='quiet')switches=['usb','usb','power','audio','mic','typec']
 if(id==='standard'&&/xastra|powercase|1stplayer|iron pride|gamemax|casepower|formula|ardor|pccooler/.test(name)){
  switches=['power','reset','usb','usb',...(/\buc\b/.test(name)||hasC?['typec']:[]),'audio','mic',...(rgb?['led']:[])]
  if(/mistral|rare|iron pride|aeris/.test(name))cap='square'
 }
 if(id==='a3'){loc='foot';switches=['usb','usb','typec','mic','audio','power']}
 if(id==='cube'){loc='side';switches=['power','usb','usb','typec','audio']}
 if(id==='center')switches=['power','reset','usb','usb','audio','mic']
 if(id==='ch')switches=['power','usb','typec','audio','led']
 if(id==='king'||id==='o11'||id==='v100'){
  loc=id==='v100'?'side':id==='o11'&&/evo/.test(name)?'dual':'column'
  switches=['power','usb','usb','typec','audio'];cap=id==='king'?'square':'round'
 }else if(style.xr&&id==='standard'&&/vision|pano|aqua|y70|y60|crystal/.test(name)){loc='column'}
 if(id==='north'){switches=['power','usb','usb','typec','audio','mic'];cap='gold'}
 let face=style.xr?'glass':style.wood?'slats':style.short?'compact':style.solid?'solid':'mesh'
 if(timber||inf||short207||id==='center')face=id
 if(id==='airmini')face='mesh'
 if(id==='office'||id==='quiet')face='solid'
 if(id==='ribbed'||id==='torrent'||id==='angled')face=id
 const counts=[...text.matchAll(/(\d)\s*[хx×]\s*(80|92|120|140|160|170|200)\s*мм/ig)].map(v=>[Number(v[1]),Number(v[2])])
 const stock=counts.find(([n])=>n>1)
 let rows=r?.bands?.filter(([mid,rad])=>mid>.084&&mid<.94&&rad>.068&&rad<.25)||[]
 if(rows.length>3||rows.length===1)rows=[]
 let count=rows.length||Math.min(3,stock?.[0]||Math.max(0,style.fans-1))
 if(!count&&rgb&&style.fans&&style.fans<=3&&!stock)count=Math.min(3,style.fans)
 if(id==='air3'||id==='center'||id==='ch'||/air 903|x3 mesh/.test(name))count=3
 if(id==='airmini'||id==='chmini'||id==='air215'||id==='air216'||hasDeck||/torrent/.test(name))count=2
 if(['glass','compact','solid','slats'].includes(face))count=0
 if(id==='standard'&&!count&&style.style==='vent'&&(r?.closed||!r&&!style.mesh&&!rgb&&!/cool|flow|gaming|vent|tg\b/.test(name)))face='solid'
 const white=style.w
 const family=build.family
 const fixedLC=['air3','air216','air215','infinity','timber','lcd','air207'].includes(id)
 const panelType={screen:'screen',honey:'honey',wood:'slats',plain:'solid',fine:'fine',panorama:'glass',ribs:'ribs',diode:'diode',stripe:'center',chamfer:'chamfer',bay:'bay',tinted:'tinted',terra:'terra',fabric:'fabric'}
 if(!fixedLC){
  if(!['torrent','angled'].includes(id)||style.xr)face=panelType[build.style]||face
  if(id==='standard'||id==='office'||id==='cube'||id==='o11'||id==='a4'||build.where!=='top'&&!['airmini','v100','king','chmini'].includes(id))loc=build.where
  if(id==='standard'||id==='office'){
   const front=/officeBox|slim/.test(family)
   const usbN=hasC&&build.itx||/single usb/i.test(text)?1:2
   const sockets=[...Array(usbN).fill('usb'),...(hasC?['typec']:[])]
   const control=/rgb|argb|frgb/i.test(name+' '+text)&&!front?['led']:[]
   const extras=front||!hasC&&!build.low?['audio','mic']:['audio']
   const reset=(!build.low&&!build.itx)||front?['reset']:[]
   switches=front?['power',...reset,...sockets,...extras]:
    loc==='column'||loc==='bank'?['power',...control,...extras,...sockets]:
    loc==='rail'||loc==='foot'?[...sockets,...extras,'power']:
    /xastra|1stplayer|msi|cougar|montech|ardor|iron pride|powercase/i.test(name)?['power',...reset,...sockets,...extras,...control]:
    [...sockets,'power',...reset,...extras,...control]
   if(/xastra q|invader q|mistral|montech|ardor|trilobite|dexp|office|z20/i.test(name)||front)cap='square'
  }
  if(id==='a4'){cap='round';loc='inset';switches=['power','typec','mic','audio','usb']}
  if(family==='ap201')switches=['typec','usb','power','usb','mic','audio']
  if(family==='terra')switches=['power','usb','typec']
  if(family==='ridge')switches=['power','usb','usb','typec','audio']
  if(family==='tr100')switches=['usb','usb','typec','audio','power']
  if(family==='cube'){loc='rail';switches=['usb','usb','audio','typec','power']}
  if(build.count!=null&&!['torrent','air903','airmini','chmini','ch','center'].includes(id))count=build.count
  if(build.amount===0||['glass','solid','fabric','terra','diode'].includes(face))count=0
  if(['shoebox','vertical','portable','nas','compact','ap201','tr100','terra','a4','era','miniDeck','shortbox','ridge'].includes(family)&&!build.amount)count=0
  if(build.style==='bay')count=Math.min(count,2)
 }
 if(!fixedLC&&id!=='a4'){
  ;({switches,loc,cap}=portsFor(a,build,loc,switches,cap,storedImage(a)?.spec||text))
  if(build.source==='custom'||build.photometry){
   count=build.count??count
   if(['solid','screen','glass','fabric','terra','diode'].includes(face))count=0
   rows=build.photometry?.bands||[]
  }
 }
 const sizes={chmini:140,torrent:180,air207:140,lcd:140,air215:200,air216:160,air3:140,timber:170,infinity:170,center:120,ch:140,airmini:140}
 const diameter=build.diameter||sizes[id]||stock?.[1]||((count===2)?140:120)
 const lit=id==='a4'?false:id==='air3'?switches.includes('effect'):id==='air216'?rgb:inf||id==='air207'||id==='air215'||id==='lcd'?true:timber?false:rgb||rows.length>1
 const rear=build.source==='custom'&&!fixedLC?build.rear:build.itx||short207||build.family==='miniDeck'||build.amount===0?false:hasDeck||build.rear||/air21[56]|air3|center|ch$/.test(id)||style.fans>count
 return {id,style,face,cap,loc,switches,rows,count,diameter,lit,white,rear,hasDeck,short207,timber,inf,build,family,fixedLC}
}
const colored=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:24,specular:0x313541})
const illuminated=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const bead=new T.MeshPhongMaterial({side:T.DoubleSide,color:0xbfc5d3,shininess:63,specular:0xbbc7d1})
const saved=new Map()
const once=(tag,f)=>{if(!saved.has(tag))saved.set(tag,f());return saved.get(tag)}
function plate(pts,depth){
 const path=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
 const g=new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,steps:1})
 g.userData.temp=true;return g
}
function fanFrame(){
 const s=new T.Shape()
 s.moveTo(-54,-60);s.lineTo(54,-60);s.lineTo(60,-54);s.lineTo(60,54);s.lineTo(54,60);s.lineTo(-54,60);s.lineTo(-60,54);s.lineTo(-60,-54);s.closePath()
 const hole=new T.Path();hole.absarc(0,0,55.8,0,TAU,true);s.holes.push(hole)
 return new T.ExtrudeGeometry(s,{depth:13,bevelEnabled:true,bevelSegments:1,bevelThickness:.46,bevelSize:.45,curveSegments:36})
}
const ramps=[
 [0x54ecff,0x9081ff,0xf773c6,0xff9366,0xe8fc6b,0x4fffa0],
 [0x20f9cb,0x58fff3,0x4fc5fc,0x558eff,0x30e4ff],
 [0xffc658,0xff6560,0xff4794,0xff8f44,0xffcf84],
 [0xf2faff,0x9bbdff,0xbdeaff,0xf8faff],
 [0x43daff,0xa8ffff,0x42dbff,0x159afe],
 ...colors3.map(([c])=>[c]),
 [0x51fff4,0x22cdff,0x376dff,0xbb49ff,0x7b47ff,0x258bff]
].map(xs=>xs.map(v=>new T.Color(v)))
function glow(mode,t){
 const set=ramps[mode]||ramps[0],k=(t-Math.floor(t))*set.length,i=Math.floor(k)
 return set[i].clone().lerp(set[(i+1)%set.length],k-i)
}
function impeller(n,mode,white){
 const pos=[],col=[],uv=[],indices=[]
 const row=9,cols=15
 for(let k=0;k<n;k++){
  let offset=pos.length/3
  for(let i=0;i<=cols;i++)for(let j=0;j<=row;j++){
   let u=i/cols,v=j/row
   let a=TAU*k/n-.45*u+.77*u*u+TAU/n*(v-.5)*(.95-.18*u)
   let rad=13+39.8*u-5*u**4*(2*v-1)**6
   let z=1.1+(v-.47)*(8-3*u)+Math.sin(PI*v)*2.9-.8*u*u
   pos.push(Math.cos(a)*rad,Math.sin(a)*rad,z);uv.push(u,v)
   const c=mode>=0?glow(mode,a/TAU+.05):new T.Color(white?0xd0d5dc:0x4d5260)
   c.multiplyScalar(.38+.42*Math.sin(PI*.85*v)+.14*u).lerp(new T.Color(0xf5fcff),.21*(1-u)**2+.16*v**9)
   col.push(c.r,c.g,c.b)
   if(i<cols&&j<row){
    const h=offset+i*(row+1)+j,l=h+row+1
    indices.push(h,l,l+1,h,l+1,h+1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,list,d] of [['position',pos,3],['color',col,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(list,d))
 geo.setIndex(indices);geo.computeVertexNormals()
 const g=geo.toNonIndexed();geo.dispose();return g
}
function lightRing(mode,inner){
 const g=new T.TorusGeometry(1,inner?.039:.019,6,80).toNonIndexed(),p=g.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
  const c=glow(mode,Math.atan2(p.getY(i),p.getX(i))/TAU+.05)
  colors.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g
}
export function caseTools({group,box,circ,torus,plane,light,mesh,label,tex,vent,screw,glass}){
 function rotor(parent,x,y,z,diam,settings){
  const {w,mode,num=9,offset=0,rim=false,brand=''}=settings
  const a=group(parent,x,y,z);a.scale.setScalar(diam/120)
  const panel=w?0xdadfe9:0x242836
  if(!settings.wheel){
  a.userData.ventDiameter=diam
  mesh(a,once('rim',fanFrame),panel,0,0,-10).userData.fanFrame=true
  torus(a,w?0xb5bdc9:dark,0,0,3.56,56.3,1.15)
  torus(a,w?0xb1b8c6:dark,0,0,-9.5,56.3,1)
  for(let j=0;j<4;j++){
   const bar=group(a);bar.rotation.z=j*Q+.33
   box(bar,panel,0,33,-7.6,4.1,48,2,1).rotation.z=.11
  }
  for(const i of [-50.8,50.8])for(const j of [-50.8,50.8]){
   circ(a,w?0xb1b8c6:0x11151b,i,j,3.7,5.7,.83)
   screw(a,i,j,4,2.4)
  }
  }else{
   for(let j=0;j<4;j++){
    const spoke=group(a);spoke.rotation.z=j*Q+.48
    box(spoke,w?0xbac2c4:0x23252a,0,31,-6,3.4,48,2).rotation.z=.13
   }
  }
  const blades=mesh(a,once('blades'+[num,mode,w],()=>impeller(num,mode,w)),mode<0?colored:illuminated,0,0,0)
  blades.userData.rotor=true;blades.rotation.z=offset
  if(mode>=0){
   for(const rad of rim?[54.6,14.8]:[14.8]){
    const ring=mesh(a,once('neon'+[mode,rad<20],()=>lightRing(mode,rad<20)),illuminated,0,0,rad<20?6.8:4)
    ring.scale.setScalar(rad);ring.rotation.z=offset
   }
  }
  circ(a,w?0xedeef2:0x212633,0,0,.1,14,14)
  circ(a,w?0xaab1c0:dark,0,0,7.4,12.6,.9)
  circ(a,w?0xdce1e8:0x323744,0,0,8,11.5,.5)
  if(brand)label(a,brand,0,.25,8.45,16,3.4,w?'#565d69':'#c6ccdc')
  if(settings.halo){
   const halo=tex('fanDiffuser'+mode,256,256,(ctx,n)=>{
    const color='#'+glow(mode,.075).getHexString()
    const gradient=ctx.createRadialGradient(128,128,0,128,128,172)
    for(const [at,tone,alpha] of [[0,color,'36'],[.15,color,'9f'],[.196,'#ffffff','f9'],[.24,'#ffffff','c8'],[.4,color,'ba'],[.65,color,'a9'],[1,color,'89']])gradient.addColorStop(at,tone+alpha)
    ctx.fillStyle=gradient;ctx.fillRect(0,0,n,n)
   })
   halo.userData.order=2
   plane(a,halo,0,0,9.2,119.6,119.6)
  }
  return a
 }
 // The mesh sits in front of the fan and has a real space between the wires.
 function grille(p,w,h,x,y,z,white,step=3.3,ridges=false){
  const c=white?0xc7ced9:0x343944
  const thick=step*(ridges?.17:.125)
  let nx=Math.floor(w/step),ny=Math.floor(h/step)
  for(let i=0;i<=nx;i++)box(p,c,x+(i/nx-.5)*w,y,z,thick,h,.52)
  for(let i=0;i<=ny;i++)box(p,white?0xbfc4cd:0x232735,x,y+(i/ny-.5)*h,z-.47,w,thick,.48)
  if(ridges){
   for(let i=-5;i<=5;i++){
    box(p,white?0xe1e3e4:0x343640,x+i*w/12,y,z+1.15,1.85,h-6,3.6,.6)
    box(p,white?0xa3a9b4:0x0c0f16,x+i*w/12+1.23,y,z+.44,1,h-10,1)
   }
  }
 }
 function wood(p,x,y,z,w,h,depth,white,variation=0){
  let tone=white?[0xe5bc86,0xe2b681,0xeecda1,0xe7c293]:[0x855434,0x72412a,0x915c3a,0x905539]
  box(p,tone[variation%4],x,y,z,w,h,depth,1.25)
  const tall=h>w
  for(let j=0;j<6;j++){
   let delta=Math.sin(79*j+variation*1.6)*.365
   const col=(white?[0xd5a976,0xf2d7b1]:[0x6d412c,0xa26c48])[j%2]
   let len=.28+.52*((j*11)%6)/6,shift=Math.cos(j+variation)*.09
   box(p,col,x+(tall?delta:shift)*w,y+(tall?shift:delta)*h,z+depth*.5+.014,tall?.23:len*w,tall?len*h:.28,.065).rotation.z=.0025*Math.sin(j*1.2)
  }
 }
 function power(g,x,w,cap,active){
  const c=cap==='gold'?0xbe9265:w?0xd4dae4:0x444952
  const led=active?light(0x66ecff):steel
  if(cap==='square'){
   box(g,dark,x,0,.35,15.2,15.2,.8,2)
   box(g,led,x,0,.84,13.76,13.76,.6,2)
   box(g,c,x,0,1.36,12.6,12.6,.95,1.6)
  }else{
   circ(g,dark,x,0,.4,10.1,.85)
   torus(g,led,x,0,1.12,8.52,.72)
   circ(g,cap==='gold'?c:bead,x,0,1.21,7.8,1.3)
   torus(g,w?0xeff1f4:steel,x,0,1.79,7.3,.21)
  }
  const glyph=w?0x344056:0xe6edf6
  mesh(g,once('powerGlyph',()=>new T.TorusGeometry(3.26,.44,6,32,PI*1.59).toNonIndexed()),glyph,x,0,2.02,0,0,Q+PI*.205)
  box(g,glyph,x,2.35,2.06,.94,4.4,.66,.31)
 }
 function socket(p,k,x,w,cap,active){
  if(k==='power'){power(p,x,w,cap,active);return}
  if(k==='reset'||k==='led'){
   circ(p,dark,x,0,.5,4,1)
   circ(p,w?0xbfc6d6:steel,x,0,1,3.1,1.1)
   circ(p,k==='led'&&active?light(0x74dcff):0x424755,x,0,1.6,.91,.4)
  }else if(k==='usb'||k==='usb2'){
   box(p,dark,x,0,.45,16,7.8,.92,.42)
   box(p,bead,x,0,1,14.7,6.8,.58,.3)
   box(p,black,x,0,1.36,13.4,5.85,.35,.25)
   box(p,k==='usb2'?0x343235:0x165ea1,x,-1.31,1.58,11.85,2.26,.36,.12)
   const contacts=k==='usb2'?4:5
   for(let i=0;i<contacts;i++)box(p,0xdbb576,x+(i-(contacts-1)/2)*(contacts===4?2.5:2.12),-.32,1.8,.63,.49,.07)
  }else if(k==='typec'){
   for(const [width,h,z,c] of [[11.7,5,.45,dark],[10.9,4.47,.86,bead],[9.8,3.61,1.18,black],[6.7,.96,1.56,steel]]){
    let r=h/2
    box(p,c,x,0,z,width-h,h,.44)
    for(let s of [-1,1])circ(p,c,x+s*(width/2-r),0,z,r,.44)
   }
  }else{
   circ(p,black,x,0,.44,4,.84)
   torus(p,w?0x7d8493:steel,x,0,.98,3.15,.51)
   circ(p,0x111520,x,0,.99,2.5,.6)
   circ(p,0x020405,x,0,1.36,1.8,.15)
  }
 }
 const portNames={power:'Питание',reset:'Сброс',audio:'Аудио 3,5 мм',mic:'Микрофон',usb:'USB-A',usb2:'USB-A 2.0',typec:'USB-C',led:'Подсветка',color:'Цвет',effect:'Режим'}
 const metalwork=panelKit({group,box,circ,torus,mesh,plane,label,light,screw})
 const lc3=lancoolIII({group,box,circ,torus,plane,mesh,label,light,tex,rotor,portNames})
 function io(root,o,d,shell,frame,active){
  const {U,B,W,H,D,R,Z,L}=o,w=d.white
  root.userData.strips=[]
  if(d.id==='a4')return metalwork.ioA4(root,o,d,active,portNames)
  if(d.id==='air3')return lc3.io(root,o,d,active)
  if(d.id==='air216')return lc3.io216(root,o,d,active)
  function strip(face,x,y,z,keys,cap=d.cap,opts={}){
   const p=group(root,x,y,z)
   if(face==='top')p.rotation.set(-Q,0,Q,'XZY')
   if(face==='front')p.rotation.y=Q
   if(face==='side')p.rotation.z=-Q
   const side=face==='side'
   const metrics={power:cap==='square'?22:27,reset:15,usb2:22,usb:22,typec:19,mic:14,audio:15,led:15,effect:15,color:15}
   const widths=keys.map(k=>metrics[k]),span=widths.reduce((a,b)=>a+b,0)
   const axis=opts.vertical?Math.min(193,H*.65):face==='front'||face==='top'?D:face==='rail'?Math.min(218,W*.6):face==='side'?Math.min(180,H*.55):H
   const fit=Math.min(1,(axis-21)/span)
   if(opts.vertical)p.rotation.set(0,Q,-Q,'YXZ')
   p.scale.x=fit
   if(face==='top'&&keys.length>1){
    box(p,shell,0,0,-.09,span+11,29,.92,3)
    box(p,frame,0,0,.23,span+10,28,.91,3)
    p.position.y+=.36
   }
   if(opts.base){
    box(p,shell,0,0,-.7,span+7,24,2.3,1.3)
    box(p,frame,0,0,.1,span+5,22,1.1,1)
    p.position.add(new T.Vector3(0,0,.75).applyQuaternion(p.quaternion))
   }
   const toRoot=(sx,sy,sz)=>new T.Vector3(sx*fit,sy,sz).applyQuaternion(p.quaternion).add(p.position).toArray()
   const ports=[]
   let cur=-span/2
   keys.forEach((k,i)=>{
    let x=cur+widths[i]/2;cur+=widths[i]
    const io=d.build.photometry?.io
    if(d.build.source==='reviewed'&&io?.loc===d.loc&&io.centers?.length===keys.length){
     const v=io.centers,spread=v.at(-1)-v[0]
     if(spread>35&&v.every((c,j)=>!j||(c-v[j-1])*span/spread>=(widths[j-1]+widths[j])/2))
      x=((v[i]-v[0])/spread-.5)*(span-25)
    }
    if(k==='power'&&side){const btn=group(p,x,0,0);btn.rotation.z=Q;socket(btn,k,0,w,cap,active)}
    else socket(p,k,x,w,cap,active)
    ports.push({key:k,label:portNames[k],point:toRoot(x,0,2.3)})
   })
   root.userData.strips.push({ports,face,vertical:opts.vertical,width:span*fit+20,center:toRoot(0,0,1),normal:new T.Vector3(0,0,1).applyQuaternion(p.quaternion).toArray()})
  }
  const loc=d.loc
  if(loc==='rail'){
   strip('rail',R-Math.min(112,W*.31),B+20,Z+3.7,d.switches,d.cap,{base:true})
  }else if(loc==='bank'){
   strip('front',R+6.4,U-Math.min(107,H*.36),-Z+21,d.switches,d.cap,{vertical:true,base:true})
  }else if(loc==='corner'){
   strip('top',R-28,U+.25,Z-35,['power'],'round')
   strip('side',R-23,B+57,Z+3.4,d.switches,'square',{base:true})
  }else if(loc==='foot'){
   strip('front',R+6.1,B+18,0,d.switches,'round',{base:d.style.xr})
  }else if(loc==='brow'){
   strip('front',R+6.1,U-15,0,d.switches,'square')
  }else if(loc==='column'){
   strip('side',R-21,U-101,Z+4,d.switches,d.cap,{base:true})
  }else if(loc==='dual'){
   strip('side',R-20,U-33,Z+3.8,['power'],'round',{base:true})
   strip('rail',R-93,B+16,Z+4,['usb','usb','typec','audio'],'round',{base:true})
   root.userData.strips[1].normal=[0,0,1]
  }else if(loc==='side'){
   strip('side',R-23,B+88,Z+4,d.switches,d.cap,{base:true})
  }else{
   strip('top',R-28,U+.5,0,d.switches)
  }
 }
 function frontPanel(root,o,d,rec,mode,brand,frame,edge,trim){
  const {R,H,D,U,B,Z}=o,{white:w,face,short207,timber,inf}=d
  if(d.id==='air3')return lc3.face(root,o,d,mode)
  if(d.id==='air216')return lc3.face216(root,o,d,mode)
  const f=group(root,R-9,0,0);f.rotation.y=Q
  const fi=w?0xedeef1:0x222630,shade=w?0xa2aab6:0x0b1019,ink=w?'#3c434e':'#e6ebee'
  const bw=D-17,bh=H-14,brandName=brand==='LIAN LI'?'LIAN LI':brand
  const lit=d.lit&&mode>=0?mode:-1
  const backed=!!(o.h?.aio&&o.h.front)
  const under=short207?Math.round(H*.223):d.loc==='foot'?36:inf?22:d.id==='air215'?31:timber?25:28
  const brow=d.loc==='brow'?30:timber?14:9
  const opening=H-brow-under,mid=(under-brow)/2
  const survey=d.build.photometry
  const rim=survey?.rail&&!d.fixedLC?clamp(D*survey.rail-8,0,18):0
  const width=bw-(timber?14:inf?6:rim*2)
  if(rim>1)for(const side of [-1,1])box(f,frame,side*(bw-rim)/2,mid,11,rim+1,opening,7,1)
  const diameter=Math.min(d.diameter,width-6,opening/Math.max(1,d.count)-3)
  for(let i of [-1,1]){
   box(f,frame,i*(Z-6),0,-5,12,H-3,34,1.8)
   box(f,shade,i*(Z-12.4),0,-6,2.2,H-11,19,.9)
   box(f,frame,0,i*(U-5.4),-3,D-13,11,29,1.6)
  }
  if(!backed){
   // Keep the inside of the intake open, including when a fan is removed.
   for(const side of [-1,1])box(f,inf?black:w?0x949daa:0x151820,side*(D/2-16),0,-23,12,H-13,6,1)
   if(d.count>0){
    const space=d.count===1?0:Math.max(diameter+2,Math.min(diameter+10,(opening-diameter-4)/(d.count-1)))
    let center=short207?mid-10:mid
    if(d.id==='standard'&&d.rows?.length===d.count)center=clamp((.5-d.rows.reduce((s,v)=>s+v[0],0)/d.count)*H,B+under+diameter/2+space*(d.count-1)/2,U-brow-diameter/2-space*(d.count-1)/2)
    for(const s of [-1,1])box(f,fi,s*(diameter/2-3),mid,-17,8,opening-4,7,1)
    for(let j=0;j<d.count;j++){
     const y=center+((d.count-1)/2-j)*space
     const useMode=inf&&lit===0&&w?4:lit
     rotor(f,0,y,-5,diameter,{w,mode:useMode,num:short207?7:timber?9:inf?7:diameter>150?9:7,offset:.36-.22*j,rim:inf||d.id==='air216'||d.id==='air215',brand:brandName})
     if(inf)torus(f,light(w?0xe1f5ff:0x614299),0,y,8,diameter*.475,2)
    }
   }
  }
  if(face==='solid'||face==='screen'||face==='bay'||face==='diode'||face==='terra'||face==='fabric'){
   const whole=d.loc!=='brow'&&d.loc!=='foot'
   const panelW=D-2,panelH=whole?H-3:H-(d.loc==='brow'?31:37)-3
   const yc=whole?0:d.loc==='brow'?-15.5:18.5
   box(f,shade,0,0,10,D-1,H-2,7,1)
   box(f,frame,0,yc,12,panelW,panelH,5.95,d.family==='era'?5:1.35)
   if(!whole)box(f,frame,0,d.loc==='brow'?U-15.2:B+18,12,D-3,d.loc==='brow'?29:35,5.8,1.6)
   if(face==='screen'){
    const size=Math.min(D-19,H*.43)
    box(f,trim,0,yc+panelH*.5-size*.5-12,15,size,size*.86,6,3)
    box(f,black,0,yc+panelH*.5-size*.5-12,18,size-7,size*.86-7,2,2)
    if(mode>=0)label(f,brandName,0,yc+panelH*.5-size*.5-12,19.2,size*.74,15,'#6fdbe9')
    metalwork.grill(f,0,yc-panelH*.238,15.5,D-27,panelH*.41,'holes',w?0xdedfe1:0x38393b,3.3)
   }
   if(face==='terra')wood(f,0,B+33,15.3,D-4,63,1.6,w,2)
   if(face==='fabric')metalwork.grill(f,0,yc,15.3,panelW-7,panelH-7,'fabric',w?0xdedbd1:0x474642,2)
   if(face==='bay'){
    const bays=/dc-?30|mx330|n5 of/i.test(brandName+' '+d.build.name)?1:2
    for(let i=0;i<bays;i++){
     const y=yc+panelH/2-32-i*43
     box(f,shade,0,y,15.2,Math.min(151,D-26),41,1.1,1.4)
     box(f,frame,0,y,15.9,Math.min(149,D-28),39,1.4,1.2)
    }
    if(d.count||d.loc==='bank'){
     metalwork.grill(f,0,yc-panelH*.125,15.6,D-27,panelH*.56,'holes',w?0xdedfe1:0x38393b,3.32)
    }
   }
   if(face==='diode'){
    mesh(f,plate([[-Z+3,B+3],[Z-3,U-19],[Z-3,U-94],[-Z+3,B-2]],1),shade,0,0,15.18)
    for(let i=0;i<4;i++)box(f,mode<0?shade:light([0x8060dd,0x60b4ff,0xe78dba,0x83cdd0][i]),i*3.6-5,0,16.55,2.25,H*.83,1).rotation.z=-Math.atan((D-20)/H)
   }
   if(d.family==='sup')box(f,mode<0?shade:light(0x28b8ce),0,B+90,15.39,D-3,2,1)
   return
  }else if(face==='slats'){
   const n=clamp(survey?.slats||rec?.slats||(/a3/.test(d.id)?13:16),8,27),step=(bw-7)/n
   box(f,0x221d1b,0,mid,5,bw,opening,5,1)
   for(let j=0;j<n;j++)wood(f,(j-(n-1)/2)*step,mid,11,step*.72,opening-4,10,w,(j*7+2)%4)
  }else if(face==='center'){
   const side=bw*.253
   for(let s of [-1,1]){
    const x=s*(bw-side)/2
    const cols=Math.max(4,Math.round(side/7))
    for(let i=0;i<=cols;i++)box(f,fi,x+side*(i/cols-.5),0,9,1.8,bh-10,4)
    for(let i=0;i<65;i++)box(f,fi,x,(bh-12)*(i/64-.5),9,side,1.8,4)
   }
   box(f,frame,0,0,9,bw-2*side,bh,10,2)
   box(f,w?0xd5dae1:0x2c3137,0,0,14,bw-2*side-4,bh-10,1.2,1)
   for(const j of [0,1])box(f,light(0x38d9cc),j*4-2,U-26,15.1,3,10,1).rotation.z=.5
  }else if(inf){
   for(let side of [-1,1])box(f,black,side*(Z-17),mid,5,22,opening+2,7)
   for(let i=0;i<4;i++){
    const col=lit<0?dark:light([0xf175dc,0xb457c0,0x7c4699,0x543967][i])
    const x=width/2-i*4-3,h=opening-i*7
    box(f,col,x,mid,9,2.25,h,1)
    for(let j of [-1,1])box(f,col,x/2-width/4,mid+j*h/2,9,x+width/2,2,1)
   }
   glass(f,0,mid,12,width,opening)
  }else{
   if(face==='compact')box(f,w?0xb9bdc4:0x13171c,0,mid,5,width-3,opening,3)
   if(face==='tinted'){
    glass(f,0,mid,13.9,width,opening,0,{glassTone:48})
    for(const j of [-1,1])box(f,shade,j*(width/2-3),mid,13,6,opening,2)
   }else if(!d.fixedLC&&face!=='torrent'){
    metalwork.skin(f,0,mid,12.75,width,opening,'holes',w?0xe2e0dc:0x34363a,face==='honey'?7:d.diameter>140?3.01:2.66)
    if(face==='ribs'){
     const n=Math.max(10,Math.floor(width/12))
     for(let i=0;i<n;i++)box(f,frame,(i-(n-1)/2)*width/n,mid,15.5,width/n*.56,opening,7,.9)
    }
    if(face==='chamfer'||face==='angled'){
     for(const t of [-1,1]){
      const x=t*(width/2),y=mid+t*opening/2
      mesh(f,plate([[x,y],[x-t*width*.34,y],[x-t*4,y-t*opening*.42]],3.4),frame,0,0,13.4)
      box(f,edge,t*width*.47,mid,15,5,opening,4,1)
     }
    }
   }else grille(f,width,timber?H-20:opening,0,timber?0:mid,11.7,w,timber?3.22:3.68,timber)
   if(face==='torrent'){
    for(let k=-6;k<=6;k++){
     const radius=width/2-5,at=mid+k*opening/14
     for(const s of [-1,1]){
      const part=box(f,fi,s*radius*.48,at,16,radius+6,5,8,1)
      part.rotation.z=s*.235
     }
    }
    box(f,frame,0,mid-11,17,6,opening-5,9,1)
   }else if(face==='angled'){
    for(let j=0;j<3;j++){
     let at=mid+opening*(j-1)/3
     for(let s of [-1,1])box(f,edge,s*width*.245,at,13,Math.hypot(width/2,opening/6),1.9,3,.5).rotation.z=s*(j===1?-1:1)*Math.atan2(opening/6,width/2)
    }
   }else if(face==='ribbed'){
    for(let k=-11;k<=11;k++)box(f,frame,k*width/24,mid,15,3.8,opening-10,6,.7)
   }
   if(d.id==='ch'||d.id==='chmini'){
    for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++)if((i+j)%2===0){
     const r=group(f,i*13.2,mid+j*29,12.6);r.rotation.z=.785
     for(let s of [-1,1])box(r,fi,0,0,0,1.45,14,.95).rotation.z=s*PI/4
    }
   }
  }
  if(timber){
   for(const s of [-1,1]){
    // Side rails wrap around the front corners and meet two notched crosspieces.
    wood(f,s*(Z-6),0,-3,12,H-14,36,w,1)
    wood(f,s*(Z-4),0,15,8,H-15,4,w,3)
    const path=[[-Z+3,0],[-Z+10,9],[Z-10,9],[Z-3,0],[Z-12,-4],[37,-4],[27,-13],[-27,-13],[-37,-4],[-Z+12,-4]]
    mesh(f,plate(path,7),w?0xe8c79b:0x965939,0,s*(U-9),9,0,0,s<0?PI:0)
    box(f,shade,0,s*(U-17),16,47,6,1.7,1)
    for(let j of [-1,1])box(f,shade,j*23,s*(U-17),16,4,6,1.66,1).rotation.z=s*j*.46
    wood(root,0,U-4,s*(Z-6),o.W-5,10,12,w,s===1?0:2)
   }
   box(f,fi,0,B+27,16.5,64,12,2,2)
   label(f,brandName,0,B+27,17.64,43,8,ink)
  }else{
   for(let s of [-1,1]){
    const side=(D-width)/2
    box(f,frame,s*(Z-side/2),0,9,side,H-3,11,1.9)
    box(f,fi,s*(width/2+1),mid,13,2.3,opening,2.6,.7)
   }
   box(f,frame,0,U-brow/2,9,D-10,brow,11.6,1.7)
   if(face!=='center'){
    box(f,frame,0,B+under/2,9,D-10,under,11.6,1.65)
    box(f,shade,0,B+under,14.2,D-19,1.1,1.15)
    if(short207){
     box(f,frame,0,B+under/2,14.72,D-24,under-5,1.1,1.2)
     if(d.id==='lcd'){
      box(f,0x151f2d,0,B+under/2,16,154,79,2,3)
      label(f,brandName,0,B+under/2,17.2,67,12,'#c9e6ff')
     }else label(f,brandName,0,B+21,15.5,52,10,ink)
    }else if(d.loc!=='foot'){
     if(d.id==='air216'||d.id==='air215'){
      mesh(f,plate([[-54,0],[-42,16],[42,16],[54,0]],3),edge,0,B+10,14)
      label(f,brandName,0,B+18,17.3,48,9,ink)
     }else label(f,brandName,0,B+under*.49,15,Math.min(68,Math.max(38,brandName.length*6.6)),9,ink)
    }
   }
  }
 }
 return {io,frontPanel,grille,rotor,lc3,metalwork}
}
