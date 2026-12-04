// Persistent directory handle; no secrets are stored in IndexedDB.
function db(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("linkcrawler-folder",1);
  req.onupgradeneeded=()=>req.result.createObjectStore("settings");
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
}
async function access(mode,action){
 const d=await db();
 try{return await new Promise((resolve,reject)=>{
  const tx=d.transaction("settings",mode);
  const req=action(tx.objectStore("settings"));
  tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Folder setting transaction aborted"));
 });}finally{d.close();}
}
export const getFolder=()=>access("readonly",s=>s.get("watchFolder"));
export const setFolder=handle=>access("readwrite",s=>s.put(handle,"watchFolder"));
export const forgetFolder=()=>access("readwrite",s=>s.delete("watchFolder"));
export function jobFilename(stamp=Date.now(),nonce=crypto.randomUUID()){
 return "batch-"+stamp+"-"+nonce+".crawljob";
}
export async function writeJob(folder,json,filename=jobFilename()){
 if(!folder||folder.kind!=="directory")throw Error("Choose the JD2 Folder Watch directory first.");
 if(await folder.queryPermission({mode:"readwrite"})!=="granted")throw Error("Folder write permission is missing. Grant access again.");
 if(!/^batch-\d+-[a-f0-9-]+\.crawljob$/i.test(filename))throw Error("Invalid job filename.");
 // The file is empty until createWritable().close() commits its swap file.
 // JD2 Folder Watch explicitly ignores zero-length files.
 const file=await folder.getFileHandle(filename,{create:true});
 let stream;
 try{
  stream=await file.createWritable({keepExistingData:false});
  await stream.write(json);
  await stream.close();
 }catch(e){
  try{await stream?.abort();}catch{}
  try{await folder.removeEntry(filename);}catch{}
  throw e;
 }
 // JD2 may already move the completed file, so don't reopen it after close().
 return {filename,folder:folder.name};
}
