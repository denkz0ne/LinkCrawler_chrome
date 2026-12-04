const $=id=>document.getElementById(id);
let state=null,busy=false,rulesLoaded=false;
async function send(type,extra={}){
 const r=await chrome.runtime.sendMessage({type,...extra});
 if(!r?.ok)throw Error(r?.error||"Extension unavailable");
 return r.data;
}
function notice(text){$("notice").textContent=text;}
function run(fn){return async()=>{try{await fn();}catch(e){notice(e.message||String(e));}};}
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn){const b=node("button",text);b.onclick=run(fn);return b;}
function checkbox(checked,fn,label){const c=node("input");c.type="checkbox";c.checked=checked;c.setAttribute("aria-label",label);c.onchange=run(()=>fn(c.checked));return c;}
function visibleLinks(){
 if(!state)return [];
 const q=$("search").value.toLowerCase(),f=$("filter").value;
 return state.links.filter(l=>(f==="all"||f==="selected"&&l.selected||f==="unknown"&&l.type==="Unknown"||f==="exported"&&l.exported)&&[l.url,l.label,l.type,...l.sources].join(" ").toLowerCase().includes(q));
}
function render(){
 if(!state)return;
 $("toggle").textContent=state.active?"Stop":"Start";$("web").checked=state.web;$("clip").checked=state.clipboard;
 $("health").textContent="Web: "+state.webHealth+" · Clipboard: "+state.clipboardHealth;
 const selected=state.links.filter(l=>l.selected&&!l.exported).length;
 $("stats").textContent=state.links.length+" links · "+state.passwords.length+" passwords · "+selected+" selected";
 $("export").textContent="Export to JD2 ("+selected+")";$("export").disabled=busy||!selected;
 if(!rulesLoaded){$("allow").value=state.rules.allow.join("\n");$("block").value=state.rules.block.join("\n");rulesLoaded=true;}
 const list=$("links");list.replaceChildren();
 for(const l of visibleLinks()){
  const row=node("div",undefined,"row"),body=node("div");
  row.append(checkbox(l.selected,v=>send("link",{url:l.url,selected:v}),"Select "+l.url));
  body.append(node("div",l.type+(l.exported?" · exported":""),"tag"),node("div",l.url,"url"));
  if(l.label)body.append(node("div",l.label,"muted"));
  body.append(node("div",l.sources.join(" / "),"muted"));
  const count=state.passwords.filter(p=>p.urls.includes(l.url)&&p.selected).length;
  if(count)body.append(node("div",count+" selected password candidate(s)","tag"));
  row.append(body);list.append(row);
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
$("copyPasswords").onclick=run(async()=>{
 const values=[...new Set(state.passwords.filter(p=>p.selected&&p.kind==="archive").map(p=>p.value))];
 if(!values.length)throw Error("Select archive passwords first.");
 if(state.active&&state.clipboard)throw Error("Stop the clipboard watcher before copying passwords.");
 await navigator.clipboard.writeText(values.join("\n"));notice("Copied for manual JD2 archive-password import.");
});
$("export").onclick=run(async()=>{
 if(busy)return;busy=true;render();
 try{
  const selected=new Set(state.links.filter(l=>l.selected&&!l.exported).map(l=>l.url));
  const pending=state.passwords.filter(p=>p.selected&&(p.kind==="unknown"||!p.urls.some(u=>selected.has(u))));
  if(pending.length&&!confirm("Some selected passwords are unknown or not assigned to a selected link. They will remain in the basket and will not be exported. Continue?"))return;
  const r=await send("export",{auto:$("auto").checked});notice("Export requested for "+r.count+" links. Check Chrome downloads and JD2 LinkGrabber.");
 }finally{busy=false;render();}
});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="session"&&changes.basket?.newValue){state=changes.basket.newValue;render();}});
try{state=await send("get");render();}catch(e){notice(e.message);}
