import {Vector3} from 'three'

export function boardGuide(g,title,viewport,project,orient,close){
 const panels=g.userData.boardPanels
 const parent=g.parent,rotation=parent.rotation.clone()
 parent.rotation.z=0;parent.updateMatrixWorld(true)
 const world=a=>g.localToWorld(new Vector3(...a))
 const stage=document.getElementById('stage')
 const oldSide=document.getElementById('side')
 const panel=document.createElement('section'),overlay=document.createElement('div')
 let index=0,active=0,marks=[]
 panel.id='boardPanel'
 panel.setAttribute('aria-label','Разъёмы материнской платы')
 panel.innerHTML=`<div class="guideHead"><h2>Кнопки и разъёмы</h2><button aria-label="Закрыть осмотр" id="guideClose">×</button></div>
  <div class="guideNav"><button>Задняя панель</button><button>На плате</button></div>
  <article aria-live="polite"><h3></h3><p></p></article>
  <div class="guideList"></div><div class="guideNote"></div>`
 overlay.className='pinMap'
 overlay.innerHTML='<svg width="100%" height="100%"></svg>'
 const name=document.createElement('div')
 name.className='guideName';name.textContent=title
 stage.append(name);viewport.append(overlay);document.body.append(panel)
 document.body.classList.add('guideOpen')
 oldSide.inert=true
 const find=s=>panel.querySelector(s),nav=[...panel.querySelectorAll('.guideNav button')]
 const list=find('.guideList'),lines=overlay.querySelector('svg')
 function select(i,scroll=true){
  const item=panels[index].items[i]
  active=i
  find('h3').textContent=item.title;find('p').textContent=item.detail
  for(const [j,mark] of marks.entries()){
   mark.chip.setAttribute('aria-pressed',j===i);mark.row.setAttribute('aria-pressed',j===i)
   mark.path.classList.toggle('current',j===i)
   mark.dot.classList.toggle('current',j===i)
  }
  if(scroll){
   const box=marks[i].row.getBoundingClientRect(),outer=list.getBoundingClientRect()
   if(box.top<outer.top||box.bottom>outer.bottom)list.scrollTop+=box.top-outer.top-(outer.height-box.height)*.5
  }
 }
 function view(which){
  index=which
  const part=panels[index]
  nav.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  list.replaceChildren();lines.replaceChildren()
  for(const el of overlay.querySelectorAll('button'))el.remove()
  const text=index?'Учебная схема основных разъёмов. Распиновку кнопок и индикаторов сверяй с инструкцией платы.':part.exact?'Порты показаны по схеме MSI. Нажми на подпись или сам разъём.':'Примерная панель. Состав и расположение портов у этой модели могут отличаться.'
  find('.guideNote').textContent=text
  marks=part.items.map((item,i)=>{
   const chip=document.createElement('button'),row=document.createElement('button')
   const path=document.createElementNS('http://www.w3.org/2000/svg','path')
   const dot=document.createElementNS('http://www.w3.org/2000/svg','circle')
   lines.append(path,dot)
   const n=String(i+1).padStart(2,'0')
   chip.innerHTML='<b>'+n+'</b><span></span>';chip.querySelector('span').textContent=item.title
   chip.setAttribute('aria-label',item.title);chip.className='mapChip'
   row.innerHTML=chip.innerHTML
   chip.onclick=()=>select(i);row.onclick=()=>select(i,false)
   list.append(row);overlay.append(chip)
   return {chip,row,path,dot,side:item.side,point:item.point,extra:item.extra||[]}
  })
  list.scrollTop=0
  select(0,false)
  reset()
 }
 function reset(){
  const p=panels[index],scale=g.getWorldScale(new Vector3()).x
  orient(p.rear?-1.55:.024,.012,world(p.center),scale*p.width,scale*p.height)
 }
 function draw(){
  const W=viewport.clientWidth,H=viewport.clientHeight
  const narrow=W<640||H<415
  overlay.classList.toggle('mini',narrow)
  const left=narrow?9:Math.max(8,Math.min(W*.08,W/2-260))
  for(const [i,m] of marks.entries()){
   const [x,y]=project(world(m.point))
   m.x=x;m.y=y
   m.chip.hidden=x<0||x>W||y<0||y>H
   m.path.style.display=m.dot.style.display=m.chip.hidden?'none':''
   m.dot.setAttribute('cx',x);m.dot.setAttribute('cy',y);m.dot.setAttribute('r',i===active?5:3)
  }
  for(let side=0;side<=1;side++){
   const col=marks.filter(m=>m.side===side&&!m.chip.hidden).sort((a,b)=>a.y-b.y)
   const gap=Math.min(narrow?34:46,(H-35)/Math.max(1,col.length-1))
   let prev=-50
   for(const [i,m] of col.entries()){
    const {chip,path,x,y}=m,margin=side?left+(W<520?0:35):left
    const h=Math.max(prev+gap,Math.min(H-17-gap*(col.length-1-i),Math.max(17,y)))
    prev=h
    const a=side?W-margin-chip.offsetWidth:margin+chip.offsetWidth
    chip.style.left=(side?a:margin)+'px';chip.style.top=h+'px'
    const t=side?-1:1,kink=a+t*12
    path.setAttribute('d','M'+a+' '+h+' H'+kink+' L'+(kink+(x-kink)*.7)+' '+y+' H'+x)
   }
  }
 }
 function hit(e){
  const rect=viewport.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
  let near=25,id=-1
  marks.forEach((m,i)=>{
   let d=Math.hypot(x-m.x,y-m.y)
   for(const pt of m.extra){
    const [u,v]=project(world(pt))
    d=Math.min(d,Math.hypot(x-u,y-v))
   }
   if(d<near){id=i;near=d}
  })
  if(id>=0)select(id)
 }
 nav.forEach((button,i)=>button.onclick=()=>view(i))
 find('#guideClose').onclick=close
 return {start:()=>view(0),draw,hit,reset,dispose(){
  oldSide.inert=false
  parent.rotation.copy(rotation)
  panel.remove();overlay.remove();name.remove()
  document.body.classList.remove('guideOpen')
 }}
}
