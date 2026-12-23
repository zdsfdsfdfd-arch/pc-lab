// The markers use the same camera projection as the screws in the lesson.
import {parts} from './parts'
import {fanSpec,fanOptions} from './fanParts'
import {money} from './money'
export function fanEditor(el,rack,project,{open=false,partial=false,onEdit,onOpen,draw,offer,total,resume,mountFan,stopMount}){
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
  <div id="fanJob" hidden><strong></strong><p></p><button id="fanContinue">Продолжить монтаж</button><button id="fanLater">Позже</button></div>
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
 const pending=s=>s.product&&!s.powered
 let current=(offer&&(sites.find(s=>!s.installed&&matches(s,offer))||sites.find(s=>matches(s,offer))))||
  sites.find(pending)||sites.find(s=>!s.installed)||sites[0]
 let chosen=offer,working=false,browsing=false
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
   b.querySelector('small').textContent=spec.size+' мм · '+spec.pin+' pin · до '+spec.max+' об/мин'+(spec.pack>1?' · '+spec.pack+' шт.':'')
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
 function mount(){
  browsing=false
  const bolt=current.bolts!==15
  working=bolt||rack.hasBoard
  refresh()
  if(!working){stopMount();return}
  const fail=msg=>{get('#fanHelp').textContent=msg;get('#fanHelp').classList.toggle('fanError',!!msg)}
  mountFan(current,values=>{
   rack.apply(current,{...current,...values})
   if(!current.powered){
    onEdit(rack.settings(),false,true)
    mount()
   }else{
    working=false;stopMount();onEdit(rack.settings(),false);refresh()
   }
  },fail)
 }
 function put(a){
  if(!a||!matches(current,a))return
  browsing=false
  change({product:a.id,bolts:0,port:null,installed:true,rpm:Math.min(1100,fanSpec(a).max)})
  mount()
 }
 query.oninput=size.onchange=showModels
 install.onclick=()=>put(chosen)
 shop.onclick=()=>{if(browsing){browsing=false;refresh()}else browse(parts[current.product])}
 proceed.onclick=mount
 later.onclick=()=>{working=false;stopMount();refresh()}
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
  job.hidden=browsing||!pending(current)
  if(!job.hidden){
   const bolt=current.bolts!==15,port=rack.nextPort(current)
   const target=rack.port(port).name
   job.querySelector('strong').textContent=bolt?'Винты · '+[1,2,4,8].filter(mask=>current.bolts&mask).length+' из 4':rack.hasBoard?'Подключение · '+target:'Нужна материнская плата'
   job.querySelector('p').textContent=bolt?'Зажимай каждый винт на секунду. Затягивай по диагонали.':!rack.hasBoard?'Добавь плату, затем вернись и подключи кабель.':
    'Перетащи штекер '+current.pin+' pin в отмеченный разъём. '+(port>3?'Дополнительные выходы учебного хаба соединены с SYS_FAN4.':'Расположение SYS_FAN в тренажёре условное.')
   proceed.hidden=working||(!bolt&&!rack.hasBoard)
   later.hidden=!working
  }
  get('.fanTools').hidden=working
  get('#fanActions').hidden=!current.powered||browsing
  get('.fanTotal strong').textContent=total()
  for(const b of el.querySelectorAll('[data-exhaust]'))b.setAttribute('aria-pressed',String(!!Number(b.dataset.exhaust)===current.exhaust))
  rpm.max=current.max
  speed()
  drag.hidden=!sites.some(s=>!s.installed)
  get('#fanDefault').disabled=!Object.keys(rack.settings()).length
  help.classList.remove('fanError')
  help.textContent=working?'':browsing?'Показаны модели с ценой и разъёмом 3 или 4 pin. Набор оплачивается целиком.':
   pending(current)?'Без крепления и питания вентилятор не работает.':
   current.radiator?'Вентилятор закреплён на радиаторе. Можно поменять направление и обороты.':
   !current.installed?'Выбери модель в каталоге или нажми на + в корпусе.':
   a?rack.port(current.port).name+' · '+current.pin+' pin · до '+current.max+' об/мин':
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
  if(!show&&working){working=false;stopMount()}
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
 return {position,close:()=>expand(false),prices(){refresh();if(browsing)showModels()},dispose(){cancel();layer.remove()}}
}
