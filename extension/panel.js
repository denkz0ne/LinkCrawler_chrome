import {getFolder,setFolder,forgetFolder} from "./folder.js";
const $=id=>document.getElementById(id);
let state=null,busy=false,rulesLoaded=false,folder=null;
async function send(type,extra={}){
 const r=await chrome.runtime.sendMessage({type,...extra});
 if(!r?.ok)throw Error(r?.error||"Extension unavailable");
 return r.data;
}
function folderLabel(){
 $("watchFolder").textContent=folder?"Folder: "+folder.name:"No Folder Watch directory selected";
 $("forgetFolder").disabled=!folder||busy;$("chooseFolder").disabled=busy;
}
async function pickFolder(){
 if(typeof window.showDirectoryPicker!=="function")throw Error("Folder picker unavailable. Open full page and choose the folder there.");
 const picked=await window.showDirectoryPicker({mode:"readwrite",id:"jd2-watch-folder"});
 await setFolder(picked);folder=picked;folderLabel();
}
async function ensureFolder(){
 if(!folder){await pickFolder();return;}
 // Called directly from a click, before other async operations.
 if(await folder.requestPermission({mode:"readwrite"})!=="granted")throw Error("Folder permission denied. Choose folder or grant access.");
}
function notice(text){$("notice").textContent=text;}
function run(fn){return async()=>{try{await fn();}catch(e){notice(e.message||String(e));}};}
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn){const b=node("button",text);b.onclick=run(fn);return b;}
function checkbox(checked,fn,label){const c=node("input");c.type="checkbox";c.checked=checked;c.setAttribute("aria-label",label);c.onchange=run(()=>fn(c.checked));return c;}
function visibleLinks(){
 if(!state)return [];
 const q=$("search").value.toLowerCase(),f=$("filter").value;
 return state.links.filter(l=>(f==="all"||f==="useful"&&(l.type!=="Unknown"||q.length>0)&&!l.exported||f==="selected"&&l.selected&&!l.exported||f==="unknown"&&l.type==="Unknown"&&!l.exported||f==="exported"&&l.exported)&&[l.url,l.label,l.type,...l.sources].join(" ").toLowerCase().includes(q));
}
function render(){
 if(!state)return;
 $("toggle").textContent=state.active?"Stop":"Start";$("status").textContent=state.active?"Collecting · active":"Collector paused";$("web").checked=state.web;$("clip").checked=state.clipboard;
 $("health").textContent="Web: "+state.webHealth+" · Clipboard: "+state.clipboardHealth;
 const selected=state.links.filter(l=>l.selected&&!l.exported).length;
 const useful=state.links.filter(l=>l.type!=="Unknown"&&!l.exported).length,other=state.links.filter(l=>l.type==="Unknown"&&!l.exported).length,exported=state.links.filter(l=>l.exported).length;
 $("usefulCount").textContent=useful;$("selectedCount").textContent=selected;$("passCount").textContent=state.passwords.length;
 $("filter").options[0].textContent="Useful ("+useful+")";$("filter").options[1].textContent="Selected ("+selected+")";$("filter").options[2].textContent="Other ("+other+")";$("filter").options[3].textContent="All ("+state.links.length+")";$("filter").options[4].textContent="Exported ("+exported+")";
 $("passwordSummary").textContent=state.passwords.length+" found";
 $("captureSummary").textContent=state.links.length+" collected · "+other+" other links"+(state.limitReached?" · Capture limit reached; some links may be missing. Split the source or clear the basket after exporting.":"");
 $("catalogStatus").textContent=state.catalogStatus||"Not synced";
 $("disableCatalog").disabled=!state.catalogEnabled;
 $("exportStatus").textContent=state.exportStatus?.message||"";$("exportStatus").dataset.state=state.exportStatus?.state||"";
 $("export").textContent="Send to JD2 ("+selected+")";$("export").disabled=busy||!selected||state.exportStatus?.state==="pending";
 if(!rulesLoaded){$("allow").value=state.rules.allow.join("\n");$("block").value=state.rules.block.join("\n");rulesLoaded=true;}
 const list=$("links");list.replaceChildren();
 const visible=visibleLinks(),groups=new Map();
 $("shown").textContent=visible.length+" shown";
 if(!visible.length)list.append(node("div",state.links.length?"No matching links. Other candidates are in the filter.":"Start collecting or paste a list of links.","empty"));
 for(const l of visible){const host=new URL(l.url).hostname.replace(/^www\./,"");if(!groups.has(host))groups.set(host,[]);groups.get(host).push(l);}
 for(const [host,links] of groups){
  list.append(node("div",host+" · "+links.length,"group"));
  for(const l of links){
   const row=node("div",undefined,"row"),body=node("div"),url=new URL(l.url);
   row.append(checkbox(l.selected,v=>send("link",{url:l.url,selected:v}),"Select "+l.url));
   const label=l.label&&l.label!==l.url?l.label:url.pathname.split("/").filter(Boolean).at(-1)||host;
   const title=node("div",label,"link-title");title.title=l.url;
   const address=node("div",l.url,"url");address.title=l.url;
   const meta=node("div",undefined,"meta");meta.append(node("span",(l.type==="Candidate"?"Possible download":l.type)+(l.exported?" · exported":""),"tag"));
   const count=state.passwords.filter(p=>p.urls.includes(l.url)&&p.selected).length;
   if(count)meta.append(node("span","🔑 "+count,"tag"));
   const source=node("span",l.sources[0]||"","muted");source.title=l.sources.join(" / ");meta.append(source);
   body.append(title,address,meta);row.append(body);list.append(row);
  }
 }
 const ps=$("passwords");ps.replaceChildren();
 for(const p of state.passwords){
  const row=node("div",undefined,"password"),top=node("div",undefined,"row"),body=node("div");
  top.append(checkbox(p.selected,v=>send("password",{id:p.id,selected:v}),"Select password"));
  body.append(node("div",$("reveal").checked?p.value:"••••••••","value"),node("div",p.source,"muted"));top.append(body);row.append(top);
  const bar=node("div",undefined,"bar"),kind=node("select");
  for(const k of ["unknown","archive","access"]){const opt=node("option",k);opt.value=k;kind.append(opt);}kind.value=p.kind;kind.onchange=run(()=>send("password",{id:p.id,kind:kind.value}));
  bar.append(kind,button("Assign selected links",()=>send("password",{id:p.id,urls:state.links.filter(l=>l.selected).map(l=>l.url)})),button("Unassign",()=>send("password",{id:p.id,urls:[]})),button("Delete",()=>send("deletePassword",{id:p.id})));
  row.append(bar,node("div",p.urls.length?p.urls.join("\n"):"No link assigned","assignment"));ps.append(row);
 }
}
$("toggle").onclick=run(async()=>{
 if(state.active){await send("stop");return;}
 if($("web").checked){const granted=await chrome.permissions.request({origins:["http://*/*","https://*/*"]});if(!granted)notice("Website access denied; clipboard/manual paste remain available.");}
 await send("start");
});
$("grant").onclick=run(async()=>{const granted=await chrome.permissions.request({origins:["http://*/*","https://*/*"]});if(granted&&state.active)await send("sources",{web:state.web,clipboard:state.clipboard});notice(granted?"Website access granted.":"Permission not granted.");});
for(const id of ["web","clip"])$(id).onchange=run(()=>send("sources",{web:$("web").checked,clipboard:$("clip").checked}));
$("parse").onclick=run(async()=>{await send("manual",{text:$("paste").value});$("paste").value="";});
$("clear").onclick=run(async()=>{if(confirm("Clear all collected links and passwords?"))await send("clear");});
$("search").oninput=render;$("filter").onchange=render;$("reveal").onchange=render;
$("all").onclick=run(()=>send("bulk",{urls:visibleLinks().map(l=>l.url),selected:true}));
$("none").onclick=run(()=>send("bulk",{urls:visibleLinks().map(l=>l.url),selected:false}));
$("rules").onclick=run(async()=>{await send("rules",{allow:$("allow").value.split(/\r?\n/),block:$("block").value.split(/\r?\n/)});notice("Rules saved for future captures.");});
$("syncCatalog").onclick=run(async()=>{
 if(!await chrome.permissions.request({origins:["http://127.0.0.1/*"]})){notice("Local API access denied.");return;}
 await send("syncCatalog");
});
$("disableCatalog").onclick=run(()=>send("disableCatalog"));
$("copyPasswords").onclick=run(async()=>{
 const values=[...new Set(state.passwords.filter(p=>p.selected&&p.kind==="archive").map(p=>p.value))];
 if(!values.length)throw Error("Select archive passwords first.");
 if(state.active&&state.clipboard)throw Error("Stop the clipboard watcher before copying passwords.");
 await navigator.clipboard.writeText(values.join("\n"));notice("Copied for manual JD2 archive-password import.");
});
$("chooseFolder").onclick=run(async()=>{await pickFolder();notice("Folder selected. Check that JD2 watches the same directory.");});
$("forgetFolder").onclick=run(async()=>{await forgetFolder();folder=null;folderLabel();});
$("fullPage").onclick=run(()=>chrome.tabs.create({url:chrome.runtime.getURL("panel.html")}));
$("export").onclick=run(async()=>{
 if(busy)return;busy=true;render();folderLabel();
 try{
  await ensureFolder();
  const selected=new Set(state.links.filter(l=>l.selected&&!l.exported).map(l=>l.url));
  const pending=state.passwords.filter(p=>p.selected&&(p.kind==="unknown"||!p.urls.some(u=>selected.has(u))));
  if(pending.length&&!confirm("Some selected passwords are unknown or not assigned to a selected link. They will remain in the basket and will not be exported. Continue?"))return;
  const r=await send("export",{auto:$("auto").checked});notice("");
 }finally{busy=false;render();folderLabel();}
});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="session"&&changes.basket?.newValue){state=changes.basket.newValue;render();}});
try{folder=await getFolder();folderLabel();state=await send("get");render();}catch(e){notice(e.message);}
