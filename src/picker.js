import {headerSummary} from './headers'
import {keys,catalog,titles,parts,info,byKey,candidateFit} from './parts'
import {pictureUrl} from './profile'
import {natural,norm,products,models,variants} from './series'
import {shapeText,filterRows,rowOf,modelGroups,sortProducts,brief,bySize,facets,fieldTitles,presets} from './grouping'
const $=s=>document.querySelector(s)
import {symbol} from './money'
export const newFilters=()=>({compatible:true,q:'',rotors:'',brand:'',bucket:'',facet:'',sort:'ready',quality:'',priced:false,max:'',fit:false,grouped:true,more:false})
export function picker({k,state,arr,front=false,onMode,head,tool,icon,thumb,esc,act,link,note,rub,priceInfo,change,showHelp,preview,empty,shopSearch}){
 const side=$('#side'),all=k==='all',index=keys.indexOf(k)
 const current=byKey(arr)
 const makeRows=()=> (all?keys.flatMap(type=>catalog[type]):catalog[k]).map(a=>({...rowOf(a),fit:candidateFit(current,a,front)}))
 let productsList=makeRows()
 const allowed=()=>state.compatible?productsList.filter(row=>row.fit.ok):productsList
 let allRows=allowed(),excluded=0
 const modeSwitch=()=>'<label class="matchSwitch"><input type="checkbox" role="switch" id="compatible" '+(state.compatible?'checked':'')+'><span class="knob"></span>Только совместимые<small id="excluded"></small></label>'
 function setMode(on){
  state.compatible=on;onMode?.(on);active=null;allRows=allowed()
  layout()
 }
 const why=fit=>fit?.label?'<span class="matchText '+(fit.ok?'fits':fit.issue.uncertain?'unknown':'mismatch')+'" title="'+esc(fit.issue?.why||fit.label)+'">'+esc(fit.label)+'</span>':''
 const cap=all?'Каталог DNS':titles[k],groupLabel=all?'Все разделы':cap
 const header=()=>head('<label class="categoryName">'+cap+icon('ChevronDown')+'<select id="category" aria-label="Раздел каталога"><option value="all">Все разделы</option>'+keys.map(v=>'<option value="'+v+'" '+(v===k?'selected':'')+'>'+titles[v]+' ('+catalog[v].length+')</option>').join('')+'</select></label>',(all?'':tool('partInfo','CircleHelp','Как выбрать'))+(arr[index]?tool('remove:'+k,'Trash2','Убрать из сборки'):''),true)
 const options=(array,sel)=>array.map(([v,title])=>'<option value="'+esc(v)+'" '+(sel===v?'selected':'')+'>'+esc(title)+'</option>').join('')
 const select=(id,caption,list,current='')=>'<label class="selectFace"><select id="'+id+'" aria-label="'+caption+'">'+options([['',caption],...list.map(x=>[x,x])],current)+'</select>'+icon('ChevronDown')+'</label>'
 const order=(sort,variant=false)=>'<label class="sortFace">'+icon('ArrowDownWideNarrow')+'<select id="order" aria-label="Сортировка">'+options([['ready','Сначала готовые'],['photo','Сначала по фото'],['simple','Сначала упрощённые'],['std',variant?'По умолчанию':'По сериям'],['name','Модель А–Я'],['reverse','Модель Я–А'],['asc','Сначала дешевле'],['desc','Сначала дороже']],sort)+'</select>'+icon('ChevronDown')+'</label>'
 const distinct=(rows,key,sort=natural)=>[...new Set(rows.map(r=>r.m[key]).filter(Boolean))].sort(sort)
 const brandFacet=k!=='cpu',hasAio=k==='cooler'||all
 const ctl=name=>'<button type="button" class="miniAction" id="'+name+'"></button>'
 const ctrl=(id,label,ic)=>'<button id="'+id+'" class="icon" title="'+label+'" aria-label="'+label+'">'+icon(ic)+'</button>'
 const blank=()=>!active&&excluded&&state.compatible?'<div class="blanklist">'+icon('Search')+'<h3>Подходящих деталей нет</h3><p class="intro">У найденных товаров есть конфликт с текущей сборкой или не хватает данных для проверки.</p><button id="clearBlank" class="secondary">Показать все совпадения</button></div>':'<div class="blanklist">'+icon('Search')+'<h3>'+(state.quality==='ready'?'Готовых моделей не найдено':'Совпадений нет')+'</h3><p class="intro">'+(state.quality==='ready'?'Выбери «Все» или измени условия поиска.':'Измени запрос или сними часть фильтров.')+'</p><button id="clearBlank" class="secondary">Сбросить фильтры</button></div>'
 let selectedId='',groups=[],pageSize=28,backAt=0,active=null,homeY=0,shown=0,detailOpts,sourceRows=[]
 const getScroll=()=>innerWidth<801?window.scrollY:$('#results')?.scrollTop||0
 function savePos(){backAt=getScroll();homeY=shown}
 function atTop(){if(innerWidth<801)side.scrollIntoView({block:'start'});else $('#results').scrollTop=0}
 function returnToList(){
  if(!active)return false
  const id=active.id
  active=null
  layout(true)
  if(innerWidth<=800)window.scrollTo(0,backAt)
  else $('#results').scrollTop=backAt
  const g=groups.findIndex(a=>a.id===id)
  if(g>=0)$('[data-group="'+g+'"]')?.focus({preventScroll:true})
  return true
 }
 function pick(a,keep=false){
  if(!a){selectedId='';empty();return}
  if(!keep||selectedId!==a.id){selectedId=a.id;preview(a)}
 }
 function productRow({a,ready,fit},position){
  const on=arr.includes(a.id),article=a.sku||a.full?.match(/\[(.+?)\]/)?.[1]
  let name=a.name,spec=a.spec==='Из карты товаров DNS'?'':a.spec
  if(a.type==='board')spec=headerSummary(a)+(spec?' · '+spec:'')
  if(a.type==='case'&&!/белый|ч[её]рный|black|white/i.test(name))name+=a.white?' белый':a.url.includes('cernyj')?' чёрный':''
  if(a.type==='cpu'&&!/(?:OEM|BOX)\b/i.test(name))name+=' '+(a.full?.match(/\b(BOX|OEM)\b/i)?.[0]||'')
  return '<div data-item="'+a.id+'" class="option '+(on?'chosen':'')+(selectedId===a.id?' examining':'')+'">'+act('peek:'+a.id,thumb(a.id,position<5)+'<div>'+(all&&!active?'<div class="itemclass">'+titles[a.type]+'</div>':'')+'<strong>'+esc(name)+'</strong>'+(spec?'<p title="'+esc(spec)+'">'+esc(spec)+'</p>':'')+'<div class="modelkind '+(ready?'done':'')+'">'+shapeText(a)+'</div>'+why(fit)+(article?'<div class="sku">'+esc(article)+'</div>':'')+'</div>'+icon('Rotate3d'),'row','title="Осмотреть в 3D"')+'<div class="price"><span class="cost">'+(a.estimate?'≈ ':'')+rub(a.price)+'</span>'+(a.makerUrl?link(a.makerUrl,'Сайт')+link(a.estimate?a.priceURL:a.url,a.estimate?'Цена':'DNS'):link(a.url,'DNS'))+act('photo:'+a.id,icon('ZoomIn'),'photoLink','aria-label="Фото из DNS" title="Фото из DNS" '+(pictureUrl(a)?'':'hidden'))+act('set:'+a.id,on?icon('Check')+'Выбрано':'Выбрать',on?'chosenmark':'primary')+'</div><div class="sku itemtime">'+esc(priceInfo(a))+'</div></div>'
 }
 function price(g){return (g.price&&g.items.length>1?'<small>от </small>':'')+((g.items.some(x=>x.a.estimate&&x.a.price===g.price))?'≈ ':'')+rub(g.price||null)}
 function groupRow(g,i){
  let prev=groups[i-1],tag=(all?titles[g.type]+' · ':'')+g.series
  let section=state.sort==='std'&&!state.q&&(!prev||g.series!==prev.series||g.type!==prev.type)
  let tint=g.m.vendor==='AMD'?'amd':g.m.vendor==='Intel'?'intel':g.m.vendor==='NVIDIA'?'nv':''
  let label=brief(g)
  let good=g.items.filter(r=>r.fit.ok).length
  const match=good===0?why(g.sample.fit):good<g.items.length?'<span class="matchText unknown">Подходит '+good+' из '+g.items.length+'</span>':why(g.sample.fit)
  let quality=g.ready&&g.ready<g.items.length?'Готовых 3D · '+g.ready:shapeText(g.sample.a)
  if(all&&state.q)label=titles[g.type]+(label?' · '+label:'')
  return (section?'<div class="modelSection '+tint+'"><i></i>'+esc(tag)+'</div>':'')+
  '<button data-group="'+i+'" data-status="'+(g.ready?(g.ready===g.items.length?'ready':'mixed'):g.photo?(g.photo===g.items.length?'photo':'mixed'):'simple')+'" class="modelRow '+(g.has?'assembled ':'')+(selectedId===g.sample.a.id?'viewed':'')+'" aria-label="'+esc(g.name+', '+variants(g.items.length))+'">'+
    thumb(g.sample.a.id,i<7)+'<span class="mText"><strong>'+esc(g.name)+(g.has?'<em title="Есть в сборке">'+icon('Check')+'</em>':'')+'</strong><span title="'+esc(label)+'"><i class="modelkind '+(g.ready?'done':'')+'">'+quality+'</i>'+(label?' · '+esc(label):'')+'</span>'+match+'</span><span class="mCost '+(g.price?'':'muted')+'">'+price(g)+'</span>'+icon('ChevronRight')+'</button>'
 }
 function draw(rows,grouped=false,howMany=pageSize){
  const dest=$('#results')
  dest.innerHTML='<div id="matches" class="'+(grouped?'groups':'items')+'"></div><div id="loadnext"></div>'
  let end=0
  function more(n){
   let batch=rows.slice(end,end+n),offset=end
   end+=batch.length;if(!active)shown=end
   $('#matches').insertAdjacentHTML('beforeend',batch.map((x,i)=>grouped?groupRow(x,i+offset):productRow(x,i+offset)).join(''))
   $('#loadnext').innerHTML=(end<rows.length?'<button id="loadRows" class="secondary" style="width:100%">Показать ещё '+Math.min(pageSize,rows.length-end)+'</button>':'')+'<div class="endLinks">'+act('addDNS:'+(active?.type||(all?'case':k)),icon('Plus')+'Из карточки DNS','textlink')+link(shopSearch(k),'Открыть DNS')+'</div>'
   if($('#loadRows'))$('#loadRows').onclick=()=>more(pageSize)
  }
  more(howMany)
  if(grouped)$('#matches').onclick=e=>{let btn=e.target.closest('[data-group]');if(btn){savePos();openGroup(+btn.dataset.group)}}
  if(!rows.length){$('#matches').innerHTML=blank();$('#clearBlank').onclick=()=>{if(active)openGroup(groups.indexOf(active));else if(excluded&&state.compatible)setMode(false);else reset()}}
  dest.scrollTop=0
 }
 function openGroup(i){
  active=groups[i];if(!active)return
  let g=active,items=g.items,b=distinct(items,'brand'),f=distinct(items,'value',bySize),field=fieldTitles[g.type]
  let sort=['ready','photo','simple','asc','desc','name','reverse'].includes(state.sort)?state.sort:'std'
  let showB=b.length>1,showF=field&&f.length>1
  detailOpts={brand:'',value:'',q:'',sort}
  side.innerHTML=head('Варианты',ctrl('prevModel','Предыдущая модель','ChevronLeft')+ctrl('nextModel','Следующая модель','ChevronRight'),true)+
  '<div class="catalogControls detailPanel"><button class="crumb" id="toModels">'+icon('Layers')+'К списку моделей</button>'+
  '<div class="groupHero"><h3>'+esc(g.name)+'</h3><span>'+variants(items.length)+'</span></div>'+
  (items.length>6?'<div class="find">'+icon('Search')+'<input id="inModel" type="search" placeholder="Поиск среди вариантов" aria-label="Поиск среди вариантов"></div>':'')+
  (showB||showF?'<div class="facets">'+(showB?select('detailBrand','Все бренды',b):'')+(showF?select('detailValue',field,f):'')+'</div>':'')+
  '<div class="modelStatus"><span id="found"></span>'+order(sort,true)+'</div></div><div class="scroll chooser" id="results"></div>'
  side.querySelector('[data-act=back]').title='К списку моделей'
  side.querySelector('[data-act=back]').setAttribute('aria-label','Назад к моделям')
  $('#toModels').onclick=returnToList
  $('#prevModel').disabled=i<=0;$('#nextModel').disabled=i>=groups.length-1
  $('#prevModel').onclick=()=>openGroup(i-1);$('#nextModel').onclick=()=>openGroup(i+1)
  const render=()=>{
   let r=items.filter(x=>!detailOpts.value||x.m.value===detailOpts.value)
   r=filterRows(r,detailOpts);r=sortProducts(r,detailOpts.sort,arr,true)
   $('#found').textContent=products(r.length)
   draw(r);pick(r[0]?.a)
  }
  for(let [id,field] of [['detailBrand','brand'],['detailValue','value'],['order','sort'],['inModel','q']])if($('#'+id))$('#'+id).oninput=e=>{detailOpts[field]=e.target.value;render()}
  render();atTop()
 }
 function reset(){
  let grouped=state.grouped
  Object.assign(state,newFilters(),{grouped,compatible:state.compatible});layout()
 }
 function layout(restore=false){
  let buckets=(presets[k]||[]).filter(t=>allRows.some(r=>r.m.bucket===t))
  if(!buckets.includes(state.bucket))state.bucket=''
  const noun=k==='gpu'?'Видеокарты':k==='cpu'?'Процессоры':groupLabel
  side.innerHTML=header()+'<div class="catalogControls browsePanel"><div class="finder"><div class="find">'+icon('Search')+'<input type="search" id="query" placeholder="'+(k==='gpu'?'Модель, например RTX 5060 Ti':k==='cpu'?'Модель, например Ryzen 5 7500F':'Модель, бренд или артикул')+'" aria-label="Поиск по каталогу" value="'+esc(state.q)+'"></div>'+ctrl('extraFilters','Фильтры по цене','SlidersHorizontal')+'</div>'+
  modeSwitch()+'<div class="quality" role="group" aria-label="Детализация 3D">'+[['','Все'],['ready','Готовые 3D'],['photo','По фото'],['simple','Упрощённые']].map(([v,t])=>'<button data-quality="'+v+'" aria-pressed="'+(state.quality===v)+'" title="'+(v==='ready'?'Отдельная конструкция для модели или файл GLB':v==='photo'?'Геометрия по снимку DNS с оценкой скрытых деталей':v?'Учебные формы по серии или характеристикам':'Все варианты')+'">'+t+'<small></small></button>').join('')+'</div>'+
  (buckets.length?'<div class="buckets" role="group" aria-label="'+esc(noun)+'">'+['',...buckets].map(v=>'<button data-bucket="'+v+'" aria-pressed="'+(state.bucket===v)+'">'+(v||'Все')+'</button>').join('')+'</div>':'')+
  '<div id="familyFilters" class="facets"></div>'+
  (k==='gpu'?'<div id="rotors" class="buckets" aria-label="Вентиляторы видеокарты">'+[['','Любые'],['2','2 вентилятора'],['3','3 вентилятора']].map(([n,v])=>'<button data-fans="'+n+'" aria-pressed="'+(state.rotors===n)+'" class="'+(state.rotors===n?'active':'')+'">'+v+'</button>').join('')+'</div>':'')+
  '<div id="extras" class="filters" '+(!state.more?'hidden':'')+'><label class="fitchk"><input type="checkbox" id="priced" '+(state.priced?'checked':'')+'> Только с ценой</label><input type="number" id="maxprice" min="0" max="99999999999" step="any" placeholder="До … '+symbol()+'" aria-label="Максимальная цена" value="'+esc(state.max)+'"></div>'+
  (hasAio?'<label class="fitchk onlyAio" '+(all?'':'hidden')+'><input type="checkbox" id="fit" '+(state.fit?'checked':'')+'> Только СЖО</label>':'')+
  '<div class="modelStatus"><div class="viewTabs"><button id="groupMode" aria-pressed="'+state.grouped+'">'+icon('Layers')+'По моделям</button><button id="flatMode" aria-pressed="'+!state.grouped+'">Все товары</button></div>'+order(state.sort)+'</div>'+
  '<div class="resultSummary"><span id="found" aria-live="polite"></span><button id="clearSearch">Сбросить</button></div></div>'+
  '<div class="scroll chooser" id="results"></div>'
  $('#category').onchange=e=>change(e.target.value)
  let h=side.querySelector('[data-act=partInfo]');if(h)h.onclick=()=>showHelp(titles[k],info[k])
  for(const el of side.querySelectorAll('[data-quality]'))el.onclick=()=>{
   state.quality=el.dataset.quality
   if(['ready','photo','simple'].includes(state.sort)&&state.quality){state.sort='std';$('#order').value='std'}
   filters();render()
  }
  if($('#rotors'))$('#rotors').onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return
   state.rotors=btn.dataset.fans
   for(const b of $('#rotors').children){b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn))}
   filters();render()
  }
  $('#extraFilters').onclick=()=>{state.more=!state.more;$('#extras').hidden=!state.more;indicate()}
  $('#clearSearch').onclick=reset
  $('#compatible').onchange=e=>setMode(e.target.checked)
  $('#query').oninput=e=>{state.q=e.target.value;render()}
  $('#maxprice').oninput=e=>{state.max=e.target.value;render()}
  $('#priced').onchange=e=>{state.priced=e.target.checked;render()}
  if($('#fit'))$('#fit').onchange=e=>{state.fit=e.target.checked;if(!all)state.bucket=state.fit?'СЖО':'';filters();render()}
  $('#order').onchange=e=>{state.sort=e.target.value;if(['ready','photo','simple'].includes(state.sort)){state.quality='';filters()}render()}
  $('#groupMode').onclick=()=>{state.grouped=true;render()}
  $('#flatMode').onclick=()=>{state.grouped=false;render()}
  for(const button of side.querySelectorAll('[data-bucket]'))button.onclick=()=>{
   state.bucket=button.dataset.bucket;state.fit=false;state.facet=state.brand='';filters();render()
  }
  filters();render(restore)
 }
 function filters(){
  const src=state.bucket?allRows.filter(x=>x.m.bucket===state.bucket):allRows
  const field=facets[k]
  const families=field?distinct(src.filter(x=>!state.brand||x.m.brand===state.brand),'facet',k==='cpu'||k==='gpu'||k==='board'?natural:bySize):[]
  let brands=brandFacet?distinct(src.filter(x=>!state.facet||x.m.facet===state.facet),'brand'):[]
  if(!families.includes(state.facet))state.facet=''
  if(!brands.includes(state.brand))state.brand=''
  $('#familyFilters').innerHTML=(field&&families.length?select('series',field,families,state.facet):'')+(brandFacet&&brands.length?select('brand','Все бренды',brands,state.brand):'')
  if($('#series'))$('#series').onchange=e=>{state.facet=e.target.value;filters();render()}
  if($('#brand'))$('#brand').onchange=e=>{state.brand=e.target.value;filters();render()}
 }
 function indicate(){
  $('#extraFilters').classList.toggle('set',!!(state.more||state.max||state.priced))
  $('#extraFilters').setAttribute('aria-expanded',String(state.more))
  $('#groupMode').setAttribute('aria-pressed',state.grouped);$('#flatMode').setAttribute('aria-pressed',!state.grouped)
  for(let b of side.querySelectorAll('[data-bucket]'))b.setAttribute('aria-pressed',String(b.dataset.bucket===state.bucket))
  $('#clearSearch').hidden=!(state.max||state.priced||state.q||state.rotors||state.brand||state.facet||state.bucket||state.fit||state.quality||state.sort!=='ready')
 }
 function render(restore=false){
  indicate()
  const candidates=filterRows(allRows,{...state,quality:''})
  const raw=filterRows(productsList,state)
  excluded=raw.filter(x=>!x.fit.ok).length
  $('#excluded').textContent=excluded?(state.compatible?'Скрыто ':'С ограничениями ')+excluded.toLocaleString('ru-RU'):''
  const n=candidates.reduce((v,r)=>v+Number(r.ready),0),photo=candidates.reduce((v,r)=>v+Number(r.photo),0)
  for(const el of side.querySelectorAll('[data-quality]')){
   const v=el.dataset.quality
   el.setAttribute('aria-pressed',String(v===state.quality))
   const size=v==='ready'?n:v==='photo'?photo:v?candidates.length-n-photo:candidates.length
   el.disabled=!!v&&size===0&&state.quality!==v
   el.querySelector('small').textContent=size.toLocaleString('ru-RU')
  }
  const rows=state.quality?candidates.filter(r=>state.quality==='photo'?r.photo:state.quality==='ready'?r.ready:!r.ready&&!r.photo):candidates
  groups=modelGroups(rows,state,arr)
  let home=all&&!state.q&&!state.brand&&!state.fit&&!state.max&&!state.priced&&state.grouped&&!state.quality&&['std','ready'].includes(state.sort)
  $('#found').textContent=models(groups.length)+' · '+products(rows.length)
  let first
  if(home){
   let types=keys.map(t=>{
    let items=groups.filter(g=>g.type===t),id=items.find(g=>g.has)?.sample.a.id||items[0]?.sample.a.id
    return '<button data-category="'+t+'" class="modelRow">'+(id?thumb(id):'')+'<span class="mText"><strong>'+titles[t]+'</strong><span>'+models(items.length)+'</span></span><span class="mCost">'+products(items.reduce((n,g)=>n+g.items.length,0))+'</span>'+icon('ChevronRight')+'</button>'
   })
   $('#results').innerHTML='<div class="groups">'+types.join('')+'</div>'
   for(let b of side.querySelectorAll('[data-category]'))b.onclick=()=>change(b.dataset.category)
   first=rows.find(r=>r.a.id===arr[0])?.a||rows[0]?.a
  }else{
   sourceRows=state.grouped?groups:sortProducts(rows,state.sort,arr)
   const count=restore?Math.max(pageSize,homeY):pageSize
   const keep=restore?rows.find(x=>x.a.id===selectedId)?.a:null
   first=keep||(state.grouped?groups[0]?.sample.a:sourceRows[0]?.a)
   draw(sourceRows,state.grouped,count)
  }
  pick(first,restore)
 }
 layout()
 if(innerWidth<=800)atTop()
 return {returnToList,refresh(){
  productsList=makeRows();allRows=allowed()
  const cur=active?.id,scroll=getScroll()
  if(cur)groups=modelGroups(filterRows(allRows,state),state,arr)
  if(cur){
   const idx=groups.findIndex(g=>g.id===cur)
   if(idx>=0)openGroup(idx);else{active=null;layout()}
  }else{homeY=shown;layout(true)}
  if(innerWidth>800)$('#results').scrollTop=scroll;else window.scrollTo(0,scroll)
 },focus(a){
   selectedId=a.id
   for(let el of side.querySelectorAll('.modelRow[data-group]'))el.classList.toggle('viewed',groups[+el.dataset.group]?.items.some(r=>r.a.id===a.id))
 },update(){
   for(let el of side.querySelectorAll('.modelRow[data-group]')){
    let g=groups[+el.dataset.group];if(!g)continue
    let live=0,min=0
    for(let {a} of g.items)if(a.price){min=Math.min(a.price,min||Infinity);if(a.available!==false||a.updated)live=Math.min(a.price,live||Infinity)}
    g.price=live||min
    el.querySelector('.mCost').innerHTML=price(g)
   }
 }}
}
