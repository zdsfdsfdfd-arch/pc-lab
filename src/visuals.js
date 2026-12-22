import {look,pictureUrl} from './profile'
import {describe} from './series'
import {design,caseSizes} from './casekit'
export {pictureUrl}
const hex=x=>'#'+x.toString(16).padStart(6,'0')
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const text=(s,x,y,sz,c)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-size="'+sz+'" font-family="Arial,sans-serif" font-weight="bold">'+String(s).replace(/[<>&"]/g,'').slice(0,16)+'</text>'
const ring=(x,y,r,c,b,w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+w+'"/>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const blade=(x,y,r,c,n=9)=>ring(x,y,r,'#101621',c,1.4)+'<g transform="translate('+x+' '+y+') scale('+r/10+')">'+repeat(n,i=>'<path transform="rotate('+(360*i/n)+')" d="M0 0Q-8-3 -4-8Q-1-10 1-8Q-1-5 2-1Z" fill="'+c+'" opacity=".7"/>')+ring(0,0,2,'#222936',c,.6)+'</g>'
const art=new WeakMap()
function svg(a){
 if(art.has(a))return art.get(a)
 const m=describe(a),l=look(a),k=a.type
 let {hash:v,w,rgb}=l,col=hex(l.tone),acc=hex(l.accent),edge=w?'#b4c2ce':'#65738c',base=w?'#b0bac8':'#121923',ink=w?'#121a29':'#e3eaf5',brand=m.brand.slice(0,10),tag=m.title.slice(brand.length).trim().split(' ').slice(0,2).join(' ')
 let s=''
 if(k==='case'){
  const d=design(a),m=d.build,[depth,height,width]=caseSizes[d.id]||m.dims
  const scale=Math.min(79/(depth+width),50/height),h=height*scale,b=width*scale,t=depth*scale
  const x=(96-t-b)/2,y=(70-h)/2
  const mesh='<pattern id="dots" width="2.5" height="3" patternUnits="userSpaceOnUse"><circle cx=".6" cy=".7" r=".6"/><circle cx="1.85" cy="2.2" r=".6"/></pattern>'
  const meshColor=w?'#747d88':'#48505c'
  const holes=(u,v,wi,he)=>'<path d="M'+u+' '+v+'h'+wi+'v'+he+'h-'+wi+'Z" fill="url(#dots'+vKey+')" opacity=".9"/>'
  const vKey=v.toString(36)
  s+='<defs>'+mesh.replace('"dots"','"dots'+vKey+'" fill="'+meshColor+'"')+'</defs>'
  s+='<g transform="translate('+x+' '+y+')"><path d="M0 0L'+b+' -7L'+(t+b)+' 0L'+t+' 7Z" fill="'+(w?'#ebeced':'#535968')+'"/>'
  s+='<path d="M4 0 L'+b+' -5 L'+(t+b-5)+' -.5 L'+(t-1)+' 5Z" fill="'+(d.family==='vision'?'#607688':base)+'" opacity=".85"/>'
  if(m.handle)s+=rect(t*.31+b/2,-8,t*.38,3,edge,1)
  s+='<g transform="skewY('+Math.atan(7/t)*180/Math.PI+')">'+rect(0,0,t,h,col,1)
  if(m.side==='holes')s+=holes(2,4,t-6,h-8)
  else if(m.side==='slots')s+=repeat(Math.floor((t-4)/2),j=>rect(2+2*j,2,1,h-4,base))
  else if(m.side==='metal'||m.side==='fabric')s+=rect(2,4,t-5,h-9,base,1)+holes(4,7,t*.35,h*.23)
  else{
   const lip=m.side==='split'?h*.23:2
   s+=rect(1.3,1.3,t-3,h-2-lip,'#1a2332',1)+rect(3,4,t*.54,h*.51,'#3e4755',1)
   if(l.xr&&m.count)s+=repeat(m.count,j=>blade(t-8,6+j*(h-11)/Math.max(1,m.count-1),4.6,rgb?acc:edge))
   if(d.rear)s+=blade(8,9,4.5,d.lit?acc:edge)
   s+='<path d="M2 2H'+(t-2)+'L2 '+(h*.7)+'Z" fill="#ccdeff" opacity=".13"/>'
   if(!l.xr&&!m.low)s+=rect(2,h*.78,t-4,h*.16,w?'#b1b8c4':'#373e4c',.8)
  }
  if(['inset','side','column'].includes(d.loc))s+=ring(t-2,7,1.35,base,edge,.45)+repeat(4,i=>rect(t-3,h-6-i*2,1.4,1,edge))
  if(d.loc==='rail'||d.loc==='dual')s+=repeat(4,i=>rect(t-4-i*2.7,h-3,1.8,1.2,edge))
  s+=rect(3,h,5,1.8,base)+rect(t-7,h,5,1.8,base)+'</g>'
  s+='<g transform="translate('+t+' 7) skewY('+(-Math.atan(7/b)*180/Math.PI)+')">'+rect(0,0,b,h,w?'#cdd2db':col,.8)
  const n=d.count,rr=Math.min((b-4)/2,(h-7)/Math.max(1,n)/2)
  if(d.face==='slats')s+=repeat(8,i=>rect(1+(b-2)/8*i,1,(b-2)/11,h-4,i%2?'#d4a66c':'#b68456'))
  else if(d.face==='glass')s+=rect(1,1,b-2,h-2,'#14202d')+'<path d="M1 1 H'+(b-1)+' L1 '+(.66*h)+'Z" fill="#bccedc" opacity=".22"/>'+rect(1,2,.8,h-4,edge)
  else if(d.face==='terra')s+=rect(0,h*.79,b,.21*h,'#b48458')
  else if(d.face==='bay')s+=repeat(2,i=>rect(2,5+5*i,b-4,4,base,.5))+holes(2,h*.48,b-4,h*.43)
  else if(d.face==='solid')s+=rect(1,1,b-2,h-2,col)
  else if(n>0){
   s+=rect(1,1,b-2,h-2,base)+repeat(n,i=>blade(b/2,(h-3)/2+(i-(n-1)/2)*(2*rr+1),rr,d.lit?['#7dedff','#a192ff','#f490df'][i]||acc:edge))
   if(d.short207)s+=rect(1,h*.79,b-2,h*.2,col)
  }else s+=holes(1,1,b-2,h-2)
  if(d.loc==='foot'||d.loc==='brow'||d.loc==='fold')s+=repeat(4,i=>rect(b*(.18+.18*i),d.loc==='foot'?h-3:1.5,b*.105,1.4,base))
  if(d.loc==='bank')s+=repeat(5,i=>rect(b-3,5+i*2.5,1.4,1.3,edge))
  s+='</g></g>'
 }else if(k==='gpu'){
  let n=a.fans??2,d=n===3?83:n===1?46:71,x=(96-d)/2,f=d/Math.max(1,n)
  s='<g transform="translate('+x+' 24) skewY(-6)">'+rect(0,1,d,42,edge,3)+rect(0,4,d,40,col,3)+rect(7,44,32,4,'#c9a15f')+rect(-3,0,3,47,'#b4bccc')+rect(3,6,d-6,2,acc)+(n?'':repeat(17,i=>rect(4+i*(d-8)/17,10,1.8,27,'#818990')))+repeat(n,i=>blade(f*(.5+i),25,Math.min(15,f*.44),w?'#bdc8d0':'#687588',7+v%4))+text(m.title,d/2,42,5,ink)+'</g>'
 }else if(k==='board'){
  let h=a.atx?68:55
  s='<g transform="translate(20 '+(80-h)/2+')">'+rect(0,0,56,h,edge,2)+rect(1,1,54,h-2,'#202e3a')+rect(1,4,12,29,col)+rect(3,5,6,21,w?'#edf0ff':edge)+rect(12,3,25,5,edge)+rect(19,11,16,16,'#bdc4c6')+rect(21,13,12,12,'#29303e')+repeat(4,i=>rect(39+i*3,4,2,30,i%2?acc:edge))+repeat(a.atx?4:2,i=>rect(5,36+i*6,32,2,i===0?'#ccd4db':edge))+rect(40,38,12,10,col)+text(m.facet||brand,27,h-3,5,ink)+'</g>'
 }else if(k==='cpu'){
  s='<g transform="rotate(-11 48 40)">'+rect(20,12,56,56,'#216664',3)+rect(23,15,50,50,'#91a1ad',4)+rect(25,17,46,46,'#d4dee5',4)+rect(25,17,46,4,acc)+text(brand,48,36,10,'#39434c')+text(m.title.split(' ').pop(),48,47,9,'#1a2739')+rect(23,61,3,3,'#ffc879')+'</g>'
 }else if(k==='ssd'||k==='ram'){
  let n=k==='ram'?Math.min(3,a.count||1):1
  s='<g transform="rotate(-14 48 40)">'+repeat(n,i=>{let x=8+4*i,y=29-(n-1)*9+16*i;return rect(x,y,74,24,base,2)+rect(x+3,y+2,68,17,col,2)+rect(x+3,y+1,68,rgb?4:2,acc)+rect(k==='ssd'?x:x+6,k==='ssd'?y+2:y+22,k==='ssd'?4:62,k==='ssd'?20:3,'#deba72')+text(brand,x+23,y+14,6,ink)+text(m.facet||tag,x+55,y+14,6,ink)})+'</g>'
 }else if(k==='psu'||k==='disk'&&a.hdd){
  s=rect(14,13,68,54,col,4)+rect(15,16,64,50,edge,2)+rect(16,17,62,47,base,2)+(a.hdd?rect(21,21,54,38,'#ced9e0')+text(brand,48,35,9,'#202633')+text(m.facet,48,49,8,'#202633'):blade(37,39,19,edge)+rect(60,20,14,38,acc)+text(a.watt||'ATX',67,42,6,'#172034'))+rect(21,62,55,2,acc)
 }else if(k==='fan'||k==='cooler'){
  if(a.aio){
   let n=(a.mm||240)>280?3:(a.mm||240)>140?2:1
   s='<path d="M14 22 Q-8 65 37 61 M14 26 Q1 60 37 55" stroke="'+edge+'" fill="none" stroke-width="3"/>'+rect(10,8,79,29,col,3)+repeat(n,i=>blade(49+(i-(n-1)/2)*25,22,11,rgb?acc:edge))+ring(48,57,13,base,acc,3)+text(brand,48,59,4.3,ink)
  }else{
   s=rect(21,12,54,54,edge,5)+rect(23,14,50,50,col,4)+blade(48,39,23,rgb?acc:edge,7+v%5)
   if(k==='cooler')s+=repeat(8,i=>rect(76,14+6*i,7,4,edge))+rect(31,66,35,3,'#daa47d')
   s+=text(brand,48,41,5,ink)
  }
 }else if(k==='disk')s=rect(18,10,60,60,col,4)+rect(22,16,52,47,base)+rect(23,17,50,6,acc)+text(brand,48,40,9,ink)+text(m.facet,48,53,8,ink)
 else s='<g transform="rotate(-35 48 40)">'+rect(4,37,82,6,edge)+rect(20,31,48,18,'#bdc9d7',3)+rect(24,32,37,16,base)+rect(19,28,3,24,acc)+rect(80,32,5,16,edge)+text(brand,43,42,6,'#f1f5fd')+'</g>'
 if(!['cpu','ram','ssd','disk','paste'].includes(k)){
  let badge=(k==='case'||k==='board'||k==='cooler'||k==='fan'||k==='psu'?tag:brand)||brand
  let tagSize=Math.min(66,Math.max(34,badge.length*4.4+8))
  s+=rect(48-tagSize/2,69,tagSize,11,'#122032',2)+text(badge,48,77,7.7,'#d9e6f5')
 }
 const result='<svg viewBox="0 0 96 80" aria-hidden="true">'+s+'</svg>'
 art.set(a,result);return result
}
const img=(src,eager=false)=>'<img crossorigin="anonymous" decoding="async" referrerpolicy="no-referrer" alt="" draggable="false" loading="'+(eager?'eager':'lazy')+'" src="'+src+'">'
export function miniature(a,eager=false){
 let src=pictureUrl(a)
 return '<span data-pic="'+a.id+'" class="miniature" title="Схематичная иконка">'+svg(a)+(src?img(src,eager):'')+'</span>'
}
export function listenPhotos(){
 document.addEventListener('load',e=>{
  const el=e.target.closest?.('.miniature')
  if(el&&e.target.naturalWidth>0){el.classList.add('real');el.title='Фото товара из DNS'}
 },true)
 document.addEventListener('error',e=>{
  if(e.target?.matches?.('img[crossorigin]')){
   const url=e.target.src
   e.target.removeAttribute('crossorigin');e.target.src=url;return
  }
  if(e.target?.matches?.('.picDock img'))e.target.closest('button').hidden=true
  if(e.target?.matches?.('.picZoom img'))e.target.closest('.picZoom').innerHTML='<p style="color:#394453">Фото DNS пока недоступно. Проверь подключение к интернету.</p>'
  if(e.target?.matches?.('.miniature img')){e.target.parentElement.classList.remove('real');e.target.parentElement.title='Схематичная иконка'}},true)
}
export function updatePictures(parts){
 for(let el of document.querySelectorAll('[data-pic]')){
  let a=parts[el.dataset.pic],src=pictureUrl(a)
  if(!src)continue
  let old=el.querySelector('img')
  if(!old)el.insertAdjacentHTML('beforeend',img(src,true))
  else if(old.src!==src)old.src=src
  el.closest('.option')?.querySelector('.photoLink')?.removeAttribute('hidden')
 }
}
