const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),file=path.join(root,'dist','check.cjs')
fs.mkdirSync(path.dirname(file),{recursive:true})
require('esbuild').buildSync({
 stdin:{resolveDir:path.join(root,'src'),contents:[
 "export * from './performance.js'", "export * from './games.js'", "export {viaHub} from './headers.js'", "export * from './fanParts.js'",
 "export {transportDyes} from './airDyes.js'", "export * from './pressure.js'","export * from './field.js'", "export * from './streams.js'", "export * from './boardio.js'", "export * from './fanRack.js'",
 "export * from './parts.js'", "export * from './grouping.js'", "export * from './hardware.js'", "export * from './fit.js'", "export * from './casekit.js'",
 "export * from './practice.js'", "export * from './liquid.js'", "export * from './catalogGeometry.js'", "export * from './model.js'", "export * from './thermal.js'", "export * from './mounts.js'", "export * from './money.js'", "export * as T from 'three'"
 ].join('\n')},bundle:true,platform:'node',outfile:file
})
const {catalog,rowOf,filterRows,sortProducts,modelGroups,byKey,defaultSet,check,practice,design,caseTools,coords,T,seats,liquidDesign,measured,attachmentPoints}=require(file)
const {money,fromRub,toRub,parseRates}=require(file)
assert.equal(parseRates([]),undefined)
const fx=[{Ccy:'RUB',Rate:'151.50',Nominal:'1',Date:'05.05.2026'},{Ccy:'USD',Rate:'124000',Nominal:'10',Date:'05.05.2026'}]
assert.deepEqual(parseRates(fx),{day:'2026-05-05',rub:151.5,usd:12400})
assert(!parseRates([{...fx[0],Nominal:0},fx[1]]))
assert(!parseRates([{...fx[0],Date:'06.05.2026'},fx[1]]))
for(const code of ['RUB','USD','UZS']){
 assert(Math.abs(toRub(fromRub(75079,code),code)-75079)<1)
 assert.equal(money(null,code),'Нет цены')
}
const rows=Object.values(catalog).flat().map(rowOf)
const defaults={q:'',quality:'',sort:'ready'}
const ready=filterRows(rows,{...defaults,quality:'ready'})
const photo=filterRows(rows,{...defaults,quality:'photo'})
assert(photo.length>0&&photo.every(row=>row.photo&&!row.ready))
const simple=filterRows(rows,{...defaults,quality:'simple'})
assert(ready.length>0&&simple.length>0)
assert.equal(ready.length+photo.length+simple.length,rows.length)
assert.equal(new Set([...ready,...photo,...simple].map(r=>r.a.id)).size,rows.length)
assert(ready.every(r=>r.ready));assert(simple.every(r=>!r.ready))
for(const sort of ['ready','simple']){
 const ranked=sortProducts(rows,sort,[])
 assert(ranked.slice(0,sort==='ready'?ready.length:simple.length).every(x=>x.ready===(sort==='ready')))
}
assert(sortProducts(rows,'photo',[]).slice(0,photo.length).every(r=>r.photo))
const coolers=catalog.cooler.filter(a=>a.aio)
const desktop=byKey(defaultSet)
const {measurePart,record}=require(file)
for(const {a} of rows){
 if(a.type==='case'||a.aio||a.type==='paste')continue
 const {dims}=measurePart(a)
 assert(dims.length>=2&&dims.every(d=>Number.isFinite(d)&&d>0&&d<650),a.name+' '+dims)
}
assert.deepEqual(measurePart(desktop.board).dims,[244,305])
assert.deepEqual(measurePart(desktop.cooler).dims,[125,92,150])
assert.deepEqual(measurePart(desktop.psu).dims,[140,150,86])
assert.deepEqual(measurePart(desktop.gpu).dims,[262.1,126.3,40.1])
assert.deepEqual(measurePart(desktop.ram).dims,[133.35,40,7.86])
assert.deepEqual(measurePart(desktop.cpu).dims,[40,40])
assert.deepEqual(measurePart(desktop.ssd).dims,[80,22])
assert.deepEqual(measurePart({type:'psu',name:'SFX-L'}).dims,[130,125,63.5])
assert.deepEqual(measurePart({type:'cpu',socket:'LGA 1700',name:'Core i5-12400F'}).dims,[37.5,45])
assert.equal(measurePart({type:'gpu',name:'silent GT 710'}).fans,0)
assert(catalog.gpu.filter(a=>record(a).m).length>=540)
assert(catalog.board.filter(a=>record(a).form).length>850)
const trial=(board,ssd,disk,psu)=>coords(null,board,null,null,disk,null,null,{ssd,psu})
const empty=trial(null,null,null,null)
assert(empty.cpu.every(Number.isFinite))
for(const a of catalog.board){
 const o=trial(a)
 assert(o.seating.every(([x,y])=>x>=0&&x<o.bw&&y>0&&y<o.bh),a.name)
 assert(o.dimm.every(d=>d>0&&d<o.bw),a.name)
 assert.equal(o.dimm.length,o.two?2:4)
 assert.equal(o.seating.length,o.itx?4:o.mb.atx?9:6)
 for(const k of ['cpu','ramA','ramB','ssd','atx','eps','usb','usb2','typec','panel','sata','audio','cpufan','sysfan','pump']){
  const [x,y]=o[k]
  assert(x>=o.left&&x<=o.left+o.bw&&y>=o.top-o.bh&&y<=o.top,a.name+' '+k)
 }
}
for(const length of [30,42,60,80,110]){
 const ssd={...desktop.ssd,url:'',name:'Test',spec:'M.2 22'+length}
 const o=trial(desktop.board,ssd)
 assert.equal(o.ml,length)
 const screw=practice({...desktop,ssd}).find(a=>a.part==='m2fix')
 assert.equal(screw.points[0][0],o.ssd[0]-length/2+2.75)
}
for(const hdd of [true,false]){
 const disk={type:'disk',hdd}
 const o=trial(null,null,disk)
 assert(o.disk[2]+measurePart(disk).dims[2]/2<o.Z)
 assert(o.satapwr[0]>o.disk[0]+measurePart(disk).dims[0]/2)
}
for(const a of coolers){
 const v=liquidDesign(a),holes=seats(v)
 assert(v.span===a.mm&&v.length>v.span&&v.count>=1&&v.count<=4,a.name)
 assert(rowOf(a).ready||measured(a)?.kind==='liquid',a.name)
 assert.equal(holes.length,4*v.count)
 assert.equal(new Set(holes.map(pt=>pt.join(','))).size,holes.length)
 assert(holes.every(([x,z])=>Math.abs(x)<v.length/2&&Math.abs(z)<v.fan/2))
 for(const front of [true,false]){
  const cooler={...a,front},o=coords(desktop.case,desktop.board,desktop.gpu,cooler)
  const points=attachmentPoints(o,front,v)
  assert(points.every(pt=>pt.every(Number.isFinite)))
  const step=practice({...desktop,cooler}).find(s=>s.part==='radfix')
  assert.equal(step.points.length,holes.length,a.name)
  assert(step.points.every(pt=>pt.every(Number.isFinite)),a.name)
 }
}
const findCase=pattern=>catalog.case.find(a=>pattern.test(a.name))
const ch360=findCase(/ch360/i),cc560=findCase(/cc560 argb v2/i)
assert.deepEqual(design(cc560).switches,['power','reset','usb','usb2','audio'])
assert.equal(design(ch360).count,2)
assert(design(ch360).switches.includes('typec'))
const testFit={...desktop,case:ch360,gpu:{...desktop.gpu,length:352},cooler:{...coolers.find(a=>a.mm===240),front:true}}
assert(check(testFit).some(e=>e.a==='gpu'&&e.b==='case'))
assert(!check({...testFit,cooler:{...testFit.cooler,front:false}}).some(e=>e.a==='gpu'&&e.b==='case'))
const search=filterRows(ready,{...defaults,q:'A4H2O'})
const groups=modelGroups(search,defaults,[])
assert.equal(groups.length,1);assert.equal(groups[0].items.length,2)
const p={...byKey(defaultSet),case:groups[0].sample.a}
const {parts,positionFor,radiatorFit,candidateFit}=require(file)
const wideGPU=parts.rtxgvn4090aerooc24gd
assert.match(candidateFit({board:parts['14_2']},wideGPU).issue.why,/нижние разъёмы/)
assert(!candidateFit({gpu:wideGPU},parts['14_2']).ok)
assert(candidateFit({board:parts['14_0']},wideGPU).ok)
const compactCase=findCase(/CH160 PLUS/i)
const a3=findCase(/LIAN LI A3.mATX /i)
const water360=coolers.find(a=>/LE360 V2/i.test(a.name))
const water240=coolers.find(a=>/LE240 V2/i.test(a.name))
const thick=coolers.find(a=>/LIQUID FREEZER III/i.test(a.name)&&a.mm===240)
assert(compactCase&&a3&&water240&&water360&&thick)
const defaultBoard={...desktop,case:compactCase}
assert(!candidateFit(defaultBoard,water360).ok)
assert(candidateFit(defaultBoard,water240).ok)
assert(!candidateFit({cooler:water360},compactCase).ok)
assert(candidateFit({cooler:water360},a3).ok)
assert(candidateFit({case:cc560},water360).front)
assert(candidateFit({cooler:water360},cc560).front)
assert(!candidateFit({case:cc560,gpu:{...desktop.gpu,length:315}},water360).ok)
assert(!candidateFit({case:p.case},water360).ok)
assert(!candidateFit({case:p.case},thick).ok)
assert.match(candidateFit({case:p.case},water240).issue.why,/65 мм.*55 мм/)
assert(candidateFit({case:p.case},catalog.cooler.find(a=>a.id==='d523dfc575f98d582')).ok)
assert(!candidateFit({board:desktop.board},{type:'cpu',socket:'AM4'}).ok)
assert(!candidateFit({cpu:desktop.cpu},{type:'board',socket:'AM4'}).ok)
assert(!candidateFit({board:desktop.board},{type:'ram',mem:'DDR4'}).ok)
assert(!candidateFit({gpu:desktop.gpu},{type:'psu',watt:350}).ok)
assert(!candidateFit({case:cc560},{type:'gpu',length:500}).ok)
assert(!candidateFit({case:cc560},{type:'cooler',height:190}).ok)
const unknown=catalog.case.find(c=>!c.mounts)
assert(candidateFit({case:unknown},water360).issue.uncertain)
assert.equal(positionFor({case:cc560,cooler:water360},false).front,true)
for(const c of catalog.case){
 for(const h of [water240,water360]){
  const pos=positionFor({case:c,cooler:h})
  if(!c.mounts)assert(pos.issue?.uncertain,c.name)
  if(!pos.issue){
   assert(c.mounts[pos.front?'front':'top'].includes(h.mm),c.name)
   assert(!radiatorFit(c,h,null,pos.front))
  }
 }
}
// Cross-check both directions of selection against the actual mounted envelope.
const rtxRows=rows.filter(v=>v.a.rtx)
assert.equal(rtxRows.length,96)
assert.equal(new Set(rtxRows.map(r=>r.m.title)).size,32)
for(const gen of [20,30,40,50])for(const n of [2,3]){
 const list=filterRows(rtxRows,{...defaults,facet:'GeForce RTX '+gen,rotors:String(n)})
 assert(list.length&&list.every(r=>r.a.fans===n&&r.a.rtx.startsWith(String(gen))))
}
for(const {a,m,ready} of rtxRows){
 assert.equal(m.title,'RTX '+a.rtx)
 assert(ready&&a.price>0&&a.power>=300&&/^https:\/\//.test(a.makerUrl))
 if(a.estimate)assert(/^https:\/\//.test(a.priceURL))
 const g=measurePart(a)
 assert.deepEqual(g.dims,a.dim3)
 assert.equal(g.fans,a.fans)
 assert.equal(g.dims[0],a.length)
 assert.equal(a.plugs.length===0,a.pins==='нет')
 const s=practice({...desktop,gpu:a})
 const connections=s.filter(t=>t.part.startsWith('gpupwr'))
 assert.equal(connections.length,a.plugs.length)
 assert.equal(new Set(connections.map(t=>t.point[0])).size,a.plugs.length)
 for(const [i,t] of connections.entries()){
  assert(t.cable&&t.after.includes(t.part)&&!t.before.includes(t.part))
  if(i)assert(t.before.includes(connections[i-1].part))
 }
 for(const k of ['feedGPU','gpupwr'])assert.equal(s.some(t=>t.part===k),!!a.plugs.length)
 for(const c of catalog.case){
  const ok=!(c.limit&&g.dims[0]>c.limit)&&!(c.a4h2o&&(g.dims[2]>60||g.dims[1]>150))&&!(c.terra&&(g.dims[1]>145||g.dims[2]>(g.dims[1]>131?62:72)))
  assert.equal(candidateFit({case:c},a).ok,ok,c.name+' / '+a.name)
  assert.equal(candidateFit({gpu:a},c).ok,ok,c.name+' / '+a.name)
 }
}
const {thermalProfile,heatStep,heatStatus,socketMount,gpuLoadFor}=require(file)
assert.equal(gpuLoadFor(.73),.9)
assert.equal(gpuLoadFor(1,false),gpuLoadFor(.12))
// A GPU's recommended PSU is not its heat dissipation. Exercise every
// catalogue cooling profile, including cards without a local fan.
for(const gpu of catalog.gpu){
 const heat=thermalProfile({gpu},{})
 const fan=heat.gpuFans
 assert(Number.isFinite(heat.gpu)&&heat.gpu>0&&fan.diameter>0,gpu.name)
 assert.equal(fan.offsets.length,fan.count)
 assert(fan.offsets.every(Number.isFinite))
 let s={cpu:26,ambient:23,gpu:25}
 for(let i=0;i<100;i++){
  s=heatStep(s,heat,1.5,1,true)
  assert(s.gpu>23&&s.gpu<104&&s.fan>=0&&s.fan<=1,gpu.name)
 }
 assert.equal(s.fan>0,fan.count>0)
 if(s.gpu>91)assert(s.gpuLimit<1)
}
for(const [socket,pitch] of Object.entries({AM4:[54,90],AM5:[54,90],LGA1200:[75,75],LGA1700:[78,78],LGA1851:[78,78]})){
 const mount=socketMount(socket)
 assert.deepEqual(mount.pitch,pitch)
 assert.equal(new Set(mount.studs.map(p=>p.join())).size,4)
}
const rigs=require('../src/rigs.json')
{
 const {games,gameHardware,gameResults,formatTime,predict}=require(file)
 const videos=require('../src/game-videos.json'),runs=require('../src/game-runs.json')
 for(const row of videos){
  assert.match(row.id,/^[a-zA-Z0-9_-]{11}$/)
  for(const [game,clips] of Object.entries(row.chapters)){
   assert(games[game]&&clips.length)
   for(const [time] of clips)assert(Number.isInteger(time)&&time>=0&&time<3600)
  }
 }
 for(const row of runs){
  assert(games[row.game]&&row.avg>=row.low&&row.low>0)
  assert.match(row.url,/^https:\/\/(?:[a-z]{2}\.)?howmanyfps\.com\/benchmarks\/[a-z0-9-]+\/[a-f0-9]{24}$/)
 }
 for(const {ids} of rigs){
  const hw=gameHardware(byKey(ids))
  assert(gameResults('cs',hw).list[0].same)
  for(const k of Object.keys(games)){
   const values=[1080,1440,2160].map(res=>predict(k,hw,res))
   assert(values.every(m=>m.avg>=m.low&&m.low>0&&m.ref.game===k))
   assert(values[0].avg>values[1].avg&&values[1].avg>values[2].avg)
  }
  for(const game in games)for(const res of [0,1080,1440,2160]){
   const {list,records,search}=gameResults(game,hw,res)
   if(!res)assert(list[0]?.same&&records.length,game+' · '+hw.gpu)
   assert(list.every(r=>r.chapters[game]&&(!res||[r.res].flat().includes(res))))
   assert(records.every(r=>r.game===game))
   for(const arr of [list,records])assert(arr.every((v,i)=>!i||v.score<=arr[i-1].score))
   assert(new URL(search).searchParams.get('search_query').includes(hw.gpu))
  }
 }
 for(const {a} of rtxRows)assert(predict('cs',gameHardware({...byKey(rigs[2].ids),gpu:a})),a.name)
 const pc=gameHardware(byKey(rigs[2].ids))
 assert.equal(predict('cs',{...pc,gpu:'Unknown'}),null)
 assert.equal(predict('cs',{...pc,ram:null}),null)
 assert(predict('cs',{...pc,gpu:'RTX 4070'}).avg>predict('cs',pc).avg)
 assert(predict('rust',{...pc,ram:8}).low<predict('rust',pc).low)
 const clip=gameResults('cs',pc,1080).list[0]
 assert.equal(clip.id,'d-ig6o6AiXk');assert.equal(formatTime(clip.chapters.cs[0][0]),'08:27')
 assert.equal(gameResults('rust',pc).list[0].chapters.rust[0][0],1174)
 assert(!gameResults('cs',{...pc,gpu:'RTX 4060 Ti',cpu:'Ryzen 5 5600X'}).list.some(r=>r.same))
 assert.equal(gameResults('eft',pc,2160).list.length,0)
}
const {withFans,vacantSites}=require(file)
{
 const {fanBill,billIds,fanOptions,fanSpec,pendingFans,amount,fasteners}=require(file)
 const {viaHub,fanPort,hubProduct,lightType}=require(file)
 const layouts=require('../src/headers.json')
 assert(Object.keys(layouts).length>500)
 for(const b of catalog.board){
  const o=coords(null,b),h=o.headers
  assert(h.fans.length&&h.cpu,b.name)
  if(layouts[b.id])assert(/^https:\/\//.test(h.src),b.name)
  for(const [i,entry] of h.fans.entries())assert.equal(fanPort(o,i+1),entry)
  assert.equal(fanPort(o,h.fans.length+1),undefined)
  for(const {point:[x,y,z]} of h.list){
   assert(Number.isFinite(x+y+z)&&x>o.left&&x<o.left+o.bw&&y<o.top&&y>o.top-o.bh,b.name)
  }
 }
 assert.deepEqual(coords(null,byKey(defaultSet).board).headers.fans.map(f=>f.name),['SYS_FAN1','SYS_FAN2','SYS_FAN3','SYS_FAN4'])
 assert.equal(coords(null,catalog.board.find(b=>b.id==='7_0')).headers.fans.length,3)
 assert.equal(lightType({name:'ARGB 120'}),'argb')
 assert.equal(lightType({name:'120 RGB'}),'rgb')
 assert.equal(lightType({name:'120 PWM'}),null)
 assert(viaHub(101)&&viaHub(106)&&!viaHub(100)&&!viaHub(107))
 const list=fanOptions(),pack=list.find(a=>fanSpec(a).pack===3)
 assert(list.length>170&&pack)
 assert(list.every(a=>fanSpec(a).size>=40))
 assert.equal(fanSpec({type:'fan',spec:'122.1 x 120 мм, 4 pin'}).size,120)
 assert.equal(fanSpec({type:'fan',spec:'120 x 122,1 мм, 3 pin / Molex'}).pin,3)
 assert.equal(fanSpec({type:'fan',spec:'120 x 120 мм, Molex'}),null)
 assert.equal(fanSpec(list.find(a=>a.id==='d01193182763633c3')).max,2500)
 const b={ids:defaultSet,fanLayout:{slots:{}}},slots=b.fanLayout.slots
 for(let i=1;i<=4;i++){
  slots['front'+i]={installed:true,product:pack.id,bolts:15,port:i,dark:true}
  assert.equal(fanBill(b)[0].quantity,Math.ceil(i/3))
  assert.equal(amount(billIds(b))-amount(defaultSet),Math.ceil(i/3)*pack.price)
 }
 assert(!pendingFans(b).length)
 slots.front1.port=null
 assert.equal(pendingFans(b).length,1)
 const rgb=list.find(a=>fanSpec(a).light==='argb')
 const ledBuild={ids:defaultSet,fanLayout:{slots:{$hub:{sata:false,port:null,led:null},top1:{installed:true,product:rgb.id,bolts:15,port:101,led:101}}}}
 const hub=ledBuild.fanLayout.slots.$hub
 assert.equal(pendingFans(ledBuild).length,2)
 assert.equal(amount(billIds(ledBuild)),amount(defaultSet)+rgb.price+hubProduct.price)
 hub.sata=true
 assert.equal(pendingFans(ledBuild).length,2)
 hub.port=2
 assert.equal(pendingFans(ledBuild).length,1)
 hub.led=1
 assert.equal(pendingFans(ledBuild).length,0)
 hub.rear=true
 assert.equal(pendingFans(ledBuild).length,1)
 hub.rearWired=true
 assert.equal(pendingFans(ledBuild).length,0)
 const fixture={R:200,L:-200,U:210,B:-210,Z:103}
 for(const [axis,face] of ['front','top','side'].entries()){
  const {points}=fasteners({pos:[0,0,0],size:140,axis,face},fixture)
  assert.equal(new Set(points.map(q=>q[axis])).size,1)
  assert.equal(Math.abs(points[0][(axis+1)%3]-points[1][(axis+1)%3]),124.5)
 }
}
{
 const p=byKey(rigs[0].ids)
 const o=coords(p.case,p.board,p.gpu,p.cooler,null,null,null,p)
 const sites=[{face:'front',axis:0,side:1,pos:[o.R-14,-63,0],size:120,installed:true,rpm:1100,exhaust:false},
  {face:'rear',axis:0,side:-1,pos:[o.L+24,o.U-83,15],size:120,installed:true,rpm:1100,exhaust:true}]
 assert.equal(vacantSites(o,p,sites).filter(s=>s.face==='top').length,2)
 const profile=thermalProfile(p,o)
 assert.equal(withFans(profile,[{...sites[0],powered:false}],o).vents.length,0)
 const model=(rpm,exhaust=false)=>withFans(profile,[{...sites[0],rpm,exhaust},sites[1]],o)
 const temp=m=>heatStep({cpu:26,gpu:25,ambient:23},m,145,.73,false)
 const off=temp(model(0)),slow=temp(model(700)),max=temp(model(2000)),reversed=temp(model(2000,true))
 for(const k of ['cpu','gpu','ambient']){
  assert(off[k]>slow[k]&&slow[k]>max[k],k+' cooling curve')
  assert(max[k]<reversed[k],k+' fan direction')
 }
 for(const reverse of [false,true]){
  const f=solveAirflow(model(1600,reverse))
  const q=[o.R-8,-63,30] // Blade annulus, clear of the solid hub
  assert(f.sample(q)[0]*(reverse?1:-1)>.12)
 }
 function solveAirflow(m){return require(file).airField(o,m,[],false)}
 assert(!solveAirflow(model(0)).inlets.some(f=>!f.passive))
 assert(!solveAirflow(model(0)).outlets.some(f=>f.axis===0&&f.side===1))
}
const {fix,airField:solveAir}=require(file)
assert.deepEqual(fix(rigs[2].ids,'case'),rigs[2].ids)
const compactRig=byKey(rigs[2].ids)
{
 const sfxL={type:'psu',name:'SFX-L',watt:850,form:'SFX-L'}
 const psu={type:'psu',name:'ATX',form:'ATX',watt:850,length:140}
 assert(candidateFit(compactRig,sfxL).ok)
 assert(!candidateFit(compactRig,{...sfxL,length:135}).ok)
 assert(!candidateFit(compactRig,{type:'psu',name:'Unknown 850',watt:850}).ok)
 for(const name of ['Terra','TR100','Mood','Ridge','2000D','Era 2']){
  const c=catalog.case.find(a=>a.itxOnly&&a.name.includes(name))
  assert(c?.sfxOnly&&c.psuLimit===130,name)
  assert(!candidateFit({case:c},psu).ok)
  assert(!candidateFit({psu},c).ok)
 }
 const c=catalog.case.find(a=>a.name.includes('CH160 MESH'))
 assert(candidateFit({case:c},psu).ok)
 assert(!candidateFit({case:c},{...psu,length:160}).ok)
 const {case:ch,board,gpu,cooler}=compactRig
 const short=coords(ch,board,gpu,cooler,null,null,null,compactRig)
 const long=coords(ch,board,gpu,cooler,null,null,null,{...compactRig,psu:sfxL})
 assert.equal(short.psu[1]+50,long.psu[1]+65)
 assert.equal(short.psuBolts[1][1]-long.psuBolts[1][1],30)
}
assert.match(candidateFit(compactRig,{type:'fan',name:'120 mm',size:120}).issue.why,/заднего крепления/)
const tightCard={...compactRig.gpu,dim3:[235,120,60]}
const estimated={type:'gpu',name:'RTX 5080',length:300}
assert.match(candidateFit(compactRig,estimated).issue.why,/Оценочный размер/)
assert(candidateFit(compactRig,tightCard).ok)
// Solve once per distinct cooler shape and position. The velocity
// field is shared by cards of equal geometry, regardless of their wattage.
const solved=new Set()
let airPairs=0
for(const rig of [rigs[1],rigs[2]])for(const gpu of [...catalog.gpu,tightCard]){
 const test={...byKey(rig.ids),gpu}
 if(check(test).some(e=>e.b==='case'&&e.a==='gpu'||e.mount))continue
 if(gpu!==tightCard)airPairs++
 const o=coords(test.case,test.board,gpu,test.cooler,test.disk,test.fan,null,test)
 const heat=thermalProfile(test,o)
 const id=JSON.stringify([o.caseId,o.gpu,o.len,o.gHeight,o.gDepth,heat.gpuFans,heat.blower])
 if(solved.has(id))continue
 solved.add(id)
 const field=solveAir(o,heat,[],false)
 assert.equal(field.card.intake.length,heat.gpuFans.count)
 for(const {center,axis} of field.card.intake){
  const q=center.slice()
  assert(q[axis]>field.low[axis],gpu.name)
  q[axis]-=Math.min(8,(q[axis]-field.low[axis])*.6)
  assert(!field.solid(...q)&&field.sample(q)[axis]>0,'Intake '+gpu.name)
 }
 for(const {center,axis} of field.card.outlets){
  if(heat.blower){assert.equal(center[0],o.L);continue}
  const q=center.slice()
  q[axis]+=Math.min(10,(field.high[axis]-q[axis])*.7)
  assert(!field.solid(...q)&&field.sample(q)[4]>0,'Exhaust '+gpu.name)
 }
}
console.log({gpuProfiles:catalog.gpu.length,airPairs,fields:solved.size})
for(const {ids,front} of rigs){
 const preset=byKey(ids)
 if(preset.cooler.aio)preset.cooler={...preset.cooler,front:!!front}
 assert(Object.keys(desktop).slice(0,8).every(k=>preset[k]))
 assert.deepEqual(check(preset),[])
 const o=coords(preset.case,preset.board,preset.gpu,preset.cooler,preset.disk,null,null,preset)
 const steps=practice(preset)
 const supports=preset.cooler.aio?o.mount.studs:o.mount.clamp
 assert.deepEqual(steps.find(s=>s.part==='coolfix').points,supports.map(([x,y])=>[o.cooler[0]+x,o.cooler[1]+y,o.cooler[2]+13]))
 assert(o.rear.count*20.32+.81>=o.gDepth)
 assert.equal(o.video[0],o.L-2)
 const heat=thermalProfile(preset,o)
 const {airField,streams,internals}=require(file)
 const field=airField(o,heat,[],false)
 assert(field.inlets.length&&field.outlets.length)
 assert(field.solid(...o.gpu))
 assert.equal(field.card.intake.length,preset.gpu.fans)
 assert.equal(field.card.axis,o.compact?2:1)
 assert.equal(heat.gpu,{'3060 Ti':200,'5070':250,'4060':115,'4070':200}[preset.gpu.rtx])
 const slow=airField(o,heat,[],false,true)
 for(const f of field.card.intake){
  const q=f.center.slice();q[f.axis]-=8
  const hub=field.sample(q)
  q[0]+=f.r*.56
  const active=field.sample(q)
  assert(active[f.axis]>hub[f.axis],'The blades move more air than the hub')
  assert(!field.solid(...q)&&active[f.axis]>.25)
  assert(active[f.axis]>slow.sample(q)[f.axis])
  assert(active[4]>=0&&active[4]<.8,'Allow partial recirculation at fan inlet')
 }
 if(heat.alternate){
  assert(field.card.outlets.some(f=>f.through))
  assert.equal(slow.card.intake.length,0)
 }
 const mounts=vacantSites(o,preset,[])
 if(preset.cooler.aio)assert(!mounts.some(s=>s.face===(preset.cooler.front?'front':'top')))
 if(o.compact)assert(!mounts.length)
 for(const f of field.card.outlets){
  const q=f.center.slice();q[f.axis]+=9
  const exhaust=field.sample(q)
  assert(!field.solid(...q)&&exhaust[f.axis]>.2)
  assert(exhaust[4]>.4,'Heat leaves the edge of the card')
 }
 for(const port of internals(o,preset.board).items){
  assert(port.detail&&port.point.every(Number.isFinite))
  assert(Math.abs(port.point[0])<o.bw/2&&Math.abs(port.point[1])<o.bh/2)
 }
 const air=streams(o,heat,[])
 for(const blocked of [false,true]){
  air.update(1,1,blocked,true,2,.56,66)
  const paths=air.root.children.filter(mesh=>mesh.visible&&mesh.geometry.attributes.signals)
  assert.equal(paths.length,2)
  const geo=paths[0].geometry
  assert(geo.attributes.position.count>100)
  assert(geo.attributes.position.array.every(Number.isFinite))
  assert(geo.attributes.signals.array.every(Number.isFinite))
  const channel=geo.attributes.gpuFlow.array
  assert(channel.every(Number.isFinite))
  assert(channel.some((v,i)=>i%2===0&&v>.75&&channel[i+1]===1))
  assert(channel.some((v,i)=>i%2===0&&v<.2&&channel[i+1]===1))
  assert(channel.some((v,i)=>i%2===0&&v>.75&&channel[i+1]===2))
  assert(channel.some((v,i)=>i%2===0&&v===0&&channel[i+1]===2))
  const pts=geo.attributes.position.array
  for(let i=0;i<pts.length;i+=6){
   const q=[pts[i],pts[i+1],pts[i+2]]
   if(q.every((x,j)=>x>=field.low[j]&&x<=field.high[j]))assert(!field.solid(...q),'Stream through obstacle at '+q)
  }
 }
 air.update(2,.73,false,true,2,.63,43,62,1,true,true)
 const slice=air.root.children[0]
 if(o.compact)assert(slice.position.z<0)
 const u=slice.material.uniforms
 assert(u.gpuScale.value>u.heatScale.value&&u.focus.value===1)
 air.dispose()
 function simulate(load,blocked,state={cpu:26,gpu:25,ambient:23}){
  for(let s=0;s<180;s++)state=heatStep(state,heat,1,load,blocked)
  return state
 }
 const idle=simulate(.12,false),peak=simulate(1,false),hot=simulate(1,true)
 const clogged=heatStep(peak,heat,125,1,false,1,true)
 assert(peak.psu>idle.psu&&peak.watts>idle.watts&&peak.psuFan>idle.psuFan)
 assert(peak.loss>0&&peak.loss<peak.watts*.4)
 assert(clogged.psu>peak.psu+4&&clogged.ambient>peak.ambient)
 assert(field.psu.compact===o.compact)
 assert(field.psu.intake[o.compact?2:1]*(o.compact?1:-1)>0)
 const cooled=simulate(.12,false,hot)
 let gpuIdle=peak
 for(let i=0;i<180;i++)gpuIdle=heatStep(gpuIdle,heat,1,1,false,gpuLoadFor(1,false))
 assert(gpuIdle.fan<peak.fan&&gpuIdle.gpu<peak.gpu-10)
 assert(gpuIdle.ambient<peak.ambient&&gpuIdle.cpu<peak.cpu)
 for(const key of ['cpu','gpu','ambient']){
  assert(idle[key]<peak[key]&&peak[key]<hot[key])
  assert(Math.abs(idle[key]-cooled[key])<1)
 }
 assert.equal(heatStatus(idle),'normal')
 assert.equal(heatStatus(peak),'normal')
 assert.equal(heatStatus(hot),o.compact?'normal':'hot')
 assert.equal(steps.find(t=>t.part==='mbfix').points.length,o.seating.length)
 assert.deepEqual([o.bw,o.bh],measurePart(preset.board).dims)
 assert(Math.abs(o.gpu[0]+o.len*.328-o.gpupwr[0])<1e-6)
 assert(o.gpu[0]+o.len/2<=o.R)
 if(o.compact){
  assert.deepEqual([o.bw,o.bh],[170,170])
  assert.deepEqual([o.W,o.H,o.D],[326,239,140])
 }else{
  assert.equal(o.feedCPU[0],o.eps[0])
  assert.equal(o.feedATX[1],o.atx[1])
  assert(o.feedATX[0]>o.left+o.bw)
  assert(o.baseExit<o.top-o.bh)
 }
}
const errors=check(p)
for(const part of ['psu','board','cooler'])assert(errors.some(e=>e.a===part))
const selected=(type,id)=>catalog[type].find(a=>a.id===id)
const fit={...p,board:selected('board','d17897afd15d3d9cb'),psu:selected('psu','d07ca613393da2ff4'),cooler:selected('cooler','d523dfc575f98d582')}
assert(fit.board?.itx&&fit.psu&&fit.cooler?.mm===240)
assert.deepEqual(check(fit),[])
assert(check({...fit,cooler:{...fit.cooler,front:true}}).some(e=>e.a==='cooler'))
const steps=practice(fit)
assert(steps.find(s=>s.part==='mbfix').points.length===4)
assert(steps.some(s=>s.part==='gpu'&&s.compact))
assert(steps.some(s=>s.part==='paste'))
for(const step of steps)if(step.point)assert(step.point.every(Number.isFinite))
const objects={group:(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}}
for(const f of ['box','mesh','circ','plane','torus','screw','glass','label','light','tex','vent'])objects[f]=()=>{}
const kit=caseTools(objects)
let count=0
for(const a of catalog.case){
 const o=coords(a),d=design(a),root=new T.Group()
 assert(rowOf(a).ready||measured(a)?.kind==='case',a.name)
 assert(d.build.dims.every(n=>Number.isFinite(n)&&n>0),a.name)
 const actions=practice({...desktop,case:a}).map(s=>s.part)
 for(const port of ['usb','usb2','typec'])assert.equal(actions.includes(port),d.switches.includes(port),a.name+' '+port)
 assert([o.W,o.H,o.D].every(n=>Number.isFinite(n)&&n>0))
 kit.io(root,o,d,0,0,true)
 const ports=root.userData.strips.flatMap(r=>r.ports)
 if(o.terra){
  assert.deepEqual(ports.map(e=>e.key),['power','usb','typec'])
  assert.deepEqual([o.W,o.H,o.D],[343,212,153])
 }else if(o.compact)assert.deepEqual(ports.map(e=>e.key),['power','typec','mic','audio','usb'])
 assert(ports.some(e=>e.key==='power'),a.name)
 for(const port of ports){
  const [x,y,z]=port.point.map(Math.abs)
  assert(x<o.R+13&&y<o.U+9&&z<o.Z+12,a.name)
 }
 count+=ports.filter(p=>p.key==='power').length
}
console.log({items:rows.length,ready:ready.length,fromPhoto:photo.length,schematic:simple.length,cases:catalog.case.length,aio:coolers.length,powerButtons:count,boards:catalog.board.length,rtx:rtxRows.length,pairs:catalog.case.length*rtxRows.length,presets:rigs.length})
