import * as T from 'three'
import {make,lights,dispose,boltModel,toolModel} from './model'
const vec=(...v)=>new T.Vector3(...v),clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const $=id=>document.querySelector(id)
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function frameFor(f,o){
 const {cx:X,cy:Y,back:Z,top:T,left:L,B,slot,board,psu}=o
 const [x,y,z,span,width,a=.05,t=.04]=({
  bench:[...board,365,319,.105,.09],
  storage:[o.ssd[0],o.ssd[1],Z,212,293,.09,.14],
  ssdZoom:[o.ssd[0],o.ssd[1],Z,104,171,.05,.08],
  ramZoom:[o.ram[0]-12,T-91,Z,204,155,0,.03],
  paste:[X,Y,Z,95,110,.05,.1],
  cool:[X,Y,Z,252,276,.14,.14],
  coolFix:[X,Y,Z,215,240,0,.08],
  fanZoom:[...o.cpufan,152,224,.04,.12],pumpZoom:[...o.pump,152,224,.04,.12],
  case:[0,-5,0,550,549,.16,.105],
  routing:[0,0,0,546,510,Math.PI,.018],
  drive:[o.disk[0],o.disk[1],o.disk[2],218,301,.2,.16],
  fanFix:[...o.fan,198,257,-1.56,.01],
  sataZoom:[L+192,T-172,Z,186,182,.14,.085],
  topRad:[o.radiator[0],o.U,o.radiator[2],220,(o.h?.mm||240)+64,.02,1.49],
  frontRad:[o.R,o.radiator[1],o.radiator[2],(o.h?.mm||240)+70,235,1.54,.02],
  psuFix:o.compact?[...psu,307,267,.04,.034]:[...psu,162,293,-1.49,.025],
  boardFix:[...board,Math.max(o.bh+63,339),322,.035,.049],
  powerZoom:[L+107,T-68,Z,218,295,.035,.06],
  atxZoom:[L+179,T-92,Z,243,239,.02,.04],
  lowerZoom:[L+120,T-o.bh+(o.tiny?53:49),Z,142,279,.04,.035],
  sysZoom:[...o.sysfan,174,227,.068,.05],
  panelZoom:[L+o.bw-93,T-o.bh+(o.tiny?53:48),Z,157,231,.12,.04],
  gpuZoom:o.compact?[o.L+164,-28,-35,275,405,Math.PI,.084]:[L+146,slot-13,Z+60,289,393,.15,.135],
  gpuFix:o.compact?[o.L,48,-45,152,229,-1.53,.02]:[o.L,slot-8,9,138,232,-1.53,.02],
  rear:o.compact?[o.L,-34,0,410,313,-1.5,.024]:[-34,-6,0,539,397,-1.38,.05]
 })[f]||[0,0,0,650,630,.64,.24]
 return {a,t,center:vec(x,y,z),span,width}
}
export function workbench({canvas,cam,ren,scene,project,draw,queue}){
 let layer=new T.Scene();lights(layer)
 const pad=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x101c2b,transparent:true,opacity:.9,depthWrite:false}))
 pad.renderOrder=-10;pad.visible=false;layer.add(pad)
 let state=null,obj,line,paste,staged,driver,bolts=[],input=null,step,anchor,box,aim,holder,guide,eventTag,tag,tip,timer,oldScale=0,radius=1,offset=vec(),homeQ,fitFrame,tooltip
 const marks=document.createElement('div');marks.id='bench'
 canvas.parentNode.append(marks)
 const local=e=>{let r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 const place=(el,x,y)=>el.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)'
 function clean(){
  if(input){input=null}
  clearTimeout(timer)
  if(line){line.geometry.dispose();line.material.dispose();line.removeFromParent();line=null}
  for(let part of [obj,paste,driver,...bolts.map(b=>b.g)])if(part)dispose(part)
  marks.innerHTML='';pad.visible=false;obj=paste=driver=null;bolts=[];state=null
  canvas.classList.remove('working')
 }
 function setup(opt,p,o){
  clean()
  if(!opt)return
  state=opt;step=state.step
  let k=step.part
  for(let [id,detail] of state.finished.entries()){
   if(step.route||detail.kind!=='screw'||(id<state.reinsertAt&&state.onlyCase))continue
   detail.points.forEach(pt=>{
    let g=boltModel(detail.face,detail.part);g.position.set(...pt);scene.add(g);bolts.push({g,final:true})
   })
  }
  if(state.ok)return
  marks.innerHTML='<div class="toolpad" role="img"><div class="picklabel"></div></div><div class="aim"><span></span></div><div class="toolmeter"><span></span><i></i></div><div class="worktag"></div>'
  box=marks.querySelector('.toolpad');tag=marks.querySelector('.picklabel')
  guide=marks.querySelector('.aim');tip=marks.querySelector('.toolmeter');eventTag=marks.querySelector('.worktag')
  tip.hidden=eventTag.hidden=guide.hidden=true
  tag.innerHTML='<svg class="ico" viewBox="0 0 24 24"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/></svg> Перетащи'
  box.setAttribute('aria-label','Перетащи '+state.title)
  if(step.kind==='screw'){
   box.hidden=true;driver=toolModel('driver');layer.add(driver);driver.visible=false
   step.points.forEach((pt,i)=>{
    let g=boltModel(step.face,step.part);scene.add(g)
    let el=document.createElement('div');el.className='bolt';el.dataset.index=i
    el.innerHTML='<span>'+(i+1)+'</span>';marks.append(el)
    bolts.push({g,el,pt,i})
   })
   return
  }
  obj=new T.Group();layer.add(obj)
  if(step.kind==='paste'||step.cable){
   let tool=toolModel(step.tool||k,p,o);obj.add(tool)
   if(step.kind==='paste'){
    offset.set(0,0,0)
    paste=make('paste',null,o);paste.visible=false;scene.add(paste)
   }else{
    tool.rotation.set(-.34,-.36,.09)
    line=new T.Mesh(new T.BufferGeometry(),new T.MeshPhongMaterial({color:0x252e3c,specular:0x485464,shininess:25}))
    line.frustumCulled=false;line.visible=false;layer.add(line)
   }
  }else{
   let model=new T.Group();obj.add(model)
   let origin=vec(...o[k])
   for(let id of step.assembly||[k]){
    let piece=make(id,p[id]||(id.startsWith('ram')?p.ram:null),o,-1,3)
    piece.position.sub(origin);model.add(piece)
   }
   if(k==='gpu'){model.rotation.x=-.94;model.rotation.z=-.12}
   if(k==='psu')model.rotation.set(-.35,.37,0)
   if(k==='cooler')model.rotation.set(.12,p.cooler?.aio?-.23:-.94,0)
   if(k==='radiator')model.rotation.x=-.76
   if(k.startsWith('ram'))model.rotation.set(.08,-1.1,-1.18,'ZYX')
   if(k==='cpu')model.rotation.set(.23,-.25,-.14)
   if(k==='fan')model.rotation.set(.15,-1.11,0)
   if(k==='case')model.rotation.set(.22,-.58,-.05)
   if(k==='board')model.rotation.set(.1,-.19,-.04)
   if(k==='ssd')model.rotation.z=.17
  }
  homeQ=obj.children[0].quaternion.clone()
  let bounds=new T.Box3().setFromObject(obj,true),d=bounds.getSize(vec())
  offset=bounds.getCenter(vec());radius=Math.max(d.x,d.y)
 }
 function screen(x,y,d=940){
  const w=canvas.clientWidth,h=canvas.clientHeight
  return vec(cam.left+(x/w)*(cam.right-cam.left),cam.top-(y/h)*(cam.top-cam.bottom),-d).applyQuaternion(cam.quaternion).add(cam.position)
 }
 function showTool(){
  if(!state||state.ok)return
  let w=canvas.clientWidth,h=canvas.clientHeight,unit=(cam.top-cam.bottom)/h
  let stacking=w/h<.97,small=w<610
  if(step.kind==='screw'){
   let next=step.stagger?state.order.length%2:-1
   for(let b of bolts){
    if(b.final)continue
    let passed=state.order.filter(v=>v===b.i).length
    let active=input&&input.button===b.i
    let rotation=active?input.turn:0
    let done=passed>=(step.stagger?2:1)
    let lift=done?0:(step.stagger&&passed?1.2:2.7)*(1-rotation)
    const axis=['roof','bottom'].includes(step.face)?'y':['front','rear'].includes(step.face)?'x':'z'
    const sign=['rear','bottom','side'].includes(step.face)?-1:1
    b.g.position.set(...b.pt);b.g.position[axis]+=sign*lift
    b.g.rotation[axis]=-sign*rotation*Math.PI*2
    let [x,y]=project(vec(...b.pt))
    const origin=[x,y]
    if(step.part==='radfix'){
     let near=Infinity,nx=0,ny=0
     for(const pt of step.points){
      if(pt===b.pt)continue
      const [u,v]=project(vec(...pt)),d=Math.hypot(u-x,v-y)
      if(d<near){near=d;nx=x-u;ny=y-v}
     }
     const gap=small?38:34
     if(near<gap&&near>1){
      const shift=(gap-near)/2
      x+=nx*shift/near;y+=ny*shift/near
     }
     b.el.classList.toggle('offset',Math.hypot(origin[0]-x,origin[1]-y)>14)
     b.el.style.setProperty('--dx',(origin[0]-x)+'px')
     b.el.style.setProperty('--dy',(origin[1]-y)+'px')
    }
    b.xy=[x,y];place(b.el,x,y)
    b.el.style.setProperty('--turn',(done?360:rotation*360)+'deg')
    b.el.className='bolt'+(step.part==='radfix'?' paired':'')+(done?' tight':'')+(active?' turning':'')+(!state.hideGuide&&(next===b.i||state.hint&&!done&&next<0)?' suggest':'')
    b.el.firstChild.textContent=done?'✓':passed?'½':b.i+1
    b.el.hidden=x<0||x>w||y<0||y>h
    if(active){
     driver.position.copy(screen(...origin));driver.scale.setScalar(1.45*unit)
     driver.rotation.set(.34,.57,-rotation*Math.PI*3,'YXZ')
     driver.visible=true
    }
   }
   if(!input)driver.visible=false
   return
  }
  const k=step.part
  let side=stacking?Math.min(94,h*.275):clamp(Math.min(w*.19,h*.33),83,166)
  anchor=stacking?[w*.23,h-side*.59-8]:[Math.max(side*.71,w*.137),h*.51]
  box.style.width=side+'px';box.style.height=(side+8)+'px'
  pad.visible=!input;pad.position.copy(screen(...anchor,1400));pad.quaternion.copy(cam.quaternion)
  pad.scale.set((side-5)*unit,(side+3)*unit,1)
  place(box,...anchor);box.classList.toggle('held',!!input)
  let press=input?.point
  let guided=step.cable?!state.hideGuide:state.hint
  let pt=press||[anchor[0],anchor[1]-9]
  aim=project(vec(...step.point))
  guide.hidden=!!state.hideGuide||!guided&&!input&&step.part!=='case'
  if(!guide.hidden){
   let near=input?.good;guide.className='aim'+(near?' match':'')+(input&&!near&&!guided?' tracking':'')
   let [x,y]=guided||near||!input?aim:pt
   if(!near&&input&&guided&&distance(pt,aim)>85){x=aim[0];y=aim[1]}
   place(guide,x,y)
   if(guided&&step.cable){
    let caption=guide.firstChild
    caption.textContent=near?'Отпусти':step.to
    caption.className='socketTarget'
    caption.style.top=y<69?'52px':'-38px'
   }
   guide.hidden=x<0||y<0||x>w||y>h
  }
  obj.children[0].quaternion.copy(homeQ)
  let ratio=side*.72/radius
  let shift=offset.clone().multiplyScalar(-1)
  if(input){
   if(!step.cable&&step.kind!=='paste'){
    obj.children[0].quaternion.copy(cam.quaternion).invert()
    shift=vec()
    if(k==='gpu')shift=(step.compact?vec(pLen()/2-90,90,-2):vec(pLen()/2-85.5,-12,62)).applyQuaternion(obj.children[0].quaternion)
    if(k==='ssd')shift=vec(-25,0,0).applyQuaternion(obj.children[0].quaternion)
    ratio=Math.min(1/unit,Math.max(.01,Math.min(w*.57,h*.73)/radius))
    if(k==='cpu')ratio=Math.max(ratio,36/radius)
   }else if(step.kind==='paste'){shift=vec();ratio=107/radius}
   else{
    ratio=(['atx','usb'].includes(k)?89:72)/radius;shift=vec(0,1,0)
    if(k==='atx'||k==='sata'||k==='satapwr'){
     let near=clamp(1-(distance(aim,pt)-25)/135,0,1)
     obj.children[0].quaternion.premultiply(new T.Quaternion().setFromAxisAngle(vec(0,0,1),near*1.48))
    }
   }
  }
  if(input?.turns){
   obj.children[0].quaternion.premultiply(new T.Quaternion().setFromAxisAngle(vec(0,0,1),-input.turns*Math.PI/2))
  }
  obj.quaternion.copy(cam.quaternion)
  obj.position.copy(screen(...pt)).add(shift.multiplyScalar(ratio*unit).applyQuaternion(cam.quaternion))
  obj.scale.setScalar(ratio*unit)
  if(line)line.visible=!!input
  if(line&&input){
   const plug=obj.children[0],start=plug.localToWorld(vec(0,-19,-19))
   const tangent=plug.localToWorld(vec(0,-30,-18)).sub(start).normalize()
   const reach=clamp(h*.2,55,158)*unit
   const startAt=step.route?project(vec(...state.trunk)):(k==='atx'||k==='sata')?[w+25,h*.32]:k==='eps'?[w*.36,-12]:['cpufan','pump'].includes(k)?[w*.53,h+10]:k==='sysfan'?[w*.23,-8]:k.startsWith('gpupwr')?[w*.77,h+12]:['usb','usb2','typec','audio','panel','satapwr'].includes(k)?[w*.66,h+14]:[-20,h*.89]
   const end=screen(...startAt,1060)
   const wirePath=new T.CubicBezierCurve3(start,start.clone().addScaledVector(tangent,reach*.65),
    screen((pt[0]+startAt[0])*.5+8,(pt[1]+startAt[1])*.5+Math.min(h*.19,85),1040),end)
   line.geometry.dispose()
   line.geometry=new T.TubeGeometry(wirePath,34,unit*({atx:7,usb:6,eps:5,gpupwr:6,gpupwr2:6,gpupwr3:6,mains:5,video:4}[k]||3.4),10,false)
  }
  if(paste){
   paste.visible=!!input?.since
   tip.hidden=!paste.visible
   if(paste.visible){
    let n=input.dose||0
    paste.scale.setScalar(.25+n*1.44);place(tip,clamp(aim[0],96,w-99),clamp(aim[1]+66,18,h-21))
    tip.style.setProperty('--dose',Math.min(100,n*100)+'%')
    tip.firstChild.innerText=n<.3?'Мало':n>.82?'Слишком много':'Отпусти кнопку'
   }
  }
  function pLen(){return state.length}
 }
 function render(){
  if(!state||state.ok)return
  ren.autoClear=false;ren.clearDepth();ren.render(layer,cam);ren.autoClear=true
 }
 function assess(pt){
  let [x,y]=pt
  const unit=canvas.clientHeight/(cam.top-cam.bottom)
  const k=step.part,ex=step.goal
  if(input?.turns)return {good:false,why:'Деталь повёрнута на '+input.turns*90+'°. Совмести ключи и метки. Поворачивай колесом во время перетаскивания.'}
  let pool=step.zones.map(zone=>{
   let [u,v]=project(vec(...zone.pos))
   let dx=Math.abs(x-u),dy=Math.abs(y-v)
   if(/^[AB][12]$/.test(zone.id))dy=Math.max(0,dy-56*unit)
   if(zone.id==='pcie'||zone.id==='lower')dx=Math.max(0,dx-48*unit)
   if(zone.id==='ssd')dx=Math.max(0,dx-40*unit)
   if(zone.id==='atx')dy=Math.max(0,dy-21*unit)
   if(zone.id==='video')dx=Math.max(0,dx-42*unit)
   let d=Math.hypot(dx,dy)
   return {...zone,d}
  }).sort((a,b)=>a.d-b.d)
  const best=pool[0]
  let tolerance=Math.max(18,Math.min(53,unit*({cpu:21,cooler:28,board:81,case:136,radiator:44,psu:64,ssd:14,gpu:18,paste:10}[k]||13)))
  if(step.cable)tolerance=step.route?47:clamp(unit*16,29,58)
  if(k==='fan'||k==='disk')tolerance=52
  if(k==='board'||k==='psu')tolerance=Math.max(tolerance,canvas.clientWidth*.069)
  if(k.startsWith('ram'))tolerance=clamp(unit*5.6,7,21)
  if(best.id===ex&&best.d<=tolerance)return {good:true}
  if(step.cable&&distance(aim,pt)<22)return {good:true}
  let why
  if(best.id!==ex&&best.d<=Math.max(30,unit*29)){
   why=best.name+'. '+best.why
   if(k==='ramB'&&best.id==='A2')why='Слот A2 уже занят. Для второй планки нужен B2 через один слот.'
   else if(k.startsWith('ram')&&/^[AB][12]$/.test(best.id))why='Ты выбрал '+best.id+'. По схеме установки этой платы сейчас нужен '+ex+'. Проверь подписи у защёлок.'
  }else if(k==='paste')why='Паста должна попасть на середину металлической крышки, подальше от краёв и контактов.'
  else if(k==='board')why='Плата не совпала со стойками. Смести центр платы к середине монтажной площадки над блоком питания.'
  else if(step.cable)why='Штекер не попал в нужный разъём. Проверь число контактов и маркировку. Не применяй силу.'
  else why='Контакты не совпали с посадочным местом. Совмести центр указателя с местом установки. '+step.hint
  return {good:false,why}
 }
 function start(e,fromCard=false){
  if(!state||state.ok||input||e.button!==0)return false
  let pt=local(e)
  if(step.kind==='screw'){
   const score=v=>distance(pt,v.xy)+(step.part==='radfix'&&state.order.includes(v.i)?14:0)
   let b=bolts.filter(v=>v.xy).sort((a,b)=>score(a)-score(b))[0]
   if(!b||distance(pt,b.xy)>25)return false
   if(state.order.filter(i=>i===b.i).length>=(step.stagger?2:1)){state.fail('Этот винт затянут. Не перетягивай резьбу. Выбери следующий винт.');return true}
   if(step.stagger&&b.i!==state.order.length%2){state.fail('Для равномерного прижима чередуй стороны. Сейчас очередь винта № '+(state.order.length%2+1)+'.');return true}
   input={id:e.pointerId,point:pt,button:b.i,turn:0,start:performance.now(),origin:b.xy,manual:false,angle:null}
  }else{
   if(!fromCard&&(!anchor||distance(pt,anchor)>box.offsetWidth*.78))return false
   input={id:e.pointerId,point:pt,start:performance.now(),good:false,dose:0}
  }
  e.preventDefault();e.stopPropagation()
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  canvas.classList.add('working')
  state.clear()
  if(step.kind==='screw')tick()
  queue()
  return true
 }
 function tick(){
  clearTimeout(timer)
  if(!input)return
  let t=performance.now()
  if(step.kind==='screw'){
   if(!input.manual)input.turn=Math.max(0,(t-input.start-130)/840)
   if(input.turn>=1){let i=input.button;stop();state.success(i);return}
  }else if(input.since){
   input.dose=(t-input.since)/2850
   if(input.dose>1){fail('Пасты слишком много. Удали излишки и попробуй ещё раз. В упражнении поверхность уже очищена.');return}
  }else return
  if(paste&&input.since){
   let n=input.dose||0
   tip.style.setProperty('--dose',Math.min(100,n*100)+'%')
   tip.firstChild.innerText=n<.3?'Мало':n>.82?'Слишком много':'Отпусти кнопку'
  }
  queue();timer=setTimeout(tick,32)
 }
 function stop(){
  if(!input)return
  let id=input.id;input=null;clearTimeout(timer)
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  canvas.classList.remove('working');if(eventTag)eventTag.hidden=true;queue()
 }
 function fail(msg){stop();state.fail(msg)}
 function move(e){
  if(!input||input.id!==e.pointerId){
   if(state&&!state.ok&&!input){
    let pt=local(e),over=step.kind==='screw'?bolts.some(b=>b.xy&&distance(b.xy,pt)<26):anchor&&distance(pt,anchor)<box.offsetWidth*.75
    canvas.style.cursor=over?(step.kind==='screw'?'pointer':'grab'):''
   }
   return false
  }
  let pt=local(e);input.point=pt
  if(step.kind==='screw'){
   let [x,y]=input.origin
   if(distance(input.origin,pt)>9){
    let a=Math.atan2(pt[1]-y,pt[0]-x)
    if(input.angle!=null){
     let da=Math.atan2(Math.sin(a-input.angle),Math.cos(a-input.angle))
     if(Math.abs(da)>.015)input.manual=true
     input.turn+=da/(Math.PI*1.68)
     if(input.turn<-.075){fail('Против часовой стрелки винт выкручивается. Веди мышь по часовой стрелке или удерживай головку винта.');return true}
     if(input.turn>=1){let i=input.button;stop();state.success(i);return true}
    }
    input.angle=a
   }
  }else{
   let a=assess(pt);input.good=a.good
   if(step.kind==='paste'){
    if(a.good&&!input.since){input.since=e.timeStamp||performance.now();tick()}
    if(!a.good&&input.since){input.since=0;input.dose=0}
   }
  }
  queue();return true
 }
 function end(e){
  if(!input||e.pointerId!==input.id)return false
  let xy=local(e)
  if(step.kind==='screw'){
   if(input.turn>=.98){let i=input.button;stop();state.success(i)}
   else fail('Винт пока не затянут. Удерживай кнопку около секунды или сделай круг мышью по часовой стрелке.')
  }else{
   let result=assess(xy)
   if(!result.good)fail(result.why)
   else if(step.kind==='paste'&&(!input.since||(e.timeStamp||performance.now())-input.since<855))fail('Слишком мало пасты. Остановись в центре и удерживай кнопку до зелёной зоны.')
   else if(step.kind==='paste'&&(e.timeStamp||performance.now())-input.since>2337)fail('Пасты вышло слишком много. Поверхность очищена. Отпусти кнопку раньше.')
   else{stop();state.success()}
  }
  return true
 }
 function cancel(e){if(input?.id===e.pointerId)stop()}
 function turn(dir){
  if(!input||step.kind!=='drag')return false
  const now=performance.now()
  if(now-(input.lastTurn||0)<125)return true
  input.lastTurn=now
  input.turns=((input.turns||0)+Math.sign(dir)+4)%4
  input.good=assess(input.point).good
  eventTag.hidden=false;eventTag.innerText=input.turns*90+'°'
  place(eventTag,clamp(input.point[0],40,canvas.clientWidth-40),Math.max(28,input.point[1]-54))
  queue();return true
 }
 return {setup,showTool,render,start,end,move,cancel,turn,busy:()=>!!input}
}
