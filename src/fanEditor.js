// The markers use the same camera projection as the screws in the lesson.
export function fanEditor(el,rack,project,{open=false,partial=false,onEdit,onOpen,draw}){
 const {sites}=rack
 const slotText=s=>s.index+' · '+s.label+(s.installed?'':' · свободно')
 el.innerHTML=`<button id="fanToggle" aria-expanded="false" aria-controls="fanSettings"><svg viewBox="0 0 24 24">${window.ICONS.Fan}</svg>Вентиляторы <span></span><i>⌄</i></button>
 <div id="fanSettings" hidden>
  <div class="fanMountRow"><select id="fanMount" aria-label="Место вентилятора"></select><button id="fanSwap"></button></div>
  <div id="fanActions">
   <div class="fanDirections" role="group" aria-label="Направление потока"><button data-exhaust="0">Вдув</button><button data-exhaust="1">Выдув</button></div>
   <div class="fanRpm"><input type="range" min="0" step="50" id="fanSpeed" aria-label="Обороты вентилятора"><output for="fanSpeed" id="fanRPM"></output></div>
  </div>
  <div class="fanTools"><button id="fanDrag" title="Перетащи вентилятор на свободное место или нажми, чтобы выбрать место"><svg viewBox="0 0 24 24">${window.ICONS.Fan}</svg>Перетащи на +</button>
   <button id="fanDefault">Заводская схема</button></div>
  <p id="fanHelp"></p>
 </div>`
 const get=s=>el.querySelector(s),panel=get('#fanSettings'),chooser=get('#fanMount'),toggle=get('#fanToggle')
 const rpm=get('#fanSpeed'),swap=get('#fanSwap'),drag=get('#fanDrag'),help=get('#fanHelp')
 const layer=document.createElement('div')
 layer.className='fanTargets';layer.hidden=true
 document.querySelector('#viewport').append(layer)
 let current=sites.find(s=>!s.installed)||sites[0]
 const buttons=sites.map(s=>{
  const b=document.createElement('button')
  b.dataset.fanSpot=s.id
  b.onclick=()=>{current=s;if(!s.installed)change({installed:true});else refresh()}
  layer.append(b);return b
 })
 function position(){
  if(layer.hidden)return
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
   get('.fanMountRow').hidden=get('#fanActions').hidden=get('.fanTools').hidden=true
   help.textContent='В этой модели корпуса нет доступных креплений.'
   return
  }
  for(const [i,s] of sites.entries()){
   const button=buttons[i]
   button.className='fanSpot'+(!s.installed?' empty':!s.rpm?' stopped':s.exhaust?' out':' in')
   button.setAttribute('aria-pressed',String(s===current))
   button.innerHTML=s.installed?s.index+(s.rpm?'<i>➜</i>':''):'+'
   button.title=slotText(s)+(s.installed?' · '+(s.exhaust?'выдув':'вдув')+' · '+s.rpm+' об/мин':'')
   button.setAttribute('aria-label',(s.installed?'Настроить ':'Установить вентилятор ')+button.title)
  }
  chooser.replaceChildren(...sites.map(s=>new Option(slotText(s),s.id)))
  chooser.value=current.id
  swap.textContent=current.radiator?'СЖО':current.installed?'Снять':'Поставить'
  swap.disabled=current.radiator
  get('#fanActions').hidden=!current.installed
  for(const b of el.querySelectorAll('[data-exhaust]'))b.setAttribute('aria-pressed',String(!!Number(b.dataset.exhaust)===current.exhaust))
  rpm.max=current.max
  speed()
  drag.hidden=count===sites.length
  get('#fanDefault').disabled=!Object.keys(rack.settings()).length
  help.textContent=current.radiator?'Вентилятор закреплён на радиаторе. Можно поменять направление и обороты.':
   !current.installed?'Нажми на + в корпусе или на «Поставить». Дополнительные вентиляторы учебные, в стоимость не входят.':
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
  if(show)onOpen()
  panel.hidden=layer.hidden=!show
  toggle.setAttribute('aria-expanded',String(show))
  if(show)refresh()
  draw()
 }
 toggle.hidden=partial
 toggle.onclick=()=>expand(panel.hidden)
 chooser.onchange=()=>{current=sites.find(s=>s.id===chooser.value);refresh()}
 swap.onclick=()=>change({installed:!current.installed})
 for(const b of el.querySelectorAll('[data-exhaust]'))b.onclick=()=>change({exhaust:!!Number(b.dataset.exhaust)})
 rpm.oninput=()=>change({rpm:+rpm.value},true)
 rpm.onchange=()=>{refresh();onEdit(rack.settings(),false)}
 get('#fanDefault').onclick=()=>{rack.reset();refresh();onEdit({},false)}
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
  if(b)b.click()
  else{current=sites.find(s=>!s.installed)||current;refresh()}
 }
 drag.onclick=e=>{if(!e.detail){current=sites.find(s=>!s.installed)||current;refresh();swap.focus()}}
 refresh()
 if(open||partial)expand(true)
 return {position,close:()=>expand(false),dispose(){cancel();layer.remove()}}
}
