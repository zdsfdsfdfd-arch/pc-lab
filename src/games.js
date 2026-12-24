import videos from './game-videos.json'
import runs from './game-runs.json'

// Fraction of the teaching model's thermal power. These are illustrative
// workloads, independent of both the captured frame rates and video chapters.
export const games={
 cs:['Counter-Strike 2','CS2',.68,.66],
 dota:['Dota 2','Dota 2',.54,.46],
 rust:['Rust','Rust',.76,.88],
 eft:['Escape from Tarkov','Tarkov',.84,.79],
 val:['VALORANT','Valorant',.55,.42],
 pubg:['PUBG: Battlegrounds','PUBG',.65,.86],
 fn:['Fortnite','Fortnite',.68,.91],
 cp:['Cyberpunk 2077','Cyberpunk',.63,.99]
}
export const formatTime=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const norm=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,'')
export function gameHardware(p){
 const cpu=(p.cpu?.name||'').replace(/^(?:AMD |Intel (?:Core )?)/i,'').replace(/\s+(OEM|BOX|Tray)\b.*/i,'')
 const raw=p.gpu?.name||''
 const chip=raw.match(/\b(?:RTX|GTX|RX)\s*[\d]{3,4}\s*(?:Ti\s*SUPER|SUPER|Ti|XTX|XT|GRE)?\b/i)
 // Accept explicit RTX series from the catalog even for vendor SKU names.
 const alt=raw.match(/\bARC\s*[AB]\d{3}\b/i)?.[0]||raw.replace(/.*Radeon (90[67]0)\s*(XT|GRE)?.*/i,'RX $1 $2').trim()
 const gpu=p.gpu?.rtx?'RTX '+p.gpu.rtx:chip?.[0].trim()||alt
 const vram=Number((p.gpu?.spec||'').match(/\b(\d+)\s*(?:ГБ|GB)/i)?.[1])||null
 return {cpu,gpu,ram:Number(p.ram?.gb)||null,vram}
}
const resolution=n=>n===2160?'4K':n+'p'
export function gameResults(game,pc,screen=0){
 function rank(row){
  const gpu=norm(row.gpu)===norm(pc.gpu),cpu=norm(row.cpu)===norm(pc.cpu),ram=!!row.ram&&row.ram===pc.ram
  const match=gpu&&cpu?'Совпали CPU и GPU':gpu?'Та же видеокарта':cpu?'Тот же процессор':'Другая сборка'
  return {...row,match,score:(gpu?8:0)+(cpu?4:0)+(ram?1:0),same:cpu&&gpu}
 }
 const order=(a,b)=>b.score-a.score||Number(!!b.res)-Number(!!a.res)||Number(Array.isArray(a.res))-Number(Array.isArray(b.res))||(b.year||0)-(a.year||0)
 const list=videos.filter(row=>row.chapters[game]&&(!screen||[row.res].flat().includes(screen))).map(rank).sort(order)
 const records=runs.filter(row=>row.game===game&&(!screen||row.screen===resolution(screen))).map(rank).sort(order)
 const query=[games[game][0],pc.cpu,pc.gpu,screen?resolution(screen):'', 'FPS benchmark'].filter(Boolean).join(' ')
 return {list,records,search:'https://www.youtube.com/results?search_query='+encodeURIComponent(query)}
}
const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const chipLine=({cpu,gpu,ram})=>[cpu,gpu,ram?ram+' ГБ':''].filter(Boolean).map(escape).join(' · ')
const outside='target="_blank" rel="noopener noreferrer"'
const badge=row=>'<span class="matchGrade '+(row.same?'same':row.score>=4?'one':'')+'">'+row.match+'</span>'
function video(row,game,icon){
 const screen=row.res?[row.res].flat().map(resolution).join(' / '):'Разрешение в видео'
 const chapters=row.chapters[game].map(([time,label])=>{
  const tag=label||(!time?'С начала':'Тест')
  return '<a class="chapter" '+outside+' href="https://www.youtube.com/watch?v='+row.id+'&amp;t='+time+'s" aria-label="'+games[game][0]+', '+tag+', '+formatTime(time)+', YouTube">'+icon('Play')+'<b>'+formatTime(time)+'</b>'+tag+'</a>'
 }).join('')
 return '<div class="gameClip"><div class="benchLine">'+badge(row)+'<span>'+screen+'</span></div><b>'+chipLine(row)+'</b><small>'+escape(row.author)+' · '+row.year+'</small><div class="chapters">'+chapters+'</div></div>'
}
function measurement(row,icon){
 return '<div class="gameRun"><div class="benchLine">'+badge(row)+'<span>'+row.screen+'</span></div><b>'+chipLine(row)+'</b>'+
  '<div class="fpsReadout"><div><strong>'+row.avg+'</strong> средний FPS</div><div title="Показатель редких просадок частоты кадров"><strong>'+row.low+'</strong> 1% low</div></div>'+
  '<a class="runSource" '+outside+' href="'+escape(row.url)+'">Запись HowManyFPS'+icon('ArrowUpRight')+'</a></div>'
}
function picker(items,label){
 if(items.length<=1)return ''
 const opts=items.map((row,i)=>{
  const screen=row.screen||(row.res?[row.res].flat().map(resolution).join('/'):'')
  return '<option value="'+i+'">'+[row.gpu,row.cpu,screen,row.author,row.year].filter(Boolean).map(escape).join(' · ')+'</option>'
 }).join('')
 return '<label class="gameMore"><span>'+label+' · '+items.length+'</span><select aria-label="'+label+'">'+opts+'</select></label>'
}
export function renderReviews(el,game,pc,screen,icon){
  const get=q=>el.querySelector(q)
  const {list,records,search}=gameResults(game,pc,screen)
  const clip=v=>video(v,game,icon),record=v=>measurement(v,icon)
  el.innerHTML='<div class="benchLine benchTitle">Видео на YouTube<span>Таймкоды</span></div>'+
   (list.length?clip(list[0])+picker(list,'Выбрать видео'):'<small>Для этого разрешения пока нет видео. Попробуй «Все».</small>')+
   '<a '+outside+' href="'+search+'" class="searchClips">'+icon('Search')+'Найти видео с моими CPU и GPU'+icon('ArrowUpRight')+'</a>'+
   '<div class="benchLine benchTitle">Замеры FPS<span>Из игровых сессий</span></div>'+
   (records.length?record(records[0])+picker(records,'Выбрать замер')+'<small>1% low показывает редкие просадки. Карта, сцена и настройки игры могут отличаться от видео.</small>':'<small>Для этого разрешения нет записей FPS. Выбери «Все» или посмотри видео.</small>')
  for(const [key,items,render] of [['gameClip',list,clip],['gameRun',records,record]]){
   const select=get('.'+key+'+.gameMore select')
   if(select)select.onchange=()=>{get('.'+key).outerHTML=render(items[Number(select.value)])}
  }
 }

export function gamePanel(p,el,icon,start){
 const pc=gameHardware(p)
 let game='cs',active=false,shown=-1
 el.innerHTML='<summary>'+icon('Gamepad2')+'Нагрев в играх<span class="gameTag">8 игр</span>'+icon('ChevronDown')+'</summary>'+
  '<div class="gamesBody"><div class="gameGrid" role="group" aria-label="Игра">'+Object.entries(games).map(([k,a])=>'<button data-game="'+k+'" title="'+a[0]+'">'+a[1]+'</button>').join('')+'</div>'+
  '<div class="gameTest"><div class="benchLine"><strong class="gameTitle"></strong><span>Твоя сборка</span></div><div class="ownRig">'+chipLine(pc)+'</div>'+
  '<button class="runGame"></button><div class="gameTrack" hidden><i></i></div><div class="runResult" role="status"></div><small class="gameHint"></small></div>'+
  '<button class="goToFps" data-act="fps">'+icon('ChartNoAxesColumn')+'Открыть тесты FPS'+icon('ArrowRight')+'</button></div>'
 const get=q=>el.querySelector(q),btn=get('.runGame'),result=get('.runResult'),track=get('.gameTrack'),tag=get('.gameTag')
 function clear(){
  active=false;shown=-1
  tag.textContent='8 игр';btn.innerHTML=icon('Play')+'Проверить нагрев · 60 с'
  track.hidden=true;result.textContent=''
 }
 function choose(k){
  if(active)start(null)
  clear();game=k
  const [name,,cpu,gpu]=games[k]
  get('.gameTitle').textContent=name
  get('.gameHint').textContent='Симуляция нагрузки · CPU '+Math.round(cpu*100)+' % · GPU '+Math.round(gpu*100)+' %. Игра на устройстве не запускается.'
  for(const b of el.querySelectorAll('[data-game]'))b.setAttribute('aria-pressed',String(b.dataset.game===game))
  get('.goToFps').dataset.act='fps:'+game
 }
 for(const b of el.querySelectorAll('[data-game]'))b.onclick=()=>{if(game!==b.dataset.game)choose(b.dataset.game)}
 btn.onclick=()=>{
  if(active){start(null);clear();return}
  const [,label,cpu,gpu]=games[game]
  active=true;shown=-1;tag.textContent=label;result.textContent=''
  track.hidden=false;track.firstChild.style.width='0%'
  btn.textContent='Остановить · 0 из 60 с'
  start({cpu,gpu})
 }
 choose(game)
 return {clear,progress(run){
  const t=Math.min(60,Math.floor(run.time))
  if(t===shown)return
  shown=t;track.firstChild.style.width=t/60*100+'%'
  if(t<60){btn.textContent='Остановить · '+t+' из 60 с';return}
  active=false
  tag.textContent=games[game][1]+' · готово'
  btn.innerHTML=icon('RotateCcw')+'Повторить · 60 с'
  result.textContent='Пик за минуту · CPU '+Math.round(run.cpuPeak)+' °C · GPU '+Math.round(run.gpuPeak)+' °C · '+Math.round(run.watts)+' Вт'+(run.hot?' · Нагрузка снижалась':'')
 }}
}
