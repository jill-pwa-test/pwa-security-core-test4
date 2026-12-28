// Test-only dedicated worker. Never imported by production/core modules.
// Do not invoke without separate explicit authorization to run controlled aborts.
import {SecurityCore} from '../src/core.js';
import {CASES} from './interruption-plan.js';
import {connect,read,tx,ACTIVE,BASE} from '../src/storage.js';
import {digest} from '../src/backup-format.js';
import {encode} from '../src/crypto.js';
const ACK='RUN_CONTROLLED_FAULT';
const modelOnly=typeof process!=='undefined'&&process.release?.name==='node'&&globalThis.__rc5ModelOnly===true;
const dedicated=typeof DedicatedWorkerGlobalScope!=='undefined'&&self instanceof DedicatedWorkerGlobalScope;
if(!dedicated&&!modelOnly)throw Error('WORKER_SCOPE_REQUIRED');
const normalize=v=>v instanceof Uint8Array?Array.from(v):Array.isArray(v)?v.map(normalize):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,normalize(v[k])])):v;
const fingerprint=v=>digest(encode(normalize(v)));
async function baseline(db){
 return {active:(await read(db,'metadata',ACTIVE))??BASE,credentials:await fingerprint(await read(db,'credentials','main')),state:await fingerprint(await read(db,'securityState','main')),history:await tx(db,['history'],'readonly',t=>t.count('history',n=>t.result(n)),true),records:await tx(db,['encryptedRecords'],'readonly',t=>t.entries('encryptedRecords',v=>t.result(v)),true).then(fingerprint),attachments:await tx(db,['encryptedAttachments'],'readonly',t=>t.entries('encryptedAttachments',v=>t.result(v)),true).then(fingerprint)};
}
function isPoint(caseId,store,value,key){
 const job=store==='migrationState'&&typeof key==='string'&&key.startsWith('restore:');
 switch(caseId){
 case 'before-staging':return job&&value?.state==='STAGING';
 case 'prepare-record':return store==='datasetRecords';
 case 'prepare-attachment-part':return store==='datasetAttachments'&&Array.isArray(key?.[1]);
 case 'prepare-attachment-head':return store==='datasetAttachments'&&typeof key?.[1]==='string';
 case 'prepare-ready':return job&&value?.state==='READY';
 case 'commit-before-pointer':case 'commit-after-pointer':return store==='metadata'&&key===ACTIVE;
 default:return false;
 }
}
let used=false;
self.onmessage=async({data})=>{
 if(used||data?.authorization!==ACK||!CASES.includes(data?.caseId)){self.postMessage({allPassed:false,error:'AUTHORIZATION_OR_CASE'});return}
 used=true;const caseId=data.caseId,core=new SecurityCore('rc5-interrupt-'+crypto.randomUUID(),{host:'rc5-interruption',policy:'REQUIRED',validateRecord:(k,v)=>k==='public:r'&&Number.isSafeInteger(v?.n),validateAttachment:(k,v)=>k==='public:a'&&v.type==='text/plain'});
 const p='virtual-interrupt-only-'+crypto.randomUUID(),r=core.generateRecoveryKey(),backupPassword='virtual-backup-'+crypto.randomUUID();
 let db,hit=0,failed=false;
 try{
  // No supplied identity or files. Fresh strict new fixture only.
  await core.initialize({intent:'new'});await core.createAccount({name:'virtual fault fixture',password:p,confirmation:p,recoveryKey:r,recoveryConfirmation:r});await core.unlock(p);
  await core.secureWrite('public:r',{n:1},0);await core.secureAttachmentWrite('public:a',new Blob(['virtual sample'],{type:'text/plain'}),0);
  const target=await core.createBackup({mode:'encrypted',password:backupPassword});
  await core.secureWrite('public:r',{n:2},1);const safety=await core.createBackup({mode:'encrypted',password:backupPassword,safety:true});
  db=await connect(core.name,{intent:'existing'});const before=await baseline(db);
  const args={password:backupPassword,masterPassword:p,recoveryKey:r,savedSafetyFile:safety.blob,safetyPassword:backupPassword};
  let candidate;if(caseId.startsWith('commit-'))candidate=await core.prepareRestore(target.blob,args);
  const proto=IDBObjectStore.prototype,original=proto.put;
  proto.put=function(value,key){if(this.transaction.db.name===core.name&&hit===0&&isPoint(caseId,this.name,value,key)){hit++;if(caseId==='commit-after-pointer')original.call(this,value,key);this.transaction.abort();throw Error('INT_INJECTED')}return original.call(this,value,key)};
  try{if(candidate)await core.commitRestore({token:candidate.token,confirm:true,savedSafetyFile:safety.blob});else await core.prepareRestore(target.blob,args)}
  catch{failed=true}finally{proto.put=original}
  const after=await baseline(db),jobs=await core.getOperationStatus();
  const value=await core.secureRead('public:r'),attachment=await core.secureAttachmentRead('public:a');
  const expected=caseId==='before-staging'?[]:caseId.startsWith('commit-')?['READY']:['STAGING'];
  const checks={injectionHitExactlyOnce:hit===1,operationRejected:failed,baselineUnchanged:JSON.stringify(before)===JSON.stringify(after),activeBase:after.active===BASE,currentRecordMatches:value?.value.n===2&&value.revision===2,attachmentMatches:await attachment?.blob.text()==='virtual sample',candidateStateMatches:JSON.stringify(jobs.map(j=>j.state))===JSON.stringify(expected)};
  self.postMessage({caseId,fixture:core.name,checks,allPassed:Object.values(checks).every(Boolean),actualControlledAbort:!modelOnly,scope:modelOnly?'NODE_TRANSACTION_MODEL':'DEDICATED_WORKER_INDEXEDDB',fixtureRetained:true});
 }catch(e){self.postMessage({caseId,fixture:core.name,allPassed:false,error:/^[A-Z0-9_]+$/.test(e.message)?e.message:'CONTROLLED_TEST_FAILED',fixtureRetained:true})}finally{db?.close()}
};
