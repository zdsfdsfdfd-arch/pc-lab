import * as T from 'three'
import {extraCaseFan,fanHarness,dispose} from './model'
import {fanSpec,connected,liveHub,lightType} from './fanParts'
import {fanPort,viaHub,hubTarget} from './headers'
import {parts} from './parts'

const wall={
 front:['Спереди',0,1,false],rear:['Сзади',0,-1,true],top:['Сверху',1,1,true],
 bottom:['Снизу',1,-1,false],side:['Сбоку',2,-1,false]
}
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
function faceOf(o,key,pos,axis){
 if(key==='radiator')return o.h.front?'front':'top'
 if(key==='fan')return 'rear'
 if(axis===1)return pos[1]>0?'top':'bottom'
 if(axis===2)return 'side'
 return pos[0]>0?'front':'rear'
}

// Empty slots are inferred conservatively from the mounting rails. Leave room
// at the ends for the front panel, radiator tanks, rear fan and case controls.
export function vacantSites(o,p,stock){
 const {L,R,U,Z,H,W,plan,compact}=o
 const out=[],has=face=>stock.some(s=>s.face===face)
 const roof=plan.build,limits=p.case.mounts
 const add=(face,pos,size=120,sizes=[size])=>out.push({face,pos,size,sizes})
 if(!compact&&!has('rear')&&!o.extraFan&&H>=310&&Z>=81)add('rear',[L+26,U-83,15])
 const frontRad=o.h?.aio&&o.h.front
 const topRad=o.h?.aio&&!o.h.front
 if(!has('top')&&!topRad&&!roof.roofGlass&&roof.family!=='vision'&&!o.terra&&
    !(roof.style==='bay'&&roof.family==='officeBox'||roof.family==='quietBox'&&roof.side==='metal')){
  const left=L+(compact?16:42),right=R-(frontRad?85:plan.loc==='top'?62:36)
  const span=right-left
  const limit=limits?Math.max(0,...limits.top):Math.min(span,360)
  const count=Math.min(3,Math.floor(limit/120),Math.floor(span/120))
  const size=limit%140===0&&span>=count*141&&Z>=91&&count*140<=limit?140:120
  const wide=Z>=91&&span>=count*141&&(!limits||limits.top.some(n=>n%140===0))
  const pitch=wide?141:size+1
  for(let i=0;i<count;i++){
   const x=(left+right)/2+(i-(count-1)/2)*pitch
   const y=U-(compact?20:10+18*size/120)
   if(stock.some(s=>s.face==='rear'&&s.pos[1]+s.size/2>y-10&&x-size/2<s.pos[0]+15))continue
   if(p.cooler&&!p.cooler.aio&&Math.abs(o.cx-x)<size/2+65&&o.cy+66>y-11)continue
   add('top',[x,y,compact?0:Math.min(14,Z-pitch/2-9)],size,wide?[120,140]:[size])
  }
 }
 if(!has('front')&&!compact&&!plan.style.xr&&!frontRad&&!['glass','solid','screen','bay'].includes(plan.face)){
  const span=H-76
  const count=Math.min(3,Math.floor((limits?Math.max(0,...limits.front):span)/120),Math.floor(span/121))
  for(let i=0;i<count;i++){
   const y=((count-1)/2-i)*121
   if(o.hasGPU&&o.gpu[0]+o.len/2>R-34&&Math.abs(y-o.gpu[1])<60+o.gDepth)continue
   add('front',[R-16,y,0])
  }
 }
 if(!compact&&roof.dual&&!has('bottom')&&o.gpu[1]+16-o.gDepth>o.B+45){
  const count=Math.min(3,Math.floor((W-(has('side')?162:38))/121))
  for(let i=0;i<count;i++)add('bottom',[L+80+i*121,o.B+33,10])
 }
 return out
}

export function caseRack(groups,o,p,config={}){
 const root=groups.case
 if(!root)return null
 for(const child of [...root.children])if(child.userData.extraVent||child.userData.fanWires){
  child.removeFromParent();dispose(child)
 }
 const units=[]
 for(const key of ['case','fan','radiator']){
  const g=groups[key]
  if(!g)continue
  for(const unit of g.children.filter(c=>c.userData.ventDiameter)){
   const base=unit.userData.mountPose??={pos:unit.position.clone(),rotation:unit.quaternion.clone()}
   unit.position.copy(base.pos);unit.quaternion.copy(base.rotation);unit.visible=true
   const dir=new T.Vector3(0,0,1).applyQuaternion(base.rotation).toArray().map(Math.abs)
   const pos=base.pos.clone().add(g.position).toArray()
   const face=faceOf(o,key,pos,dir.indexOf(Math.max(...dir)))
   const size=Math.round(unit.userData.ventDiameter)
   const nominal=[80,92,120,140,160,200].find(mm=>Math.abs(mm-size)<=4)
   units.push({key,unit,pos,face,size:nominal||size,base})
  }
 }
 const sites=[...units,...vacantSites(o,p,units)]
 sites.sort((a,b)=>Object.keys(wall).indexOf(a.face)-Object.keys(wall).indexOf(b.face)||
  (wall[a.face][1]===1?a.pos[0]-b.pos[0]:b.pos[1]-a.pos[1]))
 const counts={}
 for(const [i,s] of sites.entries()){
  const [name,axis,side,exhaust]=wall[s.face]
  const order=counts[s.face]=(counts[s.face]||0)+1
  const radiator=s.key==='radiator'
  const id=(radiator?'rad-':'')+s.face+order
  const max=radiator?2200:s.size>=155?1600:2000
  const stock=!!s.unit
  Object.assign(s,{id,axis,side,stock,radiator,index:i+1,max,original:s.unit,originalPose:s.base,
   nominal:s.size,limit:max,sizes:s.sizes||[s.size],mountName:name+' '+order,
   label:name+' '+order+(radiator?' · СЖО':'')+' · '+s.size+' мм',
   defaults:{installed:stock,exhaust,rpm:radiator?1400:1100}})
 }
 let harness,wireKey,hub=null
 const headers=o.headers
 const accessories=[]
 for(const [id,name,item] of [['$case','Корпус',p.case],['$cooler','Охлаждение CPU',p.cooler]]){
  const light=lightType(item)
  if(light)accessories.push({id,light,name,led:null})
 }
 const rear=sites.find(s=>s.id==='rear1')
 const stockRear=()=>rear?.installed&&!rear.product&&!rear.radiator
 const used=(kind,except)=>new Set([
  ...(kind==='fan'&&stockRear()&&!hub?.rear?[1]:[]),
  ...(hub&&hub!==except?[kind==='fan'?hub.port:kind==='argb'?hub.led:null]:[]),
  ...(kind==='fan'&&hub?.rear?[101]:[]),
  ...accessories.filter(a=>a!==except&&a.light===kind).map(a=>a.led),
  ...sites.filter(s=>s!==except&&(kind==='fan'||s.light===kind)).map(s=>kind==='fan'?s.port:s.led)
 ].filter(Boolean))
 function options(s,kind='fan'){
  if(!p.board)return []
  const occupied=used(kind,s)
  const board=kind==='fan'?headers.fans:headers[kind]
  const ids=board.map((_,i)=>i+1)
  if(s!==hub&&hub&&liveHub(hub)&&(kind==='fan'||kind==='argb'&&hub.led))
   ids.push(101,102,103,104,105,106)
  return ids.filter(n=>!occupied.has(n))
 }
 function refreshWires(){
  const key=JSON.stringify([hub,accessories,sites.map(s=>[s.product,s.port,s.bolts,s.led,!!s.installed])])
  if(wireKey===key)return
  wireKey=key
  if(harness)dispose(harness)
  harness=null
  if(stockRear())rear.powered=!hub?.rear||!!hub.rearWired&&liveHub(hub)
  if(groups.sysfan)groups.sysfan.visible=!!stockRear()&&!hub?.rear
  if(!hub&&!accessories.some(a=>a.led)&&!sites.some(s=>s.product))return
  harness=fanHarness(o,sites.filter(s=>s.product),hub,accessories)
  harness.userData.fanWires=true
  root.add(harness)
 }
 function apply(s,setting={},init=false){
  const {defaults:d}=s
  const a=parts[setting.product],spec=fanSpec(a)
  const product=!s.radiator&&setting.installed&&spec&&s.sizes.includes(spec.size)?a.id:null
  if(product!==s.product){
   if(s.unit&&s.unit!==s.original)dispose(s.unit)
   s.unit=s.original;s.base=s.originalPose
   if(product&&s.original)s.original.visible=false
   if(product)s.unit=null
  }
  s.product=product
  s.pin=product?spec.pin:null
  s.size=product?spec.size:s.nominal
  s.max=product?spec.max:s.limit
  s.bolts=product?(setting.bolts||0)&15:0
  s.installed=s.radiator||!!product||(s.stock&&!!(setting.installed??d.installed))
  s.light=product?spec.light:null
  s.port=product&&s.bolts===15&&options(s).includes(setting.port)?setting.port:null
  s.led=s.light&&s.port&&options(s,s.light).includes(setting.led)?setting.led:null
  s.dark=!!s.light&&!s.led&&!!setting.dark
  s.powered=s.installed&&(!product||connected(s,hub))
  const lit=!!(s.powered&&s.led)
  if(product&&s.unit&&s.lit!==lit){dispose(s.unit);s.unit=null}
  s.lit=lit
  s.exhaust=!!(setting.exhaust??d.exhaust)
  s.rpm=clamp(Number.isFinite(setting.rpm)?Math.round(setting.rpm):d.rpm,0,s.max)
  if(viaHub(s.port)&&s.pin===3)s.rpm=s.max
  if(!s.unit&&s.installed){
   const unit=s.unit=extraCaseFan(s.size,a?.white??o.plan.white,a,lit)
   unit.userData.extraVent=true
   unit.position.set(...s.pos)
   if(s.originalPose)unit.quaternion.copy(s.originalPose.rotation)
   else if(s.axis===0)unit.rotation.y=Math.PI/2
   else unit.rotation.x=s.face==='bottom'?-Math.PI/2:Math.PI/2
   root.add(unit)
   s.base={pos:unit.position.clone(),rotation:unit.quaternion.clone()}
  }
  if(s.unit){
   s.unit.visible=s.installed
   s.unit.position.copy(s.base.pos);s.unit.quaternion.copy(s.base.rotation)
   if(s.exhaust!==d.exhaust){
    s.unit.translateZ(-7*s.unit.scale.z)
    s.unit.rotateY(Math.PI)
   }
   s.spin=Math.sign(new T.Vector3(0,0,1).applyQuaternion(s.unit.quaternion).getComponent(s.axis))
  }
  if(!init){
   if(s===rear&&stockRear()&&!hub?.rear){
    if(hub?.port===1)hub.rear=true
    for(const other of sites)if(other.port===1)apply(other,{...other,port:null},true)
   }
   if(s===rear&&!stockRear()&&hub)hub.rear=hub.rearWired=false
   if(viaHub(s.port)&&s.pin===4){
    const duty=s.rpm/s.max
    for(const other of sites)if(other!==s&&viaHub(other.port)&&other.pin===4)other.rpm=Math.round(other.max*duty)
   }
   refreshWires()
  }
 }
 function setHub(next,init=false){
  hub=next?{sata:!!p.psu&&!!next.sata,port:null,led:null,rear:!!next.rear&&!!stockRear(),rearWired:!!next.rearWired&&!!next.rear&&!!stockRear()}:null
  if(hub){
   if(options(hub).includes(next.port))hub.port=next.port
   if(options(hub,'argb').includes(next.led))hub.led=next.led
  }
  if(!init){
   for(const a of accessories)if(!options(a,a.light).includes(a.led))a.led=null
   for(const s of sites)if(s.product)apply(s,{...s},true)
   refreshWires()
  }
 }
 function setLight(a,n){
  a.led=options(a,a.light).includes(n)?n:null
  refreshWires()
 }
 function reset(){
  for(const a of accessories)a.led=null
  hub=null
  for(const s of sites)apply(s,{},true)
  refreshWires()
 }
 function settings(){
  const slots=Object.fromEntries(sites.filter(s=>s.product||['installed','exhaust','rpm'].some(k=>s[k]!==s.defaults[k]))
   .map(({id,installed,exhaust,rpm,product,port,bolts,led,dark,light})=>[id,{installed,exhaust,rpm,...(product?{product,port,bolts,...(light?{led,dark}:{})}:{})}]))
  for(const a of accessories)if(a.led)slots[a.id]={led:a.led}
  if(hub)slots.$hub={...hub}
  return slots
 }
 // Restore reservations before validating wires. A saved port is never
 // silently moved to a different physical header.
 if(rear)apply(rear,config?.rear1,true)
 if(config?.$hub)setHub(config.$hub,true)
 for(const a of accessories){
  const n=config?.[a.id]?.led
  if(options(a,a.light).includes(n))a.led=n
 }
 for(const s of sites)if(s!==rear)apply(s,config?.[s.id],true)
 refreshWires()
 return {sites,apply,settings,reset,accessories,setLight,headers,options,used,hasBoard:!!p.board,hasPSU:!!p.psu,
  get hub(){return hub},setHub,stockRear,port:(n,kind)=>fanPort(o,n,kind),
  sata:()=>hubTarget(o,'sata'),nextPort:(s,kind)=>options(s,kind)[0]}
}
