// Suppress known broken or transient shopping thumbnails; no fake substitute.
export function safeProductImage(value:unknown):string|null{
 if(typeof value!=='string'||!value.trim())return null;
 if(value.startsWith('/')&&!value.startsWith('//'))return value;
 try{const u=new URL(value);if(u.protocol!=='https:')return null;
 if(/^encrypted-tbn\d*\.gstatic\.com$/i.test(u.hostname))return null;
 if((u.hostname==='www.coca-cola.com'||u.hostname==='coca-cola.com')&&/coca-cola-original-250ml\.png$/i.test(u.pathname))return null;
 return u.href;}catch{return null;}
}
export function displayProductName(name:string):string{
 return /^britania\s+marie\s+gold$/i.test(name.trim())?'Britannia Marie Gold':name;
}
