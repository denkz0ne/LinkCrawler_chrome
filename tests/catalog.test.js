import test from "node:test";
import assert from "node:assert/strict";
import {catalogDomains,fetchCatalog} from "../extension/catalog.js";
test("catalog keys and escaped aliases are data, not executable regex",()=>{
 assert.deepEqual(catalogDomains({data:{"example.net":["https?://(?:example\\.net|alias\\.org)/.+","[unclosed"],"DirectHTTP":[".+"]}}),["alias.org","example.net"]);
 assert.throws(()=>catalogDomains({data:[]}));
 assert.throws(()=>catalogDomains({data:{"DirectHTTP":[".+"]}}));
});
test("read only fixed loopback catalog; no user links, cookies or redirects",async()=>{
 const domains=await fetchCatalog(async(url,options)=>{
  assert.equal(url,"http://127.0.0.1:3128/plugins/getAllPluginRegex");assert.equal(options.method,"GET");assert.equal(options.credentials,"omit");assert.equal(options.redirect,"error");
  return {ok:true,text:async()=>JSON.stringify({"example.net":[".*"]})};
 });
 assert.deepEqual(domains,["example.net"]);
});
