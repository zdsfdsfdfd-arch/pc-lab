import snapshots from './measurements.json'
export const measured=a=>snapshots[a?.url?.split('/')[4]]
// Nominal L/H/W in mm including feet. Mount limits are used for diagnosis,
// never to suppress a teaching exercise. Order on the panel is illustrative.
const full=[120,140,240,280,360],short=[120,140,240]
const cases=[
 [/enthoo pro (?:2|ii) server/,560,580,240,'fine',0,120,'brow','puuuuacr',503,195,[120,240,360],[120,140,240,280,360,420,480]],
 [/enthoo pro (?:2|ii)\b/,560,580,240,'fine',0,120,'brow','puuuuacrle',503,195,[120,240,360],[120,140,240,280,360,420,480]],
 [/stage 450 tg/,479,533,239,'panorama',3,120,'top','puuca',450,175,full,[]],
 [/tr a70\b/,450.8,477,289.5,'panorama',0,120,'rail','pauuc',420,168.4,[],[]],
 [/h6 flow\b/,415,435,287,'panorama',3,120,'foot','puuca',365,163,full,[]],
 [/h9 flow.*2025/,481,506,315,'panorama',3,140,'top','puuca',459,165,[...full,420],[]],
 [/mag pano 100r pz/,518.7,482,290,'panorama',3,120,'column','pcuual',380,166,[120,240,360],[]],
 [/cg530 4f\b/,440,399,285,'panorama',3,120,'top','puuba',410,160,full,[]],
 [/cg530\b/,440,399,285,'panorama',0,120,'top','puuba',410,160,full,[]],
 [/king 65 pro/,450,462,245,'panorama',2,120,'bank','plauuc',435,187,full,[]],
 [/king 95\b(?! pro| ultra| mega)/,475,442,300,'panorama',0,140,'bank','plamuuc',420,175,full,[]],
 [/fractal.*north\b(?! xl| rc)/,447,469,215,'wood',2,140,'top','puucam',355,170,short,full],
 [/\b4000d airflow\b(?! .*rs| .*rgb)/,453,466,230,'fine',1,120,'top','pucar',360,170,[...short,280],full],
 [/ap202\b/,440.5,459.4,235.6,'panorama',2,120,'top','puuca',420,175,[120,240,360],[]],
 [/ch160\b(?! plus| mesh)/,336,283.5,200,'fine',0,120,'rail','uuacp',305,172,[],[]],
 [/ch370\b/,413,431,215,'ribs',0,120,'top','puua',378,165,short,full],
 [/cc560 mesh (?:argb )?v2\b/,432,483,215,'fine',3,120,'top','pruua',370,165,[...short,280],full],
 [/king 95 pro/,475,442,300,'panorama',2,140,'bank','plamuuc',420,175,full,[]],
 [/air 903 max/,478,493,230,'fine',3,140,'top','prluucma',400,180,full,full],
 [/o11 dynamic evo rgb/,478,471,290,'panorama',0,120,'dual','puuca',455.7,167,[240,360,420],[]],
 [/o11 dynamic evo\b(?! xl)/,465,459,285,'panorama',0,120,'dual','puuca',426,167,[280,360],[]],
 [/fractal.*terra\b/,343,218,153,'terra',0,120,'foot','puc'],
 [/cc560 (?:argb )?v2\b/,432,483,215,'stripe',3,120,'top','pruba',320,165,short,full],
 [/ch360\b/,428,431,215,'fine',2,140,'top','puacl',378,165,short,full],
 [/ch560\b(?! (?:r|se) )/,458,471,230,'fine',3,140,'top','puacl',380,175,full,full],
 [/montech xr\b(?! (?:wood|mini|lite|m|mesh|air) )/,450,455,230,'panorama',2,120,'top','prmauuc',420,175,[120,140,240,360],[]],
 [/a3 matx|a3 m atx/,443,321.5,194,null,0,120,'foot','uucmap',415,165,[240,360],[]],
 [/ap201\b/,460,350,205,'fine',0,120,'brow','cupuma',338,170,full,[]],
]
const normalize=s=>String(s||'').toLowerCase().replace(/[_.\-\/ ]+/g,' ').trim()
export const detailsOf=a=>{
 const names=[a.name].map(normalize)
 return cases.find(([pattern])=>names.some(n=>pattern.test(n)))
}
export function applyClearances(a){
 const row=detailsOf(a)
 if(!row)return
 const [,,,,,,,,,limit,high,top,front]=row
 if(limit)Object.assign(a,{limit,high})
 if(top)a.mounts={top,front}
 if(/\bch160\b(?! plus| mesh)/i.test(a.name)){a.itxOnly=true;a.atxPower=true;a.mini=true}
 if(/\bch3[67]0\b/i.test(a.name))a.gpuWithRadiator=320
 if(/fractal.*north/i.test(a.name)&&limit===355)a.gpuWithRadiator=300
 if(limit&&/GPU до/.test(a.spec))a.spec=a.spec.replace(/GPU до \d+/, 'GPU до '+limit)
}
// Observations of the main DNS product photo. The same design is kept for
// every camera and in the no-network build, even if a later scan times out.
const kinds={
 '0':['plain'],s:['plain','metal'],o:['bay','metal','brow'],h:['fine','holes'],n:['fine'],
 '1':['fine',null,null,1],'2':['fine',null,null,2],'3':['fine',null,null,3],
 g:['tinted'],p:['panorama','glass',null,0],d:['panorama','glass',null,2],
 t:['panorama','glass',null,3],x:['panorama','glass',null,2],w:['wood'],e:['ribs'],
 a:['chamfer'],v:['diode'],i:['screen'],r:['fine','holes'],'6':['chamfer',null,null,2],
 '7':['chamfer',null,null,3],'8':['ribs',null,null,3],'9':['honey',null,null,3]
}
const lim=(n,a,b)=>Math.min(b,Math.max(a,n))
export function refineCase(a,m,spec,existing){
 const p=measured(a),row=detailsOf(a)
 if(!row&&!p)return m
 if(m.family==='a4'||m.source==='custom')return m
 const name=m.name
 const mark=p?.mark||'',kind=kinds[mark]
 const locked=/^(?:terra|ridge|pillar|era|tr100|vision|north|miniDeck|ap201|cube|portable|nas|vertical|upright)$/.test(m.family)
 if(kind&&!existing&&!locked){
  const [style,side,where,n]=kind
  if(style&&!(m.style==='wood'&&style==='ribs'))m.style=style
  if(side)m.side=side
  if(where&&m.where==='top')m.where=where
  if(m.where==='top'&&p.io?.score>48&&m.style!=='panorama')m.where=p.io.loc
  if(n!=null)m.count=n
  if(mark==='x')m.deck=3
  if(mark==='r')m.handle=true
  if(mark==='i'&&m.low)m.where='bank'
  if('gn'.includes(mark)&&m.amount===null)m.count=m.rgb?3:0
  if('sg'.includes(mark)&&m.amount===0)m.count=0
  if(m.style==='panorama'&&m.amount!=null&&n>0)m.count=Math.min(m.amount,n)
  if('dt23g7896x'.includes(mark))m.rgb=m.rgb||/rgb|подсветк|вентилятор.{1,6}цвет/.test(spec)
  if(!m.amount&&n>0)m.amount=n+1+(m.deck||0)
  if(m.amount!=null)m.rear=m.amount>(m.count||0)+(m.deck||0)
 }
 if(p&&!m.fixed&&!row){
  const [d,h,w]=m.dims
  const [dr,wr]=p.proportions||[]
  const width=wr?lim(wr*h,w*.83,w*1.2):w
  const depth=dr?lim(dr*h,d*.8,d*1.2):d
  const k=lim(p.aspect*h/Math.hypot(d,w),.8,1.15)
  // Small changes only: perspective on a single image is underdetermined.
  m.dims=[Math.round(d*.62+depth*.38+d*(k-1)*.16),Math.round(h*(1-(k-1)*.20)),Math.round(w*.59+width*.41)]
 }
 if(row){
  const [,l,h,w,style,count,dia,where]=row
  m.dims=[l,h-16,w];m.fixed=true
  if(style)m.style=style
  m.count=count;m.diameter=dia;m.where=where
  m.rear=count>0||/ap201|ch370/.test(name)
  if(/enthoo pro/.test(name)){m.slots=11;m.side=/es620pc/.test(name)?'metal':'glass'}
  if(/h6 flow|fractal.*north/.test(name))m.rear=false
  if(/h[69] flow/.test(name)){m.diagonal=true;m.deck=/rgb\+/.test(a.name.toLowerCase())?3:0}
  if(/tr a70/.test(name)){
   m.deck=/fan5|af5/.test(name)||m.amount===5?3:0
   m.rear=!!m.deck;m.twoRear=m.rear;m.roofGlass=true
  }
  if(/king 95|ap202/.test(name))m.roundGlass=true
  if(/ap202/.test(name)&&!/argb/.test(name)){m.count=0;m.rear=false}
  if(/mag pano|stage 450|cg530 4f|king 65 pro/.test(name))m.rgb=true
  if(/king 95 pro/.test(name)){m.deck=3;m.rgb=true}
  if(/air 903 max|cc560 mesh/.test(name))m.rgb=true
  if(/ch[35]60/.test(name))m.side='split'
  if(/ch[35]60|montech xr|cc560 argb/.test(name))m.rgb=true
  if(/ap201/.test(name))m.side=/glass|tempered|\btg\b/.test(name)?'glass':'holes'
  if(/a3 m/.test(name)){m.side='holes';m.style=/wood/.test(name)?'wood':'plain'}
 }
 m.mark=mark;m.photometry=p
 if(m.style==='panorama'&&/curved|tg3 curve|cg530u|jonsbo.*tk/.test(name))m.roundGlass=true
 m.panoramic=m.style==='panorama'
 m.dual=m.panoramic&&(m.dual||mark==='x'||m.dims[2]>=264)
 if(m.dual&&!m.fixed&&m.dims[2]<253)m.dims[2]=m.mini?265:283
 m.source=row?'custom':p?'reviewed':m.source
 return m
}
const socket={p:'power',r:'reset',a:'audio',m:'mic',c:'typec',u:'usb',b:'usb2',l:'led',e:'effect'}
export function portsFor(a,m,loc,switches,cap,spec){
 const row=detailsOf(a)
 if(row){
  const keys=Array.from(row[8],c=>socket[c])
  return {loc:row[7],switches:keys,cap:/ch[35]60|cc560/.test(m.name)?'square':cap}
 }
 const p=m.photometry
 if(!p)return {loc,switches,cap}
 const raw=spec.toLowerCase()
 if(/usb|type-a/.test(raw)&&!['dual','corner'].includes(loc)){
  const slow=/usb\s*2\.0/.test(raw),fast=/usb\s*3[.\d ]*(?:gen [\dx ]*)?(?:type[ -]?a|тип а)/.test(raw)
  const count=lim(+(raw.match(/(\d)\s*[xх×]\s*usb/i)?.[1])||0,0,4)
  const base=switches.filter(k=>!['typec','usb','usb2'].includes(k))
  const pos=Math.max(0,switches.findIndex(k=>k==='usb'||k==='typec'))
  const n=count||(slow&&fast?2:m.hasC&&!fast&&!slow?0:Math.max(1,switches.filter(k=>k==='usb').length))
  const sockets=Array.from({length:n},(_,i)=>slow&&(!fast||i===n-1)?'usb2':'usb')
  if(m.hasC)sockets.push('typec')
  base.splice(pos,0,...sockets)
  switches=base
 }
 return {loc,switches,cap}
}
