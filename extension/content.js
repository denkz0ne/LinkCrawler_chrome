(()=>{
 if(globalThis.__linkCrawlerInstalled)return;globalThis.__linkCrawlerInstalled=true;
 let observer,timer,epoch,last="";
 const stop=()=>{observer?.disconnect();observer=null;clearTimeout(timer);last="";};
 const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden";
 function scan(){
  if(!observer||!document.body||document.visibilityState!=="visible")return;
  const text=document.body.innerText.slice(0,250000),lines=text.split(/\r?\n/);
  const anchors=[];
  for(const a of document.querySelectorAll("a[href], [data-url], [data-href]")){
   if(anchors.length>=1500)break;if(!visible(a)||a.closest("input,textarea,[contenteditable=true]"))continue;
   const raw=a.getAttribute("href")||a.getAttribute("data-url")||a.getAttribute("data-href");
   try{
    const url=new URL(raw,document.baseURI).href;if(!/^https?:\/\//i.test(url))continue;
    const label=(a.innerText||"").trim().slice(0,200);let line=-1;
    if(label){const hits=lines.reduce((acc,l,i)=>{if(l.includes(label)&&acc.length<2)acc.push(i);return acc;},[]);if(hits.length===1)line=hits[0];}
    anchors.push({url,label,line});
   }catch{}
  }
  const payload={text,anchors},key=JSON.stringify(payload);if(key===last)return;last=key;
  chrome.runtime.sendMessage({type:"capture",epoch,payload}).catch(()=>stop());
 }
 const schedule=()=>{clearTimeout(timer);timer=setTimeout(scan,400);};
 chrome.runtime.onMessage.addListener((m,_s,reply)=>{
  if(m.type==="stop"){stop();reply(true);}
  if(m.type==="start"){stop();epoch=m.epoch;observer=new MutationObserver(schedule);
   observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["href","data-url","data-href","class","style","hidden","aria-expanded"]});
   schedule();reply(true);}
 });
 document.addEventListener("visibilitychange",()=>{if(observer&&document.visibilityState==="visible")schedule();});
})();
