export const MiB=1024**2;
export const LIMITS=Object.freeze({file:8*MiB,attachments:32*MiB,records:8*MiB,total:40*MiB,zip:64*MiB,entries:4096,chunk:MiB});
export async function capacity(extra=0){if(!Number.isSafeInteger(extra)||extra<0)throw Error('CAPACITY');let estimate=null;try{estimate=await globalThis.navigator?.storage?.estimate()}catch{}const free=Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage)?Math.max(0,estimate.quota-estimate.usage):null;if(free!==null&&extra>free)throw Error('CAPACITY_LIMIT');return {limits:LIMITS,estimate,free,required:extra,guaranteed:false}}
