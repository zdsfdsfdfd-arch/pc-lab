import {validImg,pictureUrl} from './profile'
import {parts,keys,catalog,storeExtra,titles,dimensions} from './parts'
import {parseTable,matchTable,stamp as stampDate,item as makeItem} from './mapdb.cjs'
const sections={fan:'17a9cf0216404e77/ventilatory-dla-korpusa',disk:'17a8914916404e77/zestkie-diski-35',sata:'8a9ddfba20724e77/ssd-nakopiteli',case:'17a89c5616404e77/korpusa',board:'17a89a0416404e77/materinskie-platy',cpu:'17a899cd16404e77/processory',cooler:'17a9cc2d16404e77/kulery-dla-processorov',aio:'17a9cc9816404e77/sistemy-zidkostnogo-ohlazdenia',ram:'17a89a3916404e77/operativnaa-pamat-dimm',gpu:'17a89aab16404e77/videokarty',ssd:'dd58148920724e77/ssd-m2-nakopiteli',psu:'17a89c2216404e77/bloki-pitania',paste:'17a9cccc16404e77/termointerfejsy'}
const web=window.chrome?.webview
const base='https://www.dns-shop.ru',hour=3600000,code=u=>u?.match(/^https:\/\/www\.dns-shop\.ru\/product\/([0-9a-f]{8,})\/[a-z0-9_-]+\/?$/i)?.[1]
const index=new Map(Object.values(parts).map(a=>[code(a.url),a]))
let db,partsNow=()=>[],notify=()=>{},timer,job,paused=false,checked=new Set(),nextPrices=0,queue=[],stamp=0
export let feed={available:!!web,city:'',updated:0,text:web?'Подключение к DNS':'Встроенный каталог',pages:0,stale:false}
const clean=x=>String(x||'').replace(/[<>&"\\]/g,'').replace(/\s+/g,' ').trim()
export function parseCard(row,section){
 const key=code(row.url),price=Number(row.price)
 if(!key||!Number.isInteger(price)||price<=0||price>100000000)return
 const type=section==='aio'?'cooler':section
 if(!keys.includes(type))return
 let full=clean(row.title).slice(0,440),raw=clean(full+' '+(row.desc||'')).slice(0,2700)
 if(full.length<3)return
 let name=full.split(' [')[0].replace(/^(Корпус |Материнская плата |Кулер для процессора |Система охлаждения |Процессор |Оперативная память |Видеокарта |Блок питания |Термопаста )/i,'').trim().slice(0,120)
 if(type==='paste'&&!/термопаста/i.test(full))return
 let a={id:'d'+key,type,price,full,name,url:row.url,live:true,brand:name.split(' ')[0].slice(0,22),white:/бел[аы]|white|\bWH\b/i.test(name),rgb:/rgb/i.test(raw)}
 let text=raw.replace(/LGA\s*[- ]?/gi,'LGA '),m=re=>text.match(re)?.[1],num=re=>Number(m(re)?.replace(',','.'))||null
 let socket=m(/\b(AM[2345]\+?|LGA \d{3,4}(?:-v\d)?|sTRX4|TR4|FM2)\b/i)?.toUpperCase()
 let mem=m(/\b(DDR[2-6])\b/i)?.toUpperCase()
 let gb=num(/(\d+)\s*ГБ/i),fans=num(/(\d)\s*(?:шт\.?\s*)?(?:вентилятор|x 1[24]0 мм)/i)
 let params=[]
 switch(type){
 case 'cpu':Object.assign(a,{socket,intel:/intel/i.test(name),tdp:num(/(?:TDP|тепловыделение)[^\d]{0,14}(\d+)\s*Вт/i)});params=[socket,a.tdp&&a.tdp+' Вт'];break
 case 'board':{
  let small=/micro[- ]?atx|mATX|mini-ITX/i.test(text),standard=/standard-atx|\bATX\b/i.test(text)
  Object.assign(a,{socket,mem,atx:!small&&standard,unknownSize:!standard&&!small,series:name.split(' ').slice(1).join(' '),panel:/^msi/i.test(name)?'JFP1':'PANEL'})
  params=[socket,mem,small?'Компактная':standard?'ATX':''];break}
 case 'ram':Object.assign(a,{mem,gb,count:num(/[Гг][Бб]\s*[xх×]\s*(\d)/)||1});params=[mem,gb&&gb+' ГБ'];break
 case 'ssd':Object.assign(a,{gb:gb||1000*num(/(\d+)\s*ТБ/i),model:name.split(' ').slice(2).join(' ').slice(0,22),brand:name.replace(/^.*?накопитель /i,'').split(' ')[0]});params=['M.2',a.gb&&a.gb+' ГБ',m(/(22[48]0|2230|22110)/)];break
 case 'case':Object.assign(a,{details:clean(row.desc||'').slice(0,1200),xr:/XR|панорам|aquarium|CG5|KING 95|CRYSTAL/i.test(raw),total:fans,limit:num(/(?:длина видеокарты|видеокарт[аы] до)[^\d]{0,9}(\d+)\s*мм/i),high:num(/(?:высота кулера|кулер до)[^\d]{0,9}(\d+)\s*мм/i),mini:/micro-atx|mini-itx/i.test(text)&&!/standard-atx/i.test(text)&&/форм-фактор плат/i.test(text),unknownSize:!/форм-фактор плат|standard-atx/i.test(text)});params=[m(/(Mini-Tower|Mid-Tower|Full-Tower)/i),a.limit&&'GPU до '+a.limit+' мм'];break
 case 'cooler':{
  let aio=section==='aio'||/^Система охлаждения/i.test(full),sockets=[...new Set(text.match(/AM[2345]\+?|LGA \d{3,4}/g)||[])]
  const count=/три секции/i.test(text)?3:/две секции/i.test(text)?2:/одна секция/i.test(text)?1:0
  let fanSize=num(/(120|140|92)\s*(?:мм|х|x)/)||120
  let mm=aio?(count?fanSize*count:num(/(120|140|240|280|360|420)(?!\d)/)):null
  Object.assign(a,{aio,mm,fanSize,sockets,height:aio?null:num(/высота[^\d]{0,10}(\d{2,3}) мм/i)})
  params=[aio?'СЖО':'Воздушное',mm&&mm+' мм',sockets.join(' / ')];break}
 case 'gpu':{
  let pins=m(/(\d\s*x\s*8 pin|16 pin|8 pin|6 pin)/i)
  Object.assign(a,{label:/Radeon|RX \d/i.test(name)?'RADEON':/Intel/i.test(name)?'ARC':'GEFORCE',length:num(/(?:длина|длина видеокарты)[^\d]{0,9}(\d{2,3}(?:[.,]\d)?)\s*мм/i),power:num(/(?:блока питания|БП)[^\d]{0,10}(\d{3,4})\s*Вт/i),pins:/без доп|питани[ея]\s*[:-]\s*нет/i.test(raw)?'нет':pins||null,fans:fans||(/Trio|X3|triple/i.test(name)?3:2),ref:true})
  params=[gb&&gb+' ГБ',a.length&&a.length+' мм',pins];break}
 case 'psu':Object.assign(a,{watt:num(/(\d{3,4})\s*Вт/i),cert:m(/80 PLUS\s*(Gold|Bronze|Silver|Titanium|Platinum)/i)||'ATX'});params=[a.watt&&a.watt+' Вт',a.cert];break
 case 'paste':params=[m(/(\d+(?:[,.]\d+)?\s*г)\b/i)];break
 }
 a.spec=params.filter(Boolean).join(' · ')||clean(row.desc||full.slice(name.length)).slice(0,110)||titles[type]
 return a
}
function record(a){
 if(!code(a.url)||!keys.includes(a.type)||!a.id||(!a.mapped&&(!Number.isInteger(a.price)||a.price<=0)))return
 let old=index.get(code(a.url))
 if(old){
  if(validImg(a.photo))old.photo=a.photo
  if(old.type==='case'&&a.details){
   old.details=a.details
   for(const k of ['high','limit','total'])if(a[k]>0&&!old[k])old[k]=a[k]
  }
  if(a.live&&a.detail&&old.mapped&&!old.tracker&&old.type==='case'){
   old.full=a.full;old.name=a.name+(old.white?' белый':old.url.includes('cernyj')?' чёрный':'')
   old.sku=a.full.match(/\[([^\]]+)\]/)?.[1]||old.sku
  }
  if(old.mapped&&a.mapped&&a.name){old.name=a.name;old.full=a.full;old.socket=a.socket||old.socket;old.mem=a.mem||old.mem}
  if(old.live&&a.live&&a.detail)for(let [k,v] of Object.entries(a))if(v&&(!Array.isArray(v)||v.length))old[k]=v
  if(a.tracker&&(!old.asof||stampDate(a.asof)>=stampDate(old.asof)))Object.assign(old,{price:a.price,asof:a.asof,refLink:a.refLink,available:a.available,tracker:a.tracker,checkedAt:a.checkedAt})
  else if(a.updated)Object.assign(old,{price:a.price,updated:a.updated,city:a.city,tracker:null,asof:null,refLink:null,available:true})
 }else{storeExtra(a);index.set(code(a.url),a);verify=null}
 if(old)dimensions(old)
 return old||a
}
function save(name,value){
 if(!db)return
 let t=db.transaction('data','readwrite')
 t.objectStore('data').put(value,name)
 t.onabort=()=>{feed.stale=true;feed.text='Не удалось сохранить обновление';notify()}
}
function persist(){save('state',{revision:4,stamp,queue,feed,nextPrices,paused})}
export async function restore(){
 if(!web)return
 await new Promise((resolve,reject)=>{
  let req=indexedDB.open('pc-lab-shop',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('data')
  req.onerror=req.onblocked=reject
  req.onsuccess=()=>{
   db=req.result;let t=db.transaction('data').objectStore('data'),q=t.getAll()
   q.onsuccess=()=>{for(let a of q.result)if(a.feed){({stamp,queue,nextPrices,paused}=a);Object.assign(feed,a.feed);if(a.revision!==4){queue=[];stamp=0;nextPrices=0;feed.pages=0;feed.mapsAt=0}}else record(a);resolve()}
   q.onerror=reject
  }
 })
}
let fallbackUntil=0,verify=null,viewed=null,tablePending=0,tableDeadline=0
function mayUpdate(a,row){
 if(!a||a.custom||!row||!/^\d\d\.\d\d\.20\d\d$/.test(row[4]))return false
 let t=stampDate(row[4])
 if(a.asof&&stampDate(a.asof)>t)return false
 if(a.updated&&+new Date(a.updated).toISOString().slice(0,10).replaceAll('-','')>=t)return false
 return true
}
function cacheQuote(a,result){
 const fresh=makeItem([code(a.url),slug(a),result])
 if(a.mapped&&fresh&&!a.tracker&&!a.updated){
  const prev={socket:a.socket,mem:a.mem}
  Object.assign(a,fresh);dimensions(a)
  if(prev.socket&&!a.socket)a.socket=prev.socket
  if(prev.mem&&!a.mem)a.mem=prev.mem
 }
 Object.assign(a,{price:result[3],asof:result[4],tracker:result[0],available:result[5],refLink:result[6],updated:0,city:'',checkedAt:Date.now(),searchText:null})
 feed.priceChecked=Date.now();save(a.id,a)
}
function tableTick(){
 if(!web||paused||feed.open||!feed.priceSweep||Date.now()<(feed.tableDue||0))return
 if(tablePending&&Date.now()<tableDeadline)return
 if(tablePending){tablePending=0;feed.tblError=true;feed.tableActive=false;feed.tableDue=Date.now()+hour;persist();notify();return}
 if(feed.tblDone){
  feed.tblPage=0;feed.tblCount=0;feed.tblMatches=0;feed.tblDone=false
 }
 tablePending=(feed.tblPage||0)+1;tableDeadline=Date.now()+40000;feed.tableActive=true
 web.postMessage('table:'+tablePending)
}
function sweep(){
 feed.priceSweep=true
 tableTick()
}
function tableResult(data){
 if(paused||!tablePending||data.table!==tablePending)return
 tablePending=0
 const rows=parseTable(data.body||'')
 if(!data.total||!rows.length){
  feed.tblError=true;feed.tableActive=false;feed.tableDue=Date.now()+2*hour
  persist();notify();return
 }
 verify??=matchTable([...index.entries()].filter(([id])=>id).map(([id,p])=>[id,slug(p)]))
 let changed=0
 for(let row of rows){
  const id=verify(row),a=id&&index.get(id)
  if(!mayUpdate(a,row)||a.asof===row[4]&&a.price===row[3]&&a.available===row[5])continue
  cacheQuote(a,row);changed++
 }
 feed.tblError=false;feed.tblPage=data.table
 feed.tblCount=Math.max(data.total,feed.tblCount||0)
 feed.tblMatches=(feed.tblMatches||0)+changed;feed.tblDone=feed.tblPage>=feed.tblCount
 feed.tableActive=!feed.tblDone
 feed.tableDue=Date.now()+(feed.tblDone?24*hour:19500)
 persist();notify(!!changed)
}
function slug(a){return a.url.split('/')[5]}
function searchName(a){
 const sku=a.sku||a.full.match(/\[([^\]]+)\]/)?.[1]
 let name=sku||a.name.replace(/ (?:черный|белый|черная|белая)$/i,'').trim()
 if(a.mapped&&!a.tracker&&!sku)name=name.split(' ').slice(0,5).join(' ')
 return name.substring(0,144)
}
function beginPriceFallback(status){
 if(paused)return
 job=null;fallbackUntil=Date.now()+2*hour;feed.direct=status||0;feed.running=true;feed.stale=false;feed.matches=0
 feed.text='DNS · сверка с PCstonks';sweep();notify();schedule(30)
}
function handlePublic(data){
 if(data.table){tableResult(data);return true}
 if(data.mapsError){feed.mapsError=true;notify();return true}
 if(data.products){
  if(paused)return true
  let added=0
  for(let pair of data.products){
   if(index.has(pair[0])||!/^[\da-f]{16}$/.test(pair[0])||!/^[-a-z0-9]+$/.test(pair[1]))continue
   let obj=makeItem(pair)
   if(obj){index.set(pair[0],obj);storeExtra(obj);save(obj.id,obj);added++}
  }
  feed.mapsPage=data.number;feed.mapsCount=data.total;feed.mapsError=false
  if(data.total===data.number)feed.mapsAt=Date.now()
  if(added)verify=null
  persist();notify(!!added);return true
 }
 if(!data.mirror)return false
 if(paused||!job?.mirror||job.query!==data.query)return true
 clearTimeout(timer)
 const a=job.a;job=null;checked.add(a.url)
 verify??=matchTable([...index.entries()].filter(([id])=>id).map(([id,p])=>[id,slug(p)]))
 let result=parseTable(data.body).filter(r=>verify(r)===code(a.url)).sort((x,y)=>stampDate(y[4])-stampDate(x[4]))[0]
 if(mayUpdate(a,result)){
  cacheQuote(a,result)
  feed.matches++;feed.lastSeen=a.name
 }
 feed.text='PCstonks · совпадений '+feed.matches
 persist();notify(!!result);schedule(2000);return true
}
function schedule(ms){clearTimeout(timer);timer=setTimeout(run,ms)}
function stop(msg){job=null;feed.stale=true;feed.text=msg;feed.running=false;persist();notify();schedule(hour)}
function skipPage(){
 const item=queue.shift()
 if(item&&!item.retried)queue.push({...item,retried:true})
 else if(item)feed.gaps=(feed.gaps||0)+1
 if(!queue.length)stamp=Date.now()
 feed.text='Не удалось прочитать страницу DNS'
 persist();notify();schedule(7500)
}
function run(){
 if(!web||paused||job||feed.open)return
 let now=Date.now()
 if(now<fallbackUntil){
  let a=[...partsNow(),viewed].find(a=>a&&code(a.url)&&!checked.has(a.url))
  if(!a){feed.text='PCstonks · проверено '+feed.matches+' из '+partsNow().length;feed.running=false;persist();notify();schedule(60000);return}
  job={mirror:true,a,query:searchName(a)}
  feed.running=true;web.postMessage('price:'+job.query)
  clearTimeout(timer);timer=setTimeout(()=>{job=null;checked.add(a.url);schedule(2300)},37500);return
 }
 if(!queue.length&&now>=stamp+24*hour){
  queue=Object.keys(sections).map(s=>({s,p:1}));feed.pages=0;feed.gaps=0;feed.cards=0
 }
 if(now>=nextPrices){checked.clear();feed.direct=null;nextPrices=now+2*hour}
 let product=[...partsNow(),viewed].find(a=>a&&code(a.url)&&!checked.has(a.url)&&(!a.updated||a.updated<now-2*hour||a.city!==feed.city))
 if(viewed&&code(viewed.url)&&!checked.has(viewed.url)&&(!viewed.updated||viewed.updated<now-2*hour||!pictureUrl(viewed)))product=viewed
 if(!product&&viewed&&document.querySelector('#matches')){
  const candidates=[...document.querySelectorAll('#matches [data-pic]')].filter(el=>{
   const r=el.getBoundingClientRect()
   return r.bottom>0&&r.top<window.innerHeight
  }).map(el=>parts[el.dataset.pic]).filter(a=>a&&!a.custom&&!pictureUrl(a)&&code(a.url)&&!checked.has(a.url))
  if(candidates.length&&(!feed.lastPhoto||now-feed.lastPhoto>19000)){product=candidates[0];feed.lastPhoto=now}
 }
 if(product)job={s:product.aio?'aio':product.type,url:product.url,p:0}
 else if(queue.length){
  let {s,p}=queue[0];job={s,p,url:base+'/catalog/'+sections[s]+'/'+(p===1?'':'?p='+p)}
 }else{
  feed.text=feed.gaps?'Часть каталога недоступна':'Сканирование завершено';feed.running=false;persist();notify();schedule(60000);return
 }
 feed.text=job.p?'Каталог · стр. '+job.p+' · '+(job.s==='aio'?'СЖО':job.s==='sata'?'SSD SATA':titles[job.s]):'Проверяю цены сборки'
 feed.running=true;notify()
 web.postMessage(job.url)
 clearTimeout(timer);timer=setTimeout(()=>stop('Нет ответа от DNS'),41000)
}
export function sync(action){
 if(!web)return
 if(action==='pause'){paused=true;tablePending=0;feed.tableActive=false;job=null;web.postMessage('stop');clearTimeout(timer);feed.text='Обновление приостановлено';feed.running=false;persist();notify();return}
 if(action==='city'){feed.open=true;clearTimeout(timer);job=null;web.postMessage('city');return}
 if(action==='changed'){if(!paused&&!job&&!feed.stale)schedule(900);return}
 paused=false;feed.stale=false;nextPrices=0;if(feed.tblError)feed.tableDue=0;tableTick();stamp=0;feed.pages=0;queue=[];job=null;fallbackUntil=0;checked.clear();web.postMessage('maps');run()
}
export function requestPrice(a){
 viewed=a;if(!web||paused||job||feed.open||!a||pictureUrl(a)&&a.updated&&Date.now()-a.updated<2*hour)return
 schedule(1500)
}
export function startSync(getParts,refresh){
 if(!web)return
 partsNow=getParts;notify=refresh
 feed.open=false;feed.running=false;feed.tableActive=false
 web.addEventListener('message',({data})=>{
  if(handlePublic(data))return
  if(data.closed){feed.open=false;sync('now');return}
  if(!job||job.mirror)return
  clearTimeout(timer)
  let {code:status,page}=data,{url,s,p}=job
  job=null
  if(paused)return
  if([401,403,429].includes(status))return beginPriceFallback(status)
  if(!status||status>=500)return beginPriceFallback(status)
  if(!p&&page?.items?.length&&page.path!==new URL(url).pathname){
   const product=index.get(code(url)),row=page.items[0]
   if(product&&code(row.url)&&slug(product)===slug(row)&&validImg(row.photo)){
    product.photo=row.photo;save(product.id,product);notify(true)
   }
  }
  if(!page?.items?.length||page.path!==new URL(url).pathname||p&&page.page!==p){
   if(p)return skipPage()
   checked.add(url);feed.missed=(feed.missed||0)+1;schedule(5800);return
  }
  if(page.city&&feed.city&&clean(page.city)!==feed.city){queue=[];stamp=0;nextPrices=0;feed.pages=0}
  if(page.city)feed.city=clean(page.city)
  let count=0,prices=0
  for(let row of page.items){
   if(!code(row.url))continue
   let prev=index.get(code(row.url))
   const photo=validImg(row.photo)?row.photo:null
   if(photo&&prev){
    prev.photo=photo
    if(!p&&!row.price){save(prev.id,prev);count++;continue}
   }
   if(p&&(!row.price||['disk','fan','sata'].includes(s))){
    if(s==='paste'&&!/термопаста/i.test(row.title))continue
    let obj=prev||makeItem([code(row.url),slug(row)],s==='sata'?'disk':s)
    if(!obj)continue
    if(!prev){index.set(code(obj.url),obj);storeExtra(obj);verify=null}
    if(obj.mapped){
     let name=clean(row.title).split(' [')[0]
     const color=clean(row.title).match(/\]\s+((?:бел|ч[её]рн|сер|серебрист|красн|зелен|син|розов)[а-яё]+)(?:\s|$)/i)?.[1]
     if(color)name+=' '+color
     else if(obj.type==='case'&&!/белый|ч[её]рный|black|white/i.test(name))name+=obj.white?' белый':obj.url.includes('cernyj')?' чёрный':''
     if(name&&name.length<170){obj.full=name;obj.name=name.replace(/^(Корпус|Процессор|Видеокарта|Материнская плата|Кулер для процессора|Система охлаждения|Оперативная память|Блок питания|Термопаста|Вентилятор) /,'');obj.searchText=null}
     if(obj.type==='cpu'||obj.type==='board'){
      obj.socket=String(row.desc||'').match(/\b(AM[345]|LGA (?:1151|1200|1700|1851))\b/i)?.[1]||obj.socket
      if(obj.type==='board')obj.mem=String(row.desc||'').match(/DDR[345]/)?.[0]||obj.mem
     }
    }
    if(Number.isInteger(row.price)&&row.price>0){Object.assign(obj,{price:row.price,city:feed.city,updated:Date.now(),tracker:null,asof:null,refLink:null});prices++}
    if(photo)obj.photo=photo
    save(obj.id,obj);count++;continue
   }
   let a=parseCard(row,s)
   if(!a)continue
   if(photo)a.photo=photo
   a.updated=Date.now();a.city=feed.city;a.detail=!p
   let stored=record(a)
   if(stored){save(stored.id,stored);count++;prices++}
  }
  if(!count&&p&&s!=='paste')return skipPage()
  if(p&&prices<count)sweep()
  if(prices)feed.updated=Date.now()
  if(p)feed.cards=(feed.cards||0)+count
  feed.stale=false
  if(p&&queue.length){
   queue.shift();feed.pages++
   if(page.next)queue.push({s,p:p+1})
   if(!queue.length)stamp=Date.now()
  }else checked.add(url)
  persist();notify(true);schedule(6300)
 })
 setInterval(tableTick,5000)
 setInterval(()=>{if(!paused&&(!feed.mapsAt||Date.now()-feed.mapsAt>24*hour))web.postMessage('maps')},hour)
 if(!paused){
  if(!feed.mapsAt||Date.now()-feed.mapsAt>24*hour)web.postMessage('maps')
  schedule(1200)
 }
}
