import {item as toPart} from './mapdb.cjs'
import {storedImage} from './profile'
import mapped from './index.json'
import raw from './dns.json'
import more from './more.json'
import {applyClearances} from './catalogGeometry'
import additional from './additional.json'
import liquid from './aio.json'
import rtx from './rtx.json'
export const titles={case:'Корпус',board:'Материнская плата',cpu:'Процессор',cooler:'Охлаждение',ram:'Оперативная память',gpu:'Видеокарта',ssd:'SSD-накопитель',psu:'Блок питания',paste:'Термопаста',disk:'Диск SATA',fan:'Вентилятор корпуса'}
export const keys=Object.keys(titles)
export const info={
 disk:'Дополнительное место для данных. Диски SATA требуют кабеля данных к плате и питания от блока питания.',
 fan:'Выбери подходящее место в корпусе. Закрепи вентилятор четырьмя винтами, подключи к SYS_FAN и настрой направление и обороты в «Обдуве».',
 paste:'Для тренировки шприц доступен всегда. Добавляй тюбик в смету, только если хочешь купить пасту отдельно. Поверх готового слоя её наносить не нужно.',
 case:'Определяет, поместятся ли плата, видеокарта и кулер. Передние вентиляторы обычно подают свежий воздух, задний выводит нагретый.',
 board:'Соединяет все детали. Сокет должен подходить процессору, слоты памяти — модулям DDR, а размер платы — корпусу.',
 cpu:'Выполняет команды программ. Проверь сокет и версию BIOS платы. В комплекте OEM обычно нет кулера.',
 cooler:'Отводит тепло от процессора. Сверь крепление с сокетом и высоту башни с допустимой высотой в корпусе.',
 ram:'Временно хранит данные запущенных программ. Для двух модулей на этих платах начни со слотов A2 и B2. Для паспортной скорости может понадобиться профиль XMP или EXPO.',
 gpu:'Обрабатывает графику. Проверь длину карты, мощность блока питания и разъём дополнительного питания. Монитор подключай к самой карте.',
 ssd:'Хранит систему, игры и файлы. Эти накопители формата M.2 2280 ставятся прямо на плату. Кабели питания и SATA им не нужны.',
 psu:'Питает все компоненты. Сверь мощность с рекомендациями для видеокарты. Используй только кабели, предназначенные для этого блока питания.'
}
export const catalog=Object.fromEntries(keys.map(k=>[k,[]])), parts={}
function item(type,id,name,spec,params){
 const p={type,id,name,spec,...params,...raw[id]}; catalog[type].push(p);parts[id]=p
}
function tower(id,name,white,xr,mini=false){
 const limit=xr?420:mini?378:370, high=xr?175:165
 item('case',id,name,(white?'Белый':'Чёрный')+' · '+(mini?'Micro-ATX':'ATX / Micro-ATX')+' · '+(xr?'3 × 120':mini?'2 × 140 + 120':'4 × 120')+' мм · GPU до '+limit+' мм',{white,xr,mini,limit,high})
}
tower('46_0','DeepCool CC560 ARGB V2',false,false)
tower('3_0','DeepCool CC560 V2 White',true,false)
tower('11_0','Montech XR Black',false,true)
tower('11_7','Montech XR White',true,true)
tower('69_0','DeepCool CH360',false,false,true)
function mb(id,name,socket,mem,atx=false){item('board',id,name,[socket,atx?'ATX':'Micro-ATX','4 слота '+mem].join(' · '),{socket,mem,atx})}
mb('14_0','MSI B650 Gaming Plus WiFi','AM5','DDR5',true)
mb('14_2','MSI B650M Gaming Plus WiFi','AM5','DDR5')
mb('7_0','MSI B550M PRO-VDH WiFi','AM4','DDR4')
mb('13_0','MSI PRO B760M-P DDR4','LGA 1700','DDR4')
function chip(id,name,socket,cores,hz){item('cpu',id,name,socket+' · '+cores+' · до '+hz+' ГГц · OEM',{socket,intel:socket==='LGA 1700'})}
chip('23_0','AMD Ryzen 5 7500F','AM5','6 ядер','5')
chip('19_0','AMD Ryzen 7 7700','AM5','8 ядер','5,3')
chip('15_0','AMD Ryzen 5 5600','AM4','6 ядер','4,4')
chip('28_0','AMD Ryzen 7 5700X','AM4','8 ядер','4,6')
chip('16_0','Intel Core i5-12400F','LGA 1700','6 ядер','4,4')
chip('29_0','Intel Core i5-14400F','LGA 1700','10 ядер','4,7')
item('cooler','26_0','DeepCool AG400 BK ARGB','150 мм · AM4 / AM5 / LGA 1700 · ARGB',{height:150,rgb:true})
item('cooler','21_0','DeepCool AK400 WH','155 мм · AM4 / AM5 / LGA 1700 · белый',{height:155,white:true})
item('cooler','25_0','ID-Cooling SE-214-XT','AM4 / LGA 1700 · 120 мм · без подсветки',{height:150,old:true})
function memory(id,name,mem,gb,rgb=false,white=false){item('ram',id,name+' '+gb+' ГБ',mem+' · 2 × '+gb/2+' ГБ · '+(mem==='DDR5'?'6000':'3200')+' МГц'+(white?' · белая':rgb?' · чёрная':''),{mem,gb,rgb,white})}
memory('47_0','XPG Lancer Blade RGB','DDR5',32,true)
memory('24_0','XPG Lancer Blade','DDR5',32)
memory('47_2','XPG Lancer RGB WH','DDR5',32,true,true)
memory('27_0','G.Skill Aegis','DDR4',16)
memory('45_0','G.Skill Aegis','DDR4',32)
function card(id,name,label,vram,length,power,brand){item('gpu',id,name,vram+' · '+String(length).replace('.',',')+' мм · БП от '+power+' Вт · '+(power===750?'16':'8')+' pin',{label,length,power,brand})}
card('51_0','Palit GeForce RTX 5060 Dual','GEFORCE RTX','8 ГБ GDDR7',262.1,550,'PALIT')
card('76_0','Gigabyte RTX 5050 Windforce OC','GEFORCE RTX','8 ГБ GDDR6',199,550,'GIGABYTE')
card('35_0','Sapphire RX 9060 XT Pulse OC','RADEON','16 ГБ GDDR6',240,450,'SAPPHIRE')
card('42_0','Gigabyte RTX 5070 Windforce OC','GEFORCE RTX','12 ГБ GDDR7',282,750,'GIGABYTE')
for(const [id,gb] of [['34_0',1000],['38_0',500],['31_0',2000]]) item('ssd',id,'Kingston NV3 '+(gb===500?'500 ГБ':gb/1000+' ТБ'),'M.2 2280 · PCIe 4.0 ×4 · NVMe',{gb})
for(const [id,name,watt,cert] of [['30_0','MSI MAG A650BN',650,'Bronze'],['32_0','DeepCool PK550D',550,'Bronze'],['36_0','MSI MAG A750GL PCIe5',750,'Gold'],['37_0','DeepCool PF450',450,'Standard']]) item('psu',id,name+' '+watt+' Вт',watt+' Вт · ATX · 80 PLUS '+cert,{watt,cert})
import {air,graphics,updateHardware,record,motherboard,supply} from './hardware'
import {setFitProfile,positionFor,radiatorFit,clearanceWarnings} from './fit'
import {isA4} from './chassis'
import {liquidDesign} from './liquid'
export function dimensions(a){
 updateHardware(a)
 if(a.type==='case'){applyClearances(a);setFitProfile(a)}
 if(a.type==='board')a.itx=form(a)==='Mini-ITX'
 if(a.type==='cooler'&&record(a).sockets)a.sockets=record(a).sockets
 if(a.type==='case'&&isA4(a))Object.assign(a,{a4h2o:true,itxOnly:true,mini:true,unknownSize:false,limit:322,high:55,mounts:{top:[240],front:[]}})
}
function form(a){
 if(!a)return ''
 const text=[a.spec,a.name,a.url].join(' ')
 if(a.type==='board'&&record(a).form)return record(a).form
 if(a.type==='board')return /mini[ -]?itx|\bitx\b|\d{3}itx\b/i.test(text)?'Mini-ITX':/micro[ -]?atx|\bmatx\b/i.test(text)?'Micro-ATX':a.atx||/\batx\b/i.test(text)?'ATX':''
 if(a.type==='psu')return supply(a).sfx?'SFX':/\b(?:tfx|flex.atx)\b/i.test(text)?'другой':/\batx\b/i.test(text+' '+a.form)?'ATX':''
 return ''
}
const tooLarge=(c,b)=>c?.itxOnly?!!form(b)&&form(b)!=='Mini-ITX':!!(c&&b&&(c.mini&&['ATX','E-ATX'].includes(form(b))||form(b)==='E-ATX'&&c.boardSpec&&!/E-ATX/i.test(c.boardSpec)))
function psuIssue(c,s){
 if(!c||!s)return ''
 const unit=supply(s),limit=c.psuLimit||(c.sfxOnly?130:null)
 if(c.sfxOnly&&!unit.sfx)return (form(s)?'Формат '+unit.form+' не подходит.':'Формат БП не подтверждён.')+' Для этого корпуса нужен SFX или SFX-L длиной до '+limit+' мм.'
 if(c.atxPower&&['TFX','Flex ATX'].includes(unit.form))return 'Крепления рассчитаны на ATX, SFX или SFX-L.'
 if(limit&&unit.dims[0]>limit)return (unit.exact?'Длина':'Оценочная длина')+' БП '+unit.form+' — '+unit.dims[0]+' мм. В корпусе доступно '+limit+' мм. Выбери более короткий блок.'
 return ''
}
export const storeExtra=(a)=>{
 if(!a||parts[a.id]||!keys.includes(a.type))return
 dimensions(a)
 catalog[a.type].push(a);parts[a.id]=a
}
for(let a of [...more,...liquid])storeExtra(a)
const originals=new Set(Object.values(parts).map(a=>a.url.split('/')[4]))
for(let row of mapped)if(!originals.has(row[0]))storeExtra(toPart(row))
for(const [id,slug,type] of additional)if(!originals.has(id))storeExtra(toPart([id,slug],type))
for(let a of Object.values(parts)){
 const pic=storedImage(a)
 if(a.mapped&&pic?.name&&!a.tracker){
  a.full=pic.name
  if(pic.article)a.sku=pic.article
  a.name=pic.name.replace(/^(Корпус|Процессор|Видеокарта|Материнская плата|Кулер для процессора|Система охлаждения|Оперативная память|Блок питания|Термопаста|Вентилятор) /i,'')
  if(pic.spec&&pic.spec.includes(','))a.spec=pic.spec.slice(0,160)
 }
 if(pic?.spec&&a.type==='case'&&a.unknownSize&&/ATX|ITX/i.test(pic.spec)){
  a.mini=!/(?:Standard|E)-ATX/i.test(pic.spec)&&/Micro-ATX|Mini-ITX/i.test(pic.spec)
  a.unknownSize=false
 }
}
// Keep the original IDs for exact SKU matches so saved machines still load.
const skuKey=s=>s?.toUpperCase().replace(/[^A-Z0-9]/g,'')
const stock=new Map(catalog.gpu.filter(a=>a.sku).map(a=>[skuKey(a.sku),a]))
for(const v of rtx.cards){
 const old=stock.get(skuKey(v.sku)),ref=rtx.prices[v.slug]
 const a=old||{type:'gpu',id:'rtx'+skuKey(v.sku).toLowerCase(),name:v.brand+' GeForce RTX '+v.name,sku:v.sku,url:v.url}
 const pins=v.plugs.map(n=>n+' pin').join(' + ')||'нет'
 Object.assign(a,{brand:v.brand,rtx:v.slug,makerUrl:v.url,white:/AERO|WHITE/.test(v.name),label:'GEFORCE RTX',
  dim3:v.dims,length:v.dims[0],power:v.watt,fans:v.fans,plugs:v.plugs,pins,ref:false,
  spec:v.ram+' ГБ '+v.type+' · '+v.fans+' вентилятора · '+v.dims.join(' × ')+' мм · БП от '+v.watt+' Вт · '+(v.plugs.length?pins:'без доп. питания')})
 if(!a.full)a.full='Видеокарта '+a.name
 if(!a.price)Object.assign(a,{price:ref.price,estimate:true,priceURL:ref.source})
 if(!old)storeExtra(a)
}
for(let a of [...catalog.board,...catalog.gpu,...catalog.ssd,...catalog.psu,...catalog.fan,...catalog.cooler,...catalog.cpu])dimensions(a)
for(let a of catalog.case)dimensions(a)
for(const a of catalog.cooler)if(a.aio){
 const pic=storedImage(a),info=pic?.spec||a.spec||''
 if(pic?.sockets?.length)a.sockets=pic.sockets
 const count=info.match(/(92|120|140) мм\s*[-—]\s*(одна|две|три|четыре)/i)
 if(count){a.fanSize=+count[1];a.mm=a.fanSize*({одна:1,две:2,три:3,четыре:4}[count[2].toLowerCase()])}
 if(!a.mm){
  const abbreviation=a.name.match(/\b(?:ae|[abmns]r|gl|[las])(24|36)\b/i)?.[1]
  if(abbreviation)a.mm=+abbreviation*10
  if(/\bh100i\b/i.test(a.name))a.mm=240
  if(/\bh150i\b|xc998|tryx stage/i.test(a.name))a.mm=360
 }
 if(/\blr(?:360|480)[sd]\b/i.test(a.name)){
  a.mm=/480/.test(a.name)?480:360;a.fanSize=120
  a.sockets=['LGA 3647','LGA 4677','sTRX4','sWRX8','TR4','SP3','TR5','SP5','SP6']
  a.spec='Серверная СЖО · '+a.mm+' мм · '+(/0D\b/i.test(a.name)?'два водоблока':'один водоблок')
 }
 if(/tryx stage/i.test(a.name))a.sockets=['AM4','AM5','LGA 1200','LGA 1700','LGA 1851']
 if(a.mm)a.fanSize=[140,280,420].includes(a.mm)?140:a.mm%92===0?92:120
 if(a.mm&&/^Из карты товаров/.test(a.spec))a.spec=['СЖО '+a.mm+' мм',...(a.sockets||[])].join(' · ')
 if(/argb|rgb/i.test(info))a.rgb=true
}
for(let a of catalog.cooler)if(!a.sockets)a.sockets=a.old?['AM4','LGA 1700','LGA 1851']:['AM4','AM5','LGA 1700','LGA 1851']
export const defaultSet=keys.map((k,i)=>i>=8?null:catalog[k][0].id)
export function gpuClearance({case:c,psu:s,cooler:h}){
 if(c?.atxPower&&s&&supply(s).form==='ATX')return 230
 if(h?.aio&&h.front&&c?.limit)return c.gpuWithRadiator||c.limit-liquidDesign(h).depth
 return c?.limit
}
export function uncertain(p){
 const list=[]
 if(p.case?.itxOnly&&p.board&&!form(p.board))list.push('формат платы — требуется Mini-ITX')
 if(p.case?.sfxOnly&&p.psu&&!form(p.psu))list.push('формат блока питания — требуется SFX или SFX-L')
 if(p.case&&p.gpu&&(!p.case.limit||!p.gpu.length))list.push('длина видеокарты и запас места в корпусе')
 if(p.cooler?.aio){
  if(!p.case?.mounts||!p.cooler.mm)list.push('совместимость корпуса с радиатором в выбранном положении')
  list.push('толщина радиатора с вентиляторами, зазоры до памяти и видеокарты, питание помпы')
 }
 if(keys.some(k=>p[k]?.mapped))list.push('точные размеры, питание и совместимость моделей из карты DNS')
 if(p.cpu&&!p.cpu.socket||p.board&&!p.board.socket)list.push('сокеты процессора и платы')
 if(p.board&&!p.board.mem)list.push('поколение оперативной памяти')
 if(p.cooler&&!p.cooler.sockets?.length)list.push('крепления системы охлаждения')
 if(p.fan)list.push('размер и разъём корпусного вентилятора')
 if(p.disk)list.push('наличие свободного отсека, порта SATA и кабеля питания')
 if(keys.some(k=>p[k]?.live))list.push('неполные данные DNS о товарах из автоматической загрузки')
 if(p.case&&p.cooler&&!p.cooler.aio&&(!p.case.high||!p.cooler.height))list.push('высота кулера и зазор до крышки')
 if(p.gpu?.ref)list.push('разъёмы и требование к БП конкретной версии видеокарты')
 if(p.cpu?.tdp>=105)list.push('способность кулера отвести тепло при полной нагрузке')
 if(keys.some(k=>p[k]?.custom))list.push('характеристики из добавленной вручную карточки')
 return list
}
export const byKey=arr=>Object.fromEntries(keys.map((k,i)=>[k,parts[arr[i]]||null]))
export const amount=arr=>arr.reduce((sum,id)=>sum+(parts[id]?.price||0),0)
export function check(p){
 let errors=[]
 function err(a,b,why){errors.push({a,b,why})}
 const {case:c,board:b,cpu:t,cooler:h,ram:r,gpu:g,psu:s}=p
 if(p.fan&&(c?.a4h2o||c?.terra))err('fan','case','У этого корпуса нет заднего крепления для вентилятора из каталога. Убери его из комплекта. Доступные места можно проверить в разделе «Вентиляторы».')
 const supplyError=psuIssue(c,s)
 if(supplyError)err('psu','case',supplyError)
 if(tooLarge(c,b))err('board','case',c.itxOnly?'В корпусе предусмотрено место под Mini-ITX (170 × 170 мм). Для платы '+form(b)+' не хватит места.':'Плата '+form(b)+' больше допустимого формата корпуса. Выбери плату меньшего размера или другой корпус.')
 if(r?.count>2&&b&&motherboard(b).slots===2)err('ram','board','У выбранной платы два слота памяти. В наборе '+r.count+' модулей. Выбери комплект из одной или двух планок.')
 if(t?.socket&&b?.socket&&t.socket!==b.socket)err('cpu','board','Процессору нужен сокет '+t.socket+', а на плате стоит '+b.socket+'.')
 if(r?.mem&&b?.mem&&r.mem!==b.mem)err('ram','board','На плате слоты '+b.mem+'. Модули '+r.mem+' в них не поместятся из-за другого положения выреза.')
 const socket=b?.socket||t?.socket
 if(h?.aio&&/PCCOOLER LR(?:360|480)D/i.test(h.name)&&b)errors.push({a:'cooler',b:'board',mount:true,why:'У этой серверной СЖО два водоблока. Нужна двухпроцессорная плата. Для одного процессора выбери СЖО с одним водоблоком.'})
 else if(h?.aio&&/PCCOOLER LR(?:360|480)S/i.test(h.name)&&socket&&!h.sockets?.includes(socket))errors.push({a:'cooler',b:b?'board':'cpu',mount:true,why:'Серверная СЖО не крепится к сокету '+socket+'. Выбери кулер с поддержкой этого сокета.'})
 else if(h?.sockets?.length&&socket&&!h.sockets.includes(socket))err('cooler',b?.socket?'board':'cpu','У системы охлаждения не указано крепление под '+socket+'. Подбери совместимый комплект крепежа.')
 const issue=radiatorFit(c,h,g,!!h?.front)
 if(issue){
  const alt=!radiatorFit(c,h,g,!h.front)
  errors.push({...issue,a:issue.gpu?'gpu':'cooler',b:'case',mount:true,why:issue.why+(alt?' Перенеси радиатор '+(h.front?'наверх.':'на переднюю панель.'):'')})
 }
 if(h&&!h.aio&&c?.high&&h.height>c.high)err('cooler','case','Высота кулера '+h.height+' мм, до крышки только '+c.high+' мм. Боковина не закроется.')
 const gpuLimit=gpuClearance(p)
 if(!issue?.gpu&&g&&gpuLimit&&g.length>gpuLimit)err('gpu','case','Длина видеокарты '+g.length+' мм, в этой конфигурации доступно '+gpuLimit+' мм. '+(h?.aio&&h.front&&c.gpuWithRadiator?'Место занял передний радиатор. Примерь верхнее крепление или выбери более короткую карту.':c.atxPower&&form(s)==='ATX'?'Место занимает блок ATX. С блоком SFX доступно до 305 мм.':'Карта упрётся в переднюю панель.'))
 if(c?.terra){
  const height=h&&!h.aio?air(h).dims[2]:0
  const [,gh,gd]=g?graphics(g).dims:[0,0,0]
  const allowed=[43,48,53,58,63,67,72],heights=[77,72,67,62,57,53,48]
  if(g&&(gh>145||gd>(gh>131?62:72)))err('gpu','case','Карта превышает габариты отсека Terra. При высоте до 131 мм допустима толщина до 72 мм, до 145 мм — до 62 мм.')
  else if(height>77&&!h.height)err('cooler','case','В Terra нужен низкопрофильный кулер высотой до 77 мм.')
  else if(height&&g&&!heights.some((x,i)=>height<=x&&gd<=allowed[i]-(gh>131?10:0)))err('cooler','gpu','В Terra кулер и видеокарта делят ширину корпуса. Перегородка не оставляет места для обоих компонентов.')
 }
 if(c?.a4h2o&&g){
  const {dims:[,height,depth],exact}=graphics(g)
  if(depth>60||height>150)err('gpu','case','Для A4-H2O отведено три слота под карту. '+(exact?'Размер карты':'Оценочный размер 3D-модели')+' по высоте и толщине '+height+' × '+depth+' мм превышает расчётный предел 150 × 60 мм.'+(exact?'':' Сверь габариты своей версии карты с документацией.'))
 }
 if(g&&s?.watt&&g.power>s.watt)err('psu','gpu','Ориентир для этой видеокарты — от '+g.power+' Вт. Сейчас выбран блок на '+s.watt+' Вт.')
 return errors
}
// Compare the candidate with the remaining build. An unrelated conflict
// must not hide all replacements in a different category.
export function candidateFit(current,a,front=false){
 const p={...current,[a.type]:a}
 const seat=positionFor(p,front)
 if(p.cooler?.aio)p.cooler={...p.cooler,front:seat.front}
 const relevant=e=>e.a===a.type||e.b===a.type||e.mount&&a.type==='cooler'||a.type==='psu'&&p.case?.atxPower&&e.a==='gpu'
 const issues=check(p).filter(relevant)
 const estimate=clearanceWarnings(p).find(relevant)
 let unknown=''
 if(['cpu','board'].includes(a.type)&&p.board&&p.cpu&&(!p.board.socket||!p.cpu.socket))unknown='Не указан сокет платы или процессора.'
 if(['ram','board'].includes(a.type)&&p.ram&&p.board&&(!p.board.mem||!p.ram.mem))unknown='Не указано поколение памяти.'
 if(a.type==='psu'&&p.case?.sfxOnly&&!form(a))unknown='Формат блока не указан. Нужен SFX или SFX-L.'
 if(a.type==='board'&&p.case?.itxOnly&&!form(a))unknown='Неизвестен форм-фактор платы. Нужен Mini-ITX.'
 const issue=issues.find(e=>!e.uncertain)||issues[0]||estimate||(unknown?{why:unknown,uncertain:true}:null)
 const placement=p.cooler?.aio&&p.case&&['cooler','case'].includes(a.type)&&!seat.issue
 return {ok:!issue,issue,front:seat.front,label:issue?issue.uncertain?'Нет точных данных':'Не подходит':placement?('СЖО '+p.cooler.mm+' мм '+(seat.front?'спереди':'сверху')):''}
}
export function fix(arr,keep){
 // Keep the chosen product. Compare equivalent parts by replacement count, then cost.
 const old=byKey(arr),cost=a=>!a||old[a.type]===a?0:1e7+a.price
 const candidates={}
 for(let k of keys){
  if(!old[k]||keep===k||k==='ssd'||k==='paste'){candidates[k]=[old[k]];continue}
  const sig=a=>JSON.stringify([a.socket,a.mem,a.atx,a.mini,a.high,a.limit,a.height,a.sockets,a.power,a.length,a.type==='gpu'?graphics(a).dims.slice(1):null,a.watt,a.itxOnly,a.atxPower,a.gpuWithRadiator,a.mm,a.front,a.mounts,a.count,form(a)])
  let seen=new Set()
  candidates[k]=catalog[k].slice().sort((a,b)=>cost(a)-cost(b)).filter(a=>{let id=sig(a);if(seen.has(id))return false;seen.add(id);return true})
 }
 let best=Infinity,result=arr.slice()
 for(let c of candidates.case){
  if(cost(c)>=best)continue
  let gpuPair,scoreG=Infinity
  for(let g of candidates.gpu){
   if(c?.a4h2o&&g&&check({case:c,gpu:g}).length)continue
   if(cost(g)>=scoreG)continue
   if(g&&c?.limit&&g.length>c.limit)continue
   let ps=candidates.psu.find(s=>!psuIssue(c,s)&&(!s||!c?.itxOnly||form(s)==='SFX'||c.atxPower&&supply(s).form==='ATX'&&!(g?.length>230))&&(!g||!s||s.watt>=g.power))
   if(ps===undefined)continue
   let score=cost(g)+cost(ps)
   if(score<scoreG){scoreG=score;gpuPair={gpu:g,psu:ps}}
  }
  if(!gpuPair)continue
  for(let b of candidates.board){
   if(tooLarge(c,b)||c?.itxOnly&&b&&!form(b))continue
   let r=candidates.ram.find(m=>!b||!m||m.mem===b.mem&&(motherboard(b).slots!==2||!(m.count>2)))
   if(r===undefined)continue
   let baseScore=cost(c)+cost(b)+scoreG+cost(r)
   if(baseScore>=best)continue
   for(let t of candidates.cpu){
    if(b&&t&&b.socket!==t.socket)continue
    let so=(t||b)?.socket
    let h=candidates.cooler.find(h=>!h||((!so||h.sockets.includes(so))&&(h.aio?(!(h.front&&c?.gpuWithRadiator&&gpuPair.gpu?.length>c.gpuWithRadiator)&&(!radiatorFit(c,h,gpuPair.gpu,!!h.front))):(!c?.high||!h.height&&!c.itxOnly||h.height<=c.high))))
    if(h===undefined)continue
    let price=baseScore+cost(t)+cost(h)
    if(price<best){
     const x={...old,case:c,board:b,ram:r,cpu:t,cooler:h,...gpuPair}
     best=price;result=keys.map(k=>x[k]?.id||null)
    }
   }
  }
 }
 return result
}
