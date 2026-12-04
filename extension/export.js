// A generic binary MIME prevents Chrome from forcing a .json suffix.
export function jobDownloadOptions(json,stamp=Date.now()){
 return {url:"data:application/octet-stream;charset=utf-8,"+encodeURIComponent(json),
 filename:"LinkCrawler/batch-"+stamp+".crawljob",saveAs:false,conflictAction:"uniquify"};
}
export function validJobPath(filename){
 return typeof filename==="string"&&/(?:^|[\\/])LinkCrawler[\\/]batch-\d+(?: ?\(\d+\))?\.crawljob$/i.test(filename);
}
