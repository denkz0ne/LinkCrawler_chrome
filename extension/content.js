(()=>{
 if(globalThis.__linkCrawlerInstalled)return;globalThis.__linkCrawlerInstalled=true;
 let observer,timer,deadline,epoch,last="";
 const stop=()=>{observer?.disconnect();observer=null;clearTimeout(timer);clearTimeout(deadline);timer=deadline=null;last="";};
 const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden";
 function scan(){
  clearTimeout(timer);clearTimeout(deadline);timer=deadline=null;
  if(!observer||!document.body||document.visibilityState!=="visible")return;
  const fullText=document.body.innerText,text=fullText.slice(0,250000),lines=text.split(/\r?\n/);let truncated=fullText.length>250000;
  const anchors=window===window.top?[{url:location.href,label:"Current page",line:-1}]:[],seen=new Set(anchors.map(a=>a.url));
  for(const a of document.querySelectorAll("a[href], [data-url], [data-href]")){
   if(anchors.length>=3000){truncated=true;break;}if(!visible(a)||a.closest("input,textarea,[contenteditable=true]"))continue;
   const raw=a.getAttribute("href")||a.getAttribute("data-url")||a.getAttribute("data-href");
   try{
    const url=new URL(raw,document.baseURI).href;if(!/^https?:\/\//i.test(url)||seen.has(url))continue;seen.add(url);
    const label=(a.innerText||a.getAttribute("aria-label")||a.getAttribute("title")||(a.hasAttribute("download")?"Download":"")).trim().slice(0,200);let line=-1;
    if(label){const hits=lines.reduce((acc,l,i)=>{if(l.includes(label)&&acc.length<2)acc.push(i);return acc;},[]);if(hits.length===1)line=hits[0];}
    anchors.push({url,label,line});
   }catch{}
  }
  const payload={text,anchors,truncated},key=JSON.stringify(payload);if(key===last)return;last=key;
  chrome.runtime.sendMessage({type:"capture",epoch,payload}).catch(()=>stop());
 }
 const schedule=()=>{clearTimeout(timer);timer=setTimeout(scan,400);if(deadline==null)deadline=setTimeout(scan,1600);};
 chrome.runtime.onMessage.addListener((m,_s,reply)=>{
  if(m.type==="stop"){stop();reply(true);}
  if(m.type==="start"){stop();epoch=m.epoch;observer=new MutationObserver(schedule);
   observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["href","data-url","data-href","class","style","hidden","aria-expanded"]});
   schedule();reply(true);}
 });
 window.addEventListener("hashchange",()=>{if(observer)schedule();});
 window.addEventListener("popstate",()=>{if(observer)schedule();});
 document.addEventListener("visibilitychange",()=>{if(observer&&document.visibilityState==="visible")schedule();});
})();
