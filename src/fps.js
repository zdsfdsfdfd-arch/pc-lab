import {games,gameHardware,renderReviews} from './games'
import {predict} from './performance'

const signs={
 cs:['Crosshair','#ffb665'],dota:['Swords','#ff8879'],rust:['Radiation','#ffc34e'],
 eft:['ScanLine','#b4d298'],val:['Target','#fa809c'],pubg:['ShieldHalf','#ddbe83'],
 fn:['Castle','#8dd4ff'],cp:['Zap','#d1b1ff']
}
const external='target="_blank" rel="noopener noreferrer"'
const shortScreen=n=>n===2160?'4K':n+'p'
const tableOrder=Object.keys(games)
const tom='https://www.tomshardware.com/reviews/'
const citations='<a '+external+' href="'+tom+'gpu-hierarchy%2C4388.html">Сравнение видеокарт</a> · <a '+external+' href="'+tom+'cpu-hierarchy%2C4312-2.html">Сравнение процессоров</a>'
const settings={game:'cs',res:1080,hz:144}

export function fpsPage(el,sets,initial,icon,esc){
 let idx=0,screen=0
 if(tableOrder.includes(initial))settings.game=initial
 const get=q=>el.querySelector(q)
 const navOptions=(values,format)=>values.map(n=>'<option value="'+n+'">'+format(n)+'</option>').join('')
 const options=sets.map(({name,group},i)=>'<option value="'+i+'">'+esc(group)+' · '+esc(name)+'</option>').join('')
 const part=(ic,name)=>'<span>'+icon(ic)+esc(name)+'</span>'
 el.innerHTML='<div class="fpsWrap">'+
  '<div class="fpsTop"><h1>Тесты FPS</h1><label class="rigSelect">'+icon('PcCase')+'<select aria-label="Сборка для тестов">'+options+'</select>'+icon('ChevronDown')+'</label></div>'+
  '<div class="fpsParts"></div>'+
  '<div class="fpsLayout"><div class="fpsMain"><section class="fpsBox">'+
   '<div class="fpsControls"><div role="group" aria-label="Разрешение для расчёта" class="fpsModes">'+[1080,1440,2160].map(n=>'<button data-res="'+n+'">'+shortScreen(n)+'</button>').join('')+'</div>'+
    '<label class="fpsTarget">'+icon('Monitor')+'<select aria-label="Частота монитора">'+navOptions([60,75,90,120,144,165,180,240,360],n=>n+' Гц')+'</select>'+icon('ChevronDown')+'</label></div>'+
   '<div class="fpsHead"><span>Игра</span><span class="scaleHint"></span><span>Ср. FPS</span><span title="Частота в самых медленных кадрах">1% low</span><span></span></div>'+
   '<div class="fpsRows"></div><div class="fpsFoot"></div></section>'+
   '<details class="fpsMethod"><summary>'+icon('Info')+'Как получены значения'+icon('ChevronDown')+'</summary>'+
   '<p>PC Lab оценивает среднюю частоту кадров и просадки на основе одной игровой сессии для каждой игры. Ссылка на исходную запись есть под результатом. В расчёте участвуют классы CPU и GPU, разрешение и объём ОЗУ. Для близких моделей используются приближённые коэффициенты.</p>'+
   '<p>1% low помогает оценить редкие просадки. Пунктир отмечает выбранную частоту монитора. Её изменение не ограничивает FPS.</p>'+
   '<p>Сцена, настройки и версия игры в исходных тестах различаются. Оценка не проверяет совместимость, разгон, нехватку видеопамяти, охлаждение или генерацию кадров. Игра не запускается.</p><p>'+citations+'</p></details></div>'+
  '<section class="fpsDetails"><div class="fpsHero" aria-live="polite"></div>'+
   '<div class="fpsSources"><div class="benchLine benchFilter">Разрешение в источниках<select aria-label="Разрешение в обзоре"><option value="0">Все</option>'+navOptions([1080,1440,2160],shortScreen)+'</select></div>'+
    '<div class="reviewList"></div></div></section></div></div>'
 const rowBox=get('.fpsRows'),hero=get('.fpsHero'),details=get('.fpsDetails')
 get('.fpsTarget select').value=settings.hz
 function source(){
  renderReviews(get('.reviewList'),settings.game,gameHardware(sets[idx].p),screen,icon)
 }
 function select(key,fromRow=false){
  settings.game=key
  const [ic,color]=signs[key],title=games[key][0]
  const pc=gameHardware(sets[idx].p),r=predict(key,pc,settings.res)
  for(const b of rowBox.children)b.setAttribute('aria-pressed',String(b.dataset.game===key))
  hero.style.setProperty('--hue',color)
  const res=shortScreen(settings.res)
  hero.innerHTML='<div class="fpsScene">'+icon(ic)+'</div><div class="fpsKicker">Оценка PC Lab · '+res+'</div><h2>'+title+'</h2>'+
   (r?'<div class="fpsMetrics"><div><strong>≈ '+r.avg+'</strong><span>Средний FPS</span></div><div><b>'+r.low+'</b><span>1% low</span></div><div><b>'+(1000/r.avg).toFixed(1).replace('.',',')+' мс</b><span>На кадр</span></div></div>'+
     '<a class="fpsOrigin" '+external+' href="'+esc(r.ref.url)+'">Исходный замер · '+r.ref.gpu+' · '+r.ref.screen+icon('ArrowUpRight')+'</a>':
    '<p class="fpsMissing">'+(!pc.cpu||!pc.gpu||!pc.ram?'Для расчёта выбери процессор, видеокарту и память в мастерской.':'Для этих комплектующих пока нет оценки. Можно посмотреть тесты других ПК.')+'</p>')+
   '<button class="fpsBackList">'+icon('ArrowLeft')+'К списку игр</button>'
  get('.fpsBackList').onclick=()=>{
   rowBox.querySelector('[aria-pressed=true]').focus({preventScroll:true})
   get('.fpsMain').scrollIntoView({block:'start'})
  }
  source()
  if(fromRow&&matchMedia('(max-width: 880px)').matches)details.scrollIntoView({block:'start'})
 }
 function draw(){
  const pc=gameHardware(sets[idx].p)
  get('.fpsParts').innerHTML=part('Cpu',pc.cpu||'Нет процессора')+part('Gpu',pc.gpu||'Нет видеокарты')+part('MemoryStick',pc.ram?pc.ram+' ГБ':'Нет памяти')
  const rows=tableOrder.map(k=>[k,predict(k,pc,settings.res)])
  const max=Math.ceil(Math.max(settings.hz,...rows.map(([,r])=>r?.avg||0))/30)*30
  const width=n=>(100*n/max).toFixed(3)+'%'
  rowBox.style.setProperty('--hz',width(settings.hz))
  get('.scaleHint').textContent='Цель · '+settings.hz+' FPS'
  for(const b of el.querySelectorAll('[data-res]'))b.setAttribute('aria-pressed',String(+b.dataset.res===settings.res))
  rowBox.innerHTML=rows.map(([k,r])=>{
   const [ic,hue]=signs[k]
   return '<button data-game="'+k+'" style="--hue:'+hue+'" aria-label="'+games[k][0]+(r?', оценка '+r.avg+' FPS, 1% low '+r.low:', нет оценки')+'">'+
    '<span class="fpsTitle"><i>'+icon(ic)+'</i>'+games[k][0]+'</span>'+
    '<span class="fpsScale"><i style="width:'+width(r?.avg||0)+'"></i><em style="width:'+width(r?.low||0)+'"></em></span>'+
    '<b class="fpsAverage">'+(r?.avg??'—')+'</b><span class="fpsLow">'+(r?.low??'—')+'</span>'+icon('ChevronRight')+'</button>'
  }).join('')
  for(const b of rowBox.children)b.onclick=()=>select(b.dataset.game,true)
  get('.fpsFoot').innerHTML='<span>Оценка PC Lab</span><span>'+ (rows[0][1]?rows.filter(([,r])=>r.avg>=settings.hz).length+' из '+rows.length+' игр от '+settings.hz+' FPS':'Нет данных для расчёта')+'</span>'
  select(settings.game)
 }
 get('.rigSelect select').onchange=e=>{idx=+e.target.value;draw()}
 get('.fpsTarget select').onchange=e=>{settings.hz=+e.target.value;draw()}
 get('.benchFilter select').onchange=e=>{screen=+e.target.value;source()}
 for(const b of el.querySelectorAll('[data-res]'))b.onclick=()=>{settings.res=+b.dataset.res;draw()}
 draw()
 el.scrollTop=0
}
