import {assertDatabaseName} from './test-environment.js';
// V2 adds candidate/active dataset namespaces. V1 stores and keys remain intact.
export const STORES=['accounts','credentials','securitySettings','rateLimits','securityState','encryptedRecords','encryptedAttachments','cryptoMetadata','migrationState','metadata','datasetRecords','datasetAttachments','history'];
export const ACTIVE='active-dataset-v2', BASE='base';
const virtual={encryptedRecords:'datasetRecords',encryptedAttachments:'datasetAttachments'};
export const datasetRange=id=>IDBKeyRange.bound([id],[id+'\0'],false,true);
// 'compat' preserves the existing API and explicit V1→V2 fixture path.
// Interactive callers must distinguish new from expected-existing; never upgrade or create in existing mode.
export async function connect(name,{intent='compat'}={}){
 name=assertDatabaseName(name);if(!['compat','existing','new'].includes(intent))throw Error('DB_INTENT');
 if(intent!=='compat'&&typeof indexedDB.databases==='function'){
  let list;try{list=await indexedDB.databases()}catch{throw Error('DB_INVENTORY_UNAVAILABLE')}
  const found=list.find(d=>d.name===name);
  if(intent==='existing'&&!found)throw Error('DB_MISSING');
  if(intent==='new'&&found)throw Error('DB_ALREADY_EXISTS');
  if(intent==='existing'&&found.version!==2)throw Error('DB_SCHEMA_UNSUPPORTED');
 }
 return new Promise((resolve,reject)=>{
  const r=intent==='existing'?indexedDB.open(name):indexedDB.open(name,2);let settled=false,created=false,failure;
  const fail=e=>{if(!settled){settled=true;reject(e)}};
  r.onupgradeneeded=e=>{
   if(settled||intent==='existing'||intent==='new'&&e.oldVersion!==0){
    failure=Error(intent==='existing'?'DB_MISSING':intent==='new'?'DB_ALREADY_EXISTS':'DB_BLOCKED');
    r.transaction.abort();return;
   }
   created=e.oldVersion===0;
   for(const store of STORES)if(!r.result.objectStoreNames||!r.result.objectStoreNames.contains(store))r.result.createObjectStore(store);
  };
  r.onerror=()=>fail(failure||r.error||Error('DB_OPEN_FAILED'));
  r.onblocked=()=>fail(Error('DB_BLOCKED'));
  r.onsuccess=()=>{
   const db=r.result;
   if(settled){db.close();return}
   if(intent==='new'&&!created){db.close();fail(Error('DB_ALREADY_EXISTS'));return}
   if(intent!=='compat'&&(db.version!==2||db.objectStoreNames.length!==STORES.length||STORES.some(s=>!db.objectStoreNames.contains(s)))){
    db.close();fail(Error('DB_SCHEMA_UNSUPPORTED'));return;
   }
   db.onversionchange=()=>db.close();settled=true;resolve(db);
  };
 });
}
export function tx(db,stores,mode,work,physical=false){return new Promise((resolve,reject)=>{const mapped=!physical&&stores.some(s=>virtual[s]), names=[...new Set([...stores,...(mapped?['metadata',...stores.filter(s=>virtual[s]).map(s=>virtual[s])]:[])])],t=db.transaction(names,mode);let result,failure,active=BASE;t.oncomplete=()=>resolve(result);t.onabort=()=>reject(failure||t.error||Error('ABORT'));t.onerror=()=>{};
const isMapped=s=>active!==BASE&&virtual[s];const store=s=>t.objectStore(isMapped(s)?virtual[s]:s);const key=(s,k)=>isMapped(s)?[active,k]:k;
const range=(s,r)=>{if(!isMapped(s))return r;if(r===undefined)return datasetRange(active);if(!(r instanceof IDBKeyRange))return key(s,r);const lo=r.lower??r.lo,hi=r.upper??r.hi;return IDBKeyRange.bound(lo===undefined?[active]:[active,lo],hi===undefined?[active+'\0']:[active,hi],lo===undefined?false:(r.lowerOpen??r.loOpen),hi===undefined?true:(r.upperOpen??r.hiOpen))};
const cursor=(s,fn,r,keys)=>{const out=[],q=keys?store(s).openKeyCursor(range(s,r)):store(s).openCursor(range(s,r));q.onsuccess=()=>{try{const c=q.result;if(c){const k=isMapped(s)?c.key[1]:c.key;out.push(keys?k:[k,c.value]);c.continue()}else fn(out)}catch(e){api.fail(e)}}};
const api={keys(s,fn,r){cursor(s,fn,r,true)},entries(s,fn,r){cursor(s,fn,r,false)},count(s,fn,r){const q=store(s).count(range(s,r));q.onsuccess=()=>{try{fn(q.result)}catch(e){api.fail(e)}}},get(s,k,fn){const q=store(s).get(key(s,k));q.onsuccess=()=>{try{fn(q.result)}catch(e){api.fail(e)}}},put(s,k,v){store(s).put(v,key(s,k))},del(s,k){store(s).delete(k instanceof IDBKeyRange?range(s,k):key(s,k))},result(v){result=v},fail(e){failure=e;try{t.abort()}catch{}}};
const start=()=>{try{work(api)}catch(e){api.fail(e)}};if(mapped){const q=t.objectStore('metadata').get(ACTIVE);q.onsuccess=()=>{active=q.result??BASE;if(typeof active!=='string'||!active){api.fail(Error('DATASET_FORMAT'));return}start()}}else start()})}
export const read=(db,s,k)=>tx(db,[s],'readonly',a=>a.get(s,k,v=>a.result(v)));
