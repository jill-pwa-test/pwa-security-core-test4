// Read-only status: no persist() permission request, no storage writes.
export async function storagePersistence(storage=globalThis.navigator?.storage){
 let persisted=null;
 try{if(typeof storage?.persisted==='function'){const value=await storage.persisted();if(typeof value==='boolean')persisted=value}}catch{}
 return {persisted,guaranteed:false,backupReminder:true,status:persisted===true?'PERSISTED':persisted===false?'NOT_PERSISTED':'UNKNOWN'};
}
