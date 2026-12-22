import {natural,norm,describe,variants} from './series'
import {keys,titles} from './parts'
import {pictureUrl} from './profile'
import {reference,hasFile} from './mesh'
import {caseShape} from './casekit'
import {measured,detailsOf} from './catalogGeometry'
import {measurePart} from './hardware'
import {liquidDesign} from './liquid'
const bodies=new Set(['a4','air3','air215','air216','air207','lcd','timber','infinity'])
export function shapeStatus(a){
 if(hasFile(a))return 'Свой GLB'
 if(reference(a)||measurePart(a)?.exact)return 'Готовая 3D'
 if(a.type==='cooler'&&a.aio&&liquidDesign(a).specific)return 'Готовая 3D'
 if(a.type==='case'&&(bodies.has(caseShape(a))||detailsOf(a)))return 'Готовая 3D'
 return ''
}
export const shapeText=a=>shapeStatus(a)||(measured(a)||a.type==='gpu'&&measurePart(a)?.marked?'3D по фото':'Упрощённая')
export const presets={
 gpu:['NVIDIA','AMD','Intel'],cpu:['AMD','Intel'],board:['AM5','AM4','LGA 1851','LGA 1700'],cooler:['Воздушное','СЖО'],
 ram:['DDR5','DDR4','DDR3','DDR2'],ssd:['NVMe','SATA'],disk:['SSD','HDD'],case:['Mid-Tower','Mini-Tower','SFF','Full-Tower']
}
export const facets={gpu:'Все серии',cpu:'Все серии',board:'Все чипсеты',cooler:'Все размеры',ram:'Любой объём',ssd:'Любой объём',psu:'Любая мощность',disk:'Любой объём',paste:'Любой вес',fan:'Все размеры'}
export const fieldTitles={gpu:'Видеопамять',cpu:'Комплектация',board:'Память',ram:'Частота',ssd:'Объём',disk:'Объём'}
export function bySize(a,b){
 let size=s=>parseFloat(s.replace(',','.'))*(s.includes('ТБ')?1000:1)
 return size(a)-size(b)||natural(a,b)
}
export const rowOf=a=>({a,m:describe(a),ref:!!reference(a),ready:!!shapeStatus(a),photo:!!(measured(a)||a.type==='gpu'&&measurePart(a)?.marked)&&!shapeStatus(a)})
export const usable=a=>a.available!==false||!!a.updated
export function fastQuery(s){
 return s.trim().toLowerCase().replace(/(\d{3,4})\s+(ti|xtx?|super|x3d|gre|kf)\b/g,'$1$2').split(/\s+/).map(norm).filter(Boolean)
}
import {fromRub} from './money'
export function filterRows(rows,state){
 const {q,max,priced,fit,brand,facet,bucket}=state
 const terms=fastQuery(q)
 return rows.filter(({a,m,ready,photo})=>{
  if(state.quality==='ready'&&!ready||state.quality==='photo'&&!photo||state.quality==='simple'&&(ready||photo))return false
  if(state.rotors&&a.fans!==+state.rotors)return false
  if(fit&&!a.aio||max&&(!a.price||fromRub(a.price)>+max)||priced&&!a.price)return false
  if(brand&&brand!==m.brand||facet&&facet!==m.facet||bucket&&m.bucket!==bucket)return false
  return !terms.length||terms.every(t=>m.search.includes(t)||norm(titles[a.type]).includes(t))
 })
}
function matchRank(title,s){
 if(!s)return 0
 let t=norm(title)
 return s===t?0:t.endsWith(s)?1:t.startsWith(s)?2:t.includes(s)?3:4
}
function priceCmp(a,b,sort){
 return Number(!a)-Number(!b)||(a&&b?(a-b)*(sort==='desc'?-1:1):0)
}
export function sortProducts(rows,sort,selected,variant=false){
 return rows.slice().sort((l,r)=>{
  let a=l.a,b=r.a
  if(['ready','photo','simple'].includes(sort)){
   const rank=v=>sort==='photo'?(v.photo?2:v.ready?1:0):v.ready?2:v.photo?1:0
   if(rank(l)!==rank(r))return (sort==='simple'?-1:1)*(rank(r)-rank(l))
  }
  if(sort==='asc'||sort==='desc')return priceCmp(a.price,b.price,sort)||natural(a.name,b.name)
  if(sort==='name'||sort==='reverse')return (sort==='name'?1:-1)*(natural(l.m.title,r.m.title)||natural(a.name,b.name))
  return Number(selected.includes(b.id))-Number(selected.includes(a.id))||Number(usable(b))-Number(usable(a))||Number(!a.price)-Number(!b.price)||Number(r.ref)-Number(l.ref)||Number(!pictureUrl(a))-Number(!pictureUrl(b))||(variant?priceCmp(a.price,b.price,'asc')||natural(a.name,b.name):0)
 })
}
function section(x){
 let {m,a}=x
 switch(a.type){
 case 'gpu':return m.vendor+' · '+m.family
 case 'cpu':return m.bucket===m.family?m.bucket:m.bucket+' · '+m.family
 case 'ram':return m.bucket||'Другие серии'
 case 'board':return m.facet||'Другие платы'
 case 'cooler':return m.bucket+' · '+m.brand
 default:return m.brand
 }
}
function priority(x){
 let {m,a}=x
 let pref=presets[a.type]||[]
 let n=pref.indexOf(m.bucket)
 if(a.type==='gpu'){
  let key=m.family.match(/\d+/)?.[0]
  return (n<0?4:n)*10000+(m.family.includes('GeForce RTX')?0:m.family.includes('GTX')?1000:m.family==='GeForce GT'?2000:3000)+(key?9500-Number(key):9600)
 }
 if(a.type==='cpu')return ['Ryzen 9','Ryzen 7','Ryzen 5','Ryzen 3','Athlon','AMD','Core Ultra 9','Core Ultra 7','Core Ultra 5','Core i9','Core i7','Core i5','Core i3','Pentium','Celeron'].indexOf(m.family)
 if(a.type==='board')return m.facet?1000-(parseInt(m.facet.slice(1))||0):2000
 if(a.type==='ram')return n<0?10:n
 if(a.type==='cooler')return a.aio?1:0
 return 0
}
export function modelGroups(rows,state,selected){
 let groups=new Map(),sections=new Map(),query=norm(state.q)
 for(let item of rows){
  let {m,a}=item,g=groups.get(m.id)
  if(!g){
   g={id:m.id,type:a.type,name:m.title,m,items:[],series:section(item),min:0,live:0,has:false,score:priority(item),rank:matchRank(m.title,query),sample:item,ref:false,ready:0,photo:0}
   groups.set(g.id,g)
  }
  g.items.push(item)
  if(selected.includes(a.id)){g.has=true;g.sample=item}
  if(item.ref)g.ref=true
  if(item.ready)g.ready++
  if(item.photo)g.photo++
  if(a.price){
   if(!g.min||a.price<g.min)g.min=a.price
   if(usable(a)&&(!g.live||a.price<g.live))g.live=a.price
  }
  if(!g.has&&(!g.sample.a.price&&a.price||!usable(g.sample.a)&&usable(a)||item.ref&&!g.sample.ref||(!g.sample.ref&&a.price&&a.price<g.sample.a.price&&usable(a))))g.sample=item
  if(!sections.has(g.series))sections.set(g.series,{count:0,priced:0})
  let part=sections.get(g.series)
  if(pictureUrl(a))part.images=(part.images||0)+1
  part.count++
  if(a.price)part.priced++
 }
 const {sort}=state
 for(let g of groups.values()){
  g.price=g.live||g.min
  if(!g.has&&!g.sample.ref&&!pictureUrl(g.sample.a)){
   const withImages=g.items.filter(row=>pictureUrl(row.a))
   if(withImages.length)g.sample=sortProducts(withImages,'std',selected,true)[0]
  }
 }
 for(const g of groups.values())if(g.items.length>1&&(g.ready||g.photo)&&['ready','photo','simple'].includes(sort)){
  g.sample=sortProducts(g.items,sort,selected,true)[0]
 }
 return [...groups.values()].sort((l,r)=>{
  if(sort==='asc'||sort==='desc')return priceCmp(l.price,r.price,sort)||natural(l.name,r.name)
  if(sort==='name'||sort==='reverse')return (sort==='name'?1:-1)*natural(l.name,r.name)
  let byName=natural(l.name,r.name)
  if(['ready','photo','simple'].includes(sort)){
   if(query&&l.rank!==r.rank)return l.rank-r.rank
   const side=g=>sort==='photo'?(g.photo?0:g.ready?1:2):sort==='ready'?(g.ready?0:g.photo?1:2):(g.ready+g.photo<g.items.length?0:g.photo?1:2)
   if(side(l)!==side(r))return side(l)-side(r)
   if(!query&&l.has!==r.has)return Number(r.has)-Number(l.has)
  }
  if(query)return l.rank-r.rank||Number(r.ref)-Number(l.ref)||Number(!l.price)-Number(!r.price)||Number(r.has)-Number(l.has)||Number(!pictureUrl(l.sample.a))-Number(!pictureUrl(r.sample.a))||r.items.length-l.items.length||byName
  const k=l.type
  if(l.type!==r.type)return keys.indexOf(k)-keys.indexOf(r.type)
  if(l.series!==r.series){
   let a=sections.get(l.series),b=sections.get(r.series)
   return l.score-r.score||Number(!a.images)-Number(!b.images)||(b.images||0)-(a.images||0)||b.priced-a.priced||b.count-a.count||natural(l.series,r.series)
  }
  if(k==='gpu'||k==='cpu')return Number(!l.price)-Number(!r.price)||(k==='gpu'?byName:-byName)
  return Number(!l.price)-Number(!r.price)||Number(!pictureUrl(l.sample.a))-Number(!pictureUrl(r.sample.a))||r.items.length-l.items.length||byName
 })
}
export function brief(g){
 let {type,m,items}=g
 let set=field=>[...new Set(items.map(r=>r.m[field]).filter(Boolean))].sort(bySize)
 let list=set('value'),active=items.length>1?variants(items.length):''
 let values=list.length>3?list[0]+' – '+list.at(-1):list.join(' / ')
 if(type==='gpu')return [variants(items.length),values].filter(Boolean).join(' · ')
 if(type==='cpu')return [set('detail')[0],list.join(' / ')||active].filter(Boolean).join(' · ')
 if(type==='ssd'||type==='disk')return [active,values,m.bucket].filter(Boolean).join(' · ')
 if(type==='ram')return [active,set('facet').slice(0,3).join(' / ')].filter(Boolean).join(' · ')
 let specs=m.detail||g.sample.a.spec
 if(specs==='Из карты товаров DNS')specs=''
 return [active,specs||g.sample.a.sku||(!active?titles[type]:'')].filter(Boolean).join(' · ')
}
