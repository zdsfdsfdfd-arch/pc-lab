import maps from './headers.json'

const kind=name=>/^CPU_FAN1?$/.test(name)?'cpu':/^(SYS|CHA)_?FAN/.test(name)?'fan':
 /PUMP|CPU_OPT|CPU_FAN2/.test(name)?'pump':/JRAINBOW|ARGB|^ADD|^D_LED/.test(name)?'argb':'rgb'

export function boardHeaders(board){
 const custom=board?.pinout
 const spec=custom?{ports:custom}:maps[board?.id]
 const mini=/itx/i.test(board?.spec||'')
 const [fans,argb,rgb,pump]=spec?.counts||[mini?1:2,1,0,1]
 const ports=spec?.ports||{CPU_FAN:[655,32]}
 if(!spec?.ports){
  if(pump)ports.AIO_PUMP=[765,32]
  const points=[[117,510],[891,32],[973,230],[790,967],[329,962],[543,966],[968,880],[480,40]]
  for(let i=0;i<fans;i++)ports[(/^(ASRock|ASUS)/i.test(board?.name)?'CHA_FAN':'SYS_FAN')+(i+1)]=points[i]||[960,300+70*(i-8)]
  for(let i=0;i<argb;i++)ports['ARGB_'+(i+1)]=[[946,92],[250,970],[943,142],[350,906]][i]||[800,920]
  for(let i=0;i<rgb;i++)ports['RGB_'+(i+1)]=[458+92*i,965]
 }
 const list=Object.entries(ports).map(([name,[u,v]])=>({name,kind:kind(name),u,v})).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}))
 return {list,src:spec?.src,status:custom?'Своя схема':spec?.ports?'По схеме платы':spec?.counts?'По спецификации · места примерные':'Учебная схема · нет данных'}
}

// Manufacturer diagrams have different page sizes. Coordinates in the data
// are thousandths of the PCB rectangle, measured from its upper left corner.
export function placeHeaders(o,b){
 const data=boardHeaders(b),{bw,bh,left,top,back}=o
 const used=o.seating.map(([x,y])=>[x,y,8,8])
 for(const [k,w,h] of [['eps',23,12],['atx',14,54],['audio',19,10],['usb2',19,10],['usb',30,10],['typec',18,10],['panel',21,10]]){
  used.push([o[k][0]-left,top-o[k][1],w,h])
 }
 used.push([76,top-o.slot,116,12],[o.m2x-o.ml/2,o.m2y,o.ml+12,22],[o.cx-left,top-o.cy,89,89])
 for(const d of o.dimm)used.push([d,83,8,148])
 for(const header of data.list){
  const {u,v}=header
  let best,dist=Infinity
  const x=Math.max(8,Math.min(bw-8,u*bw/1000)),y=Math.max(5,Math.min(bh-5,v*bh/1000))
  // Make room for the pin housing beside simplified DIMMs, mounting holes
  // and chassis connectors. Preserve the published corner or edge.
  for(let r=0;r<75&&r*r<=dist;r+=3){
   for(let dx=-r;dx<=r;dx+=3)for(let dy=-r;dy<=r;dy+=3){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r||dx*dx+dy*dy>=dist)continue
    const a=x+dx,c=y+dy
    if(a<7||a>bw-7||c<4||c>bh-4||used.some(([i,j,w,h])=>Math.abs(i-a)<w/2+7&&Math.abs(j-c)<h/2+4))continue
    best=[a,c];dist=dx*dx+dy*dy
   }
  }
  const [px,py]=best||[x,y]
  used.push([px,py,13,7])
  header.point=[left+px,top-py,back+10]
 }
 const type=k=>data.list.filter(h=>h.kind===k)
 const cpu=type('cpu')[0],fans=type('fan'),aux=type('pump')
 const pump=aux.find(t=>t.name.includes('PUMP'))||aux[0]
 if(cpu)o.cpufan=cpu.point
 if(pump)o.pump=pump.point
 // On boards without a pump header the training AIO uses a combined lead.
 else o.pump=o.cpufan
 if(fans.length)o.sysfan=fans[0].point
 o.headers={...data,cpu,pump,fans,argb:type('argb'),rgb:type('rgb')}
}
export const hubId='hub-sc790'
export const viaHub=n=>Number.isInteger(n)&&n>=101&&n<=106
export function hubCenter(o){
 return [o.compact?o.R-54:Math.min(o.R-58,o.left+o.bw+65),o.compact?o.B+47:o.top-o.bh*.53,-o.Z+4]
}
export function hubTarget(o,kind,n){
 const [x,y,z]=hubCenter(o)
 const i=n-101
 if(kind==='sata')return {name:'SATA Power · хаб',point:[x-35,y,z+12],kind}
 return {name:'SC790 · '+(kind==='fan'?'PWM ':'ARGB ')+(i+1),point:[x-40+i*16,y+(kind==='fan'?14:-14),z+12],kind}
}
export function fanPort(o,n,kind='fan'){
 if(viaHub(n))return hubTarget(o,kind,n)
 return o.headers[kind==='fan'?'fans':kind]?.[n-1]
}

export function headerSummary(board){
 const {list,src}=boardHeaders(board)
 if(!src&&!board.pinout)return 'Учебная схема разъёмов'
 const count=kind=>list.filter(h=>h.kind===kind).length
 return count('fan')+' × FAN · '+count('argb')+' × ARGB · '+count('rgb')+' × RGB'
}
