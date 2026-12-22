// Catalogue values always stay in roubles. Both cross rates come from
// the same publication, including when the workshop is opened offline.
export const source='https://cbu.uz/ru/arkhiv-kursov-valyut/json/'
const codes={RUB:'₽',USD:'$',UZS:'сум'}
const storage='pcLab.money.v1'
const fallback={day:'2026-12-22',rub:145.39,usd:12071.14}
const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>0
function validRates(x){
 return /^\d{4}-\d{2}-\d{2}$/.test(x?.day)&&valid(x.rub)&&valid(x.usd)&&Number.isFinite(Date.parse(x.day))
}
export function parseRates(data){
 if(!Array.isArray(data))return
 const [r,u]=['RUB','USD'].map(code=>data.find(p=>p.Ccy===code))
 if(!r||!u||!r.Date||r.Date!==u.Date||![r,u].every(p=>valid(+p.Rate)&&valid(+p.Nominal)))return
 const value={day:r.Date.split('.').reverse().join('-'),rub:+r.Rate/+r.Nominal,usd:+u.Rate/+u.Nominal}
 if(validRates(value))return value
}
let rates=fallback,currency='RUB'
try{
 const saved=JSON.parse(localStorage.getItem(storage))
 if(Object.hasOwn(codes,saved?.currency))currency=saved.currency
 if(validRates(saved?.rates)&&saved.rates.day>=fallback.day)rates=saved.rates
}catch{}
function save(){try{localStorage.setItem(storage,JSON.stringify({rates,currency}))}catch{}}
const rate=code=>code==='USD'?rates.rub/rates.usd:code==='UZS'?rates.rub:1
export const symbol=()=>codes[currency]
export function fromRub(n,code=currency){
 const k=code==='USD'?100:1
 return Math.round(n*rate(code)*k)/k
}
export function toRub(n,code=currency){return Number(n)/rate(code)}
export function money(n,code=currency){
 if(n==null||!Number.isFinite(n))return 'Нет цены'
 const decimals=code==='USD'?2:0
 return fromRub(n,code).toLocaleString('ru-RU',{minimumFractionDigits:decimals,maximumFractionDigits:decimals})+' '+codes[code]
}
export const rateNote=()=> 'ЦБ Узбекистана · '+rates.day.split('-').reverse().join('.')+' · 1 ₽ = '+rates.rub.toLocaleString('ru-RU')+' сум · 1 $ = '+rates.usd.toLocaleString('ru-RU')+' сум'
export function initCurrency(updated){
 const input=document.querySelector('#currency')
 const display=()=>{
  document.body.dataset.money=currency
  input.value=currency
  input.title='Валюта цен · '+rateNote()
 }
 const change=(code,next)=>{
  const old=rate(currency)
  currency=code;rates=next;save();display()
  updated(old)
 }
 display()
 input.addEventListener('change',()=>{if(Object.hasOwn(codes,input.value))change(input.value,rates)})
 const refresh=async()=>{
  if(!navigator.onLine||rates.day>=new Date().toISOString().slice(0,10))return
  try{
   const res=await fetch(source,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7500)})
   if(!res.ok)return
   const next=parseRates(await res.json())
   if(next&&next.day>rates.day)change(currency,next)
  }catch{} // Cached rates remain dated in the price information dialog.
 }
 refresh()
 window.addEventListener('online',refresh)
 setInterval(refresh,6*3600000)
}
