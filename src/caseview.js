import {Vector3} from 'three'
const V=(a=[0,0,0])=>new Vector3(...a)
export function caseViewer({canvas,cam,project,frame,orient,getCase,getWorkshopCase,activate}){
 let pressTimer,held=false,indicator
 function cancelPress(){
  clearTimeout(pressTimer)
  if(indicator){indicator.remove();indicator=null}
 }
 function press(e){
  cancelPress();held=false
  if(e.button||find(e)?.key!=='effect')return
  const rect=canvas.getBoundingClientRect()
  indicator=document.createElement('div')
  indicator.className='holdLed'
  indicator.style.left=e.clientX-rect.left+'px';indicator.style.top=e.clientY-rect.top+'px'
  indicator.textContent='Удерживай M, чтобы выключить'
  canvas.parentElement.append(indicator)
  pressTimer=setTimeout(()=>{held=true;cancelPress();activate('ledOff')},3000)
 }
 function release(){
  const consumed=held
  held=false;cancelPress()
  return consumed
 }
 let focus=-1,layer,oldPanel,selected=null,showLabels=true
 const extraButton=document.querySelector('#workshopPorts')
 const labelButton=document.querySelector('#portLabels')
 function toggleLabels(){
  showLabels=!showLabels
  const msg=showLabels?'Скрыть подписи':'Показать подписи'
  labelButton.title=msg;labelButton.setAttribute('aria-label',msg)
  labelButton.setAttribute('aria-pressed',showLabels)
  annotate()
 }
 const ioButton=()=>document.querySelector('#ioZoom')
 function setButton(n){
  document.querySelector('#stage')?.classList.toggle('ioFocus',focus>=0)
  const b=ioButton()||extraButton
  labelButton.hidden=focus<0
  if(!b)return
  const msg=focus<0?'Кнопки и порты':focus===n-1?'Общий вид':'Другая панель'
  b.classList.toggle('active',focus>=0);b.setAttribute('aria-pressed',focus>=0)
  b.title=msg;b.setAttribute('aria-label',msg)
  if(b.querySelector('span'))b.querySelector('span').textContent=msg
 }
 function leave(){
  cancelPress()
  if(layer){layer.remove();layer=null}
  if(selected){canvas.removeAttribute('title');canvas.style.cursor='';selected=null}
  oldPanel=null;focus=-1;setButton(0)
  if(!showLabels)toggleLabels()
 }
 function buttonPanel(){
  const g=getCase()
  return g?.userData?.strips||[]
 }
 function point(g,xyz){return g.localToWorld(V(xyz))}
 function facing(g,strip){
  let n=V(strip.normal).transformDirection(g.matrixWorld)
  return n.dot(cam.position.clone().sub(point(g,strip.center)).normalize())
 }
 function next(){
  const g=getCase(),panels=buttonPanel()
  if(!panels.length||focus===panels.length-1){leave();return false}
  const panel=panels[++focus],side=panel.face==='side',top=panel.face==='top'
  const pos=point(g,panel.center),scale=g.getWorldScale(V())
  const length=panel.width*(side||panel.vertical?scale.y:top?scale.z:panel.face==='rail'?scale.x:scale.z)
  const {W,H,sSpan}=frame()
  const tilt=panel.tilt??(top?1.15:side?.095:.12)
  const angle=panel.angle??(top?1.48:panel.face==='front'?1.43:side?.25:.085)
  const zoom=Math.max(1,Math.min(7.2,sSpan*(panel.compact?.83:side||panel.vertical?.64:Math.min(1.33,W/H*(W<535?.59:.69)))/Math.max(length,side?45:62)))
  if(side)pos.x-=Math.min(16,10*scale.x)
  orient(angle,tilt,zoom,pos)
  setButton(panels.length)
  return true
 }
 function annotate(){
  const model=getCase()
  const available=!!model?.userData.strips?.length&&!model?.userData.fitted
  extraButton.hidden=!available||model!==getWorkshopCase()
  if(focus<0)return
  const g=getCase(),panels=buttonPanel(),panel=panels[focus]
  if(!available||!panel){leave();return}
  if(!layer){
   layer=document.createElement('div');layer.className='socketLabels';canvas.parentElement.append(layer)
  }
  if(panel!==oldPanel){
   layer.replaceChildren()
   for(const item of panel.ports){
    const el=document.createElement('span');el.textContent=item.label
    if(item.key==='power')el.className='primaryKey'
    layer.append(el)
   }
   oldPanel=panel
  }
  layer.classList.toggle('inclined',!!panel.inclined)
  const vertical=panel.face==='side'||panel.vertical
  if(!showLabels||facing(g,panel)<.58){layer.hidden=true;return}
  const {W,H}=frame(),points=panel.ports.map(item=>project(point(g,item.point)))
  const min=panel.inclined?Math.min(30,W*.042):panel.compact?10:vertical?15:W<490?17:32
  const narrow=W<540||!!panel.inclined&&(W<580||points.some(([x],i)=>i>=2&&Math.abs(x-points[i-2][0])<80))
  layer.classList.toggle('shortPorts',narrow)
  layer.hidden=points.some(([x,y],i)=>i>0&&(vertical?Math.abs(y-points[i-1][1]):Math.abs(x-points[i-1][0]))<min)
  if(layer.hidden)return
  for(let i=0;i<panel.ports.length;i++){
   const [x,y]=points[i],el=layer.children[i]
   const item=panel.ports[i]
   const title=narrow&&item.key==='audio'?'Аудио':item.label
   if(el.textContent!==title)el.textContent=title
   el.hidden=x<10||y<10||x>W-10||y>H-10
   el.dataset.dir=vertical?((panel.compact||H<525)&&i%2?'right':'left'):i%2?'below':'above'
   el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px'
  }
 }
 function find(e){
  const g=getCase(),panels=buttonPanel()
  if(!g||!panels.length||g.userData.fitted)return
  const rect=canvas.getBoundingClientRect(),{rendered,H}=frame()
  let candidate
  for(const panel of panels){
   if(facing(g,panel)<.11)continue
   for(const item of panel.ports){
    const [x,y]=project(point(g,item.point))
    const distance=Math.hypot(x+rect.left-e.clientX,y+rect.top-e.clientY)
    const limit=Math.max(e.pointerType==='touch'?14:7,(item.radius??(item.key==='power'?9.5:7.6))*g.getWorldScale(V()).x*H/rendered)
    if(distance<=limit&&(!candidate||distance<candidate.distance))candidate={item,distance}
   }
  }
  return candidate?.item
 }
 function hover(e){
  let item=find(e)
  if(item===selected||!item&&!selected)return
  selected=item
  canvas.style.cursor=item?'pointer':''
  if(item)canvas.title=item.key==='power'?ioButton()?getCase()?.userData.strips?.[0]?.compact?'Питание · индикатор':'Питание · подсветка корпуса':'Питание · пробный запуск':item.key==='effect'?'Режим · удерживай 3 с, чтобы выключить':item.label
  else canvas.removeAttribute('title')
 }
 function hit(e){
  const item=find(e)
  if(!item)return false
  activate(item.key,item.label);return true
 }
 return {next,leave,hover,hit,press,release,cancelPress,annotate,toggleLabels,active:()=>focus>=0}
}
