// Read only the published plugin catalog from the local JD2 API. Never send URLs or secrets.
export function catalogDomains(payload){
 const data=payload?.data??payload;
 if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Unexpected JD2 catalog response");
 const domains=Object.entries(data).filter(([key,patterns])=>Array.isArray(patterns)&&patterns.some(p=>typeof p==="string")&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(key)).map(([key])=>key.toLowerCase());
 if(!domains.length)throw Error("JD2 returned no recognized plugin domains");
 // Aliases can appear as literal escaped domain names in Java patterns.
 // Extract them as hints only; never execute externally supplied regexes.
 for(const patterns of Object.values(data)){
  if(!Array.isArray(patterns))continue;
  for(const p of patterns){
   if(typeof p!=="string"||p.length>20000)continue;
   for(const hit of p.matchAll(/(?:[a-z0-9][a-z0-9-]*\\\.)+[a-z]{2,63}(?![a-z0-9-])/gi)){
    domains.push(hit[0].replaceAll("\\.","." ).toLowerCase());
   }
  }
 }
 return [...new Set(domains)].sort().slice(0,10000);
}
export async function fetchCatalog(fetcher=fetch){
 const r=await fetcher("http://127.0.0.1:3128/plugins/getAllPluginRegex",{method:"GET",credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(3500)});
 if(!r.ok)throw Error("JD2 API HTTP "+r.status);
 const raw=await r.text();
 if(raw.length>16000000)throw Error("JD2 catalog too large");
 return catalogDomains(JSON.parse(raw));
}
