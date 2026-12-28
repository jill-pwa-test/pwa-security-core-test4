// Independent virtual-file diagnostic: never opens IndexedDB or calls SecurityCore.
import {inspect,scan,fileFingerprint} from '../src/backup.js';
import {policy} from '../src/backup-policy.js';
import {zipDiagnostic,withZipStage} from '../src/backup-input.js';
const valid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
const p=policy({host:'test4-manual',policy:'REQUIRED',validateRecord:(k,v)=>k==='public:r'&&Number.isSafeInteger(v?.n),validateAttachment:(k,v)=>['public:a','public:large'].includes(k)&&['','text/plain','application/octet-stream'].includes(v.type)});
export async function diagnoseFiles({target,safety,sourceId,confirmed}={}){
 if(confirmed!==true||!valid(sourceId))throw Error('VIRTUAL_CONFIRMATION_REQUIRED');
 const results=[];let stage='INPUT';
 const run=async(label,fn)=>{stage=label;const result=await fn();results.push({stage:label,passed:true,...result});return result};
 try{
  const files=[['TARGET',target],['SAFETY',safety]];
  for(const [label,file] of files){
   await run(label+'_INPUT',async()=>{if(!(file instanceof Blob))throw Error('INVALID_INPUT');return {size:file.size,isBlob:true,isFile:typeof File!=='undefined'&&file instanceof File}});
  }
  const first={};
  for(const [label,file] of files)first[label]=(await run(label+'_FINGERPRINT',async()=>({fingerprint:await fileFingerprint(file)}))).fingerprint;
  for(const [label,file] of files)await run(label+'_HEADER',async()=>{const {h}=await withZipStage('DIAGNOSTIC_'+label,()=>inspect(file,p.host));if(h.kind!=='backup'||h.mode!=='encrypted')throw Error('DIAGNOSTIC_BACKUP_KIND');return {id:h.id,mode:h.mode}});
  // Core performs safety scan before target scan during preparation.
  for(const [label,file] of [...files].reverse())await run(label+'_SCAN',async()=>{const result=await withZipStage('DIAGNOSTIC_'+label,()=>scan(file,{policy:p,password:'virtual-backup-'+sourceId}));return {id:result.id,records:result.records,attachments:result.attachments,bytes:result.bytes}});
  for(const [label,file] of files)await run(label+'_REPEAT',async()=>{const matches=first[label]===await fileFingerprint(file);if(!matches)throw Error('FILE_CHANGED');return {matches}});
  return {allPassed:true,results,scope:'READ_ONLY_FILES_NOT_RESTORE_ELIGIBILITY'};
 }catch(e){const diagnostic=zipDiagnostic(e);return {allPassed:false,results,failure:{stage,code:/^[A-Z0-9_]+$/.test(e.message)?e.message:'READ_OR_CRYPTO_FAILED',...(diagnostic?{diagnostic}:{})},scope:'READ_ONLY_FILES_NOT_RESTORE_ELIGIBILITY'}}
}
