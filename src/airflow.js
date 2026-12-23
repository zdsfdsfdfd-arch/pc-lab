import * as T from 'three'
import {thermalProfile,withFans,heatStep,heatStatus,gpuLoadFor} from './thermal'

import {streams} from './streams'

export function runAirflow(scene,groups,o,p,draw,element,reduce,focusCard,rack,canvas,camera,faceSlice){
 const baseModel=thermalProfile(p,o)
 let model=withFans(baseModel,rack.sites,o),reference=null,prior=null,flow,rebuild
 const fans=[],displays=[],known=new Set()
 function refreshFans(){
  scene.updateMatrixWorld(true)
  for(let i=fans.length-1;i>=0;i--){
   const f=fans[i]
   if(f.slot&&f.mesh.parent!==f.slot.unit){
    known.delete(f.mesh);fans.splice(i,1)
   }
  }
  let gpuIndex=0
  for(const [key,g] of Object.entries(groups))g.traverse(mesh=>{
   if(known.has(mesh)||!mesh.userData.rotor&&!mesh.material?.userData.setTemperature)return
   if(mesh.userData.rotor){
    const slot=rack.sites.find(s=>s.unit===mesh.parent)
    if(['case','fan','radiator'].includes(key)&&!slot)return
    known.add(mesh)
    const inverse=key==='gpu'&&baseModel.alternate&&gpuIndex++%2
    fans.push({mesh,key,slot,angle:0,inverse,base:mesh.quaternion.clone()})
   }
   if(mesh.material?.userData.setTemperature){known.add(mesh);displays.push(mesh.material.userData.setTemperature)}
  })
 }
 function updateField(){
  clearTimeout(rebuild)
  refreshFans()
  flow?.dispose()
  flow=streams(o,model,fans)
  scene.add(flow.root)
 }
 updateField()
 let style=4,lastStats,referenceStats,sliceAxis=2,channel=0,inletId=-1,headOn=false
 const depths=[96,95,63]
 const find=q=>element.querySelector(q)
 const deltas={}
 for(const el of element.querySelectorAll('[data-temp]')){
  const delta=document.createElement('small')
  delta.hidden=true;el.after(delta);deltas[el.dataset.temp]=delta
 }
 const comparison=document.createElement('div')
 comparison.hidden=true;comparison.className='fanCompare'
 comparison.innerHTML='Сравнение с прежней схемой <button>Начать заново</button>'
 find('.readouts').after(comparison)
 comparison.querySelector('button').onclick=()=>{reference=null;referenceStats=null;prior=null;update()}
 const legend=document.createElement('div')
 legend.className='flowKey'
 function setLegend(){
  legend.classList.toggle('speedKey',style===3)
  legend.classList.toggle('volumeKey',style===4)
  if(style===4){
   const info=[['#28d6ff','Приток'],['#ff9034','Тепло CPU'],['#ff4279','Тепло GPU']]
   legend.innerHTML=channel===1?'Цвет струи зависит от входа':info.filter((_,i)=>!channel||i===channel-1).map(([colour,name])=>'<span style="--ink:'+colour+'">'+name+'</span>').join('')
   return
  }
  legend.innerHTML=style===3?'<span>Скорость, м/с</span><div><i></i><div><span>0</span><span>0,5</span><span>1</span><span>1,5</span><span>2+</span></div></div>':'<span>Холоднее</span><i></i><span>Горячее</span>'
 }
 setLegend()
 function updateVolume(){
  const stats=lastStats
  if(!stats)return
  const jets=find('#jetPicker')
  jets.hidden=channel!==1
  find('#mixToggle').hidden=channel!==1||!stats.mixed
  if(!stats.intakes.some(f=>f.id===inletId))inletId=-1
  jets.replaceChildren()
  for(const f of [{id:-1,name:'Все'},...stats.intakes]){
   const b=document.createElement('button')
   b.textContent=f.name
   b.setAttribute('aria-pressed',String(inletId===f.id))
   b.dataset.inlet=f.id
   if(f.colour){
    b.style.setProperty('--ink','#'+f.colour.toString(16).padStart(6,'0'))
    b.title=f.rate.toFixed(1).replace('.',',')+' м³/ч'
   }
   b.onclick=()=>{inletId=f.id;updateVolume();again()}
   jets.append(b)
  }
  const stages=stats.paths[channel===2?'cpu':channel===3?'gpu':'flow']
  const route=find('#routeOut')
  const jet=stats.intakes.find(f=>f.id===inletId)
  const selected=channel===1&&jet
  find('#routeTitle').textContent=selected?'Приток через вход':channel===2?'Отвод от CPU':channel===3?'Отвод от GPU':'Выход воздуха'
  const detail=stages.map(s=>s.name+' '+(s.fraction<.005?'< 1':Math.round(100*s.fraction))+' %')
  const brief=detail.slice(0,2).join(' · ')+(stages.length>2?' +'+(stages.length-2):'')
  route.textContent=selected?jet.rate.toFixed(1).replace('.',',')+' м³/ч':brief||'Нет выхода'
  route.title=selected?jet.name:(channel>=2?'Доли по расчётным тепловым меткам. ':'')+detail.join(' · ')
  const bars=find('#routeBars')
  bars.hidden=!!selected||!stages.length
  bars.replaceChildren()
  const colours=['#44d1ef','#29dcdf','#ff9034','#ff5486']
  for(const [i,row] of stages.entries()){
   const bar=document.createElement('span')
   bar.title=detail[i];bar.style.flex=row.fraction
   bar.style.background=colours[channel];bar.style.opacity=1/(1+i*.78)
   bars.append(bar)
  }
  const turn=find('#swirlArrows')
  turn.disabled=channel>=2||stats.swirls===0
  turn.closest('label').hidden=turn.disabled
  find('#jetView').textContent=headOn?'Под углом':'Спереди'
 }
 function displayStats(stats){
  if(stats===lastStats)return
  hideProbe()
  lastStats=stats
  updateVolume()
  const rate=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:1})+' м³/ч'
  find('#flowRate').textContent=rate(stats.intake)
  find('#flowIn').textContent=rate(stats.intake)
  find('#flowOut').textContent=rate(stats.exhaust)
  find('#flowCard').textContent=rate(stats.gpu)
  find('#flowMesh').textContent=stats.size.join(' × ')
  find('#flowError').textContent=stats.imbalance<.001?'< 0,001 м³/ч':stats.imbalance.toFixed(3)+' м³/ч'
 }
 const probe=document.createElement('div'),ray=new T.Raycaster()
 probe.className='flowProbe'
 probe.hidden=true
 document.querySelector('#stage').append(legend,probe)
 function hideProbe(){probe.hidden=true}
 function inspectSpeed(e){
  if(working||style!==3||e.buttons&&e.pointerType!=='touch')return hideProbe()
  const rect=canvas.getBoundingClientRect()
  const xy=new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
  ray.setFromCamera(xy,camera)
  const v=flow.probe(ray)
  if(!v)return hideProbe()
  const fmt=n=>n.toFixed(2).replace('.',',')
  probe.innerHTML='<b>'+fmt(Math.hypot(...v))+' м/с</b><span>'+v.map((x,i)=>'XYZ'[i]+' '+fmt(x)).join(' · ')+'</span>'
  probe.style.left=Math.min(rect.right-213,Math.max(6,e.clientX+15))+'px'
  probe.style.top=Math.max(5,e.clientY-71)+'px'
  probe.hidden=false
 }
 canvas.addEventListener('pointermove',inspectSpeed)
 canvas.addEventListener('pointerdown',inspectSpeed)
 canvas.addEventListener('pointerleave',hideProbe)
 canvas.addEventListener('wheel',hideProbe)
 const start=()=>({ambient:23,cpu:26,gpu:25,fan:0,psu:25,psuFan:0,watts:0,loss:0})
 const name=find('#cardName')
 name.textContent=p.gpu.name;name.title=p.gpu.name
 const fanCount=model.gpuFans.count
 const gpuPath=model.blower?'Турбина выводит нагретый воздух через заднюю планку.':!fanCount?'У карты пассивный радиатор. Его охлаждает поток воздуха в корпусе.':model.compact?'Вентиляторы забирают воздух у боковины. Нагретый воздух выходит у верхней кромки карты.':'Вентиляторы забирают воздух снизу. Нагретый воздух выходит сбоку через рёбра радиатора.'
 let savedStyle=4,focused=0,gpuTime=0,psuTime=0,psuBlocked=false
 const supply=model.psu,psuName=find('#psuName')
 psuName.textContent='БП · '+p.psu.name;psuName.title=p.psu.name
 let state=start(),elapsed=0,angle=0,travel=0,load=.73,blocked=false,paused=false,chart=[],last=0,frame=0,stamp=-1
 const gpuLoad=()=>gpuLoadFor(load,find('#gpuLoad').checked)
 const axis=new T.Vector3(0,0,1),q=new T.Quaternion()
 function update(){
  const key=heatStatus(state),status=find('.airResult')
  status.dataset.level=key
  const hottest=state.gpu>=state.cpu?'видеокарты':'процессора'
  status.querySelector('strong').textContent=elapsed<4?'Вентиляторы набирают обороты':key==='hot'?'Риск перегрева '+hottest:key==='warm'?'Высокая температура '+hottest:blocked?'Приток воздуха ограничен':'Температура в пределах модели'
  status.querySelector('p').textContent=blocked?'Верни приток и сравни охлаждение при той же нагрузке.':'Уменьши нагрузку и проверь эффективность охлаждения.'
  const path=model.compact?'Забор через боковину, выдув вниз через решётку блока.':'Забор снизу, выдув через заднюю стенку.'
  if(focused===2&&key!=='hot')status.querySelector('p').textContent=path
  if(focused===1&&key!=='hot'&&!blocked)status.querySelector('p').textContent=model.alternate&&gpuLoad()<=.06&&state.fan<.04?'В простое вентиляторы остановились. Тепло от радиатора уносит поток корпуса.':model.alternate&&!o.compact?'Вентиляторы втягивают воздух снизу. Часть потока проходит через окно в задней пластине, остальная выходит через рёбра по краям.':gpuPath
  const overloaded=supply.rated>0&&state.watts>supply.rated
  find('#psuDraw').textContent=Math.round(state.watts)+(supply.rated?' из '+supply.rated:'')+' Вт'
  find('#psuSpeed').textContent='Вент. '+Math.round(state.psuFan*100)+' %'
  find('#psuPath').textContent=supply.form+' · '+supply.fan+' мм · потери '+Math.round(state.loss)+' Вт. '+(overloaded?'Расчётная нагрузка выше номинала БП.':psuBlocked?'Решётка перекрыта. Сравни температуру БП при открытом притоке.':path)
  find('#psuPath').classList.toggle('warn',overloaded||psuBlocked)
  if(!focused&&key!=='hot'&&!blocked){
   const active=model.vents.filter(v=>v.rpm>0),inside=active.filter(f=>!f.exhaust).length
   status.querySelector('p').textContent=!active.length?'Нет принудительного обдува корпуса. Установи вентилятор или увеличь обороты.':
    !inside&&!model.compact?'Все вентиляторы работают на выдув. Сравни с притоком спереди или снизу.':
    inside===active.length?'Все вентиляторы работают на вдув. Тёплый воздух выходит через свободные решётки.':
    'На вдув — '+inside+', на выдув — '+(active.length-inside)+'. Сравни расход воздуха и температуры при разных оборотах.'
  }
  if(state.gpuLimit<.99||state.cpuLimit<.99){
   const part=state.gpuLimit<.99&&state.cpuLimit<.99?'CPU и GPU':state.gpuLimit<.99?'GPU':'CPU'
   status.querySelector('p').textContent='Модель снизила нагрузку на '+part+' из-за перегрева. '+(blocked?'Верни приток воздуха.':'Проверь охлаждение.')
  }
  find('#gpuPercent').textContent=find('#gpuLoad').checked?Math.round(gpuLoad()*(state.gpuLimit??1)*100)+' %':'Простой'
  const fanLabel=model.blower?'Турбина':fanCount===1?'Вентилятор':'Вентиляторы ×'+fanCount
  find('#gpuCooling').textContent=fanCount?fanLabel+' · '+Math.round(state.fan*100)+' %':'Пассивное охлаждение'
  for(const el of element.querySelectorAll('[data-temp]'))el.textContent=Math.round(state[el.dataset.temp])+' °C'
  comparison.hidden=!prior
  for(const [k,delta] of Object.entries(deltas)){
   delta.hidden=!prior
   if(!prior)continue
   const diff=Math.round((state[k]-prior[k])*10)/10
   delta.textContent=(diff>0?'+':'')+diff.toFixed(1).replace('.',',')+' °C'
   delta.dataset.sign=Math.sign(diff)
   delta.title='При прежней схеме '+prior[k].toFixed(1)+' °C'
  }
  for(const set of displays)set(Math.round(state.cpu))
  find('#airTime').textContent=Math.floor(elapsed)+' с · ×6'
  const t=Math.floor(elapsed/1.5)
  if(stamp!==t){stamp=t;chart.push(state);if(chart.length>76)chart.shift()}
  for(const [id,k] of [['cpu','cpu'],['gpu','gpu'],['air','ambient'],['psu','psu']]){
   find('#'+id+'Line').setAttribute('points',chart.map((v,i)=>[i*4,Math.max(4,112-v[k])].join(',')).join(' '))
  }
 }
 let working=false
 function tick(t){
  if(!element.isConnected||working)return
  const dt=last?Math.min(.25,(t-last)/1000):0
  if(dt>=(reduce ? .18:.032)||!last){
   last=t
   const delta=dt*6
   elapsed+=delta
   const rate=Math.min(1,elapsed/6)*(.39+.58*load)
   const idle=gpuLoad()<=.06&&(!model.alternate||state.fan<.04)
   model.airStats=flow.stats(blocked,idle,load)
   if(prior)reference.airStats=referenceStats(blocked,gpuLoad()<=.06&&(!reference.alternate||prior.fan<.04),load)
   state=heatStep(state,model,delta,load,blocked,gpuLoad(),psuBlocked)
   if(prior)prior=heatStep(prior,reference,delta,load,blocked,gpuLoad(),psuBlocked)
   if(!reduce){
    travel+=dt*.65
    gpuTime+=dt*(fanCount?state.fan:.3*rate)
    psuTime+=dt*state.psuFan
   }
   angle+=dt*rate*7.5
   if(!reduce)for(const f of fans){
    if(f.slot?.powered)f.angle+=dt*f.slot.rpm/1100*7.5
    const a=f.slot?f.angle:f.key==='gpu'?gpuTime*(f.inverse?8.2:-8.2):f.key==='psu'?psuTime*9.5:angle
    f.mesh.quaternion.copy(f.base).multiply(q.setFromAxisAngle(axis,a))
   }
   const visible=find('#airArrows').checked
   legend.hidden=!visible
   flow.update(travel,load,blocked,visible,style,Number(find('#sliceDepth').value)/100,state.cpu,state.gpu,
    model.alternate&&state.fan<.04?travel*.25:gpuTime,focused,idle,psuTime*(psuBlocked?.2:1),state.psu,psuBlocked,sliceAxis,channel,inletId,find('#swirlArrows').checked,find('#mixing').checked)
   displayStats(model.airStats)
   if(stamp!==Math.floor(elapsed/1.5))update()
   draw()
  }
  if(!paused)frame=requestAnimationFrame(tick)
 }
 function again(){last=0;if(paused)tick(performance.now())}
 for(const el of element.querySelectorAll('[data-load]'))el.onclick=()=>{
  load=+el.dataset.load
  for(const b of element.querySelectorAll('[data-load]'))b.setAttribute('aria-pressed',String(b===el))
  update();again()
 }
 find('#blockedAir').onchange=e=>{blocked=e.target.checked;update();again()}
 find('#psuBlocked').onchange=e=>{psuBlocked=e.target.checked;update();again()}
 find('#gpuLoad').onchange=()=>{update();again()}
 function depthLabels(){
  const plane=style===3&&!focused
  find('.planeChoice').hidden=!plane
  find('.volume').hidden=style!==4||!!focused
  const axis=plane?sliceAxis:2
  const from=axis===0?'Сзади':axis===1?'Снизу':focused===2?'Задний край БП':focused?'У платы GPU':model.compact?'У видеокарты':'У платы'
  find('#depthValue').textContent=find('#sliceDepth').value+' %'
  const to=axis===0?'Спереди':axis===1?'Сверху':model.compact&&!focused?'У процессора':'У боковины'
  find('.depthControl span:first-child').textContent=from
  find('.depthControl span:last-child').textContent=to
 }
 function changePlane(axis){
  hideProbe()
  depths[sliceAxis]=Number(find('#sliceDepth').value)
  sliceAxis=axis
  find('#sliceDepth').value=depths[axis]
  for(const b of element.querySelectorAll('[data-slice]'))b.setAttribute('aria-pressed',String(Number(b.dataset.slice)===axis))
  faceSlice(axis);depthLabels();again()
 }
 for(const b of element.querySelectorAll('[data-slice]'))b.onclick=()=>changePlane(Number(b.dataset.slice))
 depthLabels()
 for(const [n,k] of [[1,'gpu'],[2,'psu']])find('#'+k+'View').onclick=()=>{
  const next=focused===n?0:n
  if(sliceAxis!==2)changePlane(2)
  if(!focused)savedStyle=style
  if(focused)focusCard(0)
  focused=next
  if(focused)focusCard(focused)
  const vectors=find('[data-flow="3"]')
  vectors.disabled=focused===2
  vectors.title=focused===2?'Для векторного среза вернись к корпусу':''
  find('[data-flow="4"]').disabled=!!focused
  if(focused&&style>=3)find('[data-flow="0"]').click()
  if(!focused)find('[data-flow="'+savedStyle+'"]').click()
  depthLabels()
  for(const [id,title] of [['gpu','Крупный план'],['psu','Крупный план БП']]){
   const active=id===k&&focused===n,b=find('#'+id+'View')
   b.setAttribute('aria-pressed',String(active));b.textContent=active?'Весь корпус':title
  }
  update();again()
 }
 const controls=find('.flowControls')
 for(const b of element.querySelectorAll('[data-trace]'))b.onclick=()=>{
  const previous=channel
  channel=Number(b.dataset.trace)
  if(model.compact&&channel!==previous&&(channel===3||previous===3)){
   headOn=false;faceSlice(channel===3?4:3)
  }
  for(const item of element.querySelectorAll('[data-trace]'))item.setAttribute('aria-pressed',String(b===item))
  updateVolume();setLegend();again()
 }
 find('#swirlArrows').onchange=again
 find('#mixing').onchange=again
 find('#jetView').onclick=()=>{
  headOn=!headOn;faceSlice(headOn?0:model.compact&&channel===3?4:3);updateVolume();again()
 }
 find('#airArrows').onchange=e=>{hideProbe();controls.hidden=!e.target.checked;again()}
 for(const b of element.querySelectorAll('[data-flow]'))b.onclick=()=>{
  hideProbe()
  if(sliceAxis!==2&&b.dataset.flow!=='3')changePlane(2)
  const previous=style
  style=Number(b.dataset.flow)
  if(!focused&&style===4&&previous!==4){headOn=false;faceSlice(model.compact&&channel===3?4:3);updateVolume()}
  depthLabels()
  for(const item of element.querySelectorAll('[data-flow]'))item.setAttribute('aria-pressed',String(b===item))
  find('.depthControl').hidden=style!==2&&style!==3
  setLegend()
  again()
 }
 find('#sliceDepth').oninput=()=>{hideProbe();depthLabels();again()}
 find('#pauseAir').onclick=e=>{
  paused=!paused;cancelAnimationFrame(frame)
  e.currentTarget.textContent=paused?'Продолжить':'Пауза'
  if(!paused){last=0;frame=requestAnimationFrame(tick)}
 }
 find('#resetAir').onclick=()=>{
  chart=[];state=start();if(prior)prior=start()
  for(const f of fans)f.angle=0
  elapsed=travel=angle=gpuTime=psuTime=0;stamp=-1;update();again()
 }
 tick(performance.now())
 function adjust(continuous){
  if(!prior){reference=model;referenceStats=flow.stats;prior={...state}}
  model=withFans(baseModel,rack.sites,o)
  clearTimeout(rebuild)
  if(continuous)rebuild=setTimeout(()=>{updateField();again()},160)
  else updateField()
  update()
  if(!continuous||paused)again()
 }
 return {adjust,work(on){
  working=on;flow.root.visible=!on
  cancelAnimationFrame(frame)
  if(on){legend.hidden=true;hideProbe()}
  else{last=0;tick(performance.now())}
 },dispose(){
  clearTimeout(rebuild)
  canvas.removeEventListener('pointermove',inspectSpeed)
  canvas.removeEventListener('pointerdown',inspectSpeed)
  canvas.removeEventListener('pointerleave',hideProbe)
  canvas.removeEventListener('wheel',hideProbe)
  cancelAnimationFrame(frame);flow.dispose();legend.remove();probe.remove()
  for(const {mesh,base} of fans)mesh.quaternion.copy(base)
  for(const set of displays)set(36)
  draw()
 }}
}
