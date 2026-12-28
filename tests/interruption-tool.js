import {CASES,modelTrial} from './interruption-plan.js';
const $=id=>document.getElementById(id);for(const id of CASES){const o=document.createElement('option');o.value=id;o.textContent=id;$('case').append(o)}
let busy=false,stopped=false;
const paint=()=>{$('run').disabled=busy||stopped||$('ack').value!=='RUN_CONTROLLED_FAULT';$('model').disabled=busy;$('case').disabled=busy;$('ack').disabled=busy||stopped};
$('ack').oninput=paint;$('model').onclick=()=>{$('out').textContent=JSON.stringify(CASES.map(modelTrial),null,2)};
$('run').onclick=()=>{if($('run').disabled)return;const caseId=$('case').value;if(!confirm('已另行取得本次實際交易中斷授權？僅建立獨立虛擬資料庫。'))return;busy=true;$('ack').value='';paint();let worker;const finish=v=>{if(!busy)return;busy=false;if(!v.allPassed)stopped=true;$('out').textContent=JSON.stringify(v,null,2);worker?.terminate();paint()};try{worker=new Worker('./interruption-worker.js',{type:'module'});worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish({allPassed:false,error:'WORKER_FAILED_STOP'});worker.postMessage({authorization:'RUN_CONTROLLED_FAULT',caseId})}catch{finish({allPassed:false,error:'WORKER_UNAVAILABLE_STOP'})}};
paint();
