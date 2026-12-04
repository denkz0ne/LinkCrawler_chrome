import test from "node:test";
import assert from "node:assert/strict";
import {jobDownloadOptions,validJobPath} from "../extension/export.js";
test("binary MIME preserves crawljob and JSON payload",()=>{
 const json=JSON.stringify([{text:"https://example.com/a.rar",extractPasswords:["Žlté heslo #42"]}]);
 const options=jobDownloadOptions(json,123);
 assert.equal(options.filename,"LinkCrawler/batch-123.crawljob");
 assert.equal(options.saveAs,false);
 assert.match(options.url,/^data:application\/octet-stream/);
 assert.equal(decodeURIComponent(options.url.split(",")[1]),json);
});
test("verify real file path and reject incorrect suffix or folder",()=>{
 assert.equal(validJobPath("E:\\downloads\\LinkCrawler\\batch-123.crawljob"),true);
 assert.equal(validJobPath("/home/user/Downloads/LinkCrawler/batch-123 (1).crawljob"),true);
 assert.equal(validJobPath("E:\\downloads\\LinkCrawler\\batch-123.crawljob.json"),false);
 assert.equal(validJobPath("E:\\downloads\\batch-123.crawljob"),false);
 assert.equal(validJobPath(undefined),false);
});
