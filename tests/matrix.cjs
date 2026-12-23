const {chromium}=require('playwright-core'),esbuild=require('esbuild'),fs=require('fs'),path=require('path')
const entry=`
import * as T from 'three'
import {catalog,keys,byKey,check} from './parts'
import {liquidDesign} from './liquid'
import {practice} from './practice'
import {positionFor} from './fit'
import {rowOf} from './grouping'
import {make,coords,dispose,lights} from './model'
import {caseRack} from './fanRack'
import {inspect} from './inspection'
import {configurations} from '../tests/configurations.mjs'
import rigs from './rigs.json'
let all=configurations({catalog,rowOf,byKey,check,positionFor,keys})
const cache=new Map()
window.list=all
window.limit=ids=>{all=window.list=ids.map(i=>all[i])}
const render=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
render.setSize(226,206)
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,4000)
scene.background=new T.Color(0x455160)
lights(scene)
const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')
sheet.width=226*5;sheet.height=206*4
function test(t,photo,index){
 const p=byKey(t.ids)
 if(p.cooler.aio)p.cooler={...p.cooler,front:!!t.front}
 const problems=check(p)
 if(t.server&&!problems.some(x=>x.mount&&x.a==='cooler'))throw Error('No physical rejection for '+t.id)
 const o=coords(p.case,p.board,p.gpu,p.cooler,p.disk,p.fan,null,p)
 o.installed=true
 let items=keys.filter(k=>p[k]&&k!=='paste'),g={}
 if(p.cooler.aio)items.push('radiator','hoses',...(o.headers.pump?['pump']:[]))
 items.push('cpufan','atx','eps')
 if(p.disk)items.push('sata','satapwr')
 items.push('panel',...['audio','usb','usb2','typec'].filter(k=>o.plan.switches.includes(k)))
 if(p.fan||o.plan.rear)items.push('sysfan')
 items.push(...o.ports.map(t=>t.id))
 // A two-block LR kit cannot sit on a desktop CPU. Verify refusal in both
 // desktop hosts and measure the loop separately in the same two enclosures,
 // using a fixture with one or two copper targets in place of a consumer board.
 if(t.server){
  items=['case','psu','radiator','cooler','hoses']
  const dual=liquidDesign(p.cooler).dual
  o.cx=o.left+(dual?205:121)
  o.cy=o.top-107
  o.cooler=[o.cx,o.cy,o.back+12]
  o.hasGPU=o.hasBoard=false
  const stand=new T.Group(),pad=(x,y,z,w,h,d,color)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshPhongMaterial({color}))
   m.position.set(x,y,z);stand.add(m)
  }
  pad(o.left+140,o.top-125,o.back-3,280,250,7,0x2c4046)
  for(const dx of dual?[-101,0]:[0]){
   pad(o.cx+dx,o.cy,o.back+6,75,71,12,0xd7aa7f)
   for(const [x,y] of o.mount.studs)pad(o.cx+dx+x,o.cy+y,o.back+1,6,6,3,0x8f9c9e)
  }
  g.bench=stand
  if(photo)scene.add(stand)
 }
 for(const k of items){
  const shared=['ram','cpu','ssd','psu','gpu','cooler','disk','radiator'].includes(k)
  const key=shared&&[k,p[k]?.id,p.cooler.id,p.cooler.front,o.two,o.compact,o.mount.socket].join('/')
  let a=shared&&cache.get(key)
  if(!a){
   a=make(k,p[k],o,0,k==='case')
   if(shared){
    if(cache.size>55){const first=cache.keys().next().value;dispose(cache.get(first));cache.delete(first)}
    cache.set(key,a)
   }
  }
  if(shared)a.position.set(...o[k])
  if(k==='case')o.strips=a.userData.strips
  g[k]=a
  if(photo)scene.add(a)
 }
 const rack=caseRack(g,o,p)
 if(!rack||new Set(rack.sites.map(s=>s.id)).size!==rack.sites.length)throw Error('Fan slot collision '+t.name)
 for(const slot of rack.sites){
  if(!slot.pos.every(Number.isFinite)||!(slot.size>0))throw Error('Invalid mount '+t.name)
  if(slot.radiator&&rack.sites.some(s=>!s.stock&&s.face===slot.face))throw Error('Occupied radiator slot '+t.name)
 }
 const faults=inspect(o,p,g)
 if(!t.server){
  // At the screw step the training view exposes the retention hardware.
  // Do not count clamps going down to the standoffs as a solid CPU block.
  const service={...o,serviceMount:true}
  const cooler=make('cooler',p.cooler,service,-1,3)
  const tightening=inspect(service,p,{...g,cooler})
  dispose(cooler)
  if(tightening.length)throw Error('Tightening '+t.name+' '+JSON.stringify(tightening[0]))
 }
 if(t.i===0&&t.j===0){
  if(g.cooler.userData.fanGap!==0)throw Error('Missing fan pad measurement')
  g.cooler.userData.fanGap=5
  if(!inspect(o,p,g).some(f=>f.type==='seat'&&f.a==='fan'))throw Error('Undetected floating fan')
  g.cooler.userData.fanGap=0
  for(const name of ['cpu','board','gpu','psu','ssd','cooler','ram']){
   const m=g[name],orig=m.position.clone()
   m.position.z+=8
   if(!inspect(o,p,g).some(f=>f.type==='seat'&&f.a===name))throw Error('Undetected displacement '+name)
   m.position.copy(orig)
  }
  const point=new T.Vector3(0,0,0)
  const crossed=new Map([[0,[{p:point,id:'atx',r:2},{p:point,id:'eps',r:2}]]])
  if(!inspect({...o,wiring:crossed},p,g).some(f=>f.type==='collision'))throw Error('Undetected cable crossing')
 }
 if(t.server){
  const top=new T.Box3().setFromObject(g.bench,true).max.z
  if(Math.abs(top-g.cooler.position.z)>.1)throw Error('Missing server pad')
 }else{
  // Check the manual targets independently of the preview.
  const steps=practice(p)
  const step=key=>steps.find(s=>s.part===key)
  const checks=[['board',o.board],['cpu',o.cpu],['gpu',o.compact?o.gpuSeat:[o.left+76.5,o.slot,o.back+14]],['psu',o.psu],['ssd',o.ssd],['cooler',o.cpu]]
  if(p.cooler.aio)checks.push(['radiator',o.radiator])
  for(const [key,point] of checks){
   const hit=step(key)?.point
   if(!hit||!hit.every(Number.isFinite))throw Error('No target '+key+' in '+p.case.name)
   const diff=new T.Vector3(...point).distanceTo(new T.Vector3(...hit))
   if(diff>.1)throw Error('Seat mismatch '+key+' '+diff+' '+t.name)
  }
  if(step('mbfix').points.length!==o.seating.length||step('coolfix').points.length!==(p.cooler.aio?4:2))throw Error('Missing bolt '+t.id)
  for(const cable of steps.filter(s=>s.cable&&!s.route)){
   if(!cable.point?.every(Number.isFinite))throw Error('No target for '+cable.part)
  }
 }
 for(const [k,a] of Object.entries(g)){
  const box=new T.Box3().setFromObject(a)
  if(!Number.isFinite(box.min.x+box.max.y+box.min.z))throw Error('Broken model '+k+' in '+t.name)
 }
 if(photo){
  const h=Math.max(o.W,o.H)*.65
  cam.left=-h*1.097;cam.right=h*1.097;cam.top=h;cam.bottom=-h
  cam.position.set(t.j?-513:684,t.j?420:155,1550);cam.lookAt(0,0,0);cam.updateProjectionMatrix()
  render.render(scene,cam)
  const x=index%5*226,y=(index/5|0)*206
  ctx.drawImage(render.domElement,x,y)
  ctx.fillStyle='white';ctx.font='12px Arial';ctx.fillText(t.k+' '+t.i+' / '+(t.j+1),x+3,y+12)
 }
 for(const [k,a] of Object.entries(g)){
  a.removeFromParent()
  if(!['ram','cpu','ssd','psu','gpu','cooler','disk','radiator'].includes(k))dispose(a)
 }
 return {...t,issues:problems.map(x=>x.why),faults,dims:[o.W,o.H,o.D],points:[...(o.wiring?.values()||[])].reduce((n,g)=>n+g.length,0)}
}
window.range=(start,count,photo)=>{
 ctx.fillStyle='#202630';ctx.fillRect(0,0,sheet.width,sheet.height)
 const results=all.slice(start,start+count).map((t,i)=>test(t,photo,i))
 return {results,image:photo?sheet.toDataURL('image/jpeg',.9):null}
}
`
async function main(){
 const script=esbuild.buildSync({stdin:{contents:entry,resolveDir:path.resolve(__dirname,'../src')},write:false,bundle:true}).outputFiles[0].text
 const browser=await chromium.launch({channel:process.env.PC_LAB_CHROME||'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const dir=path.resolve(__dirname,'../dist/matrix')
 fs.mkdirSync(dir,{recursive:true})
 try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log(e.message))
 await page.route('**/*',route=>route.fulfill({body:'<html></html>',contentType:'text/html'}))
 await page.goto('http://localhost/');await page.addScriptTag({content:script})
 const quick=process.argv.includes('--quick')
 if(quick)await page.evaluate(()=>window.limit([0,1,5,16,17,21,24,35,38,39,45,48,52,53,58,59,42,43,68,69,74,75,73,85,89,91,102,103,117,120,124,125,132,133,156,181,196,209,210,211,212,213,214,215,216,217,257,292,313,341,389,424,425,450,454,459,514,533,555,569]))
 const list=await page.evaluate(()=>window.list)
 const results=[],file=path.join(dir,quick?'quick.json':'results.json')
 console.log(list.length,'assemblies')
 for(let n=0;n<list.length;n+=20){
  const b=await page.evaluate(([start,photo])=>window.range(start,20,photo),[n,process.argv.includes('--render')])
  results.push(...b.results)
  if(b.image)fs.writeFileSync(path.join(dir,'check'+n+'.jpg'),Buffer.from(b.image.split(',')[1],'base64'))
  fs.writeFileSync(file,JSON.stringify(results))
  if(n%100===0)console.log(n,results.filter(t=>t.faults.length).length,'flagged')
 }
 const bad=results.filter(t=>t.faults.length||!t.server&&t.issues.length)
 console.log(results.length,'runs',bad.length,'flagged',results.filter(t=>t.server).length,'server checks')
 if(bad.length)process.exitCode=1
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
