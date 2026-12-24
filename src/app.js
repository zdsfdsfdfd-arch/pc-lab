import {boardHeaders,headerSummary} from './headers'
import {socketMount} from './mounts'
import {diagnostic} from './inspection'
import {thermalPanel} from './thermal'
import {fpsPage} from './fps'
import {billIds,fanBill,fanSpec,pendingFans} from './fanParts'
import rigs from './rigs.json'
import rigPhotos from './rigthumbs.json'
import {graphics,measurePart,gpuPorts,supply} from './hardware'
import {measured} from './catalogGeometry'
import {liquidDesign} from './liquid'
import {positionFor,radiatorFit,fitText,clearanceWarnings} from './fit'
import {keys,titles,catalog,parts,byKey,candidateFit,amount,check,fix,defaultSet,info,storeExtra,uncertain,gpuClearance} from './parts'
import {picker,newFilters} from './picker'
import {miniature,listenPhotos,updatePictures,pictureUrl} from './visuals'
import {practice,toolNames} from './practice'
import {scene} from './view'
import {look} from './profile'
import {design} from './casekit'
import {onScan,scanOf,activated,progressOf,setScanning,prepare} from './scan'
import {feed,sync,startSync,requestPrice} from './sync'
import {modelFor,resetModel,credits,examples,reference} from './mesh'
const $=s=>document.querySelector(s)
function icon(id){return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">'+(ICONS[id]||'')+'</svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i))
const act=(a,s,cls='',extra='')=>'<button data-act="'+a+'" class="'+cls+'" '+extra+'>'+s+'</button>'
const tool=(a,ic,title)=>act(a,icon(ic),'icon','aria-label="'+title+'" title="'+title+'"')
const thumb=(id,eager=true)=>miniature(parts[id],eager)
listenPhotos()
import {money as rub,rateNote,symbol,fromRub,toRub,initCurrency} from './money'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+title+icon('ArrowUpRight')+'</a>'
const modal=$('#modal'),side=$('#side'),hud=$('#hud'),toolbar=$('#controls'),tip=$('#tip')
const key='pcLab.ru.v1'
let persisted=true
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{persisted=false;return {}}}
let disk=read(),custom=[],onlyMatches=disk.onlyMatches!==false
for(let x of Array.isArray(disk.custom)?disk.custom:[]){
 if(x?.custom&&keys.includes(x.type)&&/^u[a-z0-9]+$/.test(x.id)&&/^https:\/\/(?:www\.)?dns-shop\.ru\/product\/[a-z0-9/_-]+$/i.test(x.url)&&!/[<>&"]/.test(x.name)&&Number.isInteger(x.price)&&x.price>0&&typeof x.spec==='string'&&!/[<>&"]/.test(x.spec)){
  storeExtra(x);custom.push(x)
 }
}
for(let x of [disk.current,disk.restore,...(Array.isArray(disk.saved)?disk.saved:[])])if(Array.isArray(x?.ids)&&x.ids.length>=8)while(x.ids.length<keys.length)x.ids.push(null)
function valid(x){return x&&Array.isArray(x.ids)&&x.ids.length===keys.length&&x.ids.every((k,i)=>!k||parts[k]?.type===keys[i])&&typeof x.name==='string'}
const fresh=()=>({name:'Игровой ПК',ids:defaultSet.slice(),mode:0})
let build=valid(disk.current)?disk.current:fresh(),saved=Array.isArray(disk.saved)?disk.saved.filter(valid):[]
let desk=!build.assembled
let lesson=null,progress=disk.progress||{},chosen='',spread=false,labels=false,palette=false,undo=[],lastChoice='',toastTimer
const sig=(x=build)=>x.ids.join('|')+(x.front?'|front':'')
let restore=valid(disk.restore)?disk.restore:null
// Older saves recorded a completed run on the configuration itself.
let advance=disk.advance!==false,quiet=disk.quiet===true,advanceTimer,sandboxMode=false
let manualCompleted=disk.manualCompleted===true||[build,restore,...saved].some(x=>
 x?.assembled===true&&x.ids.slice(0,8).every(Boolean)&&!x.omitted?.length&&(!x.mountedSet||x.mountedSet===sig(x)))
const persist=()=>{try{localStorage.setItem(key,JSON.stringify({current:build,restore,saved,progress,custom,onlyMatches,manualCompleted,advance,quiet}));persisted=true}catch{persisted=false}}
const copy=x=>JSON.parse(JSON.stringify(x))
const data=()=>{let p=byKey(build.ids);if(p.board&&build.pinout)p.board={...p.board,pinout:build.pinout};if(p.cooler?.aio)p.cooler={...p.cooler,front:!!build.front};return p},missing=()=>keys.slice(0,8).filter((k,i)=>!build.ids[i]),errors=()=>check(data())
function toast(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3000)}
function endAir(){
 if(!modal.classList.contains('airReport'))return
 app.stopAir?.()
 modal.classList.remove('airReport')
 document.body.classList.remove('showAir')
 if(modal.open)modal.close()
}
modal.addEventListener('close',()=>{if(!modal.open)endAir()})
function dialog(title,content){
 endAir()
 modal.innerHTML='<div class="dhead"><h2>'+title+'</h2>'+tool('dismiss','X','Закрыть')+'</div><div class="body">'+content+'</div>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function note(t){return '<p class="small">'+t+'</p>'}
function bootReady(){
 return manualCompleted&&!sandboxMode&&!session&&!chosen&&!missing().length&&!physicalProblem(data())&&!pendingFans(build).length
}
function updateStart(){
 const btn=$('#boot'),ready=bootReady()
 const hint=ready?(build.assembled?'Пробный запуск':'Пробный запуск без повторной сборки')
  :sandboxMode?'Вернись в мастерскую для запуска ПК':session?'Заверши тренировку или вернись в мастерскую'
  :chosen?'Вернись из каталога в мастерскую'
  :missing().length?'Выбери все восемь основных деталей'
  :pendingFans(build).length?'Заверши монтаж вентиляторов'
  :physicalProblem(data())?'Проверь, поместятся ли детали в корпус'
  :'Один раз пройди ручную сборку без пропусков'
 btn.disabled=!ready
 btn.title=hint
 btn.setAttribute('aria-label',ready?hint:'Пробный запуск. '+hint)
 btn.innerHTML=icon(ready?'Power':'Lock')+'<span>Пробный запуск</span>'
}
function status(){
 return bootReady()?['Power','Пробный запуск','neutral']:['Wrench','Примерка · '+(missing().length?'Выбрать детали':progress['hands:'+sig()]?.part?'Продолжить сборку':'Начать сборку'),'neutral']
}
const quantity=n=>n===1?'деталь':n>=2&&n<=4?'детали':'деталей'
const backToBuild=()=>restore?act('restoreRig',icon('ArrowLeft')+'К своей сборке','backToBuild'):''
function overview(){
 const fanButton=data().case&&app.webgl&&!spread?act('fanLab',icon('Fan')+'Вентиляторы','airButton fanEntry'):''
 if(desk){
  hud.innerHTML='<div class="rowname"><h1>'+esc(build.name)+'</h1>'+tool('rename','Pencil','Изменить название')+'</div><div class="deskSummary">На столе '+build.ids.filter(Boolean).length+' '+quantity(build.ids.filter(Boolean).length)+'</div>'+fanButton+backToBuild()
  return
 }
 let [ic,msg,cls]=status()
 hud.innerHTML='<div class="rowname"><h1>'+esc(build.name)+'</h1>'+tool('rename','Pencil','Изменить название')+'</div>'+act(bootReady()?'check':'manual',icon(ic)+msg+icon('ChevronRight'),'health '+cls)+(!spread&&!missing().length&&!physicalProblem(data())&&app.webgl?act('air',icon('Fan')+'Обдув','airButton','aria-label="Схема обдува"'):'')+(!spread&&app.webgl&&data().board&&data().cpu&&data().cooler?act('mountView',icon('Wrench')+'Крепление','airButton'):'')+backToBuild()
 if(missing().length)hud.insertAdjacentHTML('beforeend',fanButton)
}
let openPanel=false,previewPanel=false
function lidButton(preview=false){
 const open=preview?previewPanel:openPanel,label=open?'Вернуть боковину':'Снять боковину'
 return act(preview?'peekLid':'lid',icon(open?'EyeOff':'Eye')+(preview?'<span>'+label+'</span>':''),open?'active':'','aria-pressed="'+open+'" aria-label="'+label+'" title="'+label+'"')
}
function controls(){
 let html='<div id="toolbar">'+act('desk',icon('PackageOpen')+'На столе',desk?'active':'','aria-pressed="'+desk+'"')+act('together',icon('PcCase')+(build.assembled?'В сборе':'Примерка'),!desk&&!spread?'active':'')+act('spread',icon('Layers')+'По деталям',spread?'active':'')+'<span class="sep"></span>'+act('labels',icon('Tags')+'<span>Подписи</span>',labels?'active':'','title="Подписи" aria-label="Подписи" aria-pressed="'+labels+'"')+(!desk&&!spread&&data().case?lidButton():'')+(!desk?act('palette',build.mode<0?icon('LightbulbOff'):'<span class="spectrum"></span>',palette?'active':'','aria-label="Подсветка" title="Подсветка"'):'')+'</div>'
 let cols=['#35edff,#7242ff,#df77ff','#24e6b5,#40a1ff','#ffb127,#f74356','#fff,#82aeff']
 if(palette)html+='<div class="palette">'+[0,1,2,3,-1].map((i,n)=>act('light:'+i,i===-1?icon('LightbulbOff'):'',build.mode===i?'active':'','title="'+['Сине-фиолетовая','Бирюзовая','Огненная','Холодная белая','Выключить'][n]+'" '+(i<0?'aria-label="Без подсветки"':'style="background:linear-gradient(140deg,'+cols[i]+')"'))).join('')+'</div>'
 toolbar.innerHTML=html
 tip.innerHTML='<span>'+icon('Mouse')+'Вращай мышью</span><b></b><span>'+icon('ZoomIn')+'Колесо для масштаба</span><b></b><span>'+icon('MousePointer2')+'Нажми на деталь</span>'
}
function head(title,actions='',back=false){return '<div class="sidehead"><div class="inline">'+(back?tool('back','ArrowLeft','Назад к сборке'):'')+'<h2>'+title+'</h2></div><div class="inline">'+actions+'</div></div>'}
function panel(){
 const p=data(),conf=[...errors(),...clearanceWarnings(p)],miss=missing(),count=8-miss.length
 let top=head('Комплектующие',act('choose:all',icon('Search')+'Каталог','findall','title="Поиск по всему каталогу" aria-label="Каталог комплектующих"')+(undo.length?tool('undo','Undo2','Отменить последнее изменение'):'')+tool('reset','RotateCcw','Сбросить сборку'))
 let rows=keys.map(k=>{
  if(k==='fan'&&p.case&&app.webgl){
   const orders=fanBill(build),ids=billIds(build).slice(10).filter(Boolean)
   const n=orders.filter(r=>r.a.type!=='hub').reduce((sum,r)=>sum+r.count,0)+Number(!!ids.length&&!!billIds(build)[10])
   const text=n?n+' шт. · '+(pendingFans(build).length?'Завершить монтаж':orders[0]?.a.name||p.fan?.name):build.fanLayout?.slots?.$hub?'DeepCool SC790 · хаб':'Выбрать из каталога'
   return act('fanLab','<span class="thumb-empty">'+icon('Fan')+'</span><div><p>Вентиляторы корпуса</p><strong>'+esc(text)+'</strong></div><span class="cost">'+(ids.length?totalPrice(ids):'')+'</span>'+icon('ChevronRight'),'part')
  }
  let a=p[k],err=conf.some(e=>[e.a,e.b].includes(k))
  return act('choose:'+k,(a?thumb(a.id):'<span class="thumb-empty">'+icon(({case:'PcCase',board:'CircuitBoard',cpu:'Cpu',cooler:'Fan',ram:'MemoryStick',ssd:'HardDrive',gpu:'CircuitBoard',psu:'PlugZap',paste:'Syringe',fan:'Fan',disk:'HardDrive'})[k])+'</span>')+'<div><p>'+titles[k]+'</p><strong>'+(a?esc(a.name):k==='paste'?'Своя паста':'Выбрать')+'</strong></div><span class="cost">'+(a?(a.estimate?'≈ ':'')+rub(a.price):k==='paste'?'Добавить':'')+'</span>'+icon(err?'TriangleAlert':'ChevronRight'),'part'+(err?' bad':''),'title="'+esc(a?.full||titles[k])+'"')
 }).join('')
 let label=physicalProblem(p)?'Разобрать конфликт':bootReady()?'Пробный запуск':miss.length?'Выбрать детали':progress['hands:'+sig()]?.part?'Продолжить сборку':'Начать сборку'
 if(pendingFans(build).length&&!miss.length)label='Закончить монтаж вентиляторов'
 let footer='<div class="foot"><div class="footline"><div><div class="sumlabel">'+sumLabel(billIds(build))+'</div>'+act('prices',(feed.available?(feed.stale?'кэш · '+feed.text:feed.text):'Источники цен')+icon('Info'),'source')+'</div><div class="total">'+totalPrice(billIds(build))+'</div></div>'+act(bootReady()?'boot':'manual',label+icon(bootReady()?'Power':'ArrowRight'),'primary')+'</div>'
 const hard=conf.filter(e=>!e.uncertain).length
 const status=hard?'Конфликтов в сборке · '+hard:conf.length?'Проверь размеры':p.cooler?.aio&&p.case?'СЖО '+p.cooler.mm+' мм · '+(p.cooler.front?'спереди':'сверху'):count>1?'Проверка совместимости':'Подбор по совместимости'
 const badge=act('fitReport',icon(conf.length?'TriangleAlert':'Check')+'<span>'+status+'</span>'+icon('ChevronRight'),'fitReport '+(conf.length?'needsCheck':''))
 side.innerHTML=top+badge+'<div class="partlist">'+rows+'</div>'+(app.webgl&&build.ids.some(Boolean)?act('sandbox',icon('Box')+'Свободная сборка'+icon('ChevronRight'),'freeEntry'):'')+footer
 side.classList.add('overviewPanel')
}
const visibleName=k=>k==='paste'?'Термопаста':titles[k]
let searchState=newFilters(),browserList=null
function shopSearch(k){
 const q=searchState.q.trim()||({case:'корпус для ПК',psu:'блок питания ATX',ssd:'SSD M.2 2280'}[k]||titles[k]||'комплектующие ПК')
 return 'https://www.dns-shop.ru/search/?q='+encodeURIComponent(q)
}
function choose(k,keep=false){
 endAir()
 if(session)return
 if(!keys.includes(k))k='all'
 side.classList.remove('overviewPanel')
 let old=chosen
 chosen=k;palette=false;updateStart();controls();previewFront=!!build.front
 if(returnStep&&k!==(returnStep.startsWith('ram')?'ram':returnStep==='radiator'?'cooler':returnStep))returnStep=null
 if(!keep)searchState=newFilters()
 else if(old!==k)searchState={...newFilters(),q:searchState.q,quality:searchState.quality,sort:searchState.sort,grouped:searchState.grouped,priced:searchState.priced,max:searchState.max,more:searchState.more}
 browserList=null
 searchState.compatible=onlyMatches
 browserList=picker({k,state:searchState,arr:build.ids,front:!!build.front,onMode:on=>{onlyMatches=on;persist()},head,tool,icon,thumb,esc,act,link,note,rub,priceInfo,shopSearch,
  change:v=>choose(v,true),showHelp:(t,p)=>dialog(t,'<p>'+esc(p)+'</p>'+act('addDNS:'+k,'Добавить товар из DNS','secondary')),
  preview:a=>pickModel(a),empty:()=>{selectedItem=null;assetVersion++;toolbar.innerHTML='';hud.innerHTML='<div class="learnhud">'+icon('Search')+'Поиск деталей</div><h1>Нет совпадений</h1>';app.build(data(),{stage:'studio',visible:[]});tip.innerHTML=''}
 })
 if(selectedItem)browserList.focus(selectedItem)
}
const sockets=['AM4','AM5','LGA 1700','LGA 1851']
function addDNS(k){
 function field(id,title,values,options=''){
  return '<label>'+title+(Array.isArray(values)?'<select name="'+id+'">'+values.map(v=>'<option>'+v+'</option>').join('')+'</select>':'<input name="'+id+'" required '+options+' type="'+values+'">')+'</label>'
 }
 const num=(id,label,min,max)=>field(id,label,'number','min="'+min+'" max="'+max+'" step="1"')
 const desc={
  case:field('size','Макс. формат платы',['ATX','Micro-ATX'])+num('high','Кулер до, мм',120,245)+num('limit','Видеокарта до, мм',160,550)+field('color','Цвет',['Чёрный','Белый'])+field('style','Тип',['Классический','Панорамный']),
  cpu:field('socket','Сокет',sockets),
  board:field('socket','Сокет',sockets)+field('size','Формат',['ATX','Micro-ATX'])+field('mem','Оперативная память',['DDR5','DDR4']),
  ram:field('mem','Поколение',['DDR5','DDR4'])+num('gb','Общий объём, ГБ',4,256)+field('count','Планок',['2','1']),
  gpu:num('length','Длина, мм',100,480)+num('power','Минимальный БП, Вт',250,2000)+field('pins','Питание',['PCIe 6+2 pin','16 pin','2 × 8 pin','нет'])+field('fans','Вентиляторы',['2','3']),
  cooler:field('socket','Крепление для сборки',sockets)+num('height','Высота, мм',100,210),
  psu:num('watt','Мощность, Вт',300,2400)+field('form','Формат',['ATX','SFX','SFX-L'])+num('psuDepth','Длина БП, мм',80,300),
  ssd:num('gb','Объём, ГБ',64,16000),
  disk:field('kindDisk','Тип диска SATA',['SSD','HDD'])+num('gb','Объём, ГБ',16,64000),
  fan:field('mm','Диаметр, мм',['120','140','92','80'])+field('color','Цвет',['Чёрный','Белый']),
  paste:num('weight','Масса, г',1,250)
 }
 let opts=keys.map(v=>'<option value="'+v+'" '+(k===v?'selected':'')+'>'+titles[v]+'</option>').join('')
 dialog('Из карточки DNS','<p>Открой '+link(shopSearch(k),'поиск DNS')+' и перенеси данные товара. Модель сохранится в этом браузере и получит схематичный 3D-вид.</p><form id="newItem"><label>Категория<select name="kind">'+opts+'</select></label><label>Ссылка на товар DNS<input type="url" name="url" placeholder="https://www.dns-shop.ru/product/…" required></label><label>Название<input name="title" required maxlength="86" placeholder="Бренд и модель"></label><label>Цена, '+symbol()+'<input type="number" name="price" min="0.01" step="any" max="'+fromRub(9999999)+'" required></label><div id="specific"></div><p class="small" id="formerror" role="status"></p><button type="submit" class="primary">Добавить и выбрать</button></form>')
 let form=$('#newItem')
 function redraw(){
  k=form.elements.kind.value
  modal.querySelector('p a').href=shopSearch(k)
  $('#specific').innerHTML=desc[k]
  $('#formerror').textContent=({board:'Поддерживается учебная схема платы с четырьмя слотами DIMM.',ssd:'Для этого урока подойдёт M.2 NVMe 2280.',cooler:'Для урока подойдёт воздушный башенный кулер. Выбери одно подходящее крепление.',psu:'Используй блок питания ATX.',ram:'Выбирай настольные модули UDIMM.'})[k]||''
 }
 form.elements.kind.onchange=redraw;redraw()
 form.onsubmit=e=>{
  e.preventDefault()
  const d=Object.fromEntries(new FormData(form)),url=new URL(d.url)
  function issue(t){$('#formerror').textContent=t;$('#formerror').style.color='var(--warn)'}
  if(url.protocol!=='https:'||!['www.dns-shop.ru','dns-shop.ru'].includes(url.hostname)||url.username||url.password||url.port||!/^\/product\/[0-9a-f]{8,}\/[a-z0-9/_-]*$/i.test(url.pathname))return issue('Нужна прямая ссылка на товар в DNS вида https://www.dns-shop.ru/product/…')
  let name=d.title.trim()
  if(name.length<2||/[<>&"\\]/.test(name))return issue('Укажи название модели без специальных символов.')
  if(k==='board'&&((d.socket==='AM4'&&d.mem!=='DDR4')||(['AM5','LGA 1851'].includes(d.socket)&&d.mem!=='DDR5')))return issue('Сверь поколение памяти и сокет платы.')
  const brand=name.split(' ')[0].slice(0,17),id='u'+Date.now().toString(36)
  let a={type:k,name,full:titles[k]+' '+name,brand,custom:true,price:toRub(d.price),url:url.origin+url.pathname,id}
  const defs={
   board:{socket:d.socket,mem:d.mem,atx:d.size==='ATX',panel:'PANEL',series:'MAINBOARD',spec:d.socket+' · '+d.size+' · '+d.mem},
   ram:{mem:d.mem,gb:+d.gb,count:+d.count,rgb:/RGB/i.test(name),spec:d.mem+' · '+d.gb+' ГБ · '+d.count+' шт.'},
   cpu:{socket:d.socket,intel:d.socket?.startsWith('LGA'),spec:d.socket},
   cooler:{height:+d.height,sockets:[d.socket],rgb:/RGB/i.test(name),spec:d.height+' мм · '+d.socket},
   case:{mini:d.size!=='ATX',xr:d.style==='Панорамный',white:d.color==='Белый',limit:+d.limit,high:+d.high,spec:d.size+' · GPU до '+d.limit+' мм · кулер до '+d.high+' мм'},
   gpu:{power:+d.power,length:+d.length,fans:+d.fans,pins:d.pins,label:/RX|Radeon/i.test(name)?'RADEON':/RTX/i.test(name)?'GEFORCE RTX':'GPU',spec:d.length+' мм · БП от '+d.power+' Вт · '+d.pins},
   psu:{watt:+d.watt,form:d.form,length:+d.psuDepth,spec:d.watt+' Вт · '+d.form+' · '+d.psuDepth+' мм'},
   ssd:{gb:+d.gb,model:'NVMe',spec:'M.2 2280 · '+d.gb+' ГБ'},
   disk:{hdd:d.kindDisk==='HDD',gb:+d.gb,spec:'SATA · '+d.kindDisk+' · '+d.gb+' ГБ'},
   fan:{size:+d.mm,rgb:/rgb/i.test(name),white:d.color==='Белый',spec:d.mm+' мм · '+d.color},
   paste:{spec:d.weight+' г'}
  }
  Object.assign(a,defs[k]);storeExtra(a);custom.push(a);persist()
  modal.close();propose(id)
 }
}
const app=scene((type,id)=>{
 if(type==='spot')return
 if(type==='powerPreview'){toast(id?'Подсветка корпуса включена':'Подсветка корпуса выключена');return}
 if(type==='power'){
  if(chosen){toast('Идёт примерка. Для запуска вернись в мастерскую.');return}
  boot();return
 }
 if(type==='terminal'){toast(id);return}
 if($('#stage').classList.contains('expanded'))expand()
 choose(id)
 if(desk&&data()[id])pickModel(data()[id],true)
})
function reconcileFans(slots){
 const layout=build.fanLayout
 if(!layout||JSON.stringify(layout.slots)===JSON.stringify(slots))return
 if(Object.entries(layout.slots||{}).some(([id,s])=>s?.product&&!slots[id]?.product))toast('Часть креплений занята. Смета вентиляторов обновлена.')
 layout.slots=slots
 persist();updateStart();panel()
}
function show(opt={}){
 endAir()
 browserList=null
 endManual()
 lesson=null;chosen='';palette=false;selectedItem=null;assetVersion++;inspecting=false
 document.body.classList.remove('learning');$('#design').classList.add('active')
 updateStart();overview();controls();panel()
 let p=data()
 if(!desk&&!spread&&physicalProblem(p)){desk=true;overview();controls()}
 let visible=keys.filter(k=>desk||k!=='paste')
 if(!desk&&!spread){
  if(p.cooler?.aio){visible.push('radiator','hoses');if(p.board)visible.push('pump')}
  if(p.cooler&&p.board&&p.cpu)visible.push('cpufan')
  if(p.board&&p.psu&&p.case)visible.push('atx','eps')
  if(p.disk){visible.push('sata','satapwr')}
  if(p.board&&p.case){const ports=design(p.case,scanOf(p.case)).switches;visible.push('panel',...['audio','usb2','usb','typec'].filter(key=>ports.includes(key)));if(p.fan||design(p.case,scanOf(p.case)).rear)visible.push('sysfan')}
  if(p.gpu&&p.gpu.pins!=='нет'&&p.psu&&p.case)visible.push(...gpuPorts(p.gpu).map(t=>t.id))
 }
 app.build(p,{onAudit:showInspection,stage:desk?'desk':'normal',mode:build.mode,fanLayout:build.fanLayout,onRack:reconcileFans,spread,labels,openPanel:openPanel&&!spread,visible:visible.filter(k=>!(build.omitted||[]).includes(k)),...opt})
 $('#empty')?.remove()
 if(!build.ids.some(Boolean)){
   tip.innerHTML=''
   $('#stage').insertAdjacentHTML('beforeend','<div id="empty">'+icon('Box')+'<h2>С чего начнём?</h2><p>Выбери корпус или любую деталь из списка</p>'+act('choose:case','Выбрать корпус'+icon('ArrowRight'),'primary')+'</div>')
 }
}
function change(x,{animate,reset=false,autoscroll=true,inspect=false}={}){
 undo.push(copy(build));if(undo.length>36)undo.shift()
 const altered=build.ids.join('|')!==x.ids.join('|')||!!build.front!==!!x.front
 if(!reset&&x.ids[1]!==build.ids[1])delete x.pinout
 if(x.fanLayout&&x.fanLayout.caseId!==x.ids[0])delete x.fanLayout
 if(!reset&&x.fanLayout?.slots){
  x.fanLayout=copy(x.fanLayout)
  if(x.ids[1]!==build.ids[1])delete x.fanLayout.slots.$case
  if(x.ids[1]!==build.ids[1]||x.ids[3]!==build.ids[3])delete x.fanLayout.slots.$cooler
  if(x.ids[keys.indexOf('fan')]!==build.ids[keys.indexOf('fan')])delete x.fanLayout.slots.rear1
  for(const [key,slot] of Object.entries(x.fanLayout.slots)){
   if(x.ids[1]!==build.ids[1]){
    if(slot.product||key==='$hub'){slot.port=null;slot.led=null}
   }
   if(key==='$hub'&&x.ids[7]!==build.ids[7])slot.sata=false
   const h=parts[x.ids[3]]
   if(h?.aio&&key.startsWith(x.front?'front':'top')){
    if(slot.product)toast('Место занято радиатором. Вентилятор убран из сметы.')
    delete x.fanLayout.slots[key]
   }
  }
 }
 if(altered&&!reset){delete x.free;x.assembled=false;delete x.mountedSet;delete x.omitted;delete x.applied}
 build=x
 if(reset||altered){desk=!x.assembled;spread=false;labels=false;openPanel=false;lastChoice=''}
 if(inspect){desk=spread=false;openPanel=true}
 persist();sync('changed');show({keep:!reset&&!altered&&!chosen,animate:spread?null:animate})
 if(autoscroll&&matchMedia('(max-width:800px)').matches)window.scrollTo(0,0)
}
function propose(id){installFromCatalog(id,false)}
function physicalProblem(p){
 return check(p).find(e=>e.b==='case'&&!e.uncertain||e.mount)
}
function mountProblem(p){
 return radiatorFit(p.case,p.cooler,p.gpu,!!p.cooler?.front)
}
function mountMessage(p,issue,remove='',id=''){
 const c=esc(p.case?.name||'Корпус'),h=esc(p.cooler?.name||'СЖО')
 const title=issue.uncertain?'Крепление не подтверждено':issue.gpu?'Радиатор мешает видеокарте':'Радиатор не подходит'
 const more=remove&&id?act('replaceConflict:'+id,remove==='case'?'Убрать корпус и выбрать СЖО':'Убрать СЖО и выбрать деталь','secondary'):''
 dialog(title,'<h3>'+c+'</h3><p>'+h+'</p><p>'+esc(issue.why)+'</p><div class="fitActions">'+more+act('dismiss','Вернуться','primary')+'</div>')
}
function fitDimensions(p){
 const rows=[],b=p.board&&measurePart(p.board),limit=gpuClearance(p),len=p.gpu?.length
 if(b)rows.push(['Плата',b.form+' · '+b.dims.join(' × ')+' мм'])
 if(len){
  rows.push(['Видеокарта',len+(limit?' из '+limit:'')+' мм'])
  if(limit){
   const delta=+(limit-len).toFixed(1)
   rows.push([delta>=0?'Запас длины':'Не хватает',Math.abs(delta)+' мм',delta<0?'fail':'pass'])
  }
 }
 if(p.gpu?.power&&p.psu?.watt)rows.push(['Блок питания',p.psu.watt+' Вт · рекомендовано '+p.gpu.power+' Вт',p.psu.watt<p.gpu.power?'fail':''])
 if(p.psu&&p.case){
  const u=supply(p.psu),limit=p.case.psuLimit
  rows.push(['Формат БП',u.form+' · '+(u.exact?'':'≈ ')+u.dims.join(' × ')+' мм'+(p.case.sfxOnly?' · нужен SFX / SFX-L':''),p.case.sfxOnly&&!u.sfx?'fail':''])
  if(limit)rows.push(['Длина БП',u.dims[0]+' из '+limit+' мм',u.dims[0]>limit?'fail':''])
 }
 const sizes=rows.length?'<div class="dimensions">'+rows.map(([k,v,t])=>'<div><span>'+k+'</span><b class="'+(t||'')+'">'+esc(v)+'</b></div>').join('')+'</div>':''
 let noteText=''
 if(/cc560 argb v2/i.test(p.case?.name))noteText=note('Для CC560 ARGB V2 на страницах DeepCool указаны разные пределы длины карты, '+link('https://www.deepcool.com/products/Cases/fulltowercases/CC560-ARGB-V2-Mid-Tower-Airflow-Case/2023/17786.shtml','320 мм')+' и '+link('https://www.deepcool.com/products/Cases/CC560-ARGB-V2-Mid-Tower-Airflow-Case/2023/17786.shtml','370 мм')+'. В подборе используется меньший предел. Уточни ревизию корпуса.')
 if(p.cooler?.aio&&p.cooler.front&&limit&&!p.case?.gpuWithRadiator)noteText+=note('Запас оценён с учётом толщины переднего радиатора. Проверь расположение вентиляторов и длину кабеля питания.')
 return sizes+noteText
}
function geometryReport(o){
 const flags=o?.faults
 if(!flags)return ''
 return '<div class="geometryDetails"><h3>Проверка в 3D</h3>'+
  (flags.length?flags.map(f=>'<p>'+esc(diagnostic(f))+'</p>').join(''):'<p>В проверенных местах зазоры соблюдены. Проверено жгутов и шлангов — '+o.bundleCount+'.</p>')+
  '<p class="small">Проверка использует расчётные габариты деталей и траектории жгутов. Размеры отдельных моделей могут отличаться.</p></div>'
}
function showInspection(o){
 const flags=o.faults
 if(!flags)return
 const badge=side.querySelector('.fitReport')
 if(badge&&flags.length){
  badge.classList.add('needsCheck')
  badge.innerHTML=icon('TriangleAlert')+'<span>Проверь размещение в 3D · '+flags.length+'</span>'+icon('ChevronRight')
 }
}
function checkStep(o){
 const target=$('#handfeedback')
 if(!target||!o.faults)return
 const warnings=o.faults.length
 if(!warnings&&!session?.ok)return
 const box=document.createElement('div')
 box.className='mountCheck'+(warnings?' problem':'')
 box.innerHTML=(warnings?icon('TriangleAlert'):icon('Check'))+(warnings?'<span>'+esc(diagnostic(o.faults[0]))+'</span>':'<span>3D · Видимых конфликтов в проверенных местах нет</span>')
 if(warnings>1)box.innerHTML+=act('details3d','Все ('+warnings+')','textlink')
 target.append(box)
}
function fitReport(){
 const p=data(),conf=[...errors(),...clearanceWarnings(p)]
 const describe=e=>'<div class="fitIssue"><h3>'+titles[e.a]+' · '+titles[e.b]+'</h3><p>'+esc(e.why)+'</p><div class="cols">'+[e.a,e.b].map(k=>act('findFit:'+k,titles[k],'secondary')).join('')+'</div></div>'
 const seat=positionFor(p,!!build.front)
 const alt=p.case&&p.cooler?.aio&&!radiatorFit(p.case,p.cooler,p.gpu,!build.front)
 const layout=p.case?'<h3>'+esc(p.case.name)+'</h3><p>'+esc(fitText(p.case))+'</p>'+ (p.cooler?.aio&&!seat.issue?'<p>СЖО '+p.cooler.mm+' мм · '+(seat.front?'спереди':'сверху')+'</p>':'')+fitDimensions(p)+(alt?act('switchFace',build.front?'Перенести радиатор наверх':'Перенести радиатор вперёд','secondary'):''):''
 const notes=uncertain(p)
 dialog('Совместимость', (conf.length?conf.map(describe).join(''):app.coords?.()?.faults?.length?'':'<p>По известным параметрам конфликтов нет.</p>')+geometryReport(app.coords?.())+layout+(notes.length?'<h3>Что ещё проверить</h3><ul>'+notes.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':'')+note('Фильтр учитывает выбранные детали. Если выключить его, можно посмотреть все модели и собрать учебный комплект с несовместимой электроникой. Без подходящего крепления радиатор установить нельзя.'))
}
function compatibility(){
 const miss=missing()
 dialog('Выбери остальные детали','<p>Для сборки и запуска нужны все восемь основных деталей.</p>'+miss.map(k=>'<div class="listrow">'+titles[k]+act('choose:'+k,'Выбрать','textlink')+'</div>').join(''))
}
function caption(a){
 const rec=scanOf(a)
 if(a?.type==='case')return ({custom:'3D · по модели',reviewed:'3D · по фото DNS',scan:'3D · анализ фото',family:'3D · по серии',estimated:'3D · приблизительно'})[design(a,rec).build.source]
 if(a?.aio&&liquidDesign(a).specific)return '3D · по модели'
 if(a?.aio&&measured(a))return '3D · по фото DNS'
 const m=measurePart(a)
 if(m)return '3D · '+(m.exact?'':'≈ ')+m.dims.map(x=>x.toLocaleString('ru-RU')).join(' × ')+' мм'
 return '3D · учебная модель'
}
function badge(a){
 return act('scanInfo:'+a.id,icon('ScanLine')+'<span>'+caption(a)+'</span>'+icon('ChevronRight'),'scanBadge','title="Как получена модель" data-shape="'+a.id+'"')
}
function updateScanUI(){
 for(const el of document.querySelectorAll('[data-shape]')){
  const a=parts[el.dataset.shape]
  if(a)el.querySelector('span').textContent=caption(a)
 }
 const popup=$('#scanState')
 if(popup&&parts[popup.dataset.item])popup.textContent=scanDetails(parts[popup.dataset.item])
}
onScan(updateScanUI)
function scanDetails(a){
 const shape=scanOf(a)
 if(a.type==='case'){
  const d=design(a,shape),m=d.build
  if(d.id==='a4')return 'LIAN LI A4-H2O · 326 × 140 × 244 мм. Глухой фасад, перфорированные панели и утопленная боковая планка. Кнопка питания, USB-C, микрофон, наушники и USB-A. Видеокарта крепится с обратной стороны платы через райзер.'
  const basis={custom:'Геометрия для этой модели.',reviewed:'Видимые детали размечены по снимку DNS.',scan:'Программа оценила форму панелей по снимку DNS.',family:'За основу взята серия корпуса.',estimated:'Оценка по названию и доступным характеристикам.'}
  const side={holes:'перфорация',slots:'прорези',fabric:'ткань',glass:'стекло',metal:'металл',split:'стекло и металл'}[m.side]
  const placement={rail:'сбоку у нижнего края',column:'сбоку у фасада',bank:'на фасаде',fold:'на скосе',corner:'на углу',side:'сбоку',foot:'снизу',brow:'спереди',top:'сверху',dual:'на двух панелях'}[d.loc]
  return [basis[m.source],m.slots&&'Слотов расширения '+m.slots+'.',side&&'Боковая панель — '+side+'.',placement&&'Управление '+placement+'.','Разъёмы на модели: '+d.switches.filter(k=>!['power','led','reset','effect','color'].includes(k)).map(k=>({usb:'USB-A',usb2:'USB-A 2.0',typec:'USB-C',mic:'микрофон',audio:'аудио'})[k]).join(', ')+'.', 'Порядок кнопок и скрытые крепления могут отличаться. Сверь их с инструкцией.'].filter(Boolean).join(' ')
 }
 if(a?.aio){
  const v=liquidDesign(a)
  const kind={wrap:'изогнутый дисплей',screen:'дисплей',vrm:'вентилятор VRM',mirror:'зеркальная панель',frost:'матовая крышка',round:'круглая помпа',square:'прямоугольная помпа'}
  return (v.dual?'У этой СЖО два водоблока. В упражнении одна процессорная площадка. ':'')+'Вентиляторы '+v.count+' × '+v.fan+' мм. Радиатор '+(v.specific?'':'около ')+v.length+' × '+v.fan+' × '+v.depth+' мм. На водоблоке — '+kind[v.block]+'. Точек крепления в упражнении — '+v.count*4+'. '+(['wrap','screen'].includes(v.block)?'На дисплее показана условная температура. ':'')+'Сверь длину винтов и схему питания с инструкцией к комплекту.'
 }
 const m=measurePart(a)
 if(!m)return 'Учебная модель для тренировки монтажа.'
 const dims=m.dims.map(x=>x.toLocaleString('ru-RU')).join(' × ')+' мм'
 const extra={gpu:[m.brand,m.blower?'Турбинное охлаждение':m.fans?'Вентиляторов '+m.fans:'Пассивное охлаждение',m.marked&&'Кожух подобран по снимку DNS'],board:[m.form,a.socket,m.slots+' слота памяти'],cpu:[a.socket],ssd:['M.2 22'+m.dims[0],m.sink?'Радиатор':'Печатная плата'],psu:[m.form,m.modular?'Съёмные кабели':'Несъёмные кабели','Вентилятор '+m.fan+' мм'],ram:[a.mem,'Размеры одной планки'],cooler:['Вентилятор '+m.fan+' мм']}[a.type]
 return [(extra||[]).filter(Boolean).join(' · '),(m.exact?'Габариты модели ':'Примерные габариты ')+dims+'.',m.exact?'Форма мелких деталей упрощена.':'Размеры оценены по серии и форм-фактору. Перед покупкой проверь размеры у производителя.'].filter(Boolean).join(' ')
}
function scanControls(a){
 const source=a?'<div class="scanSource">'+(pictureUrl(a)?photoPanel(a):'')+'<div><strong>'+esc(a.name)+'</strong><p id="scanState" data-item="'+a.id+'">'+esc(scanDetails(a))+'</p></div></div>':''
 if(a&&a.type!=='case')return source+'<p>На столе детали показаны в одном масштабе. При осмотре камеру можно приблизить, чтобы рассмотреть контакты, разъёмы и крепления.</p>'
 return source+(a?.type==='case'?'<p>Рама, передняя панель, вентиляторы и кнопки построены в 3D. Снимок DNS помогает подобрать оттенки и пропорции. Размеры и расположение элементов приблизительные.</p>':'<p>PC Lab строит детали по размерам, форм-фактору и характеристикам серии. По фотографиям DNS подобраны формы панелей корпусов, водоблоков и охлаждения видеокарт.</p>')+note('Дополнительный анализ снимков выполняется на устройстве. Встроенная разметка корпуса и СЖО доступна и без сети.')+'<div class="listrow">'+act('toggleScan',activated()?'Выключить анализ корпусов':'Включить анализ корпусов','secondary')+(activated()&&a&&progressOf(a)==='failed'?act('scanRetry:'+a.id,'Повторить','textlink'):'')+'</div>'
}
function gallery(){
 const list=Object.entries(credits).map(([k,v])=>'<div class="listrow"><div>'+link(v.url,esc(v.title))+note(esc(v.author)+(k==='psu'?' / dhafintaufiqi21':''))+'</div>'+act('ref:'+k,'Осмотреть','textlink')+'</div>').join('')
 dialog('Библиотека 3D','<h3>Как устроены модели</h3>'+scanControls()+'<h3>Готовые 3D-модели</h3><p>В каталоге фильтр «Готовые 3D» показывает детали с индивидуальными профилями и товары с файлом GLB. «По фото» открывает модели с разметкой по снимку DNS. Форма невидимых частей и порядок портов приблизительны. Ниже собраны десять образцов. Открой их для осмотра без изменения сборки.</p>'+list+note('Модели из '+link('https://github.com/Jacob-Baker-Git/CustomPc/blob/main/public/models/README.md','CustomPc')+' под лицензией '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+'. В сцене меняются масштаб и поворот. Материалы корпуса осветлены. Геометрия в упражнениях учебная.'))
}
async function study(k){
 const obj=credits[k]
 if(!obj)return
 if(!chosen){show();choose('all')}
 let a=selectedItem,v=++assetVersion
 inspecting=true
 try{
  let g=await modelFor(a||{},null,k)
  if(v!==assetVersion||!chosen)return
  let type=({storage:'ssd',motherboard:'board','fan-white':'fan'})[k]||k
  app.inspect({type,aio:k==='cooler'},data(),build.mode,g)
  hud.innerHTML='<div class="learnhud">'+icon('Rotate3d')+'3D-образец · '+esc(obj.author)+'</div><h1 class="previewTitle">'+esc(obj.title)+'</h1><div class="pspec">Отдельный образец для изучения устройства</div>'
  toolbar.innerHTML='<div id="toolbar">'+act('spin',icon('RotateCw'),'','id="spin" aria-label="Автовращение" title="Автовращение"')+act('gallery',icon('Boxes')+'Все модели','')+(a?act('peek:'+a.id,icon('ArrowLeft')+'К товару','active'):act('design','К сборке','active'))+'</div>'
  tip.innerHTML='Образец не меняет выбранные детали'
 }catch(e){console.log(String(e));toast('Не удалось открыть 3D-модель')}
}
let selectedItem=null,assetVersion=0,inspecting=true,returnStep=null,carry=null
function photoPanel(a){
 const src=pictureUrl(a)
 return src?act('photo:'+a.id,'<img src="'+src+'" alt="" referrerpolicy="no-referrer" crossorigin="anonymous"><span>'+icon('ZoomIn')+'Фото DNS</span>','picDock','aria-label="Увеличить фото DNS"'):''
}
function pickModel(a,focus=false){
 if(!a)return
 let v=++assetVersion
 selectedItem=a;inspecting=true;browserList?.focus(a);requestPrice(a)
 $('#empty')?.remove()
 const p={...data(),[a.type]:a}
 const fit=candidateFit(data(),a,!!build.front)
 previewFront=fit.front
 const info=fit.label?'<button class="previewFit '+(fit.ok?'fits':'mismatch')+'" data-act="whyFit:'+a.id+'">'+icon(fit.ok?'Check':'TriangleAlert')+esc(fit.label)+icon('ChevronRight')+'</button>':''
 const render=g=>{
  if(v!==assetVersion||!chosen||!inspecting)return
  app.inspect(a,p,build.mode,g)
  const spec=a.type==='board'?boardHeaders(a):null
  const pinout=spec?'<div class="boardSpec">'+headerSummary(a)+' · '+(spec.src?'<a target="_blank" rel="noopener" href="'+esc(spec.src)+'">'+spec.status+' ↗</a>':spec.status)+'</div>':''
  hud.innerHTML='<div class="learnhud">'+(g?icon('Rotate3d')+(g.userData.source?'3D-модель изделия':'Файл GLB'):badge(a))+' · '+(a.aio?'Жидкостное охлаждение':titles[a.type])+'</div><h1 class="previewTitle">'+esc(a.name)+'</h1><div class="pspec">'+esc(a.spec)+'</div>'+pinout+info+'<div id="productPhoto">'+photoPanel(a)+'</div>'
  toolbar.innerHTML='<div id="toolbar">'+act('spin',icon('RotateCw'),'','title="Автовращение" aria-label="Автовращение" id="spin"')+act('try',icon('PcCase')+'В корпусе','')+(!g&&['case','board'].includes(a.type)&&app.webgl?act('ioZoom',icon(a.type==='board'?'CircuitBoard':'Power')+'<span>Кнопки и порты</span>','','id="ioZoom" aria-label="Кнопки и порты" aria-pressed="false" title="Кнопки и порты"'):!g&&examples[a.type]&&(a.type!=='cooler'||a.aio)?act('ref:'+(a.type==='fan'&&a.white?'fan-white':examples[a.type]),icon('Boxes')+'Образец','','title="Посмотреть отдельный 3D-образец этого типа"'):act('gallery',icon('Boxes'),'','aria-label="Библиотека 3D" title="Библиотека 3D"'))+act('model',icon('Upload'),'','aria-label="Загрузить модель GLB" title="Загрузить собственную модель GLB"')+(g&&!g.userData.source?tool('forgetGLB','Trash2','Убрать модель GLB'):'')+'<span class="sep"></span>'+act(returnStep?'place:'+a.id:'set:'+a.id,icon('Check')+(returnStep?'Заменить':'На стол'),'active')+(!returnStep?act('place:'+a.id,icon('Wrench')+'<span>Монтаж</span>','','aria-label="Ручной монтаж" title="Ручной монтаж"'):'')+'</div>'
  tip.innerHTML='<span>'+icon('Mouse')+'Потяни, чтобы повернуть</span><b></b><span>'+(!g&&a.type==='case'?icon('Power')+(a.itxOnly?'Кнопка включает индикатор питания':/lancool (iii|3) rgb/i.test(a.name)?'C меняет цвет, M меняет режим':'Кнопка на корпусе меняет подсветку'):icon('ZoomIn')+'Колесо меняет масштаб')+'</span>'
 }
 for(let el of document.querySelectorAll('.option'))el.classList.toggle('examining',el.dataset.item===a.id)
 render()
 modelFor(a).then(g=>{if(g)render(g)}).catch(()=>{})
 if(focus&&innerWidth<801)scrollTo(0,0)
}
function tryInCase(keep=false){
 let a=selectedItem
 if(!a)return
 if(a.type==='fan'&&data().case)return offerFan(a)
 let p={...data(),[a.type]:a}
 if(p.cooler?.aio)p.cooler={...p.cooler,front:!!previewFront}
 const issue=mountProblem(p)
 if(issue){if(keep)previewFront=!previewFront;mountMessage(p,issue);return}
 const obstruction=physicalProblem(p)
 if(obstruction){dialog('Детали не помещаются','<p>'+esc(obstruction.why)+'</p>'+act('dismiss','Вернуться','primary'));return}
 inspecting=false
 if(!keep){
  let body=p.case&&look(p.case)
  previewPanel=!!(body&&a.type!=='case'&&(body.short||body.solid||openPanel))
 }
 app.build(p,{onAudit:o=>{if(o.faults.length)hud.innerHTML+=act('details3d',icon('TriangleAlert')+'Проверь размещение','airButton')},keep,openPanel:previewPanel,visible:[...keys.filter(k=>k!=='paste'),...(p.cooler?.aio?['radiator','hoses']:[])],mode:build.mode})
 hud.innerHTML='<div class="learnhud">'+icon('PcCase')+'Примерка · без сохранения</div><h1 class="previewTitle">'+esc(a.name)+'</h1>'
 toolbar.innerHTML='<div id="toolbar">'+act('peek:'+a.id,icon('Rotate3d')+'Деталь','')+(p.case?lidButton(true):'')+(p.cooler?.aio?(radiatorFit(p.case,p.cooler,p.gpu,!previewFront)?'<span class="seatOnly">'+(previewFront?'Спереди':'Сверху')+'</span>':act('previewMount',previewFront?'Спереди → наверх':'Сверху → вперёд','')):'')+act(returnStep?'place:'+a.id:'set:'+a.id,icon('Check')+(returnStep?'Заменить':'На стол'),'active')+(!returnStep?act('place:'+a.id,icon('Wrench')+'<span>Монтаж</span>','','aria-label="Ручной монтаж" title="Ручной монтаж"'):'')+'</div>'
}
function offerFan(a){
 if(!fanSpec(a)||!a.price){
  dialog('Проверь характеристики','<p>Для монтажа нужны цена, диаметр и разъём питания 3 или 4 pin. Выбери другую модель или укажи данные вручную.</p>'+act('dismiss','Назад','primary'))
  return
 }
 show()
 airflowReport('',true,a)
}
function installFromCatalog(id,hands){
 let a=parts[id],step=returnStep
 if(!a)return
 if(a.type==='fan'&&!step&&app.webgl){
  if(!data().case){dialog('Выбери корпус','<p>Крепления и допустимый диаметр зависят от корпуса.</p>'+act('choose:case','Выбрать корпус','primary'));return}
  return offerFan(a)
 }
 const ids=build.ids.slice();ids[keys.indexOf(a.type)]=id
 const next=byKey(ids)
 const preferred=!inspecting&&selectedItem===a?previewFront:!!build.front
 const fit=candidateFit(data(),a,preferred)
 const seat=positionFor(next,preferred)
 if(seat.issue&&(hands||step||['cooler','case'].includes(a.type)||a.type==='gpu'&&seat.issue.gpu)){
  mountMessage(next,seat.issue,!hands&&!step?(a.type==='cooler'?'case':'cooler'):'',id)
  return
 }
 if(step&&physicalProblem({...next,cooler:next.cooler&&{...next.cooler,front:seat.front}})){
  dialog('Проверь размеры','<p>'+esc(fit.issue?.why||'Проверь совместимость детали с корпусом.')+'</p>'+act('dismiss','Вернуться','primary'));return
 }
 if(onlyMatches&&!fit.ok){
  dialog('Деталь не подходит','<p>'+esc(fit.issue.why)+'</p>'+act('dismiss','Вернуться','primary'))
  return
 }
 returnStep=null
 if(!step&&!hands){desk=true;spread=false;openPanel=false;labels=false}
 let draft={...build,ids,assembled:false,front:seat.front}
 if(next.cooler?.aio&&next.case&&['case','cooler'].includes(a.type))toast('Радиатор '+next.cooler.mm+' мм · '+(seat.front?'спереди':'сверху'))
 if(hands&&!step){mountItem(draft,a.type);return}
 change(draft,{animate:a.type})
 if(step&&!missing().length){
  manual()
  if(!session)return
  if(step&&carry){session.skipped=carry.skipped;session.attempts=carry.attempts;carry=null}
  const k=(a.aio&&step==='cooler')?'radiator':step||(a.aio?'radiator':({ram:'ramA'}[a.type]||a.type))
  let n=session.list.findIndex(x=>x.part===k)
  if(n<0)n=session.list.findIndex(x=>x.part===a.type)
  if(n>=0)jump(n)
 }
}
function mountItem(draft,kind,oneStep=''){
 if(!app.webgl){change(draft);toast('Для монтажа нужен WebGL 2');return}
 const chosenParts=byKey(draft.ids),p=byKey(defaultSet)
 for(let k of keys)if(chosenParts[k])p[k]=chosenParts[k]
 if(p.cooler?.aio)p.cooler={...p.cooler,front:!!draft.front}
 if(p.cooler?.aio){
  const issue=mountProblem(p)
  if(issue){mountMessage(p,issue);return}
 }
 const issue=physicalProblem(p)
 if(issue&&[issue.a,issue.b].includes(kind)){
  dialog('Проверь размеры','<p>'+esc(issue.why)+'</p>'+act('dismiss','Вернуться','primary'));return
 }
 const jobs={fan:['fan','fanfix','sysfan'],disk:['disk','diskfix','sata','satapwr'],case:['case'],board:['board','mbfix','panel','audio','usb','usb2','typec','sysfan'],cpu:['cpu'],ram:['ramA','ramB'],ssd:['ssd','m2fix'],cooler:['radiator','radfix',...((draft.applied&&!(build.omitted||[]).includes('paste'))?[]:['paste']),'cooler','coolfix','pump','cpufan'],gpu:['feedGPU','gpu','gpufix',...gpuPorts(p.gpu).map(t=>t.id),'video'],psu:['psu','psufix','feedCPU','feedATX','eps','atx'],paste:['paste']}
 const targets=oneStep?[oneStep]:jobs[kind]
 const list=practice(p).filter(s=>targets.includes(s.part))
 if(!list.length){toast('Шаг не требуется для этой конфигурации');return}
 let fixtures=[]
 let needCase=['board','gpu','psu','fan','disk'].includes(kind)||kind==='cooler'&&p.cooler?.aio
 let needBoard=!['case','fan'].includes(kind)
 if(needCase&&!chosenParts.case)fixtures.push('корпус')
 if(needBoard&&!chosenParts.board)fixtures.push('плата')
 if(['cooler','paste'].includes(kind)&&!chosenParts.cpu)fixtures.push('процессор')
 if((kind==='gpu'||kind==='board')&&!chosenParts.psu&&list.some(s=>s.part==='gpupwr'))fixtures.push('блок питания')
 let keep=k=>{
  if(k==='cableTray'||k.startsWith('feed'))return true
  if(k==='board')return needBoard||!!chosenParts.board
  if(k==='cpu')return ['cooler','paste'].includes(kind)||!!chosenParts.cpu
  if(k==='case')return needCase||!!chosenParts.case
  if(k==='ramA'||k==='ramB')return !!chosenParts.ram
  if(['cpufan','pump','hoses','radiator'].includes(k))return !!chosenParts.cooler
  if(k==='paste')return !!chosenParts.cooler||kind==='paste'
  if(keys.includes(k))return !!chosenParts[k]
  return targets.includes(k)
 }
 for(let step of list){
  if(step.assembly)step.assembly=step.assembly.filter(keep)
  step.before=step.before.filter(keep)
  step.after=step.after.filter(keep)
 }
 exitExpanded();endManual();chosen='';palette=false;selectedItem=null;assetVersion++
 session={trial:{p,draft,kind,fixtures},list,n:0,ok:false,order:[],skipped:[],attempts:0,hint:false,err:''}
 $('#empty')?.remove();document.body.classList.add('learning','practice');$('#design').classList.remove('active');$('#manual').classList.add('active')
 manualView()
}
function finishMount(){
 const {draft,kind}=session.trial
 let covered=new Set(session.list.map(x=>x.part))
 if(kind==='cooler'&&covered.has('cooler')){covered.add('pump');covered.add('cpufan')}
 if(kind==='gpu'&&covered.has('gpu'))for(const id of ['gpupwr','gpupwr2','gpupwr3'])covered.add(id)
 draft.omitted=[...(draft.omitted||[]).filter(k=>!covered.has(k)),...session.skipped]
 if(covered.has('paste'))draft.applied=!session.skipped.includes('paste')
 if(kind==='cpu')draft.applied=false
 const msg=session.skipped.length?'Пропуски учтены в тренировке.':'Монтаж завершён. Выбери следующую деталь.'
 endManual();change(draft,{reset:true});toast(msg)
}
let previewFront=false
$('#modelInput').onchange=async e=>{
 let f=e.target.files[0],a=selectedItem;e.target.value=''
 if(!a||!f)return
 try{await modelFor(a,f);if(chosen&&selectedItem===a){pickModel(a);browserList?.refresh();toast('Модель сохранена для этого товара')}}
 catch(err){toast('Не удалось открыть модель. '+(err.message||'Проверь формат GLB.'))}
}
function changeDuringStep(){
 const step=session.list[session.n]
 const k=step.part.startsWith('ram')?'ram':step.part==='radiator'?'cooler':step.part
 if(session.trial){let t=session.trial.kind;show();choose(t);return}
 returnStep=step.part;carry={skipped:session.skipped.slice(),attempts:session.attempts}
 show();choose(k)
}
function cancelChoose(){
 if(chosen&&browserList?.returnToList())return
 const prev=returnStep;returnStep=null
 show();if(prev)manual()
}

function inspectMount(){
 const p=data()
 if(!p.cpu||!p.board||!p.cooler)return
 const m=socketMount(p.board.socket)
 hud.innerHTML='<div class="learnhud" id="mountView">'+icon('Wrench')+'Крепление · '+esc(m.socket)+'</div><h1>'+m.pitch.join(' × ')+' мм</h1><div class="pspec">Между центрами отверстий. '+(p.cooler.aio?'Корпус помпы скрыт.':'Радиатор скрыт.')+'</div>'
 toolbar.innerHTML='<div id="toolbar">'+act('spin',icon('RotateCw'),'','title="Автовращение" aria-label="Автовращение" id="spin"')+act('design',icon('ArrowLeft')+'К сборке','active')+'</div>'
 tip.innerHTML='Поверни плату, чтобы увидеть опорную пластину сзади'
 app.build(p,{stage:'close',service:true,visible:['board','cpu','cooler','ram']})
}
function airflowReport(report='',editFans=false,offer=null,resume=false){
 const p=data()
 const partial=missing().length>0
 if(!app.webgl||!p.case||(partial&&!editFans)||session)return
 if(physicalProblem(p)){fitReport();return}
 endAir()
 const keep=!report&&!desk&&!spread
 desk=spread=labels=false;openPanel=true
 show({keep})
 if(modal.open)modal.close()
 document.body.classList.add('showAir')
 modal.classList.add('airReport')
 const header=partial?'Вентиляторы корпуса':report?'Пробный запуск':'Обдув корпуса'
 modal.innerHTML='<div class="dhead"><h2>'+header+'</h2>'+tool('dismiss','X','Закрыть')+'</div><div class="body">'+
  (report?'<div class="postBadge">'+icon('Check')+' Самопроверка завершена</div>':'')+
  (partial?'<section id="thermal"><section id="fanControls"></section><p class="small">Добавь все восемь основных деталей, чтобы увидеть нагрев процессора и видеокарты.</p></section>':thermalPanel())+report+(!report?act('dismiss','Вернуться к деталям','secondary airDone'):'')+'</div>'
 modal.show();modal.scrollTop=0
 const total=()=>totalPrice(billIds(build))
 function changeHeaders(pins){
  undo.push(copy(build));if(undo.length>36)undo.shift()
  if(pins)build.pinout=pins
  else delete build.pinout
  const slots=build.fanLayout?.slots||{}
  delete slots.$case;delete slots.$cooler
  for(const s of Object.values(slots))if(s.product||s===slots.$hub){s.port=null;s.led=null}
  delete progress['hands:'+sig()]
  persist();airflowReport('',true)
 }
 app.airflow($('#thermal'),{partial,editFans,offer,resume,total,changeHeaders,save:(slots,continuous)=>{
  const prev=build.fanLayout?.slots||{}
  if(!continuous&&(!!prev.$hub!==!!slots.$hub||Object.keys({...prev,...slots}).some(id=>prev[id]?.product!==slots[id]?.product))){
   undo.push(copy(build));if(undo.length>36)undo.shift()
  }
  const lightChange=['$case','$cooler'].some(k=>prev[k]?.led!==slots[k]?.led)
  build.fanLayout={caseId:p.case.id,slots}
  if(lightChange)queueMicrotask(()=>{
   if(modal.open&&modal.classList.contains('airReport'))airflowReport(report,true)
  })
  persist()
  if(continuous)return
  updateStart()
  const pos=$('.partlist')?.scrollTop
  panel()
  if(pos)$('.partlist').scrollTop=pos
  if($('.fanTotal strong'))$('.fanTotal strong').textContent=total()
 }})
 if(innerWidth<=800)scrollTo(0,0)
}
function boot(stats=null){
 exitExpanded()
 if(!session&&pendingFans(build).length){airflowReport('',true,null,true);return}
 // The only other entry is the report at the end of a full run, including skipped cables.
 if(!bootReady()&&!stats){
  if(session)toast('Сначала заверши все этапы сборки')
  else if(missing().length)compatibility()
  else if(physicalProblem(data()))fitReport()
  else dialog('Сначала собери ПК','<p>Один раз пройди ручную сборку без пропусков. После этого можно сразу запускать любой полный комплект.</p><div class="cols">'+act('dismiss','Назад','secondary')+act('manual',progress['hands:'+sig()]?.part?'Продолжить сборку':'Начать сборку','primary')+'</div>')
  return
 }
 // Audit the installed parts and cable routes, even when starting from the desk.
 if(!session){
  returnStep=null
  desk=spread=labels=false
  show({mode:-1})
 }
 const p=data(),miss=missing(),list=errors(),entries=[]
 let skips=new Set(stats?.skipped||(session?[]:build.omitted)||[])
 if(session){
  let done=session.list.slice(0,session.n+(session.ok?1:0))
  let seen=done.flatMap(x=>x.after)
  let unbuilt=keys.slice(0,8).filter(k=>!seen.includes(k==='ram'?'ramA':k))
  for(let k of unbuilt)if(!miss.includes(k))miss.push(k)
  session.list.slice(done.length).forEach(s=>{if(s.cable||s.part==='paste')skips.add(s.part)})
  for(let k of session.skipped||[])skips.add(k)
 }
 const push=(id,title,body,k,warn=false)=>entries.push({id,title,body,k,warn})
 const names={board:'Без материнской платы нельзя соединить и запустить компоненты.',cpu:'Без процессора не начнётся самопроверка POST.',case:'Стенд можно запустить вне корпуса, но сборка ещё не закончена.',ram:'Без оперативной памяти инициализация остановится на DRAM.',cooler:'Без охлаждения есть риск перегреть процессор. Сначала установи систему охлаждения.',gpu:'Для видеовыходов видеокарты нужна сама карта. Встроенная графика есть не у всех процессоров.',ssd:'Можно попасть в UEFI, но загружать систему с выбранного накопителя пока нельзя.',psu:'Материнская плата не получает питание.'}
 for(const fault of app.coords?.()?.faults||[]){
  const part=[fault.a,fault.b].find(a=>keys.includes(a))||'case'
  push('3D','Проверь размещение',diagnostic(fault),part,true)
 }
 for(let k of miss)push(k.toUpperCase(),'Не установлено · '+titles[k],names[k],k,k==='case'||k==='ssd')
 for(let e of list){
  let type=e.a==='board'?'SIZE':e.a==='ram'?'DRAM':e.a==='psu'?'POWER':e.a==='cpu'?'CPU':e.a==='gpu'?'VGA':'COOL'
  let title={CPU:'Процессор не встанет в сокет',DRAM:'Память не подходит к слотам',SIZE:'Плата не помещается',POWER:'Запас мощности под вопросом',VGA:'Недостаточно места для карты',COOL:'Не совпадают размеры или крепления'}[type]
  let extra={cpu:' Контакты и ключи различаются. Сверь сокет и список поддерживаемых CPU платы. Не прижимай процессор силой.',ram:' Выбери память поколения '+p.board.mem+'.',psu:' Это рекомендация, а не гарантия отказа при старте. Под нагрузкой возможны отключения. Проверь потребление и разъёмы.',board:' Замени корпус на ATX или плату на Micro-ATX.'}[e.a]||''
  if(e.a==='ram'&&p.board?.itx&&p.ram.count>2&&e.why.includes('слота.')){push('DRAM','Недостаточно слотов памяти',e.why,e.a);continue}
  if(e.b==='case'&&e.a==='psu'){push('SIZE','Блок питания не помещается',e.why,e.a);continue}
  if(e.a==='board'&&p.case?.itxOnly)extra=' Подбери плату Mini-ITX.'
  push(type,title,e.why+extra,e.a,e.a==='psu')
 }
 const skippedInfo={
  paste:['TEMP','Нет термоинтерфейса','В этом упражнении на подошве нет готового слоя пасты. Тепло отводится хуже, возможны перегрев и снижение частоты. Перед запуском нанеси пасту.'],
  cpufan:['FAN','Нет сигнала CPU_FAN','Вентиляторы не подключены. Возможна остановка загрузки с предупреждением об оборотах.'],
  pump:['PUMP','Помпа не запитана','Жидкость не циркулирует. Подключи помпу по руководству СЖО до запуска.'],
  panel:['POWER','Кнопка не сработает','Контакты POWER SW остались без кабеля. Кнопка корпуса не замкнёт цепь включения.'],
  eps:['CPU','Процессор не получает питание','Одного ATX 24 pin недостаточно. Подключи CPU 4+4 к CPU_PWR.'],
  atx:['ATX','Плата обесточена','Подключи основной 24-контактный кабель питания.'],
  mains:['AC','Нет сетевого питания','Сетевой вход БП не подключён.'],
  video:['VIDEO','Экран останется чёрным','Монитор не подключён к выходу видеокарты. Сам компьютер при этом может работать.',true],
  audio:['AUDIO','Нет звука спереди','Не подключён HD AUDIO. Задние выходы будут работать.',true],
  usb2:['USB2','Передний USB 2.0 отключён','Подключи кабель к девятиконтактной колодке USB 2.0.',true],
  typec:['USB-C','Передний USB-C отключён','Подключи кабель к внутреннему разъёму Type-E.',true],
  usb:['USB','Передние USB 3 отключены','Подключи кабель USB корпуса к внутренней колодке.',true],
  sata:['SATA','Диск не виден в системе','Провод питания не передаёт данные. Соедини узкий разъём SATA с платой.',true],
  satapwr:['SATA','Диск не получает питание','Подключи широкий разъём SATA Power от блока питания.',true],
  sysfan:['FAN','Вентилятор корпуса отключён','Проверь обдув и подключение к SYS_FAN.',true],
  gpupwr:['VGA','Видеокарте не хватает питания','Без кабеля дополнительного питания карта может не вывести изображение. Подключи нужный разъём БП.']
 }
 for(const [i,{id}] of gpuPorts(data().gpu).entries())if(id!=='gpupwr'){
  skippedInfo[id]=['VGA','Пропущен разъём питания №'+(i+1),'Подключи все входы питания на внешней кромке видеокарты.']
 }
 for(let k of skips)if(skippedInfo[k]){
  let [id,title,msg,w]=skippedInfo[k];push(id,title,msg,'@'+k,w)
 }
 let hard=entries.some(e=>!e.warn),noteList=uncertain(p),pending=noteList.length
 let title=hard?'Запуск остановлен':entries.length?'Запуск с предупреждениями':pending?'Явных конфликтов нет':'Пробный запуск прошёл'
 let manualStats=stats?note('Винтов затянуто — '+stats.screws+' · Кабелей подключено — '+stats.wires+' · Повторных попыток — '+stats.attempts):''
 if(stats?.unlocked)manualStats=note('Теперь можно сразу запускать другие сборки. В разделе «Сборка» включён автопереход. Там же можно отключить подсказки.')+manualStats
 let panel='<div class="post '+(hard?'fail':entries.length?'care':'')+'"><div>'+icon(hard?'TriangleAlert':'Power')+' '+(hard?'ПИТАНИЕ НЕ ПОДАНО':'СИМУЛЯЦИЯ POST')+'</div><strong>'+title+'</strong><p>'+(hard?'Перед включением устрани причины отказа. Физически несовместимые детали показаны вместе только для тренировки.':'По проверенным параметрам можно продолжить. Реальный результат зависит в том числе от версии BIOS и точной модели платы.')+'</p></div>'
 panel+=manualStats+entries.map(({id,title,body,k,warn})=>'<section class="fault '+(warn?'care':'')+'"><b>'+id+'</b><strong>'+esc(title)+'</strong><p>'+esc(body)+'</p>'+(k.startsWith('@')?act('repair:'+k.slice(1),'Вернуться к шагу'+icon('ArrowRight'),'textlink'):act('repair:'+k,'Заменить · '+titles[k]+icon('ArrowRight'),'textlink'))+'</section>').join('')
 if(!entries.length)panel+='<div class="bootchecks">'+['Питание','Сокет','Память','Видеокарта'].map(x=>'<span>'+icon('Check')+x+'</span>').join('')+'</div>'
 if(pending)panel+='<h3>Проверь по документации</h3><ul>'+noteList.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>'
 panel+='<div class="listrow"><span>Стоимость сборки</span><strong>'+totalPrice(billIds(build))+'</strong></div><div class="cols">'+act('dismiss','Вернуться','secondary')+act('save','Сохранить','primary')+'</div>'
 dialog('Пробный запуск','<div id="selfcheck">'+icon('Power')+' Проверяем питание и компоненты…</div>')
 let token=$('#selfcheck')
 setTimeout(()=>{
  if(token!==document.querySelector('#selfcheck')||!modal.open)return
  if(!hard&&!session&&bootReady()&&app.webgl){airflowReport(panel);return}
  if(!session)show({mode:hard?-1:build.mode})
  token.outerHTML=panel
 },550)
}
function repair(k){
 if(k==='paste'||!keys.includes(k)){
  if(!session&&build.omitted?.includes(k)){
   const type=({sata:'disk',satapwr:'disk',paste:'paste',cpufan:'cooler',pump:'cooler',video:'gpu',gpupwr:'gpu',gpupwr2:'gpu',gpupwr3:'gpu',mains:'psu',atx:'psu',eps:'psu'})[k]||'board'
   mountItem(copy(build),type,k);return
  }
  if(!session)manual()
  if(session){let n=session.list.findIndex(x=>x.part===k);if(n>=0)jump(n)}
  return
 }
 show();choose(k)
}

function naming(save=false){
 dialog(save?'Сохранить сборку':'Название сборки','<form id="namer"><input id="given" required maxlength="36" aria-label="Название" value="'+esc(build.name)+'"><div class="cols">'+act('dismiss','Отмена','secondary','type="button"')+'<button type="submit" class="primary">'+(save?'Сохранить':'Готово')+'</button></div></form>')
 let input=$('#given');input.focus();input.select()
 $('#namer').onsubmit=e=>{
  e.preventDefault()
  if(!input.value.trim())return
  build.name=input.value.trim()
  if(save){
   saved.unshift(copy(build));persist()
   toast(persisted?'Сборка сохранена':'Сохранено только до закрытия окна')
  }else persist()
  modal.close();if(!lesson&&!session)overview()
 }
}
function rigGallery(){
 const rows=rigs.map(({title,tag,ids},i)=>{
  const p=byKey(ids),cpu=p.cpu.name.replace(/^(AMD|Intel) /,'')
  const desc=cpu+' · RTX '+p.gpu.rtx
  return act('rig:'+i,(rigPhotos[i]?'<img alt="" src="'+rigPhotos[i]+'">':'')+
   '<span class="rigText"><small>'+esc(tag)+'</small><strong>'+esc(title)+'</strong><span>'+esc(desc)+'</span>'+
   '<span class="rigBottom"><b>'+totalPrice(ids)+'</b><span>Осмотреть '+icon('ArrowRight')+'</span></span></span>','rigTile')
 }).join('')
 dialog('Готовые сборки','<p class="rigIntro">Выбери ПК для осмотра в 3D. Можно снять крышку, заменить детали или собрать его самому.</p><div class="rigs">'+rows+'</div>'+
  note('Свою конфигурацию можно вернуть кнопкой «К своей сборке». '+(manualCompleted?'Для проверки ПК нажми «Пробный запуск».':'Для быстрого запуска один раз собери любой ПК вручную без пропусков.'))+backToBuild())
}
function viewRig(n){
 const rig=rigs[n]
 if(!rig)return
 if(!restore)restore=copy(build)
 change({name:rig.title,ids:rig.ids.slice(),mode:0,front:!!rig.front},{reset:true,inspect:true})
}
function library(){
 dialog('Мои сборки',backToBuild()+'<p>Текущая сборка сохраняется автоматически в этом браузере. Создай копию, чтобы вернуться к ней после экспериментов.</p><div class="cols">'+act('save',icon('Bookmark')+'Сохранить','primary')+act('download',icon('Download')+'Список','secondary')+'</div><div class="cols">'+act('new',icon('Plus')+'С нуля','secondary')+act('rigs',icon('PcCase')+'Готовые сборки','secondary')+'</div>'+(!persisted?'<div class="err">Хранилище недоступно. Записи останутся только до закрытия страницы.</div>':'')+'<h3>Сохранённые копии</h3>'+(saved.length?saved.map((b,i)=>'<div class="saved"><strong>'+esc(b.name)+'</strong><p>'+totalPrice(billIds(b))+' · '+(b.ids.slice(0,8).filter(Boolean).length)+' из 8</p><p>'+b.ids.filter(id=>parts[id]&&['cpu','gpu'].includes(parts[id].type)).map(id=>parts[id].name).join(' + ')+'</p><div class="cols">'+act('load:'+i,'Открыть','secondary')+tool('delete:'+i,'Trash2','Удалить копию')+'</div></div>').join(''):'<p>Здесь появятся твои сборки.</p>'))
}
function download(){
 const content=['PC Lab — '+build.name,rateNote(),'Цены с пометкой «Ориентир» указаны для серии, включая б/у. Наличие и цена зависят от города.','',...keys.map((k,i)=>{let a=parts[billIds(build)[i]];return a?(a.custom?'[Вручную] ':'')+a.full+'  —  '+rub(a.price)+' · '+priceInfo(a)+'\r\n'+a.spec+'\r\n'+a.url+(a.estimate?'\r\n'+a.priceURL:'')+'\r\n':k==='paste'?'Термопаста — своя':titles[k]+' — не выбрано'}).filter((_,i)=>i!==10||billIds(build)[10]),...fanBill(build).map(({a,count,quantity,pack})=>(a.type==='hub'?'Хаб · ориентир ':'Вентилятор ')+a.name+' · установлено '+count+' шт. · '+quantity+' × '+pack+' шт. — '+rub(a.price*quantity)+'\r\n'+a.spec+'\r\n'+a.url+'\r\n'),'Итого  '+totalPrice(billIds(build)),...errors().map(e=>e.why)].join('\r\n')
 let anchor=document.createElement('a')
 anchor.href=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'}))
 anchor.download='PC-Lab — '+build.name.replace(/[\\/:*?"<>|]/g,'')+'.txt';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),2000)
}
const fmt=t=>new Date(t).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})
function priceInfo(a){return a.estimate?'Ориентир по RTX '+a.rtx+' · возможны б/у':a.updated?[a.city,fmt(a.updated)].filter(Boolean).join(' · '):a.custom?'Вручную':a.tracker?'DNS через PCstonks · '+a.asof+(a.available?'':' · нет в наличии'):a.price?'Снимок DNS · 21.12.2026':'Цена не получена'}
function sumLabel(ids){
 let m=ids.filter(id=>id&&!parts[id]?.price).length
 return m?'Без цены · '+m:'Итого'
}
function totalPrice(ids){
 let count=ids.filter(id=>id&&!parts[id]?.price).length
 return (ids.some(id=>parts[id]?.estimate)?'≈ ':'')+(count?(amount(ids)?rub(amount(ids))+' + ?':'Цена неизвестна'):rub(amount(ids)))
}
function sources(){
 let known=Object.values(parts).filter(x=>x.price).length
 let tools=feed.available?'<p>Windows-версия раз в сутки проверяет карты товаров DNS. Для цен выбранной сборки сначала запрашиваются карточки DNS. Если магазин недоступен, приложение ищет публичные названия или артикулы на PCstonks. Повторная проверка через два часа. Если в списках DNS нет цен, в фоне проверяется история PCstonks по страницам. Прямые цены DNS за тот же день имеют приоритет.</p><div class="cols">'+act('sync:city','Открыть DNS','secondary')+act('sync:'+(feed.running||feed.tableActive?'pause':'now'),feed.running||feed.tableActive?'Пауза':'Обновить','primary')+'</div>':'<p>Открыт автономный каталог. Автоматические обновления доступны в PC-Lab.exe.</p>'
 dialog('Каталог и цены','<p>'+rateNote()+'</p><p>Исходные цены указаны в рублях. Пересчёт ориентировочный. <a href="https://cbu.uz/ru/arkhiv-kursov-valyut/" target="_blank" rel="noopener">Курсы валют</a></p><p>Хаб оценён в 1 590 ₽. Знак ≈ у видеокарты означает ориентир по модели графического процессора. Это цена одного из исполнений, в том числе б/у. В карточке «Сайт» ведёт к спецификации производителя, «Цена» — к источнику оценки. Такие цены не обновляются автоматически.</p><div id="feedtext" class="ok">'+esc(feed.text)+(feed.city?' · '+esc(feed.city):'')+'</div>'+note('В каталоге '+Object.keys(parts).length+' позиций. Известны цены для '+known+'. '+(feed.tblCount?'Цены через PCstonks · '+(feed.tblPage||0)+' из '+feed.tblCount+' стр. · обновлено '+(feed.tblMatches||0)+'. ':'')+(feed.tblError?'Проверка истории приостановлена до следующей попытки. ':'')+(feed.gaps?'Не получилось дочитать разделы DNS ('+feed.gaps+'). ':'')+(feed.mapsPage?'Карты DNS загружены · '+feed.mapsPage+' из '+feed.mapsCount+'. ':'')+(feed.mapsError?'Обновить список DNS не удалось. ':'')+(feed.direct?'Карточки DNS недоступны ('+feed.direct+'). ':'')+(feed.priceChecked?'Цена по совпадению проверена '+fmt(feed.priceChecked)+'.':''))+tools+'<p>Данные '+link('https://pcstonks.com/catalog/','PCstonks')+' отражают наблюдения за ценами DNS на указанную дату. Товар может быть архивным, цена в твоём городе может отличаться. Без совпадения цена останется неизвестной.</p>'+build.ids.filter(Boolean).map(id=>'<div class="listrow"><div>'+link(parts[id].url,esc(parts[id].name))+note(esc(priceInfo(parts[id])))+(parts[id].refLink?link('https://pcstonks.com'+parts[id].refLink,'История цены'):'')+'</div><span class="cost">'+rub(parts[id].price)+'</span></div>').join('')+'<div class="listrow"><strong>'+sumLabel(billIds(build))+'</strong><strong>'+totalPrice(billIds(build))+'</strong></div><div class="cols">'+act('download',icon('Download')+'Скачать список со ссылками','secondary')+'</div>')
}
function refreshPrices(updated){
 if(sandboxMode)return
 app.refreshFans?.()
 if(updated){app.refreshScans?.(parts);updateScanUI()}
 if($('#feedtext')&&modal.open){let pos=modal.scrollTop;sources();modal.scrollTop=pos}
 if(!chosen&&!session){let pos=$('.partlist')?.scrollTop||0;panel();$('.partlist').scrollTop=pos;showInspection(app.coords?.()||{})}
 else if(chosen&&updated){
  document.querySelectorAll('.option').forEach(el=>{let a=parts[el.dataset.item];if(a){el.querySelector('.cost').textContent=(a.estimate?'≈ ':'')+rub(a.price);el.querySelector('.itemtime').textContent=priceInfo(a)}})
  browserList?.update();updatePictures(parts)
  const slot=$('#productPhoto')
  if(slot&&selectedItem&&pictureUrl(selectedItem)&&slot.querySelector('img')?.getAttribute('src')!==pictureUrl(selectedItem))slot.innerHTML=photoPanel(selectedItem)
 }
}
function help(){
 dialog('Как пользоваться','<p>В разделе «Готовые сборки» можно рассмотреть четыре ПК и менять любые детали. Кнопка «К своей сборке» вернёт сохранённую конфигурацию.</p><h3>Выбор и примерка</h3><p>«Только совместимые» подбирает детали под текущий комплект. Сними переключатель, чтобы сравнить все товары. Открой «Проверка совместимости» над списком сборки для разбора ограничений. Выбери товар и нажми «На стол». Для тренировки с отдельной деталью выбери «Монтаж». «Примерка» показывает будущий ПК. Нажми «Начать сборку», чтобы установить детали вручную. Собери один ПК без пропусков. После этого в этом браузере можно сразу нажать «Пробный запуск» для любого полного комплекта, даже после замены деталей.</p><h3>Поиск деталей</h3><p>«Готовые 3D» оставляет товары с индивидуальной геометрией или файлом GLB. «По фото» показывает геометрию по снимкам DNS. «Упрощённые» оставляет учебные модели по серии и характеристикам. Переключатель «По моделям» объединяет варианты одного изделия. Нажми на модель, чтобы сравнить варианты. Стрелки переключают модели, а «К списку моделей» возвращает к фильтрам. Вкладка «Все товары» показывает все позиции отдельно. При наличии фото DNS его можно увеличить кнопкой с лупой. Отметка над названием показывает, как построена модель. Нажми на неё для настройки 3D по фото. Для корпуса нажми «Кнопки и порты». Нажми «Примерка», затем значок питания рядом с масштабом. Значок ярлыка скроет подписи. Если есть вторая панель, нажми «Другая панель». У LANCOOL III RGB кнопка C меняет цвет, M переключает режимы. Для выключения подсветки вентиляторов удерживай M три секунды. Кнопка питания на модели переключает подсветку при осмотре и запускает проверку в мастерской. Значок глаза в мастерской и при примерке снимает боковину корпуса. Без фотографии отображается схематичная иконка. Вращай деталь в 3D, чтобы осмотреть её со всех сторон. Левой кнопкой вращай модель, правой перемещай, колесом меняй масштаб. «В корпусе» покажет примерку. «Образец» открывает отдельную модель такого же типа. Значок загрузки позволяет сохранить свою модель GLB для осмотра.</p><h3>Сборка</h3><p>«Выбрать» меняет проект. «Монтаж» запускает монтаж только этой детали и её подключений. Пока комплект неполный, недостающее оборудование временно даёт стенд. В проект оно не попадёт. Пока держишь деталь, колесо поворачивает её на 90°. Отпусти в исходной ориентации, совместив ключи. Чтобы пройти всё по порядку, открой «Сборка» с первого шага. В процессе можно заменить деталь и пропускать кабели или термопасту.</p><h3>Пробный запуск</h3><p>Мастерская допускает любые сочетания. В режиме сборки учитываются пройденные шаги. В мастерской запуск проверяет весь выбранный проект. В реальном ПК не пытайся вставить несовместимую деталь или включать непроверенную сборку.</p><p>Размеры, расположение портов и проводов в учебных моделях упрощены. Для реальной сборки проверь инструкции именно своих компонентов. Импорт GLB привязан к конкретному товару. Модель подгоняется по размерам схемы и может требовать другой ориентации. В упражнениях, а также для помпы и шлангов СЖО в корпусе остаётся учебная геометрия.</p>'+act('gallery','Библиотека 3D','secondary')+act('prices','Каталог и цены DNS','secondary'))
}
function expand(){
 let full=$('#stage').classList.toggle('expanded')
 $('#full').innerHTML=icon(full?'Minimize':'Maximize');$('#full').title=full?'Свернуть':'Развернуть'
 $('#full').setAttribute('aria-label',$('#full').title)
}
function exitExpanded(){if($('#stage').classList.contains('expanded'))expand()}
function sandbox(){
 if(!app.webgl||!build.ids.some(Boolean))return
 endAir();endManual();exitExpanded()
 sandboxMode=true;chosen='';palette=false;lesson=null;updateStart()
 const p=data(),layout=build.free??={}
 const names={},visible=[]
 for(const k of keys){
  if(!p[k]||k==='paste')continue
  if(k==='fan'&&(build.fanLayout?.slots?.rear1?.product||build.fanLayout?.slots?.rear1?.installed===false))continue
  if(k==='ram'){
   names.ramA='Память · 1';p.ramA=p.ram
   if((p.ram.count||2)>1){names.ramB='Память · 2';p.ramB=p.ram}
  }else names[k]=titles[k]
 }
 if(p.cooler?.aio)names.radiator='Радиатор СЖО'
 for(const [id,s] of Object.entries(build.fanLayout?.slots||{})){
  if(s.product&&s.installed){p['extra_'+id]=parts[s.product];names['extra_'+id]=parts[s.product].name}
 }
 visible.push(...Object.keys(names))
 hud.innerHTML='<div class="rowname"><h1>Свободная сборка</h1></div>'
 tip.innerHTML='';toolbar.innerHTML=''
 side.innerHTML=head('Детали',tool('design','X','Вернуться в мастерскую'))+
  '<div id="freeList" class="scroll">'+visible.map(k=>'<button class="freePart" data-free="'+k+'"><span>'+esc(names[k])+'</span><b></b></button>').join('')+'</div>'+
  '<div class="freeEditor" hidden><strong></strong>'+['x','y','z'].map(axis=>'<label>'+axis.toUpperCase()+'<input type="range" min="-700" max="700" step="1" data-axis="'+axis+'"><output></output><button data-turn="'+axis+'" title="Повернуть на 90°">↻ 90°</button></label>').join('')+
  '<div class="cols"><button id="freeReset" class="secondary">На своё место</button><button id="freeRemove" class="secondary">Снять</button></div></div>'+
  '<div class="foot"><div class="cols"><button id="freeCheck" class="secondary">Проверить</button>'+act('design','В мастерскую','primary')+'</div></div>'
 const editor=$('.freeEditor'),buttons=[...side.querySelectorAll('[data-free]')]
 function select(k,pos,rotation,mounted){
  for(const b of buttons){
   const id=b.dataset.free
   b.setAttribute('aria-pressed',String(k===id))
   b.lastChild.textContent=mounted.includes(id)?'●':'+'
  }
  editor.hidden=!k
  if(!k)return
  editor.querySelector('strong').textContent=names[k]
  editor.querySelectorAll('input').forEach((input,i)=>{
   input.value=pos[i]
   input.nextElementSibling.value=pos[i]+' мм'
   input.nextElementSibling.nextElementSibling.title='Поворот '+rotation[i]+'°'
  })
  $('#freeRemove').disabled=k==='case'
 }
 app.build(p,{stage:'free',visible,mode:-1,openPanel:true,free:{layout,select,save:persist}})
 const api=()=>app.free()
 for(const b of buttons){
  b.onpointerdown=e=>{if(e.pointerType==='mouse')api()?.start(e,b.dataset.free)}
  b.onclick=()=>api()?.pick(b.dataset.free)
 }
 editor.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>api()?.edit('rotate',b.dataset.turn,90))
 editor.querySelectorAll('input').forEach(b=>b.oninput=()=>api()?.edit('move',b.dataset.axis,+b.value))
 $('#freeReset').onclick=()=>api()?.edit('reset')
 $('#freeRemove').onclick=()=>api()?.edit('remove')
 $('#freeCheck').onclick=()=>{
  const off=api().inspect()
  dialog('Положение деталей','<p>Сравнение с посадочными местами в модели. Крепёж и проводка проверяются в обычной сборке.</p>'+
   (off.length?'<p>Сняты, смещены или повёрнуты</p>'+off.map(k=>'<div class="listrow">'+esc(names[k])+'</div>').join(''):'<p>Выбранные детали на своих местах.</p>')+
   errors().map(e=>note(esc(e.why))).join('')+act('dismiss','Закрыть','secondary'))
 }
 persist()
}
let session=null
function manual(){
 if(sandboxMode)show()
 endAir()
 if(!missing().length&&pendingFans(build).length){airflowReport('',true,null,true);return}
 const p=data(),issue=physicalProblem(p)
 if(issue){fitReport();return}
 if(missing().length){compatibility();return}
 if(!app.webgl){dialog('Нужен WebGL 2','<p>Для ручной сборки открой файл в Chrome или Edge с аппаратным ускорением. </p><div class="cols">'+act('dismiss','Понятно','primary')+'</div>');return}
 if(session)return
 if(build.assembled){build.assembled=false;delete build.mountedSet;persist()}
 exitExpanded();lesson=null;chosen='';palette=false
 let list=practice(data()),s=progress['hands:'+sig()]||{}
 const rear=build.fanLayout?.slots?.rear1
 if(rear?.product||rear?.installed===false)list=list.filter(t=>!['sysfan','fan','fanfix'].includes(t.part))
 if(build.fanLayout?.slots?.$hub?.rear)list=list.filter(t=>t.part!=='sysfan')
 let n=list.findIndex(x=>x.part===s.part)
 if(n>=0&&list[n].kind==='screw'){
  const step=list[n],passes=step.stagger?2:1
  const saved=Array.isArray(s.order)?s.order:[]
  s.order=saved.filter((v,i)=>Number.isInteger(v)&&v>=0&&v<step.points.length&&saved.slice(0,i).filter(u=>u===v).length<passes)
  s.ok=s.order.length===step.points.length*passes
 }
 session={list,n:Math.max(0,n),ok:n>=0&&!!s.ok,order:n<0?[]:(s.order||[]),skipped:s.skipped||[],attempts:s.attempts||0,hint:false,err:''}
 $('#empty')?.remove()
 document.body.classList.add('learning','practice')
 $('#design').classList.remove('active');$('#manual').classList.add('active')
 manualView()
}
function endManual(){
 clearTimeout(advanceTimer);sandboxMode=false
 session=null
 document.body.classList.remove('practice');$('#manual').classList.remove('active')
}
function failManual(message){
 if(!session)return
 session.attempts++;session.err=message
 let f=$('#handfeedback')
 if(f){f.innerHTML='<strong>'+icon('TriangleAlert')+' Попробуй ещё раз</strong><br>'+message;f.className='feedback'}
 if($('#stage').classList.contains('expanded')||innerWidth<801)toast(message)
 let sc=$('.learnarea')
 if(sc)sc.scrollTop=sc.scrollHeight
 saveManual()
}
function saveManual(){
 if(session.trial)return
 let {n,list,order,ok,attempts}=session
 progress['hands:'+sig()]={part:list[n].part,order,ok,attempts,skipped:session.skipped};persist()
}
function successful(i){
 if(!session||session.ok)return
 const s=session,step=s.list[s.n];s.skipped=s.skipped.filter(k=>k!==step.part)
 if(step.kind==='screw')s.order.push(i)
 s.ok=step.kind!=='screw'||s.order.length===step.points.length*(step.stagger?2:1)
 s.err=''
 if(s.ok)exitExpanded()
 manualView(true)
}
function manualView(keep=false){
 clearTimeout(advanceTimer)
 const auto=manualCompleted&&advance,silent=manualCompleted&&quiet
 updateStart()
 let {n,list,hint,ok,order,err}=session
 const step=list[n],p=session.trial?.p||data(),k=step.part,part=p[k.startsWith('ram')?'ram':k==='radiator'?'cooler':k],isScrew=step.kind==='screw',isPaste=step.kind==='paste',isCable=step.cable
 let title=part?.name||step.cableName||toolNames[k]||'Крестовая отвёртка'
 let count=isScrew?step.points.length*(step.stagger?2:1):1,progressN=ok?1:order.length/count
 let action=step.route?'Проведи штекер через окно':isScrew?'Зажми винт или крути по часовой стрелке':isPaste?'Перетащи шприц и удерживай в центре':isCable?'Перетащи штекер в разъём':'Перетащи деталь на место'
 let index=String(n+1).padStart(2,'0')
 hud.innerHTML='<div class="learnhud">'+icon('Wrench')+step.phase+(part&&!isScrew&&!isCable?' · '+badge(part):'')+'</div><h1>'+step.title+'</h1>'
 toolbar.innerHTML=''
 tip.innerHTML='<span>'+icon(ok?'CircleCheck':'Hand')+(ok?'Готово':action)+'</span><b></b><span>'+icon('Rotate3d')+'Тяни за фон для вращения</span>'+(!ok&&step.kind==='drag'?'<b></b><span>'+icon('RotateCw')+'Колесо вращает деталь</span>':'')
 if(silent)tip.innerHTML=''
 let html=head((session.trial?'Монтаж · ':'Шаг ')+index+' из '+list.length,tool('mrestart','RotateCcw','Начать сборку заново')+tool('design','X','К конструктору'))
 if(manualCompleted)html+='<div class="manualPrefs">'+act('advance','Автопереход'+icon(advance?'Check':'Plus'),'','aria-pressed="'+advance+'"')+act('quiet','Подсказки'+icon(quiet?'Plus':'Check'),'','aria-pressed="'+!quiet+'"')+'</div>'
 html+='<div class="scroll learnarea"><div class="progress">'+list.map((v,i)=>'<span class="'+(i<n||i===n&&ok?'lit':i===n?'now':'')+'"></span>').join('')+'</div>'
 html+='<div class="workcard '+(ok||isScrew?'static':'grab')+'" id="grip">'+(part?thumb(part.id):'<div class="toolIcon">'+icon(isCable?'Cable':isPaste?'Pipette':'Wrench')+'</div>')+'<div><div class="sub">'+(isScrew?'Инструмент':isCable?'Кабель':isPaste?'Расходный материал':titles[part?.type]||'Деталь')+'</div><strong>'+esc(title)+'</strong></div>'+icon(ok?'CircleCheck':isScrew?'RotateCw':'Hand')+'</div>'
 if(isCable&&!silent)html+='<div class="routeInfo">'+icon('Cable')+'<span>'+esc(step.from)+'</span>'+icon('ArrowRight')+'<b>'+esc(step.to)+'</b></div>'
 if(!ok&&!step.route&&(part||isCable||isPaste||k==='radiator'||k==='cooler'))html+='<div class="stepTools">'+(part?act('swapStep',icon('RefreshCw')+'Сменить деталь','textlink'):'')+(isCable||isPaste?act('skip','Пропустить шаг','textlink'):'')+(k==='radiator'?(radiatorFit(p.case,p.cooler,p.gpu,!p.cooler.front)?'<span class="mountNote">'+p.cooler.mm+' мм · '+(p.cooler.front?'спереди':'сверху')+'</span>':act('mount',p.cooler.front?'Спереди → наверх':'Сверху → вперёд','textlink')):'')+'</div>'
 if(!silent)html+='<h3 class="workHeading">'+(ok?'Готово':action)+'</h3><p class="learntext">'+step.desc+'</p>'
 if(isScrew)html+='<div class="screwCount"><span>Затяжка</span><strong>'+order.length+' из '+count+'</strong><div>'+Array.from({length:count},(_,j)=>'<b class="'+(j<order.length?'done':'')+'"></b>').join('')+'</div></div>'
 if(session.trial?.fixtures.length)html+=note('Временный стенд · '+session.trial.fixtures.join(', ')+'. Эти детали не добавляются в смету.')
 if(n===0&&!ok)html+='<div class="safety">'+icon('ShieldCheck')+'<span>Отключи питание и вынь сетевой кабель. Работай на сухом столе, с защитой от статического электричества.</span></div>'
 if(!silent&&!ok&&hint)html+='<div class="feedback good">'+step.hint+'</div>'
 html+='<div id="handfeedback" aria-live="polite" class="'+(ok?'feedback good':err?'feedback':'')+'">'+(ok?'<strong>'+icon('CircleCheck')+' '+(isScrew?'Крепление затянуто':isPaste?'Слой нанесён':step.route?'Кабель проложен':isCable?'Кабель подключён':'Деталь установлена')+'</strong><br>'+(step.done||(isScrew?'Все точки крепления зафиксированы.':isCable?'Провод уложен. Проверь, что он не задевает вентиляторы.':'Деталь заняла правильное положение.')):err)+'</div>'
 html+='</div><div class="foot learnfoot">'+act('mprev',icon('ChevronLeft'),'secondary','aria-label="Назад" title="Вернуться к предыдущему шагу"')+(ok&&auto?'<span class="autoDone">Готово</span>':!ok&&silent?'<span class="autoDone"></span>':ok?act('mnext',(n+1===list.length?(session.trial?'Завершить монтаж':'Включить ПК'):'Дальше')+icon(n+1===list.length?(session.trial?'Check':'Power'):'ArrowRight'),'primary'):act('mhint',icon('Lightbulb')+(hint?'Скрыть подсказку':'Показать подсказку'),'secondary','style="flex:1"'))+tool('mretry','RefreshCw','Повторить шаг')+'</div>'
 side.innerHTML=html
 let insert=list.findIndex(x=>x.part==='board'),psuAt=list.findIndex(x=>x.part==='case')
 let work={step,ok,hint:hint&&!silent,hideGuide:silent,order,title,trunk:step.trunk,length:graphics(p.gpu).dims[0],finished:list.slice(0,n+(ok?1:0)),reinsertAt:psuAt,onlyCase:n>=psuAt&&(n<insert||n===insert&&!ok),fail:failManual,success:successful,clear:()=>{session.err='';$('#handfeedback').innerHTML='';$('#handfeedback').className=''}}
 app.build(p,{onAudit:checkStep,stage:'manual',mode:-1,work,keep,fanLayout:build.fanLayout,visible:(ok?step.after:step.before).filter(k=>!session.skipped.includes(k)),animate:keep&&ok&&!isScrew&&!isPaste&&!isCable?k:null})
 if(!ok&&!isScrew)$('#grip').onpointerdown=e=>app.grab(e)
 saveManual()
 if(ok&&auto){
  const active=session
  advanceTimer=setTimeout(()=>{
   if(session===active&&session.n===n&&session.ok&&!modal.open)jump(n+1)
   else if(session===active&&session.n===n&&session.ok)manualView(true)
  },420)
 }
 if(ok||hint||err) $('.learnarea').scrollTop=$('.learnarea').scrollHeight
 if(!keep&&innerWidth<=800)scrollTo(0,0)
}
function jump(n){
 if(n<0){show();return}
 if(n===session.list.length){
  if(session.trial){finishMount();return}
  const {attempts,list}=session
  let screws=list.filter(a=>a.kind==='screw').reduce((v,a)=>v+a.points.length,0),wires=list.filter(a=>a.cable&&!a.route).length
  wires-=session.skipped.filter(k=>k!=='paste').length
  const skipped=session.skipped.slice()
  const unlocked=!manualCompleted&&!skipped.length
  if(!skipped.length){manualCompleted=true;delete progress['hands:'+sig()];build.omitted=[]}
  desk=spread=labels=false;build.assembled=!skipped.length;build.mountedSet=build.assembled?sig():null;persist()
  if(!skipped.length)endManual()
  boot({attempts,screws,wires,skipped,unlocked})
  return
 }
 session.skipped=session.skipped.filter(k=>session.list.slice(0,n).some(s=>s.part===k));Object.assign(session,{n,order:[],ok:false,hint:false,err:''});manualView()
}
const fpsRoot=$('#fpsPage')
function toggleFPS(on,game){
 if(on===!fpsRoot.hidden)return
 if(on){
  exitExpanded();endAir()
  const sets=[{name:build.name,group:'Сейчас',p:data()},
   ...rigs.map(x=>({name:x.title,group:'Готовая',p:byKey(x.ids)})),
   ...saved.map(x=>({name:x.name,group:'Мои ПК',p:byKey(x.ids)}))]
  fpsPage(fpsRoot,sets,game,icon,esc)
 }else fpsRoot.replaceChildren()
 fpsRoot.hidden=!on
 $('main').inert=on
 document.body.classList.toggle('showFPS',on)
 $('#fps').classList.toggle('active',on)
 if(on)$('#fps').setAttribute('aria-current','page')
 else $('#fps').removeAttribute('aria-current')
 if(on!== (location.hash==='#fps')){
  try{history.replaceState(history.state,'',on?'#fps':location.href.split('#')[0])}catch{}
 }
}
window.addEventListener('hashchange',()=>toggleFPS(location.hash==='#fps'))
document.addEventListener('click',e=>{
 let button=e.target.closest('button[data-act]')
 if(!button){if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}return}
 let [a,v]=button.dataset.act.split(':')
 if(modal.classList.contains('airReport')&&!['plus','minus','resetView'].includes(a))endAir()
 if(modal.open&&button.closest('dialog'))modal.close()
 if(a==='fps'){toggleFPS(true,v);return}
 if(!fpsRoot.hidden){
  toggleFPS(false)
  if((a==='manual'&&session)||(a==='design'&&!session&&!sandboxMode&&!lesson))return
 }
 switch(a){
 case 'dismiss':break
 case 'design':returnStep=null;exitExpanded();show();break
 case 'sandbox':sandbox();break
 case 'advance':advance=!advance;persist();manualView(true);break
 case 'quiet':quiet=!quiet;session.hint=false;persist();manualView(true);break
 case 'manual':manual();break
 case 'mprev':jump(session.n-1);break
 case 'mnext':if(session.ok)jump(session.n+1);break
 case 'mhint':session.hint=!session.hint;manualView();break
 case 'mretry':jump(session.n);break
 case 'mrestart':dialog('Собрать с начала?','<p>Выбор деталей сохранится. Прогресс ручной сборки этой конфигурации будет сброшен.</p><div class="cols">'+act('dismiss','Отмена','secondary')+act('mreset','С начала','primary')+'</div>');break
 case 'mreset':session.attempts=0;jump(0);break
 case 'mountView':inspectMount();break
 case 'air':airflowReport();break
 case 'fanLab':airflowReport('',true);break
 case 'boot':boot();break
 case 'repair':repair(v);break
 case 'swapStep':changeDuringStep();break
 case 'skip':if(!session.skipped.includes(session.list[session.n].part))session.skipped.push(session.list[session.n].part);jump(session.n+1);break
 case 'mount':{
  const p=session.trial?.p||data(),bad=radiatorFit(p.case,p.cooler,p.gpu,!p.cooler.front)
  if(bad){mountMessage(p,bad);break}
  if(session.trial){let {draft,kind}=session.trial;draft.front=!draft.front;mountItem(draft,kind);break}let n=session.n;build.front=!build.front;session.list=practice(data());persist();jump(n);break}
 case 'peek':pickModel(parts[v],true);break
 case 'ioZoom':app.inspectIO?.();break
 case 'boardView':{
  const p=data()
  if(!p.board||session)break
  exitExpanded()
  app.inspect(p.board,p,build.mode)
  app.inspectBoard(()=>show())
  break
 }
 case 'portLabels':app.portLabels?.();break
 case 'spin':button.classList.toggle('active',app.rotate());break
 case 'scanInfo':if(parts[v])dialog('Как построена модель',scanControls(parts[v]));break
 case 'toggleScan':setScanning(!activated());toast(activated()?'Анализ корпусов включён':'Дополнительный анализ фото выключен');break
 case 'scanRetry':if(parts[v]){prepare(parts[v],true);updateScanUI()}break
 case 'gallery':gallery();break
 case 'photo':{const a=parts[v],src=a&&pictureUrl(a,true);if(src)dialog(esc(a.name),'<div class="picZoom"><img referrerpolicy="no-referrer" crossorigin="anonymous" src="'+src+'" alt="'+esc(a.name)+'"></div>'+link(a.url,'Фото товара на DNS'));break}
 case 'ref':study(v);break
 case 'model':$('#modelInput').click();break
 case 'forgetGLB':resetModel(selectedItem).then(()=>{if(selectedItem)pickModel(selectedItem);browserList?.refresh()});break
 case 'lid':openPanel=!openPanel;show({keep:true});break
 case 'peekLid':previewPanel=!previewPanel;tryInCase(true);break
 case 'try':tryInCase();break
 case 'previewMount':previewFront=!previewFront;tryInCase(true);break
 case 'place':installFromCatalog(v,true);break
 case 'sync':sync(v);sources();break
 case 'refreshList':choose(chosen,true);break
 case 'rigs':rigGallery();break
 case 'rig':viewRig(+v);break
 case 'restoreRig':if(restore){const mine=restore;restore=null;change(mine,{reset:true})}break
 case 'library':library();break
 case 'save':naming(true);break
 case 'rename':naming();break
 case 'download':download();break
 case 'new':change({ids:keys.map(()=>null),name:'Новая сборка',mode:0},{reset:true});break
 case 'example':change(fresh(),{reset:true});break
 case 'load':change(copy(saved[v]),{reset:true});break
 case 'delete':dialog('Удалить копию?','<p>'+esc(saved[v].name)+' · '+totalPrice(billIds(saved[v]))+'</p><div class="cols">'+act('library','Отмена','secondary')+act('confirmDelete:'+v,'Удалить','secondary warn')+'</div>');break
 case 'confirmDelete':saved.splice(+v,1);persist();library();break
 case 'reset':dialog('Сбросить сборку?','<p>Можно вернуться к примеру или выбрать все детали с нуля. Сохранённые копии останутся в разделе «Мои сборки».</p><div class="cols">'+act('example','Вернуть пример','secondary')+act('new','Начать с нуля','primary')+'</div>');break
 case 'undo':if(undo.length){build=undo.pop();desk=!build.assembled;spread=false;openPanel=false;persist();show();lastChoice=''}break
 case 'prices':sources();break
 case 'help':help();break
 case 'check':boot();break
 case 'choose':choose(v);break
 case 'addDNS':addDNS(v);break
 case 'back':cancelChoose();break
 case 'fitReport':fitReport();break
 case 'details3d':dialog('Зазоры и кабели',geometryReport(app.coords?.()));break
 case 'findFit':onlyMatches=true;persist();choose(v);break
 case 'switchFace':{
  const p=data()
  if(p.cooler?.aio&&!radiatorFit(p.case,p.cooler,p.gpu,!build.front))change({...build,front:!build.front})
  break
 }
 case 'whyFit':{
  const a=parts[v];if(!a)break
  const view=candidateFit(data(),a,!!build.front)
  const c=a.type==='case'?a:data().case
  dialog(view.issue?'Проверка детали':'Крепление радиатора','<h3>'+esc(a.name)+'</h3><p>'+esc(view.issue?.why||view.label)+'</p>'+(c&&['case','cooler'].includes(a.type)?note(esc(c.name)+' · '+esc(fitText(c))):'')+act('dismiss','Закрыть','secondary'))
  break
 }
 case 'replaceConflict':{
  const a=parts[v];if(!a||session)break
  const ids=build.ids.slice()
  ids[keys.indexOf(a.type)]=a.id
  ids[keys.indexOf(a.type==='cooler'?'case':'cooler')]=null
  change({...build,ids,front:false});break
 }
 case 'set':propose(v);break
 case 'remove':{let ids=build.ids.slice();ids[keys.indexOf(v)]=null;change({...build,ids});break}
 case 'plus':app.magnify(1.22);break
 case 'minus':app.magnify(1/1.22);break
 case 'resetView':app.reset();break
 case 'full':expand();break
 case 'desk':case 'together':case 'spread':case 'labels':case 'light':{
  let current=chosen
  if(a==='together'&&physicalProblem(data())){fitReport();break}
  if(a==='labels')labels=!labels
  else if(a==='light'){build.mode=+v;if(+v>=0)app.selectPalette?.();persist()}
  else{desk=a==='desk';spread=a==='spread';palette=false}
  show({keep:a==='labels'||a==='light'});if(current)choose(current)
  break
 }
 case 'palette':palette=!palette;controls();break
 }
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!fpsRoot.hidden&&!modal.open){
  toggleFPS(false);$('#fps').focus();return
 }
 if(e.key==='Escape'&&$('#guideClose')&&!modal.open){$('#guideClose').click();return}if(e.key==='Escape'&&modal.classList.contains('airReport')){endAir();return}if(e.key==='Escape'&&!modal.open){if($('#stage').classList.contains('expanded'))expand();else if(palette){palette=false;controls()}else if(chosen){cancelChoose()}else if(lesson||session||sandboxMode||$('#mountView'))show()}})
initCurrency(oldRate=>{
 if(searchState.max)searchState.max=String(fromRub(+searchState.max/oldRate))
 if(chosen&&browserList)browserList.refresh()
 else if(!session)refreshPrices(false)
 if(modal.open&&$('#feedtext'))sources()
})
show();persist()
if(location.hash==='#fps')toggleFPS(true)
startSync(()=>billIds(build).map(id=>parts[id]).filter(Boolean),refreshPrices)
