export const PREFIX='security-core-test4:';
export function databaseName(name){if(typeof name!=='string'||!name.length)throw Error('TEST_DB_NAME');return name.startsWith(PREFIX)?name:PREFIX+name}
export function assertDatabaseName(name){if(typeof name!=='string'||!name.startsWith(PREFIX)||name.length===PREFIX.length)throw Error('TEST_DB_SCOPE');return name}
export function legacyName(path){if(typeof path!=='string'||!/^\/virtual-test4-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(path))throw Error('LEGACY_TEST_SCOPE');return PREFIX+'legacy:'+path}
export const storageKey=key=>PREFIX+key;
