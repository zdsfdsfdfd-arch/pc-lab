const alphabet = new Intl.Collator('ru',{numeric:true,sensitivity:'base'})
export const natural = (a,b)=>alphabet.compare(a,b)
export const norm = t=>String(t||'').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}0-9]+/gu,'')
export function countLabel(n,one,few,many){
 let t=n%100,d=n%10
 return n+' '+(t>=11&&t<=14?many:d===1?one:d>=2&&d<=4?few:many)
}
export const models=n=>countLabel(n,'модель','модели','моделей')
export const variants=n=>countLabel(n,'вариант','варианта','вариантов')
export const products=n=>countLabel(n,'товар','товара','товаров')
const brands = 'AMD|Intel|GIGABYTE|MSI|ASUS|Palit|PowerColor|Inno3D|ZOTAC|Colorful|ASRock|NVIDIA|PNY|AFOX|BIOSTAR|MAXSUN|Sapphire|KFA2|DeepCool|Cooler Master|be quiet!|ID-COOLING|ADATA|G.Skill|Kingston|Silicon Power|Goodram|Patriot|Patriot Memory|Corsair|XPG|Team Group|WD|Crucial|Apacer|AGI|Samsung|Seagate|Transcend|Foxline|FSP|Zalman|Montech|AeroCool|Cougar|Thermaltake|Thermalright|Chieftec|NZXT|Lian Li|Ocypus|ExeGate|ARDOR GAMING|Adata XPG|GameMax|ARCTIC|DeepCool GamerStorm|Geometric Future|Fractal Design|HYTE|1STPLAYER|KingPrice|DarkFlash|Powercase|Jonsbo|PCCooler|Bloody|Digma|Havit|4Fan|Gembird|RAIJINTEK|Super Flower|Valkyrie|Enermax|InWin|Toshiba|Acer|Netac|KingMax|SilverStone|Phanteks|Hikvision|Viper|WD_BLACK|Redragon|Patriot Memory|Formula|Thermal Grizzly|GamerStorm|TeamGroup|Steel|Azerty|KingSpec|A-Data|DEEPCOOL'.split('|')
const aliases=new Map(brands.map(x=>[norm(x),x]))
Object.entries({deepcool:'DeepCool',deepcoolgamerstorm:'DeepCool',adata:'ADATA',adataxpg:'ADATA XPG',patriotmemory:'Patriot',teamgroup:'TeamGroup'}).forEach(([k,v])=>aliases.set(k,v))
function brandName(name){
 let m=name.match(/^(?:be[ -]quiet!?|cooler[ -]?master|id[ -]cooling|silicon[ -]power|ardor[ -]gaming|team[ -]?group|geometric[ -]future|lian[ -]li|fractal[ -]design|super[ -]flower|thermal[ -]grizzly|patriot memory|adata xpg|deepcool gamerstorm|g[ .]skill|[^\s]+)/i)?.[0]||''
 return [aliases.get(norm(m))||m.toUpperCase(),m.length]
}
const chips=/\b([ABHXZWQ]\d{3}(?:E(?![A-Z])|PLUS(?![A-Z]))?|TRX(?:40|50)|WRX(?:80|90)|N\d00)(?=[A-Z]|\b)/i
function gpu(name){
 let s=name.toUpperCase().replace(/GEFORCE G 210/,'GEFORCE 210').replace(/5090D V2/,'5090 D V2'),v=s.match(/\b(RTX|GTX|GT|RX)\s*(PRO\s*)?([A-Z]?\d{3,4}(?:D|XTX|XT)?)(?:\s*(TI\s*SUPER|SUPER|XTX|XT|GRE|TI|D V2|D|S))?\b/)
 if(v){
  let [_,family,pro,code,suffix]=v
  if(/XTX?$/.test(code)){suffix=code.match(/XTX?$/)[0];code=code.replace(/XTX?$/,'')}
  let tail=suffix?.replace(/TI\s*/,'Ti ').trim()
  let text=family+' '+(pro?'PRO ':'')+code+(tail?' '+tail:'')
  if(family==='RX')return [text,'AMD','Radeon RX '+(parseInt(code)>=1000?Math.floor(parseInt(code)/1000)*1000:Math.floor(parseInt(code)/100)*100)]
  if(s.includes('ADA GENERATION'))return [text+' Ada','NVIDIA','RTX PRO']
  if(pro||/^[A-Z]/.test(code))return [text,'NVIDIA','RTX PRO']
  let n=parseInt(code)
  return [text,'NVIDIA',family==='GT'?'GeForce GT':'GeForce '+family+' '+Math.floor(n/100)]
 }
 let arc=s.match(/\bARC\s*(PRO )?([AB]\d{2,3})\b/)
 if(arc)return ['Arc '+(arc[1]?'Pro ':'')+arc[2],'Intel','Arc '+(arc[1]?'Pro':arc[2][0])]
 let rx=s.match(/RADEON (?:AI PRO )?(R?\d{4})(?: (XTX|XT|GRE))?\b/)
 if(rx)return [(rx[1][0]==='R'?'Radeon PRO ':'RX ')+rx[1]+(rx[2]?' '+rx[2]:''),'AMD',rx[1][0]==='R'?'Radeon PRO':'Radeon RX '+rx[1][0]+'000']
 let other=s.match(/(?:QUADRO |TESLA |NVIDIA |RADEON |GEFORCE )((?:R\d |[ATL])?\d{1,4}[S]?)\b/)
 if(other)return [(s.includes('RADEON')?'Radeon ':s.includes('GEFORCE')?'GeForce ':s.includes('QUADRO')?'Quadro ':s.includes('TESLA')?'Tesla ':'')+other[1],s.includes('RADEON')?'AMD':'NVIDIA',s.includes('RADEON')?'Radeon':'Другие NVIDIA']
}
const knownPrefix=/^(?:(?:процессор|материнская плата|термопаста|корпус|видеокарта|блок питания|кулер для процессора|система охлаждения|оперативная память|вентилятор)\s+|(?:\d+(?:[.,]\d+)?\s*[гт]б\s+)?(?:M\.?2\s+(?:(?:nvme|sata)\s+)?накопитель|ж[её]сткий диск|2[.,]5["″]?\s+(?:sata\s+)?накопитель)\s+|DDR\d\w*\s+(?:U?DIMM|CUDIMM|RDIMM)\s+)+/i
const sizeLabel=gb=>gb>=1000&&gb%1000===0?gb/1000+' ТБ':gb?gb+' ГБ':''
const color=/(?:^|\s+)(?:ч[её]рн(?:ый|ая|ое)|бел(?:ый|ая|ое)|сер(?:ый|ая|ое)|син(?:ий|яя)|красн(?:ый|ая)|розов(?:ый|ая)|серебрист(?:ый|ая)|WHITE|BLACK|SILVER|GREY|BELYJ|CERNYJ|SERYJ|SEREBRISTYJ|ZELENYJ|KRASNYJ|БЕЛЫЙ|BK|WH)\s*$/i
function plainName(a){
 let s=a.name.replace(knownPrefix,'').replace(/\s+/g,' ').trim()
 if(a.type==='ram'&&/^XPG /i.test(s))s='ADATA '+s
 if(['ssd','disk','ram'].includes(a.type))s=s.replace(/\s+\d+(?:[.,]\d+)?\s*(?:ТБ|ГБ|GB|TB)$/i,'')
 if(a.type==='psu')s=s.replace(/\s+\d{3,4}\s*Вт$/i,'')
 if(a.type==='paste')s=s.replace(/\s+\d+(?:[.,]\d+)?\s*(?:гр?\.?|gr|g)$/i,'')
 s=s.replace(/\s+G99[A-Z\d .-]+$/i,'')
 return s.replace(color,'').replace(color,'').trim()||a.name
}
const metaCache=new WeakMap()
export function describe(a){
 const key=[a.name,a.full,a.spec,a.sku,a.socket,a.mem,a.gb,a.watt,a.aio,a.mm,a.size].join('~')
 const old=metaCache.get(a)
 if(old?.key===key)return old.value
 const k=a.type,s=plainName(a),[brand,cut]=brandName(s)
 let title=(brand+' '+s.slice(cut).trim()).trim(),family='',bucket='',facet='',value='',vendor=brand,detail=''
 const full=[a.name,a.spec,a.full].join(' ')
 let mem=a.mem||full.match(/\bDDR[2-6]\b/i)?.[0]?.toUpperCase()||''
 let cap=+a.gb||0
 if(k==='gpu'){
  let g=gpu(s)
  if(g)[title,vendor,family]=g
  else family='Другие модели'
  bucket=vendor;facet=family
  value=(full.match(/(\d{1,3})\s*(?:ГБ|GB)\s*(?:GDDR|HBM|[·,]|$)/i)?.[1]||a.name.match(/\b(\d{1,2})\s*(?:ГБ|GB)(?:\s|$)/i)?.[1]||'')
  if(value)value+=' ГБ'
 }else if(k==='cpu'){
  title=s.replace(/^(?:amd|intel)\s+/i,'').replace(/\s+(?:BOX|OEM|TRAY|MPK|OEM TRAY)\b.*$/i,'').toUpperCase()
   .replace(/^RYZEN/,'Ryzen').replace('THREADRIPPER','Threadripper').replace(/^CORE ULTRA/,'Core Ultra').replace(/^CORE I([3579])(?: |-)/,'Core i$1-').replace(/^CELERON/,'Celeron').replace(/^PENTIUM/,'Pentium').replace(/^ATHLON/,'Athlon').replace(/\bG (\d)/,'G$1')
  family=title.match(/^(?:Ryzen Threadripper|Ryzen [3579]|Core Ultra [579]|Core i[3579]|Pentium|Celeron|Athlon)/)?.[0]||brand
  bucket=brand;facet=family;value=full.match(/\b(OEM|BOX|TRAY|MPK)\b/i)?.[1]?.toUpperCase()||'';detail=a.socket||''
 }else if(k==='board'){
  family=s.match(chips)?.[1]?.toUpperCase()||a.spec?.match(chips)?.[1]?.toUpperCase()||''
  bucket=a.socket||'';facet=family;value=mem;detail=[family,a.socket,mem].filter(Boolean).join(' · ')
 }else if(k==='ram'){
  bucket=mem;facet=sizeLabel(cap);value=full.match(/(\d{3,5})\s*МГц/i)?.[1]||''
  if(value)value+=' МГц'
  family=brand;detail=mem
 }else if(k==='ssd'||k==='disk'){
  family=brand;bucket=k==='ssd'?(/sata/i.test(full+' '+a.url)?'SATA':/nvme/i.test(full+' '+a.url)?'NVMe':'M.2'):(a.hdd?'HDD':'SSD')
  facet=value=sizeLabel(cap);detail=bucket
  title=title.replace(/\s+(?:MZ [A-Z0-9 ]{5,}|ST\d{4,}[A-Z0-9]+|SNV\dS \d+[GM])$/i,'')
 }else if(k==='cooler'){
  family=brand;bucket=a.aio?'СЖО':'Воздушное';facet=(a.aio?a.mm:a.height)?(a.aio?a.mm:a.height)+' мм':''
  detail=[bucket,facet].filter(Boolean).join(' · ')
 }else if(k==='case'){
  family=brand
  let f=full.match(/\b(Mini|Midi?|Full|Super|Micro)[ -]?Tower\b/i)
  bucket=f?f[1].replace(/Midi/i,'Mid').toLowerCase().replace(/^./,l=>l.toUpperCase())+'-Tower':''
  if(a.itxOnly&&!a.atxPower)title='LIAN LI A4-H2O'
  if(a.itxOnly||/\bsff\b|fractal design (?:ridge|terra)|deepcool ch160\b(?! plus)|thermaltake tr100/i.test(full))bucket='SFF'
  facet=bucket;detail=a.itxOnly||bucket==='SFF'&&/mini.itx/i.test(full)&&!/\batx\b/i.test(full)?'SFF · Mini-ITX':bucket||(!a.unknownSize?(a.mini?'Micro-ATX':'ATX'):'')
 }else if(k==='psu'){
  family=brand;facet=a.watt?a.watt+' Вт':'';detail=[facet,a.cert&&a.cert!=='ATX'?a.cert:''].filter(Boolean).join(' · ')
  bucket=a.watt?(a.watt<600?'До 599 Вт':a.watt<800?'600–799 Вт':a.watt<1000?'800–999 Вт':'От 1000 Вт'):''
 }else if(k==='fan'){
  family=brand;facet=detail=full.match(/(\d+)\s*[x×х]\s*\1\s*мм/i)?.[1]||(!a.mapped&&a.size?String(a.size):'')
  if(facet)facet=detail=facet+' мм'
 }else if(k==='paste'){
  family=brand;facet=detail=full.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(?:г|гр|g)(?=[\s,·]|$)/i)?.[1]||''
  if(facet)facet=detail=facet+' г'
 }
 if(!title)title=s
 let id=[k,k==='ram'?mem:k==='cooler'||k==='disk'||k==='ssd'||k==='cpu'?bucket:'',norm(title)].join('/')
 let search=norm([a.name,a.full,a.spec,a.sku,a.url?.split('/')[5],title,brand,family,bucket,facet,value,detail,a.itxOnly&&!a.atxPower?'a4h2o a4 h2o':'',a.aio?'водянка жидкостное':'',k==='disk'?'SATA':''].join(' '))
 const valueMeta={id,title,brand,family,bucket,facet,value,vendor,detail,search}
 metaCache.set(a,{key,value:valueMeta})
 return valueMeta
}
