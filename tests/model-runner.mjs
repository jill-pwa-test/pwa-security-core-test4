import {installModel} from './model/idb-model.mjs';import fs from 'node:fs/promises';
installModel();const out={textContent:''},run={disabled:false},buttons=[1,2,3,4].map(x=>({dataset:{batch:String(x)},disabled:false}));globalThis.document={hidden:false,addEventListener(){},querySelector(s){return s==='#out'?out:run},querySelectorAll(s){return s==='[data-batch]'||s==='button'?buttons:[]}};
let failed=0;const log=s=>console.log(s);const mode=process.argv[2]||'all';
if(mode==='all'||mode==='regression'){
 const html=await fs.readFile(new URL('./browser.html',import.meta.url),'utf8');const script=html.match(/<script type=module>([\s\S]+)<\/script>/)[1].replace("'../src/core.js'",JSON.stringify(new URL('../src/core.js',import.meta.url).href));await import('data:text/javascript,'+encodeURIComponent(script));await run.onclick();log('MODEL regression\n'+out.textContent);if(!out.textContent.includes('DONE 15')||out.textContent.includes('FAIL'))failed++;
 await import('./special.js');for(const b of buttons){await b.onclick();log('MODEL special '+b.dataset.batch+'\n'+out.textContent);if(!out.textContent.includes('FAIL 0'))failed++}
}
if(mode==='all'||mode==='attachments'){const {runBatch}=await import('./attachments.js');for(const i of [1,2,3]){log('MODEL attachment batch '+i);const result=await runBatch(i,log);failed+=result.fail}}
console.log('MODEL ONLY, not real IndexedDB/browser, failed groups/cases:',failed);process.exitCode=failed?1:0;
