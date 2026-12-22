import * as T from 'three'
import {liquidDesign} from './liquid'
import {air} from './hardware'

const names={board:'плата',gpu:'видеокарта',disk:'диск SATA',psu:'блок питания',ram:'оперативная память',ramA:'память A',ramB:'память B',cpu:'процессор',cooler:'кулер',ssd:'SSD',case:'корпус',fan:'вентилятор',radiator:'радиатор',panel:'кнопка питания',typec:'USB-C',usb:'USB',usb2:'USB 2.0',audio:'аудио',pump:'питание помпы',sysfan:'вентилятор корпуса',cpufan:'CPU FAN',atx:'ATX',eps:'CPU 4+4',sata:'SATA',satapwr:'питание SATA',feedCPU:'CPU 4+4',feedATX:'ATX',feedGPU:'питание видеокарты'}
const name=k=>names[k]||(/hose/.test(k)?'шланг СЖО':/^gpupwr/.test(k)?'питание видеокарты '+k.slice(6):k)
export function diagnostic(m){
 const a=name(m.a),b=name(m.b)
 if(m.type==='seat'&&m.a==='fan'&&m.b==='cooler')return 'Вентилятор кулера отходит от радиатора. Проверь скобы и опоры.'
 if(m.type==='collision')return 'Соприкасаются жгуты «'+a+'» и «'+b+'». Проверь прокладку за поддоном.'
 if(m.type==='through'&&m.b==='gpu'&&['panel','usb','usb2','audio','typec'].includes(m.a))
  return 'Видеокарта закрывает разъём «'+a+'» внизу платы. Выбери более тонкую карту или плату со свободными разъёмами.'
 if(m.type==='through')return 'На пути «'+a+'» находится '+b+'. Проверь маршрут кабеля и свободное место.'
 if(m.type==='panel')return 'За габариты корпуса выходит «'+a+'». Проверь зазор до стенки.'
 if(m.type==='overlap')return 'Пересекаются детали «'+a+'» и «'+b+'». Проверь размеры и место установки.'
 return 'Нет контакта с креплением у детали «'+a+'». Проверь положение и совместимость.'
}
const box=(center,size)=>new T.Box3().setFromCenterAndSize(new T.Vector3(...center),new T.Vector3(...size))
const v=p=>new T.Vector3(...p)
const round=x=>Math.round(x*10)/10

// Measure mounted geometry only. Handles, lead ends and screw tips are allowed to
// meet their seats. An unplugged or partially assembled part is not a collision.
export function inspect(o,p,g){
 const faults=new Map(),b={}
 const flag=(type,a,d,mm,pt)=>{
  const id=[type,a,d].join('/')
  if(!faults.has(id)||faults.get(id).mm<mm)
   faults.set(id,{type,a,b:d,mm:round(mm),at:pt?.toArray().map(round)})
 }
 if(!o.installed&&!g.board)return []
 // Compare final mesh origins to the designed seats, before starting the
 // placement animation. The radiators and blocks use independent transforms.
 for(const k of ['cpu','board','cooler','ram','ramA','ramB','ssd','psu','gpu','radiator','disk','fan']){
  if(!g[k]||!o[k])continue
  const delta=g[k].position.distanceTo(v(o[k]))
  if(delta>.7)flag('seat',k,k==='cooler'?'cpu':'case',delta,g[k].position)
 }
 const [pd,pw,ph]=o.psuSize
 if(g.psu)b.psu=box(g.psu.position.toArray(),o.compact?[pw,pd,ph]:[pd,ph,pw])
 if(g.board)b.board=box(g.board.position.toArray(),[o.bw,o.bh,1.8])
 if(g.gpu){
  const [x,y,z]=g.gpu.position.toArray(),m=16-o.gDepth/2
  b.gpu=box(o.compact?[x,y,z+m]:[x,y+m,z],o.compact?[o.len,o.gHeight,o.gDepth]:[o.len,o.gDepth,o.gHeight])
 }
 for(const k of ['ram','ramA','ramB','disk','cooler','cpu','ssd','radiator','fan']){
  if(g[k])b[k]=new T.Box3().setFromObject(g[k],true)
 }
 const gapFan=g.cooler?.userData.fanGap
 if(gapFan>.25)flag('seat','fan','cooler',gapFan)
 const water=p.cooler?.aio,kit=water?liquidDesign(p.cooler):null
 if(g.cooler&&(g.cpu||g.bench)){
  const base=g.cooler.position.z
  const gap=base-(b.cpu?.max.z??o.back+12)
  if(Math.abs(gap)>1.1)flag('seat','cooler','cpu',Math.abs(gap))
  if(o.serviceMount&&!water){
   // Only the cold plate is exposed during tightening. The bridge wraps
   // around the socket and its studs deliberately reach down to the board.
   const {x,y}=g.cooler.position
   b.cooler=box([x,y,base+2.25],[43,43,4.5])
  }else if(!water){
   const h=air(p.cooler).dims[2]
   // The open throat of a tower leaves clearance above the socket.
   const high=b.cooler.max.z,low=Math.max(base,high-h+Math.min(25,.22*h))
   b.cooler.min.z=low
  }else{
   b.cooler=box([o.cx,o.cy,base+kit.size[2]/2],kit.size)
   if(kit.dual)b.secondary=box([o.cx-101,o.cy,base+kit.size[2]/2],kit.size)
  }
 }
 if(g.radiator&&water){
  const gap=p.cooler.front?o.R-b.radiator.max.x:o.U-b.radiator.max.y
  if(gap>2.6)flag('seat','radiator','case',gap)
 }
 if(g.gpu&&Math.abs(b.gpu.min.x-o.L-2)>1)flag('seat','gpu','case',Math.abs(b.gpu.min.x-o.L-2))
 if(g.psu&&!o.compact&&Math.abs(b.psu.min.x-o.L-2)>1)flag('seat','psu','case',Math.abs(b.psu.min.x-o.L-2))
 const list=Object.keys(b)
 for(const [i,k] of list.entries()){
  const {min:l,max:u}=b[k]
  const extra=Math.max(o.L-l.x,u.x-o.R,o.B-l.y,u.y-o.U,-o.Z-l.z,u.z-o.Z)
  if(o.installed&&extra>(k==='radiator'?3:1.1))flag('panel',k,'case',extra)
  for(const d of list.slice(i+1)){
   if(k==='board'&&/^(cpu|ram|ssd)/.test(d))continue
   const inter=b[k].clone().intersect(b[d])
   if(inter.isEmpty())continue
   const depth=Math.min(...inter.getSize(new T.Vector3()).toArray())
   if(depth>1.2)flag('overlap',k,d,depth,inter.getCenter(new T.Vector3()))
  }
 }
 const obstacles=Object.entries(b).filter(([k])=>k!=='cpu'&&k!=='ssd')
 for(const [k,volume] of obstacles)volume.expandByScalar(k==='board'?0:-1.25)
 const grid=o.wiring
 if(!grid)return [...faults.values()]
 for(const [key,points] of grid){
  // Each pair of cells is visited once, including neighbours across a cell edge.
  for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)for(let e=-1;e<=1;e++){
   const other=key+a*65536+c*256+e
   if(other<key)continue
   const refs=grid.get(other)
   if(!refs)continue
   for(let i=0;i<points.length;i++){
    const u=points[i]
    for(let j=other===key?i+1:0;j<refs.length;j++){
     const t=refs[j]
     if(t.id===u.id)continue
     const rr=u.r+t.r,dist=t.p.distanceToSquared(u.p)
     if(dist<(rr-.2)**2)flag('collision',...([u.id,t.id].sort()),rr-Math.sqrt(dist),u.p)
    }
   }
  }
  for(const {id,p:q,r} of points){
   const excess=Math.max(Math.abs(q.x)-o.R,Math.abs(q.y)-o.U,Math.abs(q.z)-o.Z)
   if(excess>1)flag('panel',id,'case',excess,q)
   for(const [k,vol] of obstacles){
    if(!vol.containsPoint(q))continue
    if(k==='radiator'&&kit){
     const [x,y,z]=o.radiator
     if(id==='cpufan'&&q.distanceTo(v(p.cooler.front?[x-17,y+p.cooler.mm/2-9,z-kit.fan/2+1]:[x-13,y-17,z-kit.fan/2+1]))<9)continue
     if(id.startsWith('hose')&&Math.abs((p.cooler.front?q.x-x:q.y-y)+16)<9&&Math.abs(Math.abs(q.z-z)-14)<8)continue
    }
    if(k==='cooler'&&['pump','cpufan'].includes(id)||id==='sysfan'&&k==='fan')continue
    const margin=Math.min(...q.clone().sub(vol.min).toArray(),...vol.max.clone().sub(q).toArray())
    flag('through',id,k,margin+r,q)
   }
  }
 }
 return [...faults.values()]
}
