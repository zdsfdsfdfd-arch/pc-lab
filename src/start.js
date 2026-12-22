import {restore} from './sync'
import {readAttachments} from './mesh'
Promise.all([restore().catch(()=>{}),Promise.race([readAttachments(),new Promise(resolve=>setTimeout(resolve,800))])]).then(()=>import('./app')).then(()=>document.getElementById('siteStart')?.remove()).catch(error=>{
 console.error(error)
 const hint=document.getElementById('siteHint')
 if(hint)hint.textContent='Не удалось открыть мастерскую. Обнови страницу или открой её в браузере с WebGL 2.'
})
