import {fetchCatalog} from "./catalog.js";
import {parse,classify,buildJobs} from "./parser.js";
import {jobDownloadOptions,validJobPath} from "./export.js";
const KEY="basket";
const fresh=()=>({active:false,web:true,clipboard:true,epoch:0,tab:null,links:[],passwords:[],duplicates:0,exportStatus:null,clipboardHealth:"Off",webHealth:"Off",rules:{allow:[],block:[],jdHosts:[]},catalogEnabled:false,catalogStatus:"Not synced"});
async function load(){return (await chrome.storage.session.get(KEY))[KEY]||fresh();}
async function refreshCatalog(s){
 try{
  const domains=await fetchCatalog();
  s.rules.jdHosts=domains;s.catalogEnabled=true;s.catalogStatus=domains.length+" JD2 plugin domains · synced";
  await chrome.storage.local.set({rules:s.rules,catalogEnabled:true});
  for(const l of s.links){if(l.type==="Unknown"&&classify(l.url,s.rules,l.label)==="Candidate")l.type="Candidate";}
 }catch{s.catalogStatus=(s.rules.jdHosts?.length||0)+" cached domains · JD2 unavailable";}
}
async function save(s){await chrome.storage.session.set({[KEY]:s});await chrome.action.setBadgeText({text:s.active?String(s.links.filter(l=>l.type!=="Unknown"&&!l.exported).length||"ON"):""});await chrome.action.setBadgeBackgroundColor({color:"#15803d"});}
let queue=Promise.resolve();
function enqueue(fn){const p=queue.then(fn);queue=p.catch(()=>{});return p;}
const origin=chrome.runtime.getURL("");
function isPanel(sender){return sender.url===origin+"panel.html"&&!sender.tab;}
function isOffscreen(sender){return sender.url===origin+"offscreen.html"&&!sender.tab;}
async function disconnect(tab){if(tab!==null)try{await chrome.tabs.sendMessage(tab,{type:"stop"});}catch{}}
async function syncWeb(s){
 const previous=s.tab;s.tab=null;
 if(previous!==null)await disconnect(previous);
 if(!s.active||!s.web){s.webHealth="Off";return;}
 try{
  const w=await chrome.windows.getLastFocused();
  if(!w.focused){s.webHealth="Chrome not focused";return;}
  const [t]=await chrome.tabs.query({active:true,windowId:w.id});
  if(!t?.id||!/^https?:\/\//.test(t.url||"")){s.webHealth="Restricted page";return;}
  try{await chrome.scripting.executeScript({target:{tabId:t.id,allFrames:true},files:["content.js"]});}
  catch{await chrome.scripting.executeScript({target:{tabId:t.id},files:["content.js"]});}
  s.tab=t.id;
  await chrome.tabs.sendMessage(t.id,{type:"start",epoch:s.epoch});
  s.webHealth="Scanning";
 }catch{s.tab=null;s.webHealth="No access to current page";}
}
async function syncClip(s){
 const exists=(await chrome.runtime.getContexts({contextTypes:["OFFSCREEN_DOCUMENT"],documentUrls:[origin+"offscreen.html"]})).length>0;
 if(s.active&&s.clipboard){
  try{
   if(!exists)await chrome.offscreen.createDocument({url:"offscreen.html",reasons:["CLIPBOARD"],justification:"Read system clipboard only during explicit collection sessions"});
   await chrome.runtime.sendMessage({target:"offscreen",type:"start",epoch:s.epoch});
   s.clipboardHealth="Starting";
  }catch{s.clipboardHealth="Unavailable; use manual paste";}
 }else{
  if(exists)await chrome.offscreen.closeDocument();
  s.clipboardHealth="Off";
 }
}
function merge(s,result,source){
 if(result.truncated)s.limitReached=true;
 for(const l of result.links){
  const found=s.links.find(x=>x.url===l.url);
  if(found){if(found.type==="Unknown"&&l.type!=="Unknown"){found.type=l.type;if(l.label)found.label=l.label;}if(!found.sources.includes(source)){found.sources.push(source);if(found.sources.length>10)found.sources.shift();s.duplicates++;}continue;}
  if(s.links.length>=3000&&l.type!=="Unknown"){const i=s.links.findIndex(x=>x.type==="Unknown"&&!x.selected&&!x.exported);if(i>=0)s.links.splice(i,1);}
  if(s.links.length<3000)s.links.push({...l,sources:[source],exported:false});else s.limitReached=true;
 }
 for(const p of result.passwords){
  const found=s.passwords.find(x=>x.value===p.value&&x.originalKind===p.kind&&x.source===source&&JSON.stringify(x.originalUrls)===JSON.stringify(p.urls));
  if(!found&&s.passwords.length<500)s.passwords.push({...p,id:crypto.randomUUID(),source,originalKind:p.kind,originalUrls:p.urls.slice()});
 }
}
async function handle(m,sender){
 const s=await load();
 if(m.type==="capture"){
  const web=sender.tab&&sender.tab.id===s.tab&&s.web;
  const clip=isOffscreen(sender)&&s.clipboard;
  if(!s.active||m.epoch!==s.epoch||(!web&&!clip))return;
  const source=clip?"Clipboard":(sender.tab.title||"Web").slice(0,120)+" · "+new URL(sender.url).hostname;
  merge(s,parse(m.payload||{},s.rules),source);await save(s);return;
 }
 if(m.type==="clipHealth"&&isOffscreen(sender)&&s.active&&s.clipboard&&m.epoch===s.epoch){
  s.clipboardHealth=m.ok?"Monitoring (experimental)":"Read unavailable; manual paste";await save(s);return;
 }
 if(!isPanel(sender))return;
 switch(m.type){
  case "get":return s;
  case "start":
   if(s.catalogEnabled)await refreshCatalog(s);
   s.active=true;s.epoch++;await save(s);await syncWeb(s);await syncClip(s);break;
  case "stop":
   s.active=false;s.epoch++;await save(s);await syncWeb(s);await syncClip(s);break;
  case "sources":
   s.web=!!m.web;s.clipboard=!!m.clipboard;s.epoch++;await save(s);await syncWeb(s);await syncClip(s);break;
  case "clear":
   s.links=[];s.passwords=[];s.duplicates=0;s.limitReached=false;s.exportStatus=null;break;
  case "manual":
   merge(s,parse({text:String(m.text||"")},s.rules),"Manual paste");break;
  case "link":
   {const l=s.links.find(x=>x.url===m.url);if(l){l.selected=!!m.selected;if(l.selected)l.exported=false;}}break;
  case "bulk":
   {const set=new Set(m.urls||[]);for(const l of s.links)if(set.has(l.url)){l.selected=!!m.selected;if(l.selected)l.exported=false;}}break;
  case "password":
   {const p=s.passwords.find(x=>x.id===m.id);if(p){
    if(typeof m.selected==="boolean")p.selected=m.selected;
    if(["archive","access","unknown"].includes(m.kind)){p.kind=m.kind;if(p.kind==="unknown")p.selected=false;}
    if(Array.isArray(m.urls))p.urls=m.urls.filter(u=>s.links.some(l=>l.url===u));
   }}break;
  case "deletePassword":s.passwords=s.passwords.filter(p=>p.id!==m.id);break;
  case "syncCatalog":
   s.catalogEnabled=true;await chrome.storage.local.set({catalogEnabled:true});await refreshCatalog(s);break;
  case "disableCatalog":
   s.catalogEnabled=false;s.rules.jdHosts=[];s.catalogStatus="Not synced";await chrome.storage.local.set({catalogEnabled:false,rules:s.rules});break;
  case "rules":
   s.rules={jdHosts:s.rules.jdHosts||[],allow:(m.allow||[]).map(x=>String(x).toLowerCase().trim()).filter(Boolean),block:(m.block||[]).map(x=>String(x).toLowerCase().trim()).filter(Boolean)};
   await chrome.storage.local.set({rules:s.rules});break;
  case "export":{
   const jobs=buildJobs(s,!!m.auto);
   if(!jobs.length)throw Error("Select at least one link.");
   const json=JSON.stringify(jobs,null,2);
   if(json.length>500000)throw Error("Batch too large; split the selection.");
   if(s.exportStatus?.state==="pending")throw Error("A previous export is still pending. Check Chrome downloads.");
   const id=await chrome.downloads.download(jobDownloadOptions(json));
   const urls=jobs.map(j=>j.text);
   s.exportStatus={state:"pending",id,count:urls.length,message:"Writing .crawljob…"};
   await chrome.storage.session.set({["job"+id]:urls});
   const [d]=await chrome.downloads.search({id});
   if(d&&["complete","interrupted"].includes(d.state))await finishExport(s,id,urls,d);
   await save(s);return {id,count:jobs.length};
  }
  default:return;
 }
 await save(s);return s;
}
function markExported(s,urls){for(const l of s.links)if(urls.includes(l.url)){l.exported=true;l.selected=false;}}
async function finishExport(s,id,urls,d){
 const correct=d?.state==="complete"&&validJobPath(d.filename);
 if(correct)markExported(s,urls);
 s.exportStatus={state:correct?"complete":"failed",id,count:urls.length,message:correct?
   "Job saved to "+d.filename+" — check JD2.":
   d?.state==="interrupted"?"Export interrupted. Check Chrome downloads; links kept.":
   "Unexpected destination or extension: "+(d?.filename||"unknown")+". Links kept for retry."};
 await chrome.storage.session.remove("job"+id);
}
chrome.downloads.onChanged.addListener(d=>{
 if(!d.state||!["complete","interrupted"].includes(d.state.current))return;
 enqueue(async()=>{const key="job"+d.id,urls=(await chrome.storage.session.get(key))[key];if(!urls)return;
 const s=await load(),[item]=await chrome.downloads.search({id:d.id});
 await finishExport(s,d.id,urls,item||{state:d.state.current});await save(s);
 });
});
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(m.target==="offscreen")return false;
 enqueue(()=>handle(m,sender)).then(data=>reply({ok:true,data}),e=>reply({ok:false,error:String(e.message||e)}));return true;
});
function refresh(){enqueue(async()=>{const s=await load();if(s.active&&s.web){await syncWeb(s);await save(s);}});}
chrome.tabs.onActivated.addListener(refresh);
chrome.windows.onFocusChanged.addListener(refresh);
chrome.tabs.onUpdated.addListener((id,change,tab)=>{if(tab.active&&change.status==="complete")refresh();});
chrome.runtime.onInstalled.addListener(()=>{chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true});enqueue(async()=>{const s=fresh();const config=await chrome.storage.local.get(["rules","catalogEnabled"]);s.rules=config.rules||s.rules;s.catalogEnabled=!!config.catalogEnabled;s.catalogStatus=s.rules.jdHosts?.length?s.rules.jdHosts.length+" cached JD2 plugin domains":"Not synced";await save(s);});});
chrome.runtime.onStartup.addListener(()=>enqueue(async()=>{const s=fresh();const config=await chrome.storage.local.get(["rules","catalogEnabled"]);s.rules=config.rules||s.rules;s.catalogEnabled=!!config.catalogEnabled;s.catalogStatus=s.rules.jdHosts?.length?s.rules.jdHosts.length+" cached JD2 plugin domains":"Not synced";await save(s);}));
