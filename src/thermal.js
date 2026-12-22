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
 const gpu=/5090|4090/.test(p.gpu?.name)?480:/[2345]0[89]0/.test(p.gpu?.name)?320:/[2345]070/.test(p.gpu?.name)?225:/3050|4060/.test(p.gpu?.name)?115:165
 return {cpu,gpu,intake,out,compact,exhaust,front,water,sections,
  sink:water ? .17+.27/sections:(p.cooler?.height||140)<90 ? .64:.44,
  restriction:['solid','plain'].includes(plan?.face)&&!compact ? .77:1}
}
export function heatStep(state,m,dt,load,blocked){
 const air=blocked ? .13:1
 const q=(.28+Math.max(m.intake,m.out)*.15+Math.min(m.intake,m.out)*.12)*m.restriction*air
 const packageW=m.cpu*load,cardW=m.gpu*load
 const dumped=cardW+packageW*(m.water&&!m.front ? .28:1)
 const warm=23+dumped/(6+q*23)
 const approach=(t,goal,seconds)=>t+(goal-t)*(1-Math.exp(-dt/seconds))
 const ambient=approach(state.ambient,warm,21)
 const cpu=approach(state.cpu,(m.front?ambient*.35+23*.65:ambient)+6+packageW*m.sink*(blocked?1.62:1),12)
 const gpu=approach(state.gpu,ambient+5+cardW*(.072+11/(m.gpu+55))*(blocked?1.66:1),16)
 return {ambient,cpu,gpu}
}
export const heatStatus=({cpu,gpu})=>Math.round(Math.max(cpu,gpu))>=90?'hot':Math.round(Math.max(cpu,gpu))>=80?'warm':'normal'
export function thermalPanel(){
 return `<section id="thermal">
  <div class="loadMode" role="group" aria-label="Режим нагрузки"><button data-load="0.12">Простой</button><button data-load="0.73" aria-pressed="true">Игра</button><button data-load="1">Пик</button></div>
  <div class="readouts">${[['cpu','Процессор'],['gpu','Видеокарта'],['ambient','В корпусе']].map(([id,name])=>'<div><span>'+name+'</span><b data-temp="'+id+'">23°</b></div>').join('')}</div>
  <div class="graphBox"><svg viewBox="0 0 330 104" aria-label="Изменение расчётных температур" role="img">
   <path d="M0 22H300 M0 52H300 M0 82H300" stroke="#ffffff24" stroke-dasharray="4 4" fill="none"/>
   <g fill="#acaeae" font-size="10"><text x="304" y="25">90°</text><text x="304" y="55">60°</text><text x="304" y="85">30°</text></g>
   <g fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><polyline id="airLine" stroke="#92c68b"/><polyline id="gpuLine" stroke="#6ad4ff"/><polyline id="cpuLine" stroke="#ffae70"/></g></svg>
   <div class="airClock"><span id="airTime">Старт</span><button id="pauseAir">Пауза</button><button id="resetAir">Заново</button></div>
  </div>
  <div class="airResult" data-level="normal"><strong>Вентиляторы набирают обороты</strong><p></p></div>
  <label><input type="checkbox" id="blockedAir"> Перекрыть приток воздуха в модели</label>
  <label><input type="checkbox" id="airArrows" checked> Показать воздушные потоки</label>
  <div class="flowControls">
   <div class="loadMode" role="group" aria-label="Визуализация потока">
    <button data-flow="0" aria-pressed="true">Линии тока</button><button data-flow="1" aria-pressed="false">Частицы</button><button data-flow="2" aria-pressed="false">Тепловой срез</button>
   </div>
   <div class="depthControl" hidden><label for="sliceDepth">Глубина среза</label><input id="sliceDepth" type="range" min="0" max="100" value="63"><div><span>У платы</span><span>У боковины</span></div></div>
  </div>
  <p class="small">Расчёт при 23 °C в комнате, время ×6. Цвет показывает относительный нагрев потока. Температуры и порог перегрева 90 °C — учебные оценки.</p>
 </section>`
}
