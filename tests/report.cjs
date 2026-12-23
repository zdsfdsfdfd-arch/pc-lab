const fs=require('node:fs'),path=require('node:path')
const dir=path.resolve(__dirname,'../dist/matrix'),all=JSON.parse(fs.readFileSync(path.join(dir,'results.json'),'utf8'))
const {parts,titles,keys,catalog,rowOf}=require('../dist/check.cjs')
const rows=[],styles=[]
for(const [i,t] of all.entries()){
 if(i%20===0){
  const data=fs.readFileSync(path.join(dir,'check'+i+'.jpg'),'base64')
  styles.push('.group'+(i/20)+'{background-image:url(data:image/jpeg;base64,'+data+')}')
 }
 const image=Math.floor(i/20),col=(i%5)*25,row=Math.floor(i%20/5)*100/3
 if(!t.j)rows.push({name:t.name,k:t.k,server:t.server,variants:[]})
 const components=t.ids.map((id,index)=>id&&(!t.server||[0,3,7].includes(index))?[titles[keys[index]],parts[id].name]:null).filter(Boolean)
 rows.at(-1).variants.push({image,col,row,components,front:t.front,issues:t.issues,faults:t.faults,points:t.points})
}
const expected=Object.values(catalog).flat().filter(a=>rowOf(a).ready)
const serverCount=all.filter(t=>t.server).length
if(rows.length!==expected.length||rows.some(t=>t.variants.length!==2)||
   expected.some((a,i)=>[0,1].some(j=>all[2*i+j]?.id!==a.id||all[2*i+j]?.j!==j)))throw Error('Incomplete sample')
const data=JSON.stringify(rows).replaceAll('<','\\u003c')
const file=`<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>PC Lab · Проверка сборок</title>
<style>
*{box-sizing:border-box}body{font:15px/1.45 system-ui;background:#17191b;color:#eaeff2;margin:0 auto;padding:38px 3vw;max-width:1320px}h1{font-size:clamp(24px,3.2vw,42px);margin:5px 0 12px}h3{font-size:16px;margin:0 0 13px}p,li{color:#bdc6ce}b{color:#ffbc85}summary{cursor:pointer;color:#ffbc85}p{max-width:860px;margin:8px 0}nav{display:flex;gap:10px;align-items:center;flex-wrap:wrap;position:sticky;top:0;margin:14px 0;background:#17191bf9;z-index:5;padding:13px 0}
input,select{font:inherit;min-width:0;max-width:100%;padding:10px 14px;border:1px solid #474f56;background:#22272a;color:white;border-radius:8px}
input{flex:1 1 300px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(390px,100%),1fr));gap:16px;align-items:start}
article{border:1px solid #353c40;border-radius:14px;padding:16px;background:#202426;max-width:650px}section{display:grid;grid-template-columns:1fr 1fr;gap:8px}
figure{margin:0}figure div{aspect-ratio:226/206;background-size:500% 400%;background-repeat:no-repeat;border-radius:7px}small{display:block;color:#acc1d1;margin:7px 0 3px}article>small{color:#88d9ad}strong{color:#ffe1bf}ul{padding-left:19px}summary{padding:6px 0}li{margin:4px 0}.note{font-size:13px}
${styles.join('\n')}</style>
<body><b>PC Lab &nbsp; · &nbsp; ${require('../package.json').version}</b><h1>Готовые модели в двух конфигурациях · ${rows.length}</h1>
<p>Проверок в настольных ПК — ${all.length-serverCount}, на стендах для серверного охлаждения — ${serverCount}. Открой состав под парой снимков, чтобы увидеть конкретные комплектующие.</p>
<details><summary>Как проходила проверка</summary><p>Снимки получены из 3D-сцены тренажёра. Проверялись положения деталей, расчётные габариты, контакты, крепёж, разъёмы и зазоры между отдельными жгутами и шлангами. Шаг выборки вдоль кабеля до 3 мм. Места контакта с разъёмами исключены.</p><p>Для четырёх PCCooler LR проверен отказ в установке на две несовместимые настольные платы и отдельно монтаж СЖО на стенд с одной или двумя контактными площадками. Геометрия приблизительная. Отдельные жилы одного жгута и другие сочетания компонентов могут потребовать дополнительной проверки.</p></details>
<nav><input type="search" placeholder="Название модели" aria-label="Поиск"><select aria-label="Категория"><option value="">Все категории</option></select><span id="count"></span></nav><main></main>
<script>
const rows=${data},names=${JSON.stringify(titles)}
const q=document.querySelector('input'),category=document.querySelector('select'),main=document.querySelector('main')
for(const key of new Set(rows.map(t=>t.k)))category.add(new Option(names[key],key))
const add=(el,name,text='',cls='')=>{const a=document.createElement(name);a.textContent=text;a.className=cls;el.append(a);return a}
function draw(){
 main.replaceChildren()
 const result=rows.filter(t=>(!category.value||t.k===category.value)&&q.value.toLowerCase().split(/\\s+/).every(v=>t.name.toLowerCase().includes(v)))
 document.getElementById('count').textContent=result.length+' из '+rows.length
 for(const t of result){
  const card=add(main,'article')
  add(card,'h3',t.name)
  const pair=add(card,'section')
  for(const [i,v] of t.variants.entries()){
   const fig=add(pair,'figure'),pic=add(fig,'div','','group'+v.image)
   pic.style.backgroundPosition=v.col+'% '+v.row+'%'
   add(fig,'small',(t.server?'Стенд ':'Сборка ')+(i+1)+' · '+v.points.toLocaleString('ru-RU')+' точек')
  }
  const issues=t.variants.reduce((n,v)=>n+v.faults.length+(t.server?0:v.issues.length),0)
  add(card,'small',issues?'Замечаний — '+issues:'Проверки пройдены')
  const d=add(card,'details')
  add(d,'summary','Состав и результаты')
  for(const [i,v] of t.variants.entries()){
   add(d,'strong',(t.server?'Стенд ':'Сборка ')+(i+1))
   const list=add(d,'ul')
   for(const [type,name] of v.components)add(list,'li',type+' · '+name)
   if(t.server)add(d,'p','При попытке установки в настольный ПК — '+v.issues.join(' '),'note')
   for(const f of v.faults)add(d,'p',f.a+' / '+f.b+' · '+f.mm+' мм')
  }
 }
}
q.oninput=category.onchange=draw
draw()
</script></body></html>`
fs.writeFileSync(path.join(dir,'PC-Lab-Review.html'),file)
console.log(rows.length,'models,',all.reduce((total,t)=>total+t.points,0),'points')
