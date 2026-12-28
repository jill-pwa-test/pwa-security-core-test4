import {diagnoseFiles} from './file-diagnostics.js';
const $=id=>document.getElementById(id),fields=['source','target','safety','confirm'];let busy=false;
const paint=()=>{$('run').disabled=busy||!$('confirm').checked||!$('source').value.trim()||!$('target').files[0]||!$('safety').files[0];for(const id of fields)$(id).disabled=busy};
for(const id of fields)$(id).addEventListener('change',paint);
$('run').onclick=async()=>{if(busy||$('run').disabled)return;const inputs={target:$('target').files[0],safety:$('safety').files[0],sourceId:$('source').value.trim(),confirmed:$('confirm').checked};busy=true;paint();try{$('out').textContent=JSON.stringify(await diagnoseFiles(inputs),null,2)}catch(e){$('out').textContent='STOP: '+(e.message==='VIRTUAL_CONFIRMATION_REQUIRED'?e.message:'DIAGNOSTIC_FAILED')}finally{busy=false;paint()}};
paint();
