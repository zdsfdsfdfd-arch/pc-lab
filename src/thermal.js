import {graphics,gpuFanLayout,gpuGrille,supply} from './hardware'

// Nominal board power, NOT the PSU recommendation stored in part.power.
// https://www.nvidia.com/en-us/geforce/graphics-cards/compare/
const watts={
 2060:160,'2060SUPER':175,2070:185,'2070SUPER':215,2080:215,'2080SUPER':250,'2080TI':260,
 3050:130,3060:170,'3060TI':200,3070:220,'3070TI':290,3080:320,'3080TI':350,3090:350,'3090TI':450,
 4060:115,'4060TI':160,4070:200,'4070SUPER':220,'4070TI':285,'4070TISUPER':285,4080:320,'4080SUPER':320,4090:450,
 5050:130,5060:145,'5060TI':180,5070:250,'5070TI':300,5080:360,5090:575
}
function boardPower(a,card){
 if(!a)return 0
 if(a.tgp>0)return +a.tgp
 const name=(a.rtx||a.name||'').toUpperCase().replace(/\s+/g,'')
 const series=name.match(/(?:RTX|^)([2-5]0[5-9]0(?:TI)?(?:SUPER)?)/)?.[1]
 if(watts[series])return series==='3050'&&/6\s*(GB|ГБ)/i.test(a.spec)?70:watts[series]
 // Coarse tiers for products without known board power.
 if(/L40S|SERVEREDITION/.test(name))return 330
 if(/GT(710|730|1030)|GEFORCE210/.test(name))return 30
 if(/7900|9070XT|XTX/.test(name))return 310
 if(/9070|7800|7700|A770|A750/.test(name))return 235
 return card.low?60:card.fans===1?105:card.fans>=3?205:165
}
export const gpuLoadFor=(load,enabled=true)=>(!enabled||load<=.12) ? .06 : load===1 ? 1 : .90
// Teaching threshold shared with the chart. Limit work as the chip heats up.
const throttle=temp=>Math.exp(-Math.max(0,temp-90)*.20)

// A lumped teaching model with a single air volume and two heat sources.
// Constants are illustrative, not manufacturer benchmarks or sensor data.
export function thermalProfile(p,o){
 const {plan,compact}=o,water=!!p.cooler?.aio,front=water&&!!p.cooler.front
 const count=Math.max(0,plan?.style?.fans||0)
 const exhaust=!!(p.fan||plan?.rear)
 const sections=water?(p.cooler.mm||240)/(p.cooler.fanSize||120):0
 const intake=front?sections:compact?0:Math.min(3,Math.max(0,count-Number(!!plan?.rear)))
 const out=Number(exhaust)+(water&&!front?sections:0)
 const cpu=p.cpu?.tdp||(/i9-|9950|7950/.test(p.cpu?.name)?160:/i7-|7900|7700x|5800x/i.test(p.cpu?.name)?108:65)
 const card=graphics(p.gpu),gpu=boardPower(p.gpu,card)
 const gpuFans=gpuFanLayout(card)
 const unit=supply(p.psu)
 const grade=(p.psu?.cert||p.psu?.spec||'').toLowerCase()
 const efficiency=/titanium/.test(grade)?.94:/platinum/.test(grade)?.92:/gold/.test(grade)?.90:/bronze/.test(grade)?.85:.82
 const psu=p.psu?{...unit,efficiency,rated:+p.psu.watt||0,aux:24+(p.disk?6:0)+(water?5:0)}:null
 return {cpu,gpu,gpuFans,psu,grille:gpuGrille(card),split:card.split,blower:card.blower,alternate:card.flowThrough,intake,out,compact,exhaust,front,water,sections,
  sink:water ? .17+.27/sections:(p.cooler?.height||140)<90 ? .64:.44,
  restriction:['solid','plain'].includes(plan?.face)&&!compact ? .77:1}
}
// Normalize fan area and speed to a 120 mm unit at 1100 rpm. Intake and
// exhaust form a series path, with a smaller contribution from case leakage.
export function withFans(base,sites,o){
 const vents=sites.filter(s=>s.installed&&s.powered!==false).map(({pos,face,size,axis,side,exhaust,rpm,radiator})=>({
  pos,face,axis,side,exhaust,rpm,radiator,r:size*.46,drive:rpm/1100,
  flow:(size/120)**2*rpm/1100*(radiator?.79:1)
 }))
 let intake=0,out=0,cpuFeed=0,gpuFeed=0,radFlow=0,radOut=0
 for(const f of vents){
  const amount=f.flow
  if(f.exhaust)out+=amount
  else intake+=amount
  if(f.radiator){radFlow+=amount;if(f.exhaust)radOut+=amount}
  const front=f.face==='front'||f.face==='side'
  const low=front&&f.pos[1]<o.gpu[1]+20
  if(low||f.face==='bottom')gpuFeed+=amount*(f.exhaust?-.55:1)
  if(f.face==='rear'||f.face==='top')cpuFeed+=amount*(f.exhaust?1:-.56)
  else if(front&&!low)cpuFeed+=amount*(f.exhaust?-.46:.66)
 }
 const balance=Math.min(intake,out)
 const exchange=.14+.105*(intake+out)+.23*balance
 const cooling=base.water?radFlow/Math.max(1,base.sections):0
 const cpuFactor=base.water?1/(.34+.66*Math.sqrt(cooling)):
  1+.26/(.65+Math.max(0,cpuFeed))-.12+.06*Math.max(0,-cpuFeed)
 const apertures=sites.map(s=>({pos:s.pos,axis:s.axis,side:s.side,r:s.size*.46,radiator:s.radiator,
  exhaust:s.exhaust,spin:s.spin,drive:s.installed&&s.powered!==false?s.rpm/1100:0}))
 return {...base,vents,apertures,intake,out,exchange,radFraction:radFlow?radOut/radFlow:.5,
  exhaust:vents.some(f=>f.face==='rear'&&f.exhaust&&f.rpm),
  cpuFactor:Math.max(.72,cpuFactor),
  gpuFactor:Math.max(.83,1.13-.28*Math.tanh(gpuFeed*.55))}
}
export function heatStep(state,m,dt,load,blocked,gpuLoad=gpuLoadFor(load),psuBlocked=false){
 // Keep the thermal controller stable on slow frames at 6x time.
 if(dt>.25){
  const n=Math.ceil(dt/.25)
  for(let i=0;i<n;i++)state=heatStep(state,m,dt/n,load,blocked,gpuLoad,psuBlocked)
  return state
 }
 const air=blocked ? .13:1
 const q=(m.exchange??(.28+Math.max(m.intake,m.out)*.15+Math.min(m.intake,m.out)*.12))*m.restriction*air
 const cpuLimit=throttle(state.cpu),gpuLimit=throttle(state.gpu)
 const packageW=m.cpu*load*cpuLimit,cardW=m.gpu*gpuLoad*gpuLimit
 const radOut=m.radFraction??(m.front?0:1)
 const dumped=cardW*(1-.82*(m.grille?.rearShare??Number(!!m.blower)))+packageW*(m.water?1-.72*radOut:1)
 const approach=(t,goal,seconds)=>t+(goal-t)*(1-Math.exp(-dt/seconds))
 // Only conversion losses are generated in the PSU. CPU/GPU draw is
 // already dissipated by their own coolers. Most PSU heat exits directly.
 const u=m.psu
 const watts=u?packageW+cardW+u.aux+load*13+(m.vents||[]).reduce((v,f)=>v+1.4*f.drive**2,0):0
 const ratio=watts/(u?.rated||600)
 const loss=u?watts*(1/(u.efficiency-.08*(Math.min(1.3,ratio)-.55)**2)-1):0
 const psuFan=u?approach(state.psuFan||0,Math.min(1,.17+.58*ratio+.013*Math.max(0,(state.psu||25)-38)),3):0
 const leak=(m.compact?.27:.06)+(psuBlocked?.25:0)
 // Sensible heat removal in W/K from the solved exchange with the room.
 // Retain the lumped fallback for offline catalog comparisons without geometry.
 const conductance=m.airStats?1.19*1006*m.airStats.intake/3600:q*23
 const warm=23+(dumped+loss*leak)/(6+conductance)
 const ambient=approach(state.ambient,warm,21)
 const flow=psuFan*(u?.fan||120)/120*(psuBlocked?.13:1)
 const psu=approach(state.psu??25,23+(ambient-23)*leak+loss/(.74+flow*4.2),18)
 const coolant=ambient-(m.water?.65*(1-radOut)*(ambient-23):0)
 const cpu=approach(state.cpu,coolant+6+packageW*m.sink*(m.cpuFactor??1)*(blocked&&!m.airStats?1.62:1),12)
 const {count,diameter}=m.gpuFans
 const quiet=m.alternate&&gpuLoad<=.06&&state.gpu<48
 const demand=quiet?0:Math.min(1,.17+.35*gpuLoad+.011*Math.max(0,state.gpu-39))
 const fan=count?approach(state.fan||0,demand,2.5):0
 const area=count*(diameter/100)**2
 const sink=count?(.072+11/(m.gpu+55))*Math.max(.84,1.22-.105*area)/(.49+.68*fan):.95
 const gpu=approach(state.gpu,ambient+5+cardW*sink*(m.gpuFactor??1)*(blocked&&!m.airStats?1.66:1),16)
 return {ambient,cpu,gpu,fan,cpuLimit,gpuLimit,psu,psuFan,watts,loss}
}
export const heatStatus=({cpu,gpu})=>Math.round(Math.max(cpu,gpu))>=90?'hot':Math.round(Math.max(cpu,gpu))>=80?'warm':'normal'
export const glyph=name=>'<svg class="airGlyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(globalThis.window?.ICONS?.[name]||'')+'</svg>'
export function thermalPanel(){
 return `<section id="thermal">
  <div class="airClock"><span id="airTime">Старт</span><button id="pauseAir" aria-label="Пауза" title="Пауза">${glyph('Pause')}${glyph('Play')}</button><button id="resetAir" aria-label="Заново" title="Заново">${glyph('RotateCcw')}</button></div>
  <div class="loadMode powerMode" role="group" aria-label="Режим нагрузки"><button data-load="0.12">${glyph('Moon')}Простой</button><button data-load="0.73" aria-pressed="true">${glyph('Gamepad2')}Игра</button><button data-load="1">${glyph('Gauge')}Пик</button></div>
  <div class="readouts">${[['cpu','Процессор','Cpu'],['gpu','Видеокарта','Gpu'],['ambient','В корпусе','Wind']].map(([id,name,icon])=>'<div class="gauge '+id+'"><span>'+glyph(icon)+name+'</span><b data-temp="'+id+'">23 °C</b><svg class="trend" viewBox="0 0 112 24" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="wash-'+id+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".3"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs><path fill="url(#wash-'+id+')"/><polyline fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg></div>').join('')}</div>
  <details id="gameBench" class="gameBench"></details>
  <div class="flowControls">
   <div class="airSectionTitle">${glyph("Wind")}Потоки воздуха</div>
   <div class="loadMode" role="group" aria-label="Визуализация потока">
    <button data-flow="4" aria-pressed="true">${glyph('Box')}3D</button><button data-flow="3" aria-pressed="false">Векторы</button><button data-flow="0" aria-pressed="false">Линии</button><button data-flow="1" aria-pressed="false">Частицы</button><button data-flow="2" aria-pressed="false">Нагрев</button>
   </div>
   <div class="volume">
    <div class="sourceChoice" role="group" aria-label="Источник воздуха или тепла">
     <button data-trace="0" aria-pressed="true">Вместе</button>
     <button data-trace="1" aria-pressed="false">Струи</button>
     <button data-trace="2" aria-pressed="false">CPU</button>
     <button data-trace="3" aria-pressed="false">GPU</button>
    </div>
    <div id="jetPicker" hidden></div>
    <label id="mixToggle" hidden><input type="checkbox" id="mixing" checked> Зоны смешения</label>
    <div class="traceRoute"><span id="routeTitle"></span><div id="routeBars"></div><div id="routeOut"></div></div>
    <div class="swirlTools"><label><input id="swirlArrows" type="checkbox" checked> Вращение потока</label><button type="button" id="jetView">Спереди</button></div>
   </div>
   <div class="planeChoice" hidden role="group" aria-label="Направление среза">
    <button data-slice="2" aria-pressed="true">Сбоку</button><button data-slice="0" aria-pressed="false">Спереди</button><button data-slice="1" aria-pressed="false">Сверху</button>
   </div>
   <div class="depthControl" hidden><label for="sliceDepth">Глубина среза <output id="depthValue" for="sliceDepth"></output></label><input id="sliceDepth" type="range" min="0" max="100" value="63"><div><span>У платы</span><span>У боковины</span></div></div>
   <details class="flowData">
    <summary>${glyph('Waves')}Воздухообмен <b id="flowRate"></b>${glyph('ChevronDown')}</summary>
    <div><span>Приток</span><b id="flowIn"></b></div>
    <div><span>Вытяжка</span><b id="flowOut"></b></div>
    <div><span>Через кулер GPU</span><b id="flowCard"></b></div>
    <div><span>Расчётная сетка</span><b id="flowMesh"></b></div>
    <div><span>Невязка баланса</span><b id="flowError"></b></div>
    <p>В режиме 3D отметки на струях движутся вдоль потока. Дуговые стрелки показывают направление вращения за вентиляторами. В «Струях» каждый вход получает свой цвет. Жёлтыми точками отмечены ячейки, в которых доля второго по величине вклада составляет хотя бы 20 % от суммы отслеживаемых потоков. Это оценка на расчётной сетке.</p>
    <p>Доли выхода CPU и GPU рассчитаны по расходу и относительной концентрации тепловой метки на решётках. У СЖО воздух нагревается у радиатора. Продолжение струй за корпусом показано схематично.</p>
    <p>В режиме «Векторы» стрелки показывают проекцию потока на срез. Цвет в режиме «Векторы» показывает скорость в трёх измерениях. Наведи курсор на срез, чтобы увидеть скорость в точке. Положительные оси X, Y и Z направлены к передней стенке, крышке и боковине со стороны процессора. В режимах «Линии», «Частицы» и «Нагрев» цвет показывает относительный нагрев.</p>
    <p>«Планка GPU» обозначает прямой выдув через прорези рядом с видеовыходами. Для радиатора с двумя выходами разделение потока оценено по их площади. Расход через кулер GPU может включать повторно нагретый воздух. Канал БП рассматривается отдельно. Невязка показывает разницу притока и вытяжки, по ней нельзя судить о точности прогноза.</p>
    <p>Чтобы увидеть закрутку за передними вентиляторами, выбери «Спереди» и двигай срез от передней стенки вглубь. Доля вращения, переданная воздуху, задана приближённо.</p>
    <p>Учебная модель с приближёнными характеристиками вентиляторов и решёток. Не учитывает естественную конвекцию и мелкие вихри. Анимация замедлена.</p>
   </details>
  </div>
  <section id="fanControls"></section>
  <div class="gpuAir">
   <div class="gpuSummary"><i>${glyph('Gpu')}</i><div><small>Видеокарта</small><span id="cardName"></span></div><button type="button" id="gpuView" aria-label="Крупный план видеокарты" aria-pressed="false" title="Крупный план видеокарты">${glyph('Focus')}</button></div>
   <div class="gpuMetrics">
    <label title="Отключи нагрузку, чтобы перевести видеокарту в простой"><input type="checkbox" id="gpuLoad" checked aria-label="Нагрузка на видеокарту"> Нагрузка GPU <b id="gpuPercent"></b></label>
    <span id="gpuCooling"></span>
   </div>
   <div class="backRoute"><span id="gpuExit"></span><button id="gpuBack" aria-pressed="false">${glyph('Rotate3d')}Сзади</button></div>
  </div>
  <div class="psuAir">
   <div class="gpuSummary"><i>${glyph('PlugZap')}</i><div><small>Блок питания</small><span id="psuName"></span></div><button type="button" id="psuView" aria-label="Крупный план БП" title="Крупный план БП" aria-pressed="false">${glyph('Focus')}</button></div>
   <div class="gpuMetrics"><strong data-temp="psu">25 °C</strong><span id="psuDraw"></span><span id="psuSpeed"></span></div>
   <label><input type="checkbox" id="psuBlocked"> Перекрыть решётку БП</label>
   <p id="psuPath"></p>
  </div>
  <div class="graphBox"><div class="airSectionTitle">${glyph('ChartSpline')}Температура<span id="chartRange"></span></div><svg viewBox="0 0 330 104" aria-label="Изменение расчётных температур" role="img">
   <path d="M0 22H300 M0 52H300 M0 82H300" stroke="#ffffff24" stroke-dasharray="4 4" fill="none"/>
   <g fill="#acaeae" font-size="10"><text x="304" y="25">90°</text><text x="304" y="55">60°</text><text x="304" y="85">30°</text></g>
   <g fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><polyline id="airLine" stroke="#92c68b"/><polyline id="gpuLine" stroke="#ff6389"/><polyline id="cpuLine" stroke="#ffae70"/><polyline id="psuLine" stroke="#c6a2ff"/></g></svg>
   <div class="chartLegend"><span>CPU</span><span>GPU</span><span>Корпус</span><span>БП</span></div>
  </div>
  <div class="airResult" data-level="normal"><strong>Вентиляторы набирают обороты</strong><p></p></div>
  <label><input type="checkbox" id="blockedAir"> Перекрыть приток воздуха в модели</label>
  <label><input type="checkbox" id="airArrows" checked> Показать воздушные потоки</label>
  <p class="small">Отключи «Нагрузка GPU», чтобы сравнить температуры при той же нагрузке на процессор. В комнате 23 °C, время ×6. Нагрузка, скорость вентиляторов, температуры и порог 90 °C — учебные оценки.</p>
 </section>`
}
