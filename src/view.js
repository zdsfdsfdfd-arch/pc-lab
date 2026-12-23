import {freeScene} from './free'
import * as T from 'three'
import {inspect as audit} from './inspection'
import {register} from './wiring'
import {runAirflow} from './airflow'
import {caseRack} from './fanRack'
import {fasteners,fanSpec,lightType} from './fanParts'
import {extraCaseFan} from './model'
import {fanEditor} from './fanEditor'
import {roomKit} from './room'

import {caseViewer} from './caseview'
import {boardGuide} from './boardguide'
import {colors3,effects3} from './lancool'
import {onScan,prepare,scanOf} from './scan'
import {workbench,frameFor} from './bench'
import {make,coords,lights,dispose,floor,toolModel} from './model'
import {keys,titles} from './parts'
import {miniature} from './visuals'
const $=s=>document.querySelector(s), V=(...p)=>new T.Vector3(...p), clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const spread={disk:[-155,-225,79],fan:[250,38,114],case:[-349,24,0],board:[8,118,0],cpu:[225,205,35],ram:[407,155,86],gpu:[8,-154,115],psu:[422,-103,45],ssd:[226,82,60],cooler:[278,-97,8]}
const vertical={disk:[-135,-26,29],fan:[180,-50,140],case:[-146,136,0],board:[97,161,0],cpu:[-210,-94,0],ram:[-94,-94,0],gpu:[94,-109,0],psu:[-85,-244,0],ssd:[-204,-209,0],cooler:[121,-250,0]}
const smallScale={disk:.47,fan:.49,case:.55,board:.66,cpu:1.33,ram:.77,gpu:.67,psu:.52,ssd:1,cooler:.58}
const offsets={disk:56,fan:66,case:249,board:165,cpu:69,ram:85,gpu:105,psu:120,ssd:54,cooler:105}
const offsetsSmall={disk:36,fan:46,case:162,board:122,cpu:46,ram:51,gpu:61,psu:78,ssd:44,cooler:75}
const scales={disk:.67,fan:.69,case:.78,board:.91,cpu:2.12,ram:1.14,gpu:.94,psu:.83,ssd:1.64,cooler:.79}
export function scene(pick){
 const node=$('#viewport'),canvas=$('#world'),marks=$('#marks')
 let ren
 try{ren=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){$('#no3d').hidden=false;return fallback(pick)}
 const s=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,7000),ray=new T.Raycaster()
 lights(s)
 const room=roomKit(s,ren)
 let groups={},layout,p,o,home={},angle=.63,tilt=.255,zoom=1,center=V(),mode=0,active,shadow,spreadOn=false,labelOn=false,stage='normal',spots=[],anim=null,labelList=[],selected=null
 let studio=null,spin=null,lastInspect,lastBuild,refreshTimer,revision=0,guide=null,guideFrame=null
 function refreshScans(index){
  if(index&&p)for(const a of Object.values(p))if(a?.id&&index[a.id]?.photo&&a!==index[a.id])a.photo=index[a.id].photo
  if(lastInspect){if(!lastInspect[3])prepare(lastInspect[0]);return}
  if(stage!=='studio'&&p)for(const a of Object.values(p))if(a?.id)prepare(a)
 }
 onScan(a=>{
  if(lastInspect){
   if(lastInspect[3]||a&&lastInspect[0]?.id!==a.id)return
  }else if(!lastBuild||stage==='studio'||a&&!Object.values(p).some(k=>k?.id===a.id))return
  const current=revision
  clearTimeout(refreshTimer)
  function redraw(){
   if(current!==revision||guide||airFrame)return
   if(bench.busy()||anim||pointers.size){refreshTimer=setTimeout(redraw,130);return}
   if(lastInspect){
    const was=spin!==null
    inspect(...lastInspect,true)
    if(was)rotate()
   }else if(lastBuild)build(lastBuild[0],{...lastBuild[1],keep:true,animate:null})
  }
  if(!a)refreshScans()
  refreshTimer=setTimeout(redraw,lastInspect?25:145)
 })
 let keylight=new T.PointLight(0x405dff,24000,355,1.9);keylight.position.set(154,104,2);s.add(keylight)
 let W=0,H=0,sSpan=0,compact=false
 const bench=workbench({canvas,cam,ren,scene:s,project,draw,queue})
 const caseLights=new Map()
 function selectPalette(){
  if(p?.case?.id)caseLights.set(p.case.id,[0,effects3.length-1])
 }
 const ports=caseViewer({canvas,cam,project,frame:()=>({W,H,sSpan:sSpan*zoom,rendered:sSpan}),
  getWorkshopCase:()=>groups.case,
  getCase:()=>stage==='studio'?groups.single?.children[0]:stage==='normal'&&!spreadOn?groups.case:null,
  orient:(a,t,u,pt)=>{angle=a;tilt=t;zoom=u;center=pt;draw()},
  activate:(k,label)=>{
   if(k==='reset'){pick('terminal','Reset перезапускает компьютер. Подключается к контактам RESET SW на передней колодке платы.');return}
   if(k==='led'&&lastInspect&&!lastInspect[3]){
    let [a,all,current]=lastInspect
    if(current<0){pick('terminal','Включите питание корпуса');return}
    inspect(a,all,(current+1)%4,null,true)
    pick('terminal','Режим подсветки изменён')
    return
   }
   if(k==='color'||k==='effect'||k==='led'||k==='ledOff'){
    if((lastInspect?lastInspect[2]:mode)<0){pick('terminal','Сначала включите подсветку корпуса');return}
    const id=p.case.id
    let [tone,effect]=caseLights.get(id)||[0,(lastInspect?lastInspect[2]:mode)>0?7:0]
    if(k==='color'){
     tone=(tone+1)%colors3.length
     if(effect!==1)effect=0
    }else effect=k==='ledOff'?-1:(effect+1)%effects3.length
    caseLights.set(id,[tone,effect])
    if(lastInspect)inspect(...lastInspect,true)
    else if(lastBuild)build(lastBuild[0],{...lastBuild[1],keep:true,animate:null})
    pick('terminal',effect<0?'Подсветка вентиляторов выключена':k==='color'?colors3[tone][1]+' · '+effects3[effect]:(effect+1)+' из '+effects3.length+' · '+effects3[effect])
    return
   }
   if(k==='power'&&lastInspect&&!lastInspect[3]){
    let [a,all,current]=lastInspect
    studioLit=current<0?(studioLit>=0?studioLit:0):current
    const switchTo=current<0?studioLit:-1
    if(switchTo>=0&&caseLights.get(a.id)?.[1]===-1)caseLights.set(a.id,[caseLights.get(a.id)[0],0])
    inspect(a,all,switchTo,null,true)
    if(a.itxOnly)pick('terminal',switchTo>=0?'Индикатор питания включён':'Индикатор питания выключен')
    else pick('powerPreview',switchTo>=0)
    return
   }
   if(k==='power'&&stage==='normal'){pick('power');return}
   pick('terminal',label)
  }
 })
 let studioLit=0
 function endBoardGuide(){
  if(!guide)return
  guide.dispose();guide=null;guideFrame=null
 }
 function inspectBoard(onClose){
  const g=groups.single?.children[0]
  if(!g?.userData.boardPanels)return
  stopSpin();ports.leave()
  const orient=(a,t,pt,w,h)=>{angle=a;tilt=t;zoom=1;center=pt;guideFrame={w,h};draw()}
  guide=boardGuide(g,lastInspect[0].name,node,project,orient,()=>{
   endBoardGuide();reset()
   if(onClose)onClose()
  })
  guide.start()
 }
 function inspectIO(){
  stopSpin();document.querySelector('#spin')?.classList.remove('active')
  if(lastInspect?.[0]?.type==='board'){inspectBoard();return}
  if(!ports.next())reset()
 }
 function arrange(k,g){
   g.position.set(...(compact?vertical:spread)[k]);g.scale.setScalar((compact?smallScale:scales)[k])
   if(k==='fan')g.rotation.set(.24,-1.02,-.13)
   if(k==='case')g.rotation.set(.203,-.626,0,'XYZ')
   if(k==='gpu')g.rotation.set(-.93,.26,-.075)
   if(k==='ram')g.rotation.set(.05,-1.13,-1.17,'ZYX')
   if(k==='psu')g.rotation.set(-.48,.44,0)
   if(k==='cooler')g.rotation.set(.16,-.89,.08)
   if(k==='ssd')g.rotation.set(.25,-.12,.23)
   if(k==='board')g.rotation.set(.09,-.12,0)
   if(k==='cpu')g.rotation.set(.26,.19,-.09)
 }
 function size(){
  W=node.clientWidth||1;H=node.clientHeight||1
  compact=W/H<1.22
  if(spreadOn)Object.entries(groups).forEach(([k,g])=>arrange(k,g))
  ren.setPixelRatio(Math.min(1.65,Math.max(1.32,window.devicePixelRatio*1.08),Math.sqrt(1650000/(W*H))))
  ren.setSize(W,H,false);draw()
 }
 function view(){
  let aspect=W/H,fit=stage==='board'?Math.max(378,330/aspect):stage==='rear'?Math.max(547,454/aspect):stage==='psu'?Math.max(537,517/aspect):stage==='close'?Math.max(539,515/aspect):spreadOn?(compact?Math.max(713,588/aspect):Math.max(611,1130/aspect)):Math.max(650,640/aspect)
  if(labelOn&&stage==='normal'&&!spreadOn&&W>570)fit=Math.max(fit,819/aspect)
  if(W<530&&stage==='normal'&&!spreadOn)fit=Math.max(620,570/aspect)
  if(o?.compact&&stage==='normal'&&!spreadOn)fit=Math.max(432,(labelOn?535:452)/aspect)
  if(stage==='desk'){
   fit=Math.max(1095,1470/aspect)
   if(aspect<.94)fit=Math.max(1030,1410/aspect)
   tilt=clamp(tilt,.27,1.39)
   angle=clamp(angle,-1.24,1.24)
  }
  if(studio)fit=Math.max(studio.span,studio.width/aspect)
  if(guideFrame){
   const pad=W<640||H<415?86:405
   fit=Math.max(guideFrame.h*1.13,guideFrame.w*H/Math.max(W*.38,W-pad))
  }
  if(airFrame)fit=Math.max(o.H+195,(o.W+255)/aspect)
  if(home.span)fit=Math.max(home.span,home.width/aspect*(aspect<.97?1.01:1.45))
  sSpan=fit/zoom
  cam.left=-sSpan*aspect/2;cam.right=-cam.left;cam.top=sSpan/2;cam.bottom=-cam.top
  cam.position.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(2200).add(center)
  cam.lookAt(center)
  if(home.span){
   let x=aspect<.97?0:.085,y=aspect<.97?-.09:0
   if(home.tight)x=0
   cam.left-=sSpan*aspect*x;cam.right-=sSpan*aspect*x
   cam.top-=sSpan*y;cam.bottom-=sSpan*y
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function project(pt){
  let a=pt.clone().project(cam);return [(a.x*.5+.5)*W,(.5-a.y*.5)*H]
 }
 function labelPos(k){
  let g=groups[k],local=V()
  if(stage==='desk'&&g.userData.deskPoint)return V(...g.userData.deskPoint)
  if(spreadOn)return g.position.clone()
  if(k==='case')local.set(o.R-15,o.U*.67,0)
  if(k==='cpu')local.z=5
  if(k==='cooler')local.z=115
  if(k==='gpu')local.z=66
  if(k==='ram')local.z=35
  if(k==='board')local.set(-48,-o.bh*.34,0)
  return g.localToWorld(local)
 }
 function updateMarks(){
  if(!marks.children.length)return
  let arr=labelList.map(({id,el,line},i)=>{
   let spot=spots[i];let [x,y]=project(spot?V(...spot.point):labelPos(id))
   let side=spot?false:['cooler','cpu','board','psu'].includes(id)
   return {id,el,line,x,y,i,side,w:el.offsetWidth,h:el.offsetHeight}
  })
  if(spots.length){
   for(let m of arr){
    let {el,x,y}=m,xx=clamp(x,20,W-21),yy=clamp(y,21,H-20)
    el.style.transform='translate(-50%,-50%) translate('+xx+'px,'+yy+'px)'
    el.hidden=x<0||x>W||y<0||y>H
   }
   return
  }
  if(stage==='desk'){
   const slots=[]
   for(const m of arr.sort((a,b)=>a.y-b.y)){
    const {x,y,el,line,w,h,id}=m
    const px=clamp(x,w/2+8,W-w/2-14),margin=W<540?38:72
    let py=clamp(y+(id==='case'?92:32)*H/sSpan,65,H-margin-20)
    for(let j=0;j<12;j++){
     if(!slots.some(([u,v,l])=>Math.abs(u-px)<(w+l)*.5+4&&Math.abs(v-py)<h+4))break
     py+=h+5
    }
    const show=x>-5&&x<W+5&&y>-5&&y<H&&py<H-margin+2
    el.style.visibility=show?'visible':'hidden'
    el.style.transform='translate(-50%,-50%) translate('+px+'px,'+py+'px)'
    line.style.display='none'
    if(show)slots.push([px,py,w])
   }
   return
  }
  for(let side of [false,true]){
   let half=arr.filter(m=>m.side===side).sort((a,b)=>a.y-b.y),prev=18
   for(let [i,m] of half.entries()){
    let {el,x,y,w,h,line}=m
    let xx=side?Math.min(W*.5-260*H/sSpan-w*.5,x-w*.6-42):Math.max(W*.5+260*H/sSpan+w*.5,x+w*.6+42)
    if(spreadOn){xx=x-(m.id==='cooler'?(compact?45:59):0)*H/sSpan;y+=(compact?offsetsSmall:offsets)[m.id]*H/sSpan}
    xx=clamp(xx,w/2+7,W-w/2-(side||W<620||spreadOn?9:62))
    let yy=clamp(y,prev,H-18-(half.length-i-1)*37)
    if(!spreadOn)prev=yy+37
    else yy=clamp(y,15,H-15)
    el.style.transform='translate(-50%,-50%) translate('+xx+'px,'+yy+'px)'
    line.setAttribute('d','M '+x+' '+m.y+' L '+xx+' '+yy)
    line.style.display=spreadOn?'none':''
   }
  }
 }
 function annotate(){
  marks.innerHTML='';labelList=[]
  if(spots.length){
   spots.forEach((t,i)=>{
    let el=document.createElement('button');el.className='spot'+(t.hint?' hint':'');el.innerText=i+1;el.setAttribute('aria-label','Зона '+(i+1));el.onclick=()=>pick('spot',i)
    marks.append(el);labelList.push({el})
   })
  }else if(labelOn&&(stage==='normal'||stage==='desk')){
   marks.innerHTML='<svg width="100%" height="100%"><defs><marker id="dot" markerWidth="8" markerHeight="8" refX="4" refY="4"><circle cx="4" cy="4" r="2.8" fill="#61f4ee"/></marker></defs></svg>'
   for(let id of keys.filter(k=>groups[k]?.visible&&(stage==='desk'||spreadOn||!(k==='cpu'&&groups.cooler)))){
    let el=document.createElement('button'),line=document.createElementNS('http://www.w3.org/2000/svg','path')
    el.className='tag';el.textContent=({ram:'Память',gpu:'Видеокарта',ssd:'SSD',board:'Мат. плата',cooler:'Кулер'}[id]||titles[id])
    el.onclick=()=>pick('part',id)
    marks.firstChild.append(line);marks.append(el);labelList.push({id,el,line})
   }
  }
  updateMarks()
 }
 let ledFrame
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
 function draw(){
  if(!W||!H)return
  view();bench.showTool();ren.render(s,cam);bench.render();updateMarks()
  editor?.position()
  if(guide)guide.draw()
  else if(stage!=='studio'||groups.single)ports.annotate()
  clearTimeout(ledFrame)
  const chassis=groups.single?.children[0]||groups.case
  if(!reduceMotion.matches&&!spin&&chassis?.children.some(m=>m.material?.userData.moving))ledFrame=setTimeout(queue,47)
 }
 function reset(skip=false){
  if(guide){guide.reset();return}
  ports.leave()
  angle=home.a??.64;tilt=home.t??.24;center=home.center?.clone()||V(0,-9,0);zoom=1;if(!skip)draw()
 }
 // The assembly always uses the mesh built from the mounting points.
 // Standalone GLBs are inspected separately and lack calibrated connectors.
 function stopSpin(){
  if(spin!==null){cancelAnimationFrame(spin);queue()}
  spin=null
 }
 function rotate(){
  if(spin!==null){stopSpin();return false}
  let before=performance.now()
  const frame=t=>{angle+=Math.min(65,t-before)*.00068;before=t;draw();spin=requestAnimationFrame(frame)}
  spin=requestAnimationFrame(frame);return true
 }
 let free=null,stopFlow=null,airFrame=false,rack=null,editor=null
 function stopAir(){if(stopFlow){stopFlow();stopFlow=null}}
 function airflow(el,{partial,editFans,save,offer,total,resume,changeHeaders}){
  stopAir();stopSpin()
  ports.leave()
  const old={angle,tilt,center,zoom,home}
  home={a:o.compact?.56:.63,t:.24,center:V(0,5,0)}
  airFrame=true;reset(true)
  let full=null
  let visibility
  function focusCard(on){
   if(on&&!full){
    editor?.close()
    visibility=new Map([...Object.values(groups),shadow].filter(Boolean).map(obj=>[obj,obj.visible]))
    full={angle,tilt,center,zoom,home}
    for(const obj of visibility.keys())obj.visible=obj===(on===2?groups.psu:groups.gpu)
    const [x,y,z]=o.gpu,offset=16-o.gDepth/2
    home={a:o.compact?Math.PI-.26:.20,t:o.compact?.33:-.94,
     center:o.compact?V(x,y+22,z+offset):V(x,y+offset,z),tight:true,span:o.gHeight+(o.compact?204:155),width:o.len+94}
    if(on===2)home={a:o.compact?.37:-.78,t:o.compact?-.47:-.66,center:V(...o.psu),span:o.compact?302:324,width:299,tight:true}
    reset(true)
   }else if(!on&&full){
    for(const [obj,visible] of visibility)obj.visible=visible
    ;({angle,tilt,center,zoom,home}=full)
    full=null
   }
  }
  function faceSlice(axis){
   if(axis===5){
    const [z,y]=o.rear.bracket
    home={a:-1.24,t:.1,center:V(o.L-16,y,z),span:222,width:249,tight:true}
    reset();return
   }
   const a=axis===4?Math.PI-.49:axis===3?.63:axis===0?Math.PI/2:0
   const t=axis>=3?.24:axis===1?Math.PI/2-.001:0
   home={a,t,center:V(0,0,0)}
   reset()
  }
  const simulation=partial?null:runAirflow(s,groups,o,p,draw,el,reduceMotion.matches,focusCard,rack,canvas,cam,faceSlice)
  let mounted
  function stopMount(){
   if(!mounted)return
   bench.setup(null,p,o)
   for(const [child,on] of mounted.shell||[])child.visible=on
   for(const [g,on] of mounted.vis)g.visible=on
   ;({angle,tilt,center,zoom,home}=mounted)
   mounted=null
   simulation?.work(false)
   draw()
  }
  function mountFan(slot,onSuccess,onError){
   const bolt=!slot.target
   if(!mounted){
    const vis=new Map([...Object.values(groups),shadow].filter(Boolean).map(g=>[g,g.visible]))
    mounted={angle,tilt,center,zoom,home,vis}
   }
   simulation?.work(true)
   const target=slot.target
   const fix=bolt&&fasteners(slot,o)
   const order=bolt?[0,1,2,3].filter(i=>slot.bolts&(1<<i)):[]
   const step=bolt?{part:'fanfix',kind:'screw',points:fix.points,face:fix.face}:
    {part:target.kind==='sata'?'satapwr':'sysfan',kind:'drag',goal:'fanPort',cable:true,to:target.name,point:target.point,
     hint:'Совмести направляющую разъёма с ключом на штекере.',
     zones:[{id:'fanPort',name:target.name,pos:target.point},
      ...o.headers.list.filter(t=>t!==target&&!slot.hub).map(t=>({id:t.name,pos:t.point,name:t.name,why:t.kind!==target.kind?'Другой тип разъёма. Нужен '+target.name+'.':'Выбран '+target.name+'. Смени разъём в списке, если хочешь подключить к другому.'}))]}
   for(const [g,on] of mounted.vis)g.visible=bolt?on:slot.hub?g===groups.case:[groups.case,groups.board].includes(g)
   if(!bolt&&!mounted.shell){
    mounted.shell=new Map(groups.case.children.filter(g=>!g.userData.fanWires).map(g=>[g,g.visible]))
    groups.case.traverse(g=>{if(g.userData.fanScrews)mounted.shell.set(g,g.visible)})
    for(const child of mounted.shell.keys())child.visible=false
   }
   home=bolt?{a:fix.a,t:fix.t,center:V(...fix.center),span:slot.size+105,width:slot.size+74,tight:true}:
    {a:.08,t:.15,center:V(...target.point),span:157,width:211,tight:true}
   const phase=target?.name||step.kind
   if(mounted.phase!==phase){reset(true);mounted.phase=phase}
   bench.setup({step,order,finished:[],hint:true,ok:false,title:bolt?'Винт':slot.title,
    fail:onError,success:i=>onSuccess(bolt?{bolts:slot.bolts|(1<<i)}:{}),clear:()=>onError('')},p,{...o,fanPins:slot.pin,fanLight:target?.kind})
   draw()
  }
  editor=fanEditor(el.querySelector('#fanControls'),rack,pt=>project(V(...pt)),{
   open:editFans,partial,draw,offer,total,resume,board:p.board,changeHeaders,mountFan,stopMount,onOpen(){if(full)el.querySelector('.gpuSummary button[aria-pressed=true]').click()},
   onEdit(slots,continuous,hardware){
    save(slots,continuous)
    if(hardware)return
    if(simulation)simulation.adjust(continuous)
    else draw()
   }
  })
  draw()
  stopFlow=()=>{
   stopMount();editor.dispose();editor=null
   focusCard(false)
   airFrame=false
   ;({angle,tilt,center,zoom,home}=old)
   simulation?.dispose()
   draw()
  }
 }
 function inspect(a,all,mode,custom,keep=false){
  stopAir()
  if(!keep)studioLit=mode
  build(all,{stage:'studio',visible:[],keep:true,preservePanel:keep})
  lastInspect=[a,all,mode,custom];if(!custom)prepare(a)
  const k=a.type
  let g=custom||(k==='paste'?toolModel(k,all,o):make(k,a,o,mode,k==='case'?5:a.aio?4:false,'studio'))
  let obj=new T.Group()
  g.position.set(0,0,0);obj.add(g)
  const box=new T.Box3().setFromObject(obj,true)
  let ctr=box.getCenter(V()),dim=box.getSize(V()),wide=Math.max(dim.x,dim.y,dim.z)
  g.position.sub(ctr)
  let [a0,t,z]=custom?({gpu:[-.24,.91,-.12],storage:[-.14,.32,.1],ram:[.3,.22,-1.41],motherboard:[.32,.11],cpu:[-.49,.55]}[custom.userData.source]||[.47,.27]):({disk:[.38,.29,-.14],fan:[.44,.26,-.05],case:o.compact?[.76,.36]:o.plan?.style.xr?[.86,.262]:[.68,.24],board:[.31,.16,-.08],cpu:[-.4,.53,-.24],gpu:[-.32,-1.05,-.045],ram:[1.2,.14],ssd:[-.26,.32,.23],cooler:a.aio?[.4,-.66,-.06]:[.98,.35],psu:[-.69,-.64,.04],paste:[.03,.08,-.37]})[k]
  if(k==='ram'&&!custom){a0=.3;t=.21;obj.rotation.set(.04,0,.08)}
  if(z)obj.rotation.z=z
  let u=wide>0?300/wide:1;obj.scale.setScalar(u)
  let elongated=['gpu','ssd','ram'].includes(k)&&(!custom||!!custom.userData.source)
  studio={span:elongated?300:o.compact&&k==='case'?388:455,width:elongated?436:o.compact&&k==='case'?425:465}
  s.add(obj);groups={single:obj}
  home={a:a0,t,center:V()};if(keep)draw();else reset()
 }
 function build(newP,opt={}){
  endBoardGuide()
  stopAir()
  if(!opt.preservePanel&&!(ports.active()&&stage==='normal'&&opt.keep&&!opt.spread&&newP.case?.id===p.case?.id&&!opt.stage))ports.leave()
  free=null;canvas.classList.remove('working')
  revision++;lastInspect=null;lastBuild=[newP,opt]
  stopSpin();studio=null
  p=newP;o=coords(p.case,p.board,p.gpu,p.cooler,p.disk,p.fan,opt.work?.step.layout,p)
  o.lighting3=caseLights.get(p.case?.id)
  stage=opt.stage||'normal';mode=opt.mode??0;spreadOn=stage==='normal'&&!!opt.spread
  $('#workshopBoard').hidden=!(p.board&&['desk','normal'].includes(stage)&&!opt.selected)
  $('#stage').classList.toggle('exploded',spreadOn);labelOn=!!opt.labels;spots=opt.spots||[];selected=opt.selected
  refreshScans()
  let visible=opt.visible||keys
  home=stage==='board'?{a:.11,t:.13,center:V(...o.board).add(V(0,0,25))}:stage==='rear'?{a:-1.30,t:.07,center:V(-30,-5,0)}:stage==='psu'?{a:.05,t:.14,center:V(0,-20,0)}:stage==='close'?{a:.11,t:.08,center:V(-10,-7,0)}:spreadOn?{a:0,t:0,center:V(0,0,0)}:{}
  if(stage==='normal'&&!spreadOn&&o.compact)home={a:.76,t:.36,center:V(0,-4,0)}
  if(stage==='desk')home={a:.08,t:.81,center:V(-3,73,36)}
  o.serviceMount=!!opt.service||opt.work?.step.part==='coolfix'
  if(opt.service)home={a:.27,t:.22,center:V(...o.cooler),span:208,width:173,tight:true}
  if(opt.customView)home=opt.customView
  if(opt.work){home=frameFor(opt.work.step.focus,o);home.tight=opt.work.step.kind==='screw'}
  if(anim){cancelAnimationFrame(anim);anim=null}
  let old=groups;groups={}
  if(shadow){dispose(shadow);shadow=null}
  // A cable that is reused from the mesh cache must still occupy its route.
  // Keep the order identical in practice and preview, regardless of insertion order.
  const rank=k=>['hoses','pump','cpufan','atx','eps','sata','satapwr','panel','audio','usb','usb2','typec','sysfan',...o.ports.map(t=>t.id)].indexOf(k)
  const items=visible.filter(k=>(k!=='pump'||o.headers.pump)&&(!!p[k]||!keys.includes(k))).sort((a,b)=>rank(a)-rank(b))
  const routing=items.filter(k=>rank(k)>=0).join('/')
  const desk=stage==='desk'
  o.installed=!desk&&!spreadOn&&items.includes('case')
  o.hasGPU=o.installed&&items.includes('gpu')
  o.hasBoard=o.installed&&items.includes('board')
  o.hasPSU=o.installed&&items.includes('psu')
  room.switchTo(desk,items)
  for(let k of items){
   let lit=stage==='normal'||opt.on,level=lit?mode:-1
   if(stage==='normal'&&!spreadOn){
    const source=k==='case'?'case':['cooler','radiator'].includes(k)?'cooler':null
    if(source&&lightType(p[source])&&!opt.fanLayout?.slots?.['$'+source]?.led)level=-1
   }
   let skin=scanOf(k.startsWith('ram')?p.ram:k==='radiator'?p.cooler:p[k])
   let hash=[p.board?.pinout&&JSON.stringify(p.board.pinout),rank(k)>=0&&routing,desk,o.serviceMount,o.installed,o.hasBoard,o.hasGPU,o.hasPSU,o.W,o.H,o.D,skin?.stamp,k==='case'&&o.lighting3,k==='case'&&!!opt.openPanel,!!opt.work,k,k.startsWith('ram')?p.ram?.id:p[k]?.id,p.case?.id,p.board?.id,p.gpu?.id,p.cooler?.id,p.cooler?.front,p.fan?.id,p.disk?.id,p.psu?.id,p.ssd?.id,p.ram?.id,level,stage==='normal',stage==='free',spreadOn].join(':')
   let g=old[k]
   o.traces=[]
   if(g?.userData.key===hash){
    for(const trace of g.userData.leads||[])register(o,trace)
   }else{g=k.startsWith('extra_')?extraCaseFan(fanSpec(p[k]).size,p[k].white,p[k]):desk&&k==='paste'?toolModel('paste',p,o):make(k,k.startsWith('ram')?p.ram:p[k],o,level,(desk||spreadOn)&&k==='cooler'&&p.cooler?.aio?4:desk&&k==='case'?5:opt.work?3:stage!=='normal'||(k==='case'&&!!opt.openPanel),desk?'desk':'mounted');g.userData.key=hash;g.userData.leads=o.traces;s.add(g)}
   if(k==='case')o.strips=g.userData.strips
   // Let the metal panel occlude the interior. I/O plates must still be visible from behind.
   groups[k]=g;g.visible=true;g.rotation.set(0,0,0);g.scale.setScalar(1);g.position.set(...(o[k]&&(k==='radiator'||keys.includes(k)||k.startsWith('ram')||k==='paste')?o[k]:[0,0,0]))
   if(k.startsWith('extra_'))g.position.set(...o.fan)
   if(desk)room.place(g,k,p[k],o)
   if(spreadOn){arrange(k,g);if(k==='cooler'&&p.cooler?.aio){g.rotation.set(.08,-.18,0);g.scale.multiplyScalar(.61);g.position.y-=26}}
  }
  Object.entries(old).forEach(([k,g])=>{if(groups[k]!==g)dispose(g)})
  rack=o.installed&&(stage==='normal'||(stage==='manual'&&opt.fanLayout))?caseRack(groups,o,p,opt.fanLayout?.slots):null
  if(rack&&opt.fanLayout&&stage==='normal')opt.onRack?.(rack.settings())
  let glow=mode>=0&&(!o.plan||o.plan.lit||o.plan.build.side==='glass')&&(stage==='normal'||opt.on)
  keylight.intensity=glow&&!spreadOn?14700:0;keylight.color.set([0x506aff,0x11eacc,0xf94b32,0xa6c9ff][mode]||0xffffff)
  if(groups.case&&!spreadOn&&!desk){shadow=floor(o,glow?mode:-1);s.add(shadow)}
  if(o.installed||opt.work&&groups.board){
   o.faults=audit(o,p,groups)
   o.bundleCount=new Set(items.flatMap(k=>(groups[k].userData.leads||[]).map(t=>t.id))).size
   opt.onAudit?.(o)
  }
  if(opt.free)free=freeScene({groups,canvas,cam,queue,...opt.free})
  bench.setup(opt.work,p,o)
  if(!opt.keep)reset(true)
  annotate()
  let movement=opt.animate&&groups[opt.animate]?[groups[opt.animate]]:[],end=movement.map(g=>g.position.clone())
  if(!desk&&opt.animate==='board')for(let k of ['cpu','cooler','ram','ramA','ramB','ssd','cpufan'])if(groups[k]){movement.push(groups[k]);end.push(groups[k].position.clone())}
  if(movement.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   let t0=performance.now()
   function fly(t){
    let f=Math.max(0,1-(t-t0)/(opt.work?260:660))**3*(opt.work?.19:1)
    movement.forEach((g,i)=>g.position.copy(end[i]).add(V((desk?0:12)*f,(desk?96:65)*f,(desk?0:179)*f)))
    draw();if(f)anim=requestAnimationFrame(fly);else anim=null
   }fly(t0)
  }else draw()
 }
 let pointers=new Map(),start,drag=false,frame=null
 function queue(){if(frame===null)frame=requestAnimationFrame(()=>{frame=null;draw()})}
 function pan(x,y){
  let unit=sSpan/H
  center.addScaledVector(V(1,0,0).applyQuaternion(cam.quaternion),-x*unit).addScaledVector(V(0,1,0).applyQuaternion(cam.quaternion),y*unit)
  center.clampLength(0,740)
 }
 function magnify(r){zoom=clamp(zoom*r,stage==='desk'?.88:.52,ports.active()?10:3.8);queue()}
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{if(free?.start(e)||bench.start(e)||bench.busy())return;stopSpin();document.querySelector('#spin')?.classList.remove('active');canvas.setPointerCapture(e.pointerId);if(!pointers.size){start=[e.clientX,e.clientY];drag=false;ports.press(e)}pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.classList.add('moving')}
 canvas.onpointermove=e=>{
  if(free?.move(e)||bench.move(e))return
  if(!pointers.has(e.pointerId)){if(!pointers.size)ports.hover(e);return}
  let [x,y]=pointers.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y
  if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>4||pointers.size>1){drag=true;ports.cancelPress()}
  if(pointers.size===2){let [ox,oy]=[...pointers].find(([i])=>i!==e.pointerId)[1];magnify(Math.hypot(e.clientX-ox,e.clientY-oy)/Math.max(2,Math.hypot(x-ox,y-oy)))}
  else if(e.shiftKey||e.buttons===2)pan(dx,dy)
  else{angle-=dx*.009;tilt=clamp(tilt+dy*.009,-1.48,1.48)}
  pointers.set(e.pointerId,[e.clientX,e.clientY]);queue()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{free?.end(e);ports.cancelPress();bench.cancel(e);pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('moving')}
 canvas.onpointerup=e=>{
  if(free?.end(e)||bench.end(e))return
  pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('moving')
  if(ports.release()||drag||e.button||airFrame)return
  if(guide){guide.hit(e);return}
  if(ports.hit(e)||ports.active()||stage!=='normal'&&stage!=='desk')return
  let rect=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/W*2-1,1-(e.clientY-rect.top)/H*2),cam)
  let hits=ray.intersectObjects(Object.values(groups),true).filter(hit=>hit.object.visible&&!hit.object.material?.transparent)
  for(let hit of hits){
   let obj=hit.object
   while(obj?.parent&&obj.parent!==s)obj=obj.parent
   if(!obj?.visible)continue
   let id=Object.keys(groups).find(k=>groups[k]===obj)
   if(keys.includes(id)){pick('part',id);return}
   if(id==='radiator'||id==='hoses'){pick('part','cooler');return}
  }
 }
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(free?.wheel(e)||bench.turn(e.deltaY))return;magnify(Math.exp(-clamp(e.deltaY,-150,150)*.0017))},{passive:false})
 canvas.onkeydown=e=>{let k=e.key;if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','+','-','Home'].includes(k))return;e.preventDefault()
  if(k==='Home')reset();else if(k==='+'||k==='-')magnify(k==='+'?1.22:.82);else{angle+=k==='ArrowLeft'?-.19:k==='ArrowRight'?.19:0;tilt=clamp(tilt+(k==='ArrowUp'?.14:k==='ArrowDown'?-.14:0),-1.48,1.48);draw()}}
 new ResizeObserver(size).observe(node);size()
 return {build,free:()=>free,reset,airflow,stopAir,selectPalette,magnify,inspect,rotate,inspectIO,inspectBoard,portLabels:ports.toggleLabels,refreshScans,refreshFans:()=>editor?.prices(),coords:()=>o,grab:e=>bench.start(e,true),webgl:true}
}
function fallback(pick){
 return {inspect(){},rotate(){},build(p,opt){$('#no3d .flat').innerHTML=keys.map(k=>p[k]&&(!opt.visible||opt.visible.includes(k))?miniature(p[k],true):'').join('')
 let m=$('#marks');m.innerHTML='';(opt.spots||[]).forEach((spot,i)=>{let b=document.createElement('button');b.className='tag';b.style.cssText='top:auto;bottom:4%;left:'+(5+i*31)+'%';b.textContent=spot.label;b.onclick=()=>pick('spot',i);m.append(b)})},reset(){},magnify(){}}
}
