const enc=new TextEncoder();
export const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
export const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
export function password(s){if(typeof s!=='string')throw Error('PASSWORD_FORMAT');s=s.normalize('NFC');if([...s].length<12||[...s].length>128||/^[\s]*$/.test(s)||/^(.)\1+$/u.test(s)||['password1234','123456789012','qwerty123456'].includes(s.toLowerCase()))throw Error('PASSWORD_FORMAT');return enc.encode(s)}
export function recovery(s){if(typeof s!=='string'||!/^[0-9a-fA-F\t\r\n -]+$/.test(s))throw Error('RECOVERY_FORMAT');s=s.replace(/[\t\r\n -]/g,'');if(s.length!==64)throw Error('RECOVERY_FORMAT');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))}
const identities=new WeakMap();
export const keyIdentity=k=>{const id=identities.get(k);if(!id)throw Error('KEY_ID');return id};
export async function importKey(b,extractable=false){const k=await crypto.subtle.importKey('raw',b,'AES-GCM',extractable,['encrypt','decrypt']);identities.set(k,hex(new Uint8Array(await crypto.subtle.digest('SHA-256',b))));return k}
export async function derive(s,salt){const p=password(s);try{const k=await crypto.subtle.importKey('raw',p,'PBKDF2',false,['deriveBits']);const raw=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},k,256));try{return await importKey(raw)}finally{raw.fill(0)}}finally{p.fill(0)}}
const aad=a=>enc.encode(JSON.stringify(['pwa-security-core',1,...a]));
export async function seal(k,b,a,reserve){const iv=reserve?await reserve(keyIdentity(k),b.byteLength):bytes(12);return {iv,cipher:new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(a),tagLength:128},k,b))}}
export async function open(k,v,a){if(!(v?.iv instanceof Uint8Array)||v.iv.length!==12||!(v.cipher instanceof Uint8Array)||v.cipher.length<16)throw Error("CIPHER_FORMAT");return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:v.iv,additionalData:aad(a),tagLength:128},k,v.cipher))}
export const encode=v=>enc.encode(JSON.stringify(v));
export const decode=b=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
