const hosts=["drive.google.com","docs.google.com","dropbox.com","dropboxusercontent.com","1drv.ms","onedrive.live.com","sharepoint.com","we.tl","wetransfer.com","swisstransfer.com","transfernow.net","mega.nz","mega.co.nz","mediafire.com","uschovna.cz","uloz.to","ulozto.cz","stiahni.to","sendspace.com","filemail.com","pixeldrain.com","gofile.io","webshare.cz","fastshare.cz","fastshare.cloud","sdilej.cz","datoid.cz","datoid.sk","prehraj.to","turbobit.net","rapidgator.net","nitroflare.com","katfile.com","filefactory.com","uploadgig.com","1fichier.com","4shared.com","krakenfiles.com","workupload.com","sendgb.com","fromsmash.com","terabox.com","easyupload.io","transfer.it","wormhole.app","pcloud.com","u.pcloud.link","box.com","send.tresorit.com","k00.fr","files.fm","filetransfer.io","uploadnow.io"];
const matches=(h,d)=>h===d||h.endsWith("."+d);
const hostSets=new WeakMap();
function catalogMatch(h,domains){
 if(!Array.isArray(domains)||!domains.length)return false;
 let set=hostSets.get(domains);if(!set){set=new Set(domains);hostSets.set(domains,set);}
 for(let host=h;host;){if(set.has(host))return true;const i=host.indexOf(".");if(i<0)break;host=host.slice(i+1);}
 return false;
}
const navigation=/^\/(?:about|help|support|pricing|features|blog|legal|account|settings|signup|register|home|search|contact|faq|careers|business|enterprise|download)(?:\/)?$/i;
export function classify(url,rules={},label="",context=""){
 const u=new URL(url),h=u.hostname.toLowerCase(),p=u.pathname;
 if((rules.block||[]).some(d=>matches(h,d)))return null;
 if((rules.allow||[]).some(d=>matches(h,d)))return "Share";
 if(/\/(?:unsubscribe|privacy|terms|logout|login|signin|tracking)(?:\/|$)/i.test(p)||["facebook.com","instagram.com","linkedin.com","twitter.com","x.com"].some(d=>matches(h,d)))return null;
 if(/\.(?:zip|rar|7z|tar|gz|bz2|xz|zst|dat|bin|dmg|msi|exe|apk|epub|mobi|pdf|psd|ai|eps|svg|tiff?|jpe?g|png|mp4|mov|docx?|xlsx?|pptx?|indd|iso|webp|wav|flac|mp3|r\d\d|\d{3})$/i.test(p))return "File";
 // Hash-routed shares must be checked before homepage filtering.
 if(matches(h,"webshare.cz"))return /^\/(?:file\/[^/]+)|^\/(?:#\/)?file\/[^/]+/i.test(p+u.hash)?"Share":"Unknown";
 if(matches(h,"mega.nz")||matches(h,"mega.co.nz"))return /^\/(?:file|folder)\/[^/]+/i.test(p)||/^#(?:!|F!)/i.test(u.hash)?"Share":"Unknown";
 if(!hosts.some(d=>matches(h,d))){
  // Unknown services: surface plausible download links without auto-selecting.
  const route=p+u.hash;
  const explicit=/\/(?:share|shares|download|downloads|file|files|transfer|folder|folders|public|s|d|f)\/[^/?#]+/i.test(route);
  const query=[...u.searchParams.keys()].some(k=>/^(?:download|file_id|fileid|shareid|share_id|transferid)$/i.test(k));
  const named=/(?:download|stiahnuť|stáhnout|podklady|prevziať|stahovanie|stiahnutie|stahuj|stáhnout|stiahni|herunterladen|pobierz|telecharger|télécharger)/iu.test(label+" "+context);
  const catalog=catalogMatch(h,rules.jdHosts);
  const nontrivial=p!=="/"||!!u.search||!!u.hash;
  const token=p.split("/").filter(Boolean).some(seg=>/^[a-z0-9_-]{8,}$/i.test(seg)&&/[a-z]/i.test(seg)&&/\d/.test(seg));
  const keyQuery=[...u.searchParams.keys()].some(k=>/^(?:id|key|token|code|hash|dl|download|share|file|f|t)$/i.test(k));
  return explicit||query||named||(!navigation.test(p)&&nontrivial&&(catalog||token||keyQuery||/^(?:#\/|#!)/.test(u.hash)))?"Candidate":"Unknown";
 }
 if((p==="/"&&!u.hash&&!u.search)||/^(?:\/)(?:about|help|support|pricing|features|blog|legal|account|settings|signup|register|home|search|contact|faq|careers|business|enterprise|download)(?:\/)?$/i.test(p))return "Unknown";
 if(h==="drive.google.com"&&!/^\/(?:file\/d\/[^/]+|drive\/(?:u\/\d+\/)?folders\/[^/]+|open|uc)(?:\/|$)/i.test(p))return "Unknown";
 if(h==="docs.google.com"&&!/^\/(?:document|spreadsheets|presentation|forms|drawings)\/d\//i.test(p))return "Unknown";
 if(matches(h,"dropbox.com")&&!/^\/(?:s|sh|scl|t|transfer)\//i.test(p))return "Unknown";
 return "Share";
}
function unwrap(url){
 let u=new URL(url);
 for(let i=0;i<3;i++){
  const h=u.hostname.toLowerCase();
  const key=matches(h,"safelinks.protection.outlook.com")?"url":h==="www.google.com"&&u.pathname==="/url"?"q":null;
  if(!key)break;
  const v=u.searchParams.get(key);if(!v||!/^https?:\/\//i.test(v))break;
  try{const next=new URL(v);if(next.username||next.password)break;u=next;}catch{break;}
 }
 return u.href;
}
function clean(raw){
 let s=String(raw).trim();
 if(!/^https?:\/\//i.test(s))s="https://"+s;
 try{const u=new URL(s);if(!["http:","https:"].includes(u.protocol)||!u.hostname.includes(".")||u.username||u.password)return null;return unwrap(u.href);}catch{return null;}
}
export function parse(input,rules={}){
 const links=new Map(),passwords=[];
 let truncated=!!input.truncated||String(input.text||"").length>250000||(input.anchors||[]).length>3000;
 const lines=String(input.text||"").slice(0,250000).split(/\r?\n/);
 function add(raw,line,label="",context=""){
  const url=clean(raw);if(!url)return;
  const type=classify(url,rules,label,context);if(!type)return;
  if(!links.has(url)){if(links.size>=3000){truncated=true;if(type==="Unknown")return;const old=[...links].find(([,v])=>v.type==="Unknown");if(!old)return;links.delete(old[0]);}links.set(url,{url,type,label:String(label).slice(0,200),line});}
  else {const prev=links.get(url);if(prev.line<0&&line>=0)prev.line=line;if(prev.type==="Unknown"&&type!=="Unknown"){prev.type=type;if(label)prev.label=String(label).slice(0,200);}}
 }
 for(const a of (input.anchors||[]).slice(0,3000)){
  if(/^https?:\/\//i.test(a.url))add(a.url,Number.isInteger(a.line)?a.line:-1,a.label);
 }
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  for(const m of line.matchAll(/(?:https?:\/\/|www\.)[^\s<>"'`]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[\/?#][^\s<>"'`]*)/gi)){
   let raw=m[0];
   if(!/^https?:\/\/|^www\./i.test(raw)){
    const u=clean(raw);if(!u)continue;
    if(m.index>0&&/[\w@.-]/.test(line[m.index-1]))continue;
   }
   raw=raw.replace(/[.,;]+$/,"");
   while(raw.endsWith(")")&&(raw.match(/\)/g)||[]).length>(raw.match(/\(/g)||[]).length)raw=raw.slice(0,-1);
   add(raw,i,"",line.slice(Math.max(0,m.index-120),m.index+raw.length+120));
  }
  const p=line.match(/(?:^|[\s;|])((?:(?:zip|rar|7z|archive|extract(?:ion)?|arch[ií]v|rozbalenie|download|access|pr[ií]stup(?:ov[ýy])?|stiahnutie)\s+)?(?:heslo|password|pass|pwd|pw|pin|k[oó]d|code)(?:\s+(?:na|k|ku|for|to)\s+[\p{L}\d]+){0,3})\s*[:=]\s*(.+)$/iu);
  if(!p||passwords.length>=300||/\b(?:otp|2fa|mfa|login|verification|overovac|prihlas)/i.test(line))continue;
  const key=p[1].toLowerCase(),raw=p[2].trim();
  if(!raw||raw.length>200||/https?:\/\//i.test(raw))continue;
  const value=raw.match(/^"([^"]+)"$|^'([^']+)'$/)?.slice(1).find(x=>x!==undefined)??raw;
  const kind=/(?:zip|rar|7z|archive|extract|arch[ií]v|rozbal)/i.test(key)?"archive":/(?:pin|access|download|pr[ií]stup|stiahnu)/i.test(key)?"access":"unknown";
  passwords.push({value,kind,line:i});
 }
 const list=[...links.values()];
 for(const p of passwords){
  const same=list.filter(l=>l.line===p.line),nearby=list.filter(l=>l.line>=0&&Math.abs(l.line-p.line)<=3);
  p.urls=(same.length===1?same:nearby.length===1?nearby:[]).map(l=>l.url);
  p.selected=p.kind==="archive";
  delete p.line;
 }
 return {links:list.map(({line,...l})=>({...l,selected:l.type==="Share"||l.type==="File"})),passwords,truncated};
}
export function buildJobs(state,auto=false){
 return state.links.filter(l=>l.selected&&!l.exported).map(l=>{
  const ps=state.passwords.filter(p=>p.selected&&p.kind!=="unknown"&&p.urls.includes(l.url));
  const pins=[...new Set(ps.filter(p=>p.kind==="access").map(p=>p.value))];
  if(pins.length>1)throw Error("Multiple access passwords for one link; choose one.");
  const archive=[...new Set(ps.filter(p=>p.kind==="archive").map(p=>p.value))];
  return {text:l.url,enabled:"TRUE",autoConfirm:auto?"TRUE":"FALSE",autoStart:auto?"TRUE":"FALSE",extractAfterDownload:"TRUE",...(pins.length?{downloadPassword:pins[0]}:{}),...(archive.length?{extractPasswords:archive}:{})};
 });
}
