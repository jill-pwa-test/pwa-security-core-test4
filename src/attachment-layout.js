// Test candidate limits, not production capacity promises.
export const MAX_HEADS=1024;
export const MiB=1024**2, DEFAULT_LIMITS=Object.freeze({limit:32*MiB,fileLimit:8*MiB});
export const LEDGER='attachment-ledger-v2', PENDING='attachment-pending-v2';
export const emptyLedger=()=>({...DEFAULT_LIMITS,bytes:0,cipherBytes:0,count:0});
export function checkLimits({limit,fileLimit}){if(!Number.isSafeInteger(limit)||!Number.isSafeInteger(fileLimit)||fileLimit<1||limit<fileLimit||limit>32*MiB||fileLimit>8*MiB)throw Error('CAPACITY_SETTINGS');return {limit,fileLimit}}
export function ledger(v){if(!v)throw Error('CAPACITY_CORRUPT');checkLimits(v);if(!['bytes','cipherBytes','count'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0)||v.bytes>v.limit||v.count>MAX_HEADS)throw Error('CAPACITY_CORRUPT');return v}
export function plan(size){if(!Number.isSafeInteger(size)||size<0||size>8*MiB)throw Error('ATTACHMENT_LIMIT');const step=size>4*MiB?MiB:Math.max(1,size);return {step,parts:Math.ceil(size/step)}}
export function status(l,p){const reservedBytes=p?.size||0,ratio=(l.bytes+reservedBytes)/l.limit;return {...l,reservedBytes,reservedCipherBytes:p?.cipherBytes||0,ratio,warning:ratio>=.8,critical:ratio>=.9,limitReached:ratio>=1,pending:!!p}}
export const partKey=(id,token,index)=>['part',id,token,index];
export const partRange=(id,token)=>IDBKeyRange.bound(partKey(id,token,0),partKey(id,token,Number.MAX_SAFE_INTEGER));
export const headsRange=()=>IDBKeyRange.upperBound([],true); // only string head keys; chunk keys are arrays
export function validateHead(v){if(!v||typeof v.token!=='string'||!v.token||!Number.isSafeInteger(v.rev)||v.rev<1||!Number.isSafeInteger(v.cipherBytes)||v.cipherBytes<28||v.parts!==plan(v.size).parts||v.step!==plan(v.size).step||!v.meta||!(v.meta.iv instanceof Uint8Array)||v.meta.iv.length!==12||!(v.meta.cipher instanceof Uint8Array)||v.meta.cipher.length<16||v.meta.cipher.length>8192||v.cipherBytes!==v.size+28*v.parts+12+v.meta.cipher.length)throw Error('ATTACHMENT_FORMAT');return v}
export function reserve(l,p,old,size,cipherBytes){if(p)throw Error('ATTACHMENT_PENDING');if(!old&&l.count>=MAX_HEADS)throw Error('ATTACHMENT_COUNT_LIMIT');if(size>l.fileLimit)throw Error('ATTACHMENT_LIMIT');if(l.bytes+size>l.limit)throw Error('CAPACITY_LIMIT');if(old)validateHead(old);if(!Number.isSafeInteger(cipherBytes)||cipherBytes<28)throw Error('CAPACITY_CORRUPT')}
export function replaceLedger(l,old,next){const v={...l,bytes:l.bytes-(old?.size||0)+(next?.size||0),cipherBytes:l.cipherBytes-(old?.cipherBytes||0)+(next?.cipherBytes||0),count:l.count-(old?1:0)+(next?1:0)};return ledger(v)}

export function audit(l,entries){let bytes=0,cipherBytes=0;for(const [id,h] of entries){if(typeof id!=='string')throw Error('CAPACITY_CORRUPT');validateHead(h);if(h.size>l.fileLimit)throw Error('CAPACITY_CORRUPT');bytes+=h.size;cipherBytes+=h.cipherBytes}if(bytes!==l.bytes||cipherBytes!==l.cipherBytes||entries.length!==l.count)throw Error('CAPACITY_CORRUPT')}

export function validatePending(l,p){if(!p)return;if(typeof p.id!=='string'||!p.id||typeof p.token!=='string'||!p.token||!(p.oldToken===null||typeof p.oldToken==='string')||!Number.isSafeInteger(p.expectedRevision)||p.expectedRevision<0||p.parts!==plan(p.size).parts||!Number.isSafeInteger(p.written)||p.written<0||p.written>p.parts||!Number.isSafeInteger(p.cipherBytes)||p.cipherBytes<p.size+28*(p.parts+1)||p.cipherBytes>p.size+28*p.parts+8204||p.size>l.fileLimit||l.bytes+p.size>l.limit)throw Error('CAPACITY_CORRUPT')}
