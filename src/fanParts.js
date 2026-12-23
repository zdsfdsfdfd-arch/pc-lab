import {parts,catalog} from './parts'

// Keep the product ID, never a snapshot of its price, in the saved build.
export function fanSpec(a){
 if(a?.type!=='fan')return null
 const desc=a.spec||''
 const dims=desc.match(/(\d+(?:[.,]\d+)?)\s*[хx×]\s*(\d+(?:[.,]\d+)?)\s*мм/i)
 const size=a.custom?Number(a.size):dims&&Math.min(...dims.slice(1).map(d=>Number(d.replace(',','.'))))
 const pin=Number(desc.match(/\b([34])\s*pin/i)?.[1])||(a.custom?4:0)
 // Some fans include an optional Molex adapter alongside a board plug.
 if(!size||!pin||/sata/i.test(desc))return null
 const rpm=[...desc.matchAll(/(\d+)\s*об\/мин/g)].map(m=>Number(m[1]))
 return {size,pin,max:rpm.at(-1)||(size>=140?1600:2000),pack:Number(desc.match(/комплекте\s*-\s*(\d+)/)?.[1])||1}
}
export const fanOptions=()=>catalog.fan.filter(a=>a.price>0&&fanSpec(a))
export const connected=s=>!!(s.product&&s.bolts===15&&s.port)
export const pendingFans=b=>Object.values(b.fanLayout?.slots||{}).filter(s=>s?.installed&&s.product&&!connected(s))
export function fanBill(b){
 const orders=new Map()
 for(const [key,s] of Object.entries(b.fanLayout?.slots||{})){
  const a=parts[s?.product],spec=fanSpec(a)
  if(!s?.installed||!spec)continue
  if(!orders.has(a))orders.set(a,{a,pack:spec.pack,count:0,locations:[]})
  const row=orders.get(a)
  row.locations.push(key)
  row.quantity=Math.ceil(++row.count/row.pack)
 }
 return [...orders.values()]
}
export function billIds(b){
 const ids=b.ids.slice()
 if(b.fanLayout?.slots?.rear1?.installed===false||b.fanLayout?.slots?.rear1?.product)ids[10]=null
 return ids.concat(fanBill(b).flatMap(({a,quantity})=>Array(quantity).fill(a.id)))
}
export const fanPitch=mm=>({80:71.5,92:82.5,120:105,140:124.5,200:154})[mm]||mm*.87
export function fasteners(s,o){
 const {face,axis,side}=s
 const b=(axis+1)%3,c=(axis+2)%3
 const surface={front:o.R+1,rear:o.L-2,top:o.U+2,bottom:o.B-2,side:-o.Z-2}
 const center=s.pos.slice()
 center[axis]=surface[face]
 const points=[[1,1],[-1,-1],[1,-1],[-1,1]].map(([i,j])=>{
  const q=center.slice()
  q[b]+=i*fanPitch(s.size)/2;q[c]+=j*fanPitch(s.size)/2
  return q
 })
 return {face:face==='top'?'roof':face,points,center,a:axis===0?side*1.55:axis===2?Math.PI:0,t:axis===1?side*1.51:.02}
}
// SYS_FAN1 is used by the supplied rear fan. Two training headers sit on
// the top edge. Additional fans use a powered training hub on the tray.
export function fanPort(o,n){
 const {left,top,back,bw,tiny}=o
 if(n===1)return {name:'SYS_FAN1',point:o.sysfan}
 if(n<=3)return {name:'SYS_FAN'+n,point:[left+(tiny?59:73)+(n-2)*23,top-6,back+10]}
 return {name:'HUB '+(n-3)+' · SYS_FAN4',point:[left+bw-20-((n-4)%5)*21,top-o.bh+39+Math.floor((n-4)/5)*16,back+22]}
}
