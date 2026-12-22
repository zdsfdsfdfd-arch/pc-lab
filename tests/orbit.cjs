const {chromium}=require('playwright-core'),esbuild=require('esbuild'),fs=require('fs'),path=require('path')
const entry=`
import * as T from 'three'
import {catalog,keys,byKey} from './parts'
import {rowOf} from './grouping'
import {lights,make,coords,dispose} from './model'
import rigs from './rigs.json'
const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,4000)
scene.background=new T.Color(0x475361)
lights(scene)
const box=g=>new T.Box3().setFromObject(g,true)
const round=v=>v.map(x=>Math.round(x*10)/10)
const bounds=g=>{const b=box(g);return [round(b.min.toArray()),round(b.max.toArray())]}
const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')
let models={},o,w
function reset(){for(let g of Object.values(models))dispose(g);models={}}
function size(s,n,m){sheet.width=n*s;sheet.height=m*s;ren.setSize(s,s);w=s}
function draw(i,j,a,t,h,pt=[0,0,0],label=''){
 const x=Math.cos(t)*Math.sin(a),y=Math.sin(t),z=Math.cos(t)*Math.cos(a)
 cam.position.set(x*2000,y*2000,z*2000).add(new T.Vector3(...pt));cam.lookAt(...pt)
 cam.left=cam.bottom=-h/2;cam.top=cam.right=h/2;cam.updateProjectionMatrix()
 ren.render(scene,cam);ctx.drawImage(ren.domElement,i*w,j*w)
 if(label){ctx.fillStyle='#eee';ctx.font='11px Arial';ctx.fillText(label,i*w+4,j*w+13)}
}
const add=(k,g)=>{scene.add(g);models[k]=g}
function rig(i,closed){
 reset()
 const r=rigs[i],p=byKey(r.ids)
 if(p.cooler?.aio)p.cooler={...p.cooler,front:!!r.front}
 o=coords(p.case,p.board,p.gpu,p.cooler,p.disk,p.fan,null,p)
 let items=keys.filter(k=>p[k]&&k!=='paste')
 if(p.cooler.aio)items.push('radiator','hoses','pump')
 items.push('cpufan','atx','eps')
 if(p.disk)items.push('sata','satapwr')
 items.push('panel',...['audio','usb','usb2','typec'].filter(k=>o.plan.switches.includes(k)))
 if(p.fan||o.plan.rear)items.push('sysfan')
 items.push(...o.ports.map(t=>t.id))
 for(const k of items)add(k,make(k,p[k],o,0,k==='case'&&!closed))
}
window.inspectRig=i=>{
 size(426,3,4);rig(i,false)
 const h=Math.max(o.W,o.H)*1.11,pi=Math.PI
 const data=Object.fromEntries(Object.entries(models).map(([k,g])=>[k,bounds(g)]))
 const hits={},boundsErrors={},visited=new Map(),inParts={}
 // Use the metal housing, excluding protruding sockets and plugs.
 const solids=['ram','gpu','radiator','disk'].filter(k=>models[k]).map(k=>[k,box(models[k]).expandByScalar(-1.5)])
 const [d,w,hp]=o.psuSize
 solids.push(['psu',new T.Box3().setFromCenterAndSize(new T.Vector3(...o.psu),new T.Vector3(...(o.compact?[w,d,hp]:[d,hp,w]))).expandByScalar(-.1)])
 const terminal=(id,p)=>{
  const [x,y,z]=o.radiator
  if(id==='cpufan')return p.distanceTo(new T.Vector3(...(o.h.front?[x-17,y+o.h.mm/2-9,z-59]:[x-13,y-17,z-59])))<9
  if(!id.startsWith('hose'))return false
  return Math.abs((o.h.front?p.x-x:p.y-y)+16)<9&&Math.abs(Math.abs(p.z-z)-14)<8
 }
 for(const cells of o.wiring?.values()||[]){
  for(let i=0;i<cells.length;i++){
   const {id,p,r}=cells[i]
   for(const [part,b] of solids)if(b.containsPoint(p)&&!(part==='radiator'&&terminal(id,p))){
    const key=part+':'+id
    if(!inParts[key])inParts[key]=[]
    inParts[key].push(p.toArray().map(Math.round))
   }
   if(Math.abs(p.x)>o.R+1||Math.abs(p.y)>o.U+1||Math.abs(p.z)>o.Z+1)boundsErrors[id]=p.toArray().map(Math.round)
   // Independent of the routing grid. Check across cell boundaries too.
   const x=Math.floor(p.x/10),y=Math.floor(p.y/10),z=Math.floor(p.z/10)
   for(let a=x-1;a<=x+1;a++)for(let d=y-1;d<=y+1;d++)for(let e=z-1;e<=z+1;e++){
    const neighbors=visited.get(a*65536+d*256+e)
    if(!neighbors)continue
    for(const b of neighbors){
     if(id===b.id)continue
     const gap=p.distanceTo(b.p)-r-b.r,key=[id,b.id].sort().join(':')
     if(gap<-.2&&(!hits[key]||hits[key][1]>gap))hits[key]=[p.toArray().map(Math.round),Math.round(gap*100)/100]
    }
   }
   const cell=x*65536+y*256+z
   if(!visited.has(cell))visited.set(cell,[])
   visited.get(cell).push(cells[i])
  }
 }
 data.inParts=inParts;data.hits=hits;data.boundsErrors=boundsErrors
 for(const [n,[a,t]] of [[0,0],[-pi/2,0],[pi/2,0],[.6,.48],[-.58,-.35],[0,1.57]].entries())draw(n%3,n/3|0,a,t,h*(n==3||n==4?1.17:1))
 models.case.visible=false
 draw(0,2,pi,0,h);draw(1,2,pi/2,.12,h);draw(2,2,0,-.58,h)
 rig(i,true)
 draw(0,3,pi,0,h);draw(1,3,pi*.8,.46,h*1.23);draw(2,3,-.6,-1.48,h*1.16)
 reset()
 return {data,image:sheet.toDataURL()}
}
const ready=Object.values(catalog).flat().filter(a=>rowOf(a).ready)
window.allIds=ready.map(a=>a.id)
window.contact=(start,n)=>{
 size(176,8,Math.ceil(n/4))
 const data=[]
 for(let j=0;j<n;j++){
  const a=ready[start+j],k=a.type,p={[k]:a},o=coords(p.case,p.board,p.gpu,p.cooler,null,null,null,p)
  const g=make(k,a,o,0,k==='case'?5:a.aio?4:false,'studio');g.position.set(0,0,0);add(k,g)
  const b=box(g),dim=b.getSize(new T.Vector3()),h=Math.max(...dim.toArray())*1.29
  if(!isFinite(h)||h<=0)throw Error(a.name)
  data.push([start+j,a.id,a.name,round(dim.toArray())])
  for(let u=0;u<2;u++){
   const t=k==='gpu'?(u ? .85 : -1.14):k==='psu'?(u?-.66:.75):u?-.45:.34
   draw((j%4)*2+u,j/4|0,u?-2.58:.5,t,h,b.getCenter(new T.Vector3()).toArray(),u?'':(start+j)+' '+k)
  }
  reset()
 }
 return {data,image:sheet.toDataURL()}
}
`
async function main(){
 const script=esbuild.buildSync({stdin:{contents:entry,resolveDir:path.resolve(__dirname,'../src')},write:false,bundle:true}).outputFiles[0].text
 const browser=await chromium.launch({channel:process.env.PC_LAB_CHROME||'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const dir=path.resolve(__dirname,'../dist/inspection')
 fs.mkdirSync(dir,{recursive:true})
 const out=path.join(dir,process.argv[2]||'rig')
 try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log(e.message))
 await page.route('**/*',route=>route.fulfill({body:'<html></html>',contentType:'text/html'}))
 await page.goto('http://localhost/');await page.addScriptTag({content:script})
 const ready=await page.evaluate(()=>window.allIds.length)
 const write=(name,{data,image})=>{fs.writeFileSync(out+name+'.png',Buffer.from(image.split(',')[1],'base64'));fs.writeFileSync(out+name+'.json',JSON.stringify(data));console.log(name)}
 if(process.argv[3]==='all'){
  for(let i=0;i<ready;i+=20)write('grid'+i,await page.evaluate(([n,l])=>window.contact(n,l),[i,Math.min(20,ready-i)]))
 }else for(let i=0;i<require('../src/rigs.json').length;i++){
  const result=await page.evaluate(i=>window.inspectRig(i),i)
  write(i,result)
  const {hits,boundsErrors,inParts}=result.data
  if(Object.keys(inParts).length||!result.data.gpu||!result.data.atx||Object.keys(hits).length||Object.keys(boundsErrors).length){
   console.error('Routing in rig',i,hits,boundsErrors,inParts);process.exitCode=1
  }
 }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
