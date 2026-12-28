// Bounded, non-sensitive ZIP read diagnostics. Never coerce an invalid input.
import {LIMITS} from './backup-capacity.js';
const details=new WeakMap();
const stages=new Set(['ZIP_READER','ZIP_WRITER','FILE_FINGERPRINT','INSPECT_TARGET','VALIDATE_TARGET','SAFETY_HEADER','SAFETY_FINGERPRINT','SAFETY_SCAN','PREPARE_TARGET_SCAN','COMMIT_SAFETY','DIAGNOSTIC_TARGET','DIAGNOSTIC_SAFETY']);
function failure(code,reason,stage,expected,actual){
 const e=Error(code);const v={reason,stage};
 if(Number.isSafeInteger(expected)&&expected>=0)v.expectedBytes=expected;
 if(Number.isSafeInteger(actual)&&actual>=0)v.actualBytes=actual;
 details.set(e,Object.freeze(v));return e;
}
export function zipWriteLimit(){return failure('ZIP_LIMIT','ZIP_TOO_LARGE','ZIP_WRITER',LIMITS.zip)}
export function zipInputSize(file,stage='ZIP_READER'){
 if(!(file instanceof Blob))throw failure('ZIP_LIMIT','NOT_BLOB',stage);
 const size=file.size;
 if(!Number.isSafeInteger(size)||size<0)throw failure('ZIP_LIMIT','INVALID_SIZE',stage);
 if(size<22)throw failure('ZIP_LIMIT','ZIP_TOO_SMALL',stage,22,size);
 if(size>LIMITS.zip)throw failure('ZIP_LIMIT','ZIP_TOO_LARGE',stage,LIMITS.zip,size);
 return size;
}
export async function zipSlice(file,size,start,length,stage='ZIP_READER'){
 const now=zipInputSize(file,stage);
 if(now!==size)throw failure('ZIP_LIMIT','FILE_SIZE_CHANGED',stage,size,now);
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(length)||start<0||length<0||start+length>size)throw failure('ZIP_RANGE','OUT_OF_RANGE',stage);
 let bytes;
 try{bytes=new Uint8Array(await file.slice(start,start+length).arrayBuffer())}
 catch{throw failure('ZIP_READ_FAILED','SLICE_READ_FAILED',stage,length)}
 if(bytes.byteLength!==length)throw failure('ZIP_RANGE','READ_LENGTH_MISMATCH',stage,length,bytes.byteLength);
 const after=zipInputSize(file,stage);if(after!==size)throw failure('ZIP_LIMIT','FILE_SIZE_CHANGED',stage,size,after);
 return bytes;
}
export function zipDiagnostic(error){return details.get(error)??null}
export async function withZipStage(stage,fn){
 if(!stages.has(stage))throw Error('DIAGNOSTIC_STAGE');
 try{return await fn()}catch(e){const d=details.get(e);if(d)details.set(e,Object.freeze({...d,operation:stage}));throw e}
}
