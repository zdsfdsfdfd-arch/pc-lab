// Two different host combinations per catalogue entry. Never discard a model
// merely because no retail motherboard in the training set supports it.
export function configurations({catalog,rowOf,byKey,check,positionFor,keys}){
 const out=[],used=new Set(),ready=Object.values(catalog).flat().filter(a=>rowOf(a).ready)
 const cases=['d5e8a2705e4dced20','df384ad3adb00d9cb','d92e705ed050eed20','d4f8840dbe4deed20']
 const setups=[['14_0','23_0','47_0'],['13_0','16_0','27_0'],['14_2','23_0','47_2'],['dafd5377da6df3332','28_0','45_0']]
 const video=['51_0','rtxrtx4060ventus2xblack8goc','rtxrtx3060tiventus2x8gocv1lhr','76_0','35_0','rtxrtx4070ventus2x12goc']
 const disks=['34_0','38_0','31_0','d39779619c38e0fd2']
 for(const [i,a] of ready.entries()){
  for(let j=0;j<2;j++){
   const k=a.type,n=i+j,server=k==='cooler'&&/PCCOOLER LR/i.test(a.name)
   let [board,cpu,ram]=setups[n%4]
   let box=cases[(i+2*j)%4],psu=j?'36_0':'30_0',gpu=video[n%video.length],cooler=j?'21_0':'26_0',ssd=disks[n%4]
   if(k==='ram') [board,cpu,ram]=setups[j*2]
   if(k==='cpu') [board,cpu,ram]=[j?'dfbde97c45eaed9cb':'13_0',a.id,'27_0']
   if(k==='board') [board,cpu,ram]=[a.id,a.socket==='AM5'?'23_0':j?'28_0':'15_0',a.socket==='AM5'?(j?'47_0':'47_2'):(j?'27_0':'45_0')]
   if(k==='gpu'){
    if(a.dim3?.[2]>65)[board,cpu,ram]=setups[j?3:0]
    box=j?'df384ad3adb00d9cb':'d5e8a2705e4dced20'
    psu=(a.power||0)>750?'dcac54cc06990ed20':(a.power||0)>650?'36_0':psu
    if(j)cooler='dd93f75601bffd582'
   }
   if(k==='case'){
    if(a.mini)[board,cpu,ram]=setups[j?2:1]
    gpu=video[(i+j)%3]
    if(a.itxOnly){
     board=j?'d17897afd15d3d9cb':'d05b99a9b4952ed20';cpu='23_0';ram=j?'47_0':'47_2'
     psu='d07ca613393da2ff4';gpu=j?video[1]:video[0]
     cooler=a.a4h2o?'d523dfc575f98d582':'d987b388bdfaad21a'
    }else if(j&&a.mounts?.top.includes(240))cooler='d523dfc575f98d582'
   }
   if(k==='cooler'){
    if(a.aio){[board,cpu,ram]=setups[j?2:0];gpu=video[j];box=a.mm>=420?(j?'d6a2fa46327b43332':'d6a2fa46127b43332'):(j?'d92e705ed050eed20':'d5e8a2705e4dced20')}
    if(a.mm===420&&!j)box='df384ad3adb00d9cb'
   }
   let ids=[box,board,cpu,cooler,ram,gpu,ssd,psu,null,null,null]
   ids[keys.indexOf(k)]=a.id
   const p=byKey(ids)
   if(!keys.slice(0,8).every(k=>p[k]))throw Error('Missing component '+ids)
   let {front}=positionFor(p,!!j&&k==='cooler')
   if(p.cooler.aio)p.cooler={...p.cooler,front}
   const issues=check(p)
   if(server&&!issues.some(x=>x.a==='cooler'))throw Error('Server sockets passed on desktop')
   const key=ids.join('|')+front
   if(used.has(key)) {
    const alt=k==='ssd'?5:6
    const choices=alt===5?video:disks
    ids[alt]=choices.find(v=>!used.has(ids.map((value,index)=>index===alt?v:value).join('|')+front)&&v!==ids[alt])
    if(!ids[alt])throw Error('Duplicate '+key)
   }
   used.add(ids.join('|')+front)
   out.push({i,j,id:a.id,name:a.name,k,ids,front,server,issues:issues.map(v=>v.why)})
  }
 }
 return out
}
