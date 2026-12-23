import {editHeaders} from './headerEditor'
// The markers use the same camera projection as the screws in the lesson.
import {parts} from './parts'
import {fanSpec,fanOptions,hubProduct,liveHub} from './fanParts'
import {viaHub} from './headers'
import {money} from './money'
export function fanEditor(el,rack,project,{open=false,partial=false,onEdit,onOpen,draw,offer,total,resume,board:boardPart,changeHeaders,mountFan,stopMount}){
 const {sites}=rack
 const slotText=s=>s.index+' · '+s.mountName+(s.radiator?' · СЖО':'')+' · '+(s.installed?s.size:s.sizes.join('/'))+' мм'+(s.installed?s.powered?'':' · монтаж':' · свободно')
 el.innerHTML=`<button id="fanToggle" aria-expanded="false" aria-controls="fanSettings"><svg viewBox="0 0 24 24">${window.ICONS.Fan}</svg>Вентиляторы <span></span><i>⌄</i></button>
 <div id="fanSettings" hidden>
  <div class="fanMountRow"><select id="fanMount" aria-label="Место вентилятора"></select><button id="fanSwap"></button></div>
  <div class="fanChosen"><strong id="fanName"></strong><button id="fanShop">Каталог</button></div>
  <div id="fanShelf" hidden>
   <div class="fanFilter"><input type="search" id="fanQuery" placeholder="Модель или бренд" aria-label="Модель или бренд"><select id="fanSize" aria-label="Диаметр"></select></div>
   <div id="fanList"></div>
   <button id="fanInstall"></button>
  </div>
  <div id="fanJob" hidden><strong></strong><p></p><select id="socketPick" aria-label="Разъём для подключения"></select><button id="fanContinue">Продолжить монтаж</button><button id="fanLater">Позже</button></div>
  <div id="fanCables"></div><div id="accessoryLights"></div>
  <details id="hubPanel">
    <summary id="socketSummary"></summary>
    <div id="socketInfo"></div><button id="editPins">Уточнить схему платы</button><div id="hubBody"></div>
  </details>
  <div id="fanActions">
   <div class="fanDirections" role="group" aria-label="Направление потока"><button data-exhaust="0">Вдув</button><button data-exhaust="1">Выдув</button></div>
   <div class="fanRpm"><input type="range" min="0" step="50" id="fanSpeed" aria-label="Обороты вентилятора"><output for="fanSpeed" id="fanRPM"></output></div>
  </div>
  <div class="fanTools"><button id="fanDrag" title="Перетащи вентилятор на свободное место или нажми, чтобы выбрать место"><svg viewBox="0 0 24 24">${window.ICONS.Fan}</svg>Перетащи на +</button>
   <button id="fanDefault">Заводская схема</button></div>
  <p id="fanHelp"></p>
  <div class="fanTotal"><span>Вся сборка</span><strong></strong></div>
 </div>`
 const get=s=>el.querySelector(s),panel=get('#fanSettings'),chooser=get('#fanMount'),toggle=get('#fanToggle')
 const rpm=get('#fanSpeed'),swap=get('#fanSwap'),drag=get('#fanDrag'),help=get('#fanHelp')
 const layer=document.createElement('div')
 layer.className='fanTargets';layer.hidden=true
 document.querySelector('#viewport').append(layer)
 const shelf=get('#fanShelf'),query=get('#fanQuery'),size=get('#fanSize'),list=get('#fanList'),install=get('#fanInstall')
 const job=get('#fanJob'),shop=get('#fanShop'),later=get('#fanLater'),proceed=get('#fanContinue')
 const matches=(s,a)=>!s.radiator&&s.sizes.includes(fanSpec(a)?.size)
 const pending=s=>s.product&&(!s.powered||s.light&&!s.led&&!s.dark)
 let current=(offer&&(sites.find(s=>!s.installed&&matches(s,offer))||sites.find(s=>matches(s,offer))))||
  sites.find(pending)||sites.find(s=>!s.installed)||sites[0]
 let chosen=offer,working=false,browsing=false,task=null
 const pick=get('#socketPick'),hubPanel=get('#hubPanel')
 const edit=get('#editPins')
 edit.hidden=!boardPart
 edit.onclick=()=>{edit.hidden=true;editHeaders(boardPart,hubPanel,changeHeaders)}
 const lighting=s=>s.light==='argb'?'ARGB 5 В':'RGB 12 В'
 const pins=k=>k==='argb'?3:k==='fan'?current.pin:4
 function showModels(){
  const q=query.value.toLowerCase().trim().split(/\s+/)
  const found=fanOptions().filter(a=>fanSpec(a).size===+size.value&&q.every(t=>(a.name+' '+(a.sku||'')).toLowerCase().includes(t)))
   .sort((a,b)=>a.price-b.price||a.name.localeCompare(b.name))
  if(!found.includes(chosen))chosen=found[0]
  if(chosen)found.unshift(...found.splice(found.indexOf(chosen),1))
  list.replaceChildren()
  function select(a,b){
   chosen=a
   list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
   b?.setAttribute('aria-pressed','true')
   install.disabled=!a
   if(!a){install.textContent='Нет подходящих моделей';return}
   const pack=fanSpec(a).pack
   const count=sites.filter(s=>s!==current&&s.product===a.id).length
   install.textContent=(current.installed?'Заменить':'Поставить')+' · '+(count%pack?'из купленного набора':money(a.price)+(pack>1?' за набор':''))
  }
  for(const a of found){
   const spec=fanSpec(a),b=document.createElement('button')
   b.dataset.fanId=a.id
   b.innerHTML='<span><b></b><small></small></span><strong></strong>'
   b.querySelector('b').textContent=a.name
   b.querySelector('small').textContent=spec.size+' мм · '+spec.pin+' pin'+(spec.light?' · '+lighting(spec):'')+' · до '+spec.max+' об/мин'+(spec.pack>1?' · '+spec.pack+' шт.':'')
   b.querySelector('strong').textContent=money(a.price)
   b.onclick=()=>select(a,b)
   list.append(b)
  }
  list.scrollTop=0
  select(chosen,list.firstElementChild)
 }
 function browse(a){
  if(!current||current.radiator)return
  browsing=true;chosen=a;query.value=''
  size.replaceChildren(...current.sizes.map(n=>new Option(n+' мм',n)))
  if(a&&matches(current,a))size.value=fanSpec(a).size
  refresh();showModels()
 }
 function selectSlot(s){
  const a=browsing&&chosen
  current=s;browsing=false
  if(!s.installed||a&&matches(s,a))browse(a)
  else refresh()
 }
 function finish(){
  task=null;working=false;stopMount()
  onEdit(rack.settings(),false);refresh()
 }
 function saveHub(values){
  rack.setHub(values&&{...rack.hub,...values})
  finish()
 }
 function begin(t){
  task=t;working=true;refresh()
  const fail=msg=>{help.textContent=msg;help.classList.toggle('fanError',!!msg)}
  const bolt=t.kind==='bolt'
  const target=bolt?null:t.kind==='sata'?rack.sata():rack.port(t.n,t.kind)
  const data=bolt?current:{target,pin:t.pin,title:t.title,hub:viaHub(t.n)||t.kind==='sata'}
  mountFan(data,values=>{
   if(t.accessory){rack.setLight(t.accessory,t.n);finish();return}
   if(t.hub){
    saveHub({[t.key]:t.key==='sata'||t.key==='rearWired'?true:t.n})
    return
   }
   rack.apply(current,{...current,...(bolt?values:{[t.key]:t.n,dark:false})})
   if(pending(current)){
    onEdit(rack.settings(),false,true)
    mount()
   }else finish()
  },fail)
 }
 function mount(){
  browsing=false
  if(current.bolts!==15){begin({kind:'bolt'});return}
  const kind=current.port?current.light:'fan'
  const n=rack.nextPort(current,kind)
  if(!n){hubPanel.open=true;finish();return}
  begin({kind,n,pin:pins(kind),title:kind==='fan'?current.pin+' pin':lighting(current),key:current.port?'led':'port'})
 }
 pick.onchange=()=>begin({...task,n:Number(pick.value)})
 function connections(){
  const h=rack.hub,board=rack.hasBoard,headers=rack.headers
  const count=k=>rack.options(h,k).length
  const display=k=>k==='fan'?headers.fans:headers[k]
  get('#socketSummary').textContent=board?'Свободно на плате · '+(headers.fans.length-rack.used('fan').size+[...rack.used('fan')].filter(viaHub).length)+' из '+headers.fans.length+' · '+(h?'SC790':'Хаб'):'Разъёмы и хаб'
  const info=get('#socketInfo')
  info.replaceChildren()
  if(board){
   const ref=document.createElement(headers.src?'a':'span')
   ref.textContent=headers.status+(headers.src?' ↗':'')
   if(headers.src){ref.href=headers.src;ref.target='_blank';ref.rel='noopener'}
   info.append(ref)
   for(const k of ['fan','argb','rgb'])for(const [i,a] of display(k).entries()){
    const accessory=rack.accessories.find(a=>a.light===k&&a.led===i+1)
    const owner=sites.find(s=>(k==='fan'?s.port:s.light===k?s.led:null)===i+1)
    const taken=rack.used(k).has(i+1)
    const row=document.createElement('div')
    row.innerHTML='<span></span><b></b>'
    row.firstChild.textContent=a.name+(k==='fan'?'':k==='argb'?' · 5 В':' · 12 В')
    row.lastChild.textContent=accessory?accessory.name:owner?owner.mountName:taken?(k==='fan'&&h?.port!==i+1?'Задний':'Хаб'):'Свободно'
    if(taken)row.className='taken'
    info.append(row)
   }
  }else info.textContent='Сначала выбери плату.'
  const body=get('#hubBody'),leads=get('#fanCables')
  body.innerHTML='<strong>DeepCool SC790</strong><p>6 × PWM · 6 × ARGB 5 В · SATA Power</p>'
  leads.replaceChildren()
  const button=(where,id,text,fn,disabled=false)=>{
   const b=document.createElement('button')
   b.type='button';b.id=id;b.textContent=text;b.onclick=fn;b.disabled=disabled
   where.append(b)
  }
  const lights=get('#accessoryLights')
  lights.hidden=browsing||working||!rack.accessories.length
  lights.replaceChildren()
  for(const a of rack.accessories){
   const n=rack.nextPort(a,a.light)
   const title=a.name+' · '+lighting(a)
   button(lights,'light-'+a.id.slice(1),a.led?'✓ '+a.name+' · '+rack.port(a.led,a.light).name+' ×':title+(n?' →':' · нет места'),()=>{
    if(a.led){rack.setLight(a,null);finish()}
    else if(n)begin({accessory:a,kind:a.light,n,pin:pins(a.light),title})
    else hubPanel.open=true
   })
  }
  if(current.product&&!browsing){
   if(current.port&&!working)button(leads,'fanUnplug','Отключить '+rack.port(current.port).name,()=>change({port:null,led:null}))
   if(current.light&&current.port&&(!working||task?.key==='led'&&!task?.hub)){
    if(current.led)button(leads,'unlight','Отключить '+lighting(current),()=>change({led:null,dark:true}))
    else if(current.dark)button(leads,'relight','Подключить '+lighting(current),()=>{change({dark:false});mount()})
    else button(leads,'skipLight','Оставить без подсветки',()=>{rack.apply(current,{...current,dark:true});finish()})
   }
  }
  leads.hidden=!leads.childElementCount
  hubPanel.hidden=browsing||working
  if(!h){
   button(body,'buyHub','Купить хаб · ≈ '+money(hubProduct.price),()=>{saveHub({});hubPanel.open=true})
   return
  }
  body.firstChild.textContent+=' · ≈ '+money(hubProduct.price)
  const patch=(key,kind,title,pin)=>{
   const n=kind==='sata'?null:rack.nextPort(h,kind)
   const target=kind==='sata'?'SATA Power':n?rack.port(n,kind).name:'нет разъёма'
   const ready=h[key]
   button(body,'hub-'+key,ready?'✓ '+title+' · отключить':title+' → '+target,
    ()=>ready?saveHub({[key]:null}):begin({hub:true,key,n,kind,title,pin}),!ready&&(kind==='sata'?!rack.hasPSU:!n))
  }
  patch('sata','sata',rack.hasPSU?'Питание от БП':'Нужен блок питания',7)
  patch('port','fan','Управление PWM',4)
  patch('led','argb','Подсветка ARGB',3)
  if(!h.port&&board&&!count('fan')){
   for(const s of sites.filter(s=>s.port&&!viaHub(s.port))){
    button(body,'release-'+s.id,'Освободить '+rack.port(s.port).name+' · '+s.mountName,()=>{
     current=s;change({port:null,led:null});hubPanel.open=true
    })
   }
   if(rack.stockRear()&&!h.rear)button(body,'release-rear','Освободить '+headers.fans[0].name+' · задний',()=>saveHub({rear:true}))
  }
  if(h.rear&&!h.rearWired)button(body,'hub-rear','Задний → SC790 · PWM 1',()=>begin({hub:true,key:'rearWired',kind:'fan',n:101,title:'Задний · PWM',pin:4}),!liveHub(h))
  button(body,'removeHub','Убрать хаб из сборки',()=>saveHub(null))
 }
 function put(a){
  if(!a||!matches(current,a))return
  browsing=false
  change({product:a.id,bolts:0,port:null,led:null,dark:false,installed:true,rpm:Math.min(1100,fanSpec(a).max)})
  mount()
 }
 query.oninput=size.onchange=showModels
 install.onclick=()=>put(chosen)
 shop.onclick=()=>{if(browsing){browsing=false;refresh()}else browse(parts[current.product])}
 proceed.onclick=mount
 later.onclick=finish
 const buttons=sites.map(s=>{
  const b=document.createElement('button')
  b.dataset.fanSpot=s.id
  b.onclick=()=>selectSlot(s)
  layer.append(b);return b
 })
 function position(){
  if(layer.hidden||working)return
  const prev=[]
  for(const [i,s] of sites.entries()){
   const b=buttons[i],pt=s.pos.slice(),tip=pt.slice()
   tip[s.axis]+=s.side*(s.exhaust?1:-1)*58
   const [x,y]=project(pt),[u,v]=project(tip)
   let yy=y
   for(let n=0;n<5&&prev.some(([a,c])=>Math.hypot(a-x,c-yy)<33);n++)yy+=34
   prev.push([x,yy])
   b.style.transform='translate(-50%,-50%) translate('+x+'px,'+yy+'px)'
   b.style.setProperty('--dir',Math.atan2(v-y,u-x)+'rad')
  }
 }
 function speed(){
  rpm.value=current.rpm
  get('#fanRPM').textContent=current.rpm?current.rpm+' об/мин':'Стоп'
  rpm.setAttribute('aria-valuetext',get('#fanRPM').textContent)
 }
 function refresh(){
  const count=sites.filter(s=>s.installed).length
  get('#fanToggle span').textContent=count+' из '+sites.length
  if(!sites.length){
   for(const node of panel.children)node.hidden=node!==help
   help.textContent='В этой модели корпуса нет доступных креплений.'
   return
  }
  for(const [i,s] of sites.entries()){
   const button=buttons[i]
   button.className='fanSpot'+(!s.installed?' empty':!s.powered||!s.rpm?' stopped':s.exhaust?' out':' in')
   button.setAttribute('aria-pressed',String(s===current))
   button.innerHTML=s.installed?s.index+(s.powered&&s.rpm?'<i>➜</i>':''):'+'
   button.title=slotText(s)+(s.installed?' · '+(s.exhaust?'выдув':'вдув')+' · '+s.rpm+' об/мин':'')
   button.setAttribute('aria-label',(s.installed?'Настроить ':'Установить вентилятор ')+button.title)
  }
  chooser.replaceChildren(...sites.map(s=>new Option(slotText(s),s.id)))
  chooser.value=current.id
  const a=parts[current.product]
  layer.hidden=panel.hidden||working
  swap.textContent=current.radiator?'СЖО':current.installed?'Снять':current.stock?'Вернуть':'Выбрать'
  swap.disabled=current.radiator||working
  chooser.disabled=working
  get('#fanName').textContent=a?a.name+' · '+money(a.price)+(fanSpec(a).pack>1?' / '+fanSpec(a).pack+' шт.':''):
   current.radiator?'В комплекте СЖО':current.installed?'Вентилятор корпуса':'Свободное место'
  shop.hidden=working||current.radiator
  shop.textContent=browsing?'Закрыть':'Каталог'
  shelf.hidden=!browsing
  connections()
  const hubJob=working&&(task?.hub||task?.accessory)
  job.hidden=browsing||!pending(current)&&!hubJob
  if(!job.hidden){
   const bolt=!hubJob&&current.bolts!==15
   const kind=task?.kind||(current.port?current.light:'fan')
   const options=bolt||kind==='sata'?[]:task?.key==='rearWired'?[101]:rack.options(task?.accessory||(hubJob?rack.hub:current),kind)
   const n=task?.n||options[0]
   const target=bolt?null:kind==='sata'?rack.sata():n?rack.port(n,kind):null
   pick.hidden=options.length<2||!working
   pick.replaceChildren(...options.map(i=>new Option(rack.port(i,kind).name,i)))
   if(n)pick.value=String(n)
   job.querySelector('strong').textContent=bolt?'Винты · '+[1,2,4,8].filter(mask=>current.bolts&mask).length+' из 4':
    target?(task?.title||'Подключение')+' → '+target.name:!rack.hasBoard?'Нужна материнская плата':kind==='fan'?'Все разъёмы заняты':'Нет свободного '+lighting(current)
   job.querySelector('p').textContent=bolt?'Зажимай каждый винт на секунду. Затягивай по диагонали.':
    target?'Перетащи штекер в выбранный разъём.'+(kind==='argb'?' Ищи три штырька с пропуском.':''):
    !rack.hasBoard?'Добавь плату и вернись к монтажу.':kind==='rgb'?'SC790 не поддерживает RGB 12 В. Можно оставить свет выключенным.':
    !rack.hub?'Открой список разъёмов и купи хаб или освободи подходящий выход.':
    !liveHub(rack.hub)?'Подключи хаб к блоку питания и плате. Для PWM освободи один разъём.':
    kind==='argb'&&!rack.hub.led?'Для синхронизации хаба нужен свободный ARGB 5 В.':'Освободи один выход для этого кабеля.'
   proceed.hidden=working||!bolt&&!target
   later.hidden=!working
  }
  get('.fanTools').hidden=working
  get('#fanActions').hidden=!current.powered||browsing||working
  get('.fanTotal strong').textContent=total()
  for(const b of el.querySelectorAll('[data-exhaust]'))b.setAttribute('aria-pressed',String(!!Number(b.dataset.exhaust)===current.exhaust))
  rpm.disabled=viaHub(current.port)&&current.pin===3
  rpm.max=current.max
  speed()
  drag.hidden=!sites.some(s=>!s.installed)
  get('#fanDefault').disabled=!Object.keys(rack.settings()).length
  help.classList.remove('fanError')
  help.textContent=working?'':browsing?'Показаны модели с ценой и разъёмом 3 или 4 pin. Набор оплачивается целиком.':
   pending(current)?'Без крепления и питания вентилятор не работает.':
   current.radiator?'Вентилятор закреплён на радиаторе. Можно поменять направление и обороты.':
   !current.installed?'Выбери модель в каталоге или нажми на + в корпусе.':
   a?rack.port(current.port).name+(current.led?' · '+rack.port(current.led,current.light).name:'')+(viaHub(current.port)?current.pin===3?' · 3 pin, полные обороты':' · общий сигнал PWM':' · '+current.pin+' pin · до '+current.max+' об/мин'):
   !current.rpm?'Вентилятор остановлен. Увеличь обороты, чтобы запустить его.':
   current.exhaust?'Выдув · воздух выходит из корпуса.':'Вдув · воздух поступает в корпус.'
  position()
 }
 function change(values,continuous=false){
  rack.apply(current,{...current,...values})
  if(continuous&&current.rpm&&get('#fanRPM').textContent!=='Стоп'){
   speed();get('#fanDefault').disabled=false
  }else refresh()
  onEdit(rack.settings(),continuous)
 }
 function expand(show){
  if(partial)show=true
  if(!show&&working)finish()
  if(show)onOpen()
  panel.hidden=layer.hidden=!show
  toggle.setAttribute('aria-expanded',String(show))
  if(show)refresh()
  draw()
 }
 toggle.hidden=partial
 toggle.onclick=()=>expand(panel.hidden)
 chooser.onchange=()=>selectSlot(sites.find(s=>s.id===chooser.value))
 swap.onclick=()=>{
  if(!current.installed&&!current.stock){browse();return}
  browsing=false
  change({installed:!current.installed,product:null,port:null,bolts:0,rpm:current.defaults.rpm})
 }
 for(const b of el.querySelectorAll('[data-exhaust]'))b.onclick=()=>change({exhaust:!!Number(b.dataset.exhaust)})
 rpm.oninput=()=>change({rpm:+rpm.value},true)
 rpm.onchange=()=>{refresh();onEdit(rack.settings(),false)}
 get('#fanDefault').onclick=()=>{browsing=false;rack.reset();onEdit({},false);refresh()}
 let ghost,target
 function cancel(){
  target?.classList.remove('drop');target=null
  ghost?.remove();ghost=null
 }
 function move(e){
  if(!ghost)return
  ghost.style.transform='translate(-50%,-50%) translate('+e.clientX+'px,'+e.clientY+'px)'
  target?.classList.remove('drop');target=null
  let best=46
  for(const b of buttons)if(b.classList.contains('empty')){
   const r=b.getBoundingClientRect(),d=Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)
   if(d<best){best=d;target=b}
  }
  target?.classList.add('drop')
 }
 drag.onpointerdown=e=>{
  if(e.button!==0)return
  cancel()
  drag.setPointerCapture(e.pointerId)
  ghost=drag.querySelector('svg').cloneNode(true);ghost.classList.add('fanGhost')
  document.body.append(ghost);move(e)
 }
 drag.onpointermove=move
 drag.onpointercancel=drag.onlostpointercapture=cancel
 drag.onpointerup=e=>{
  move(e)
  const b=target
  cancel()
  if(b){
   const s=sites[buttons.indexOf(b)]
   if(browsing&&chosen&&matches(s,chosen)){current=s;put(chosen)}
   else selectSlot(s)
  }else selectSlot(sites.find(s=>!s.installed)||current)
 }
 drag.onclick=e=>{if(!e.detail){selectSlot(sites.find(s=>!s.installed)||current);query.focus()}}
 refresh()
 if(open||partial)expand(true)
 if(offer&&current){
  if(matches(current,offer)&&offer.price)browse(offer)
  else help.textContent='Для этой модели нет подходящего крепления или данных о цене и разъёме. Выбери другой вентилятор.'
 }else if(resume&&current&&pending(current))mount()
 else if(resume&&rack.hub)hubPanel.open=true
 return {position,close:()=>expand(false),prices(){refresh();if(browsing)showModels()},dispose(){cancel();layer.remove()}}
}
