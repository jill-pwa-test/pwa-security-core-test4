// Exercises the exact test-only hook against the copy-on-write Node model.
// No real browser, real IndexedDB, actual interruption or existing database access.
import {installModel} from './model/idb-model.mjs';import {CASES} from './interruption-plan.js';
installModel();globalThis.__rc5ModelOnly=true;
let pass=0,fail=0;
for(const caseId of CASES){
 let answer;globalThis.self={postMessage(v){answer=v}};
 await import('./interruption-worker.js?model='+caseId);
 await self.onmessage({data:{authorization:'RUN_CONTROLLED_FAULT',caseId}});
 const ok=answer?.allPassed===true&&answer?.actualControlledAbort===false&&answer?.scope==='NODE_TRANSACTION_MODEL';
 console.log(ok?'PASS':'FAIL',caseId,JSON.stringify(answer));if(ok)pass++;else{fail++;break}
}
console.log('DONE PASS',pass,'FAIL',fail,'PENDING',CASES.length-pass-fail,'MODEL ONLY');
process.exitCode=fail?1:0;
