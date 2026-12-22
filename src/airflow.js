import * as T from 'three'
import {thermalProfile,heatStep,heatStatus} from './thermal'

function streams(o,m){
 const {L,R,U,B,Z,cx,cy,slot}=o,root=new T.Group(),trails=[]
 const cone=new T.ConeGeometry(5.2,14,10)
 const up=new T.Vector3(0,1,0),direction=new T.Vector3()
 const add=(warm,points)=>{
  const curve=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)))
  const color=warm?0xff8c42:0x48dcff,group=new T.Group()
  const material=opacity=>new T.MeshBasicMaterial({color,opacity,transparent:true,depthTest:false,depthWrite:false})
  const line=new T.Mesh(new T.TubeGeometry(curve,48,1.45,7,false),material(.45))
  group.add(line);line.renderOrder=199
  const arrows=Array.from({length:Math.max(2,Math.round(curve.getLength()/95))},()=>{
   const a=new T.Mesh(cone,material(.9));group.add(a);a.renderOrder=201;return a
  })
  root.add(group);trails.push({curve,line,arrows,warm})
 }
 if(m.compact){
  add(false,[[-80,0,Z+61],[-80,0,52],[-56,28,44],[-46,51,31]])
  add(false,[[-72,-42,-Z-55],[-72,-42,-39],[-49,4,-41],[-24,36,-36]])
 }else{
  const speed=Math.min(3,Math.max(1,m.intake))
  for(let j=0;j<speed;j++){
   const y=B+118+(U-B-166)*(j+.5)/speed,low=y<slot+25
   const inlet=m.intake?[R+55,y,10]:[R-56,y,Z+45]
   add(false,[inlet,[R-22,y,16],[R-68,y,28],[R-125,y+4,36],low?[o.gpu[0],slot-64,43]:[cx+60,cy-13+j*9,51]])
  }
  if(m.exhaust)add(true,[[cx+31,cy,43],[cx-32,cy+13,43],[L+49,U-81,28],[L+8,U-83,15],[L-53,U-83,15]])
  add(true,[[o.gpu[0],slot-45,Z-25],[o.gpu[0]-30,slot+17,Z-22],[cx-12,cy-28,Z-31],[L+31,U-104,37],[L-48,U-103,22]])
 }
 if(m.water&&!m.front)for(const j of [-1,1]){
  const x=j*(o.h.mm||240)*.24
  add(true,[[x+18,U-138,21],[x+2,U-71,14],[x,U-25,10],[x,U+44,9]])
 }
 return {root,update(time,rate,blocked,visible,still){
  root.visible=visible
  for(const {curve,arrows,warm,line} of trails){
   line.material.opacity=blocked ? .15:.41
   for(const [i,a] of arrows.entries()){
    const q=(time*95/curve.getLength()+(i+.45)/arrows.length)%1
    curve.getPointAt(q,a.position)
    a.quaternion.setFromUnitVectors(up,curve.getTangentAt(q,direction))
    a.material.opacity=(blocked ? .52:1)*(still?1:Math.min(1,q*10,(1-q)*10))*Math.min(1,rate*3)
   }
  }
 },dispose(){root.removeFromParent();root.traverse(x=>{if(x.geometry!==cone)x.geometry?.dispose();x.material?.dispose()});cone.dispose()}}
}

export function runAirflow(scene,groups,o,p,draw,element,reduce){
 const model=thermalProfile(p,o),flow=streams(o,model)
 scene.add(flow.root)
 const fans=[],displays=[]
 for(const [key,g] of Object.entries(groups))g.traverse(mesh=>{
  if(mesh.userData.rotor)fans.push({mesh,key,base:mesh.quaternion.clone()})
  if(mesh.material?.userData.setTemperature)displays.push(mesh.material.userData.setTemperature)
 })
 const find=q=>element.querySelector(q)
 const start=()=>({ambient:23,cpu:26,gpu:25})
 let state=start(),elapsed=0,angle=0,travel=0,load=.73,blocked=false,paused=false,chart=[],last=0,frame=0,stamp=-1
 const axis=new T.Vector3(0,0,1),q=new T.Quaternion()
 function update(){
  const key=heatStatus(state),status=find('.airResult')
  status.dataset.level=key
  status.querySelector('strong').textContent=elapsed<4?'Вентиляторы набирают обороты':key==='hot'?'Риск перегрева':key==='warm'?'Высокая температура':blocked?'Приток воздуха ограничен':'Температура в пределах модели'
  status.querySelector('p').textContent=blocked?'Верни приток и сравни охлаждение при той же нагрузке.':key==='hot'?'Уменьши нагрузку и проверь эффективность охлаждения.':model.compact?'Воздух поступает через боковые стенки и выходит через верхний радиатор.':model.front?'Передний радиатор подогревает приточный воздух. Выдув сзади.':model.water?'Верхний радиатор выводит нагретый воздух из корпуса.':model.exhaust?'Поток через башню направлен к заднему вентилятору.':'Проверь, достаточно ли вытяжных вентиляторов.'
  for(const el of element.querySelectorAll('[data-temp]'))el.textContent=Math.round(state[el.dataset.temp])+' °C'
  for(const set of displays)set(Math.round(state.cpu))
  find('#airTime').textContent=Math.floor(elapsed)+' с · ×6'
  const t=Math.floor(elapsed/1.5)
  if(stamp!==t){stamp=t;chart.push(state);if(chart.length>76)chart.shift()}
  for(const [id,k] of [['cpu','cpu'],['gpu','gpu'],['air','ambient']]){
   find('#'+id+'Line').setAttribute('points',chart.map((v,i)=>[i*4,Math.max(4,112-v[k])].join(',')).join(' '))
  }
 }
 function tick(t){
  if(!element.isConnected)return
  const dt=last?Math.min(.25,(t-last)/1000):0
  if(dt>=(reduce ? .18:.032)||!last){
   last=t
   const delta=dt*6
   elapsed+=delta
   const rate=Math.min(1,elapsed/6)*(.39+.58*load)
   state=heatStep(state,model,delta,load,blocked)
   travel+=dt*rate*(blocked ? .25:1)
   angle+=dt*rate*7.5
   if(!reduce)for(const {mesh,key,base} of fans)mesh.quaternion.copy(base).multiply(q.setFromAxisAngle(axis,angle*(key==='gpu'?-.8:1)))
   flow.update(travel,rate,blocked,find('#airArrows').checked,reduce)
   if(stamp!==Math.floor(elapsed/1.5))update()
   draw()
  }
  if(!paused)frame=requestAnimationFrame(tick)
 }
 function again(){last=0;if(paused)tick(performance.now())}
 for(const el of element.querySelectorAll('[data-load]'))el.onclick=()=>{
  load=+el.dataset.load
  for(const b of element.querySelectorAll('[data-load]'))b.setAttribute('aria-pressed',String(b===el))
  update()
 }
 find('#blockedAir').onchange=e=>{blocked=e.target.checked;update();again()}
 find('#airArrows').onchange=()=>again()
 find('#pauseAir').onclick=e=>{
  paused=!paused;cancelAnimationFrame(frame)
  e.currentTarget.textContent=paused?'Продолжить':'Пауза'
  if(!paused){last=0;frame=requestAnimationFrame(tick)}
 }
 find('#resetAir').onclick=()=>{chart=[];state=start();elapsed=travel=angle=0;stamp=-1;update();again()}
 tick(performance.now())
 return ()=>{
  cancelAnimationFrame(frame);flow.dispose()
  for(const {mesh,base} of fans)mesh.quaternion.copy(base)
  for(const set of displays)set(36)
  draw()
 }
}
