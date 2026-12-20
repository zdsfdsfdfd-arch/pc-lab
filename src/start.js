import {restore} from './sync'
import {readAttachments} from './mesh'
Promise.all([restore().catch(()=>{}),Promise.race([readAttachments(),new Promise(resolve=>setTimeout(resolve,800))])]).then(()=>import('./app'))
