import {parts,catalog} from './parts'
import {hubId,viaHub} from './headers'
export {fanPort} from './headers'
export const hubProduct=parts[hubId]={id:hubId,type:'hub',name:'DeepCool SC790',price:1590,estimate:true,
 spec:'6 × PWM · 6 × ARGB 5 В · SATA Power',url:'https://global.deepcool.com/products/Accessories/accessories/SC790-2-in-1-PWMARGB-Hub/2022/6141.shtml'}

export const lightType=a=>/A[ -]?RGB|addressable|D-RGB/i.test(a?.name)?'argb':/\bRGB\b/i.test(a?.name)?'rgb':null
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
 const light=lightType(a)
 return {size,pin,light,max:rpm.at(-1)||(size>=140?1600:2000),pack:Number(desc.match(/комплекте\s*-\s*(\d+)/)?.[1])||1}
}
export const fanOptions=()=>catalog.fan.filter(a=>a.price>0&&fanSpec(a))
export const liveHub=h=>!!(h?.sata&&h?.port)
export const connected=(s,h)=>!!(s.product&&s.bolts===15&&s.port&&(!viaHub(s.port)||liveHub(h)))
export function pendingFans(b){
 const slots=b.fanLayout?.slots||{},hub=slots.$hub
 const pending=Object.values(slots).filter(s=>s?.installed&&s.product&&
  (!connected(s,hub)||fanSpec(parts[s.product])?.light&&!s.dark&&(!s.led||viaHub(s.led)&&!hub?.led)))
 if(hub&&(!liveHub(hub)||hub.rear&&!hub.rearWired))pending.push(hub)
 return pending
}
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
 if(b.fanLayout?.slots?.$hub)orders.set(hubProduct,{a:hubProduct,count:1,quantity:1,pack:1,locations:['hub']})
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
