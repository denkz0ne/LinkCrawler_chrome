import test from "node:test";
import assert from "node:assert/strict";
import {jobFilename,writeJob} from "../extension/folder.js";
const name="batch-123-12345678-abcd.crawljob";
const payload=JSON.stringify([{text:"https://example.com/a.rar",extractPasswords:["Žlté heslo #42"]}]);
function mockFolder({denied=false,fail=false}={}){
 const calls=[];
 return {calls,kind:"directory",name:"LinkCrawler",queryPermission:async o=>{calls.push(["permission",o.mode]);return denied?"denied":"granted";},getFileHandle:async(n,o)=>{calls.push(["file",n,o.create]);return {createWritable:async()=>({write:async data=>{calls.push(["write",data]);if(fail)throw Error("disk full");},close:async()=>calls.push(["close"]),abort:async()=>calls.push(["abort"])})};},removeEntry:async n=>calls.push(["remove",n])};
}
test("create exact crawljob filename and commit original JSON to chosen directory",async()=>{
 const folder=mockFolder();
 assert.equal(jobFilename(123,"12345678-abcd"),name);
 assert.deepEqual(await writeJob(folder,payload,name),{filename:name,folder:"LinkCrawler"});
 assert.deepEqual(folder.calls,[["permission","readwrite"],["file",name,true],["write",payload],["close"]]);
});
test("reject permission failure before creating a file",async()=>{
 const folder=mockFolder({denied:true});
 await assert.rejects(writeJob(folder,payload,name),/permission/i);
 assert.deepEqual(folder.calls,[["permission","readwrite"]]);
});
test("failed write aborts and removes incomplete file",async()=>{
 const folder=mockFolder({fail:true});
 await assert.rejects(writeJob(folder,payload,name),/disk full/);
 assert.deepEqual(folder.calls.slice(-2),[["abort"],["remove",name]]);
});
test("reject missing folder and unsafe filename",async()=>{
 await assert.rejects(writeJob(null,payload,name),/choose/i);
 await assert.rejects(writeJob(mockFolder(),payload,"../bad.crawljob"),/invalid/i);
});
