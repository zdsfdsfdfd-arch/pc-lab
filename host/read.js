(()=>{
 const txt=n=>(n?.innerText||n?.textContent||'').replace(/\s+/g,' ').trim()
 const first=(s,r=document)=>r.querySelector(s)
 const money=n=>{
  if(!n)return 0
  let t=n.getAttribute('content')||[...n.childNodes].filter(x=>x.nodeType===3).map(x=>x.nodeValue).join('')
  if(!/\d/.test(t))t=txt(n)
  let p=t.match(/(\d[\d \u00a0\u202f]*)\s*₽/)?.[1]||t.match(/^\s*(\d[\d \u00a0\u202f]*)(?:\.00)?\s*$/)?.[1]
  return p?Number(p.replace(/\s/g,'')):0
 }
 let city=txt(first('.city-select__name,.city-select__city-text,.city-select__current,[data-role=city-select],.city-select__city')).slice(0,65)
 if(!city)city=document.body.innerText.match(/^\s*(?:Ru\s+)?([А-ЯЁ][а-яёА-Я\- ]{1,42})\s*\n(?:DNS Видео|Магазины)/)?.[1]?.trim()||''
 function picture(el){
  const img=first(el===document?'.product-images-slider__img,.product-images-slider img,.product-images img,img[itemprop="image"]':'.catalog-product__image img,picture img,img[data-src]',el)
  const sources=img?.closest('picture')?.querySelectorAll('source')||[]
  const urls=[img?.currentSrc,img?.dataset.src,img?.src,el===document?first('meta[property="og:image"]')?.content:'',...[...sources].map(n=>n.dataset.srcset||n.srcset)]
  if(el===document){
   for(const n of document.querySelectorAll('.product-images-slider source, .product-images-slider img, [itemprop="image"]'))urls.push(n.srcset,n.src,n.content,n.dataset.srcset,n.dataset.src)
  }
  const size=a=>Number(a.match(/\/fit\/(\d+)/)?.[1]||0)
  return urls.flatMap(s=>String(s||'').split(',')).map(s=>s.trim().split(/\s+/)[0]).filter(a=>a.startsWith('https://c.dns-shop.ru/thumb/')&&size(a)>0&&size(a)<=900).sort((a,b)=>size(b)-size(a))[0]||''
 }
 let items=[],details=location.pathname.startsWith('/product/')
 if(details){
  let title=txt(first('h1')),price=money(first('.product-buy__price,.product-buy__price-current,[itemprop="price"]'))
  if(!price)for(let tag of document.querySelectorAll('script[type="application/ld+json"]'))try{let x=JSON.parse(tag.textContent);if(x['@type']==='Product')price=+x.offers?.price||0}catch{}
  if(title&&(price||picture(document)))items.push({url:location.origin+location.pathname,title,price,photo:picture(document),desc:txt(first('.product-characteristics,.product-card-description__specs,.product-card-description__text')).slice(0,2300)})
 }else for(let node of document.querySelectorAll('.catalog-product,[data-id=product],.product-card[data-product]')){
  let a=first('a.catalog-product__name',node)||first('a[href*="/product/"]',node)
  if(!a)continue
  let title=txt(first('.catalog-product__name',node))||txt(a),price=money(first('.product-buy__price,.product-buy__price-current,[itemprop="price"]',node))
  if(!title)title=node.innerText.split('\n')[0]
  if(!price)price=Number(node.innerText.match(/(?:^|\n)([\d \u00a0\u202f]+)\s*₽/m)?.[1]?.replace(/\s/g,''))||0
  if(title)items.push({url:a.href.split('?')[0],title,price,photo:picture(node),desc:txt(node).slice(0,690)})
 }
 const counts=document.title.match(/страница\s+(\d+)\s+из\s+(\d+)/i),cur=Number(counts?.[1]||new URL(location.href).searchParams.get('p')||1)
 let next=[...document.querySelectorAll('a[href*="p="]')].some(a=>a.pathname===location.pathname&&Number(new URL(a.href).searchParams.get('p'))===cur+1)
 if(counts)next=cur<Number(counts[2])
 return {items,next,city,details,path:location.pathname,page:cur}
})()
