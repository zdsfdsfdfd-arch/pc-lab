import {boardHeaders} from './headers'

// User corrections belong to this build. They can cover a board revision
// that has different wiring from the vendor's published reference board.
export function editHeaders(board,container,save){
 const {list}=boardHeaders(board)
 const pins=list.map(({name,kind,u,v})=>({name,kind,u,v}))
 const host=document.createElement('div')
 host.className='pinEditor'
 host.innerHTML='<strong>Разъёмы платы</strong><p>Вид со стороны процессора. Выбери разъём и нажми на схему в нужном месте. Координаты указаны в процентах от левого верхнего угла.</p>'+
  '<div class="pinCounts"></div><select aria-label="Разъём платы"></select><div class="pinBoard"><i>CPU</i><b>RAM</b></div>'+
  '<div class="pinXY"><label>X <input min="1" max="99" type="number" step=".1"></label><label>Y <input min="1" max="99" type="number" step=".1"></label></div>'+
  '<p>Сохранение изменит только эту сборку. Кабели вентиляторов, хаба и подсветки придётся подключить заново.</p>'+
  '<button type="button" id="savePins">Сохранить схему</button><button type="button" id="defaultPins">Вернуть исходную</button><button type="button" id="cancelPins">Отмена</button>'
 container.append(host)
 const boardView=host.querySelector('.pinBoard'),pick=host.querySelector('select'),inputs=host.querySelectorAll('.pinXY input')
 host.parentElement.insertBefore(host,host.parentElement.querySelector('#hubBody'))
 boardView.style.aspectRatio=/Micro|ITX/i.test(board.spec)?'1':'.81'
 const refresh=()=>{
  const sel=pins[+pick.value]
  inputs[0].value=sel.u/10;inputs[1].value=sel.v/10
  boardView.querySelectorAll('button').forEach((b,i)=>{
   b.style.left=pins[i].u/10+'%';b.style.top=pins[i].v/10+'%'
   b.classList.toggle('selected',pins[i]===sel)
  })
 }
 function draw(sel){
  boardView.querySelectorAll('button').forEach(b=>b.remove())
  pick.replaceChildren(...pins.map((p,i)=>new Option(p.name,i)))
  pick.value=String(Math.max(0,pins.indexOf(sel)))
  for(const [i,p] of pins.entries()){
   const b=document.createElement('button')
   b.type='button';b.title=p.name;b.setAttribute('aria-label',p.name)
   b.className=p.kind
   b.onclick=e=>{e.stopPropagation();pick.value=String(i);refresh()}
   boardView.append(b)
  }
  refresh()
 }
 for(const [kind,title,prefix,min,max] of [['fan','FAN','SYS_FAN',1,12],['argb','ARGB','ARGB_',0,6],['rgb','RGB','RGB_',0,6]]){
  const label=document.createElement('label')
  label.textContent=title
  const field=document.createElement('select')
  const ofType=()=>pins.filter(p=>p.kind===kind)
  for(let n=min;n<=max;n++)field.append(new Option(n,n))
  field.value=String(ofType().length)
  field.onchange=()=>{
   const count=+field.value
   while(ofType().length>count)pins.splice(pins.indexOf(ofType().at(-1)),1)
   while(ofType().length<count){
    let index=1
    while(pins.some(p=>p.name===prefix+index))index++
    pins.push({name:prefix+index,kind,u:kind==='fan'?950:kind==='argb'?860:770,v:100+65*ofType().length})
   }
   draw(ofType().at(-1))
  }
  label.append(field);host.querySelector('.pinCounts').append(label)
 }
 pick.onchange=refresh
 const clamp=n=>Math.max(10,Math.min(990,Math.round(n)))
 boardView.onclick=e=>{
  const b=boardView.getBoundingClientRect()
  Object.assign(pins[+pick.value],{u:clamp(1000*(e.clientX-b.left)/b.width),v:clamp(1000*(e.clientY-b.top)/b.height)})
  refresh()
 }
 inputs.forEach((el,i)=>el.onchange=()=>{
  pins[+pick.value][i?'v':'u']=clamp(+el.value*10)
  refresh()
 })
 draw(pins.find(p=>p.kind==='fan'))
 host.querySelector('#savePins').onclick=()=>save(Object.fromEntries(pins.map(p=>[p.name,[p.u,p.v]])))
 host.querySelector('#defaultPins').onclick=()=>save(null)
 host.querySelector('#cancelPins').onclick=()=>{host.remove();container.querySelector('#editPins').hidden=false}
 host.scrollIntoView({block:'nearest'})
}
