import test from "node:test";
import assert from "node:assert/strict";
import {parse,buildJobs} from "../extension/parser.js";
test("dedup, share and exact keys",()=>{
 const r=parse({text:"https://mega.nz/file/a#KEY\nhttps://mega.nz/file/a#KEY\nhttps://example.com/a.zip?token=AbC\nwe.tl/t-test"});
 assert.equal(r.links.length,3);assert.equal(r.links[0].url,"https://mega.nz/file/a#KEY");assert.equal(r.links[1].url,"https://example.com/a.zip?token=AbC");
});
test("HTML anchor and unknown",()=>{
 const r=parse({anchors:[{url:"https://we.tl/t-a",label:"Download"},{url:"https://example.com/about"}],text:""});
 assert.equal(r.links[0].selected,true);assert.equal(r.links[1].selected,false);
});
test("PIN and archive",()=>{
 const r=parse({text:'https://we.tl/t-a\nPIN: 0042\nZIP heslo: "A b!#"'});assert.equal(r.passwords.length,2);
 assert.equal(r.passwords[0].value,"0042");assert.equal(r.passwords[0].kind,"access");assert.equal(r.passwords[0].selected,false);
 assert.equal(r.passwords[1].value,"A b!#");r.passwords[0].selected=true;
 const j=buildJobs(r)[0];assert.equal(j.downloadPassword,"0042");assert.deepEqual(j.extractPasswords,["A b!#"]);assert.equal(j.autoStart,"FALSE");
});
test("do not assign ambiguous PIN",()=>{
 const r=parse({text:"https://we.tl/t-a\nhttps://we.tl/t-b\nPIN: 22"});assert.deepEqual(r.passwords[0].urls,[]);
});
test("excluded and unsafe URLs",()=>{
 const r=parse({anchors:[{url:"javascript:alert(1)"},{url:"https://user:pass@example.com/a.zip"},{url:"https://facebook.com/foo"}],text:""});assert.equal(r.links.length,0);
});
test("unknown password is not exported",()=>{
 const r=parse({text:"https://we.tl/t-a\nheslo: abc"});r.passwords[0].selected=true;assert.equal(buildJobs(r)[0].downloadPassword,undefined);
});

test("provider navigation stays unselected",()=>{
 const r=parse({text:"https://drive.google.com/drive/u/0/my-drive\nhttps://drive.google.com/drive/folders/ABC\nhttps://www.dropbox.com/\nhttps://www.dropbox.com/scl/fi/ABC/file?rlkey=x\nhttps://wetransfer.com/about"});
 assert.deepEqual(r.links.map(l=>l.selected),[false,true,false,true,false]);
});

test("Webshare hash routes, legacy MEGA and bare URLs",()=>{
 const r=parse({text:"https://webshare.cz/#/file/ABC/ukazka\nwebshare.cz/file/DEF/ukazka\nhttps://webshare.cz/\nhttps://mega.nz/#!ABC!KEY\nhttps://fastshare.cz/1234/sample"});
 assert.deepEqual(r.links.map(l=>l.type),["Share","Share","Unknown","Share","Share"]);
 assert.equal(r.links[0].url,"https://webshare.cz/#/file/ABC/ukazka");
});
test("new services surfaced but not selected",()=>{
 const r=parse({text:"example.net/share/ABC\nhttps://example.net/contact\nhttps://example.net/portal?file_id=123\nexample.net/archive.zip",anchors:[{url:"https://example.net/token/ABC",label:"Download"}]});
 assert.deepEqual(r.links.map(l=>l.type),["Candidate","Candidate","Unknown","Candidate","File"]);
 assert.deepEqual(r.links.map(l=>l.selected),[false,false,false,false,true]);
});
test("known useful links survive noisy batch",()=>{
 const anchors=Array.from({length:3000},(_,i)=>({url:"https://example.net/nav/"+i}));
 const r=parse({anchors,text:"https://webshare.cz/#/file/ABC/ukazka"});
 assert.equal(r.links.length,3000);assert.ok(r.links.some(l=>l.type==="Share"));
});

test("opaque shares, imported hosts, and contextual hints",()=>{
 const r=parse({text:"https://fresh.example/A1b2c3d4\nhttps://newhost.example/opaque\nhttps://newhost.example/about\nPodklady: https://unlisted.example/abc\nhttps://unknown.example/?token=ABC\nhttps://unknown.example/contact",anchors:[{url:"https://unlisted.example/abc",label:"Link"}]}, {jdHosts:["newhost.example"]});
 assert.deepEqual(r.links.map(l=>l.type),["Candidate","Candidate","Candidate","Unknown","Candidate","Unknown"]);
 assert.ok(r.links.every(l=>!l.selected));
});
test("Outlook Safe Links unwrapped without network",()=>{
 const target="https://webshare.cz/#/file/ABC/ukazka";
 const r=parse({text:"https://nam01.safelinks.protection.outlook.com/?url="+encodeURIComponent(target)+"&data=synthetic"});
 assert.equal(r.links[0].url,target);assert.equal(r.links[0].type,"Share");
});
