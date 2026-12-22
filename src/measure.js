// Quantise silhouette and the repeated features of a rectified panel.
// Never wrap a product photo around the case. Store only measurements.
import {segment,corners,analyze,surface,project,quant} from './scan'
const mean=a=>a.reduce((s,v)=>s+v,0)/(a.length||1)
const round=x=>Math.round(x*1000)/1000
const axis=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
function rect(q,x,y,w,h){
 return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>project(q,u,v))
}
function sample(s,q,w,h){
 const {bytes:b}=surface(s,q,w,h)
 return axis(h,y=>axis(w,x=>{let i=4*(y*w+x);return .29*b[i]+.59*b[i+1]+.12*b[i+2]}))
}
function sockets(s,q,loc){
 const w=140,h=25,l=sample(s,q,w,h)
 const data=axis(w,x=>{
  let a=l.map(r=>r[x])
  return quant(a,.86)-quant(a,.12)
 })
 const base=quant(data.slice(),.5),threshold=Math.max(base*2.1,base+19)
 let runs=[]
 for(let x=4;x<w-4;x++){
  if(data[x]<threshold)continue
  const start=x
  while(x<w-4&&data[x]>=threshold)x++
  if(x-start>1)runs.push([start,x])
 }
 if(runs.length<3||runs.length>9||runs.some(([a,b])=>b-a>19))return
 const centers=runs.map(([a,b])=>Math.round((a+b)*50/w))
 if(centers.at(-1)-centers[0]<28)return
 const score=mean(runs.map(([a,b])=>mean(data.slice(a,b))))-base
 return {loc,centers,score:Math.round(score)}
}
export function dimensions(a,img){
 const s=segment(img),r=analyze(a,s),c=corners(s)
 let out={aspect:round(s.ratio),fill:round(s.fill),kind:r.kind}
 if(a.aio||!c)return out
 if(c.ratio3d)out.proportions=c.ratio3d.map(round)
 if(r.panels)out.panels=r.panels
 if(r.slats)out.slats=r.slats
 if(r.bands)out.bands=r.bands.map(p=>p.map(round))
 if(r.bar)out.bar=round(r.bar)
 const q=c.quad
 const rows=sample(s,q,90,132).slice(10,-11)
 // Width of the two upright rails, avoiding the top lip and the feet.
 const cols=axis(90,x=>mean(rows.map(r=>r[x])))
 const edge=(v)=>{
  let diff=axis(18,j=>Math.abs(mean(v.slice(j,j+3))-mean(v.slice(j+3,j+6))))
  return Math.max(...diff)>9?diff.indexOf(Math.max(...diff))+3:0
 }
 const l=edge(cols),h=edge(cols.slice().reverse())
 if(l>2&&h>2&&Math.abs(l-h)<6)out.rail=round((l+h)/180)
 const controls=[sockets(s,rect(q,0,.002,1,.09),'brow'),sockets(s,rect(q,0,.904,1,.09),'foot')]
 if(c.roof){
  const band=rect(c.roof,.84,.015,.152,.97)
  controls.push(sockets(s,[band[3],band[0],band[1],band[2]],'top'))
 }
 const ranked=controls.filter(Boolean).sort((a,b)=>b.score-a.score)
 if(ranked[0]?.score>31&&ranked[0].score>1.35*(ranked[1]?.score||0))out.io=ranked[0]
 return out
}
