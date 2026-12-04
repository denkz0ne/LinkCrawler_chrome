let timer=null,epoch=0,last=null,reading=false,health=null;
const sink=document.getElementById("sink");
function readLegacy(){
 return new Promise((resolve,reject)=>{
  let seen=false;
  const listener=e=>{seen=true;e.preventDefault();resolve({text:e.clipboardData?.getData("text/plain")||"",html:e.clipboardData?.getData("text/html")||""});};
  sink.addEventListener("paste",listener,{once:true});sink.focus();
  try{document.execCommand("paste");}catch{}
  sink.removeEventListener("paste",listener);sink.textContent="";
  if(!seen)reject(Error("Clipboard paste unavailable"));
 });
}
async function read(){
 try{
  const items=await navigator.clipboard.read();let text="",html="";
  for(const item of items){if(item.types.includes("text/plain"))text=await (await item.getType("text/plain")).text();if(item.types.includes("text/html"))html=await (await item.getType("text/html")).text();}
  return {text,html};
 }catch{return readLegacy();}
}
function payload({text,html}){
 const t=document.createElement("template");t.innerHTML=html.slice(0,500000);
 const anchors=[];const lines=text.slice(0,250000).split(/\r?\n/);let truncated=text.length>250000||html.length>500000;
 for(const a of t.content.querySelectorAll("a[href]")){
  if(anchors.length>=3000){truncated=true;break;}const url=a.getAttribute("href");if(!/^https?:\/\//i.test(url))continue;
  const label=(a.textContent||a.getAttribute("aria-label")||a.getAttribute("title")||(a.hasAttribute("download")?"Download":"")).trim().slice(0,200),hits=label?lines.map((l,i)=>l.includes(label)?i:-1).filter(i=>i>=0):[];
  anchors.push({url,label,line:hits.length===1?hits[0]:-1});
 }
 return {text:text.slice(0,250000),anchors,truncated};
}
async function tick(){
 if(reading||timer===null)return;reading=true;const e=epoch;
 try{
  const data=await read();if(epoch!==e||timer===null)return;
  const p=payload(data),key=JSON.stringify(p);
  if(last!==null&&key!==last)await chrome.runtime.sendMessage({type:"capture",epoch:e,payload:p});
  last=key;
  if(health!==true){health=true;await chrome.runtime.sendMessage({type:"clipHealth",epoch:e,ok:true});}
 }catch{if(health!==false&&epoch===e){health=false;await chrome.runtime.sendMessage({type:"clipHealth",epoch:e,ok:false}).catch(()=>{});}}
 finally{reading=false;}
}
chrome.runtime.onMessage.addListener((m,_s,reply)=>{
 if(m.target!=="offscreen"||m.type!=="start")return;
 clearInterval(timer);epoch=m.epoch;last=null;health=null;timer=setInterval(tick,1000);tick();reply(true);
});
