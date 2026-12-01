const fs=require('node:fs');const source=fs.readFileSync(__dirname+'/../service-worker.js','utf8');
(async()=>{
const handlers={};let skips=0,deleted=0,tabs=[],lastPromise;
const assets=new Map(),cache={addAll:async requests=>{for(const r of requests)assets.set(r.url,{asset:r.url});},match:async req=>assets.get(typeof req==='string'?req:req.url)};
const self={registration:{scope:'https://example.test/shop188-app/'},location:{origin:'https://example.test'},clients:{claim:async()=>{},matchAll:async()=>tabs},skipWaiting:async()=>{skips++;},addEventListener:(name,fn)=>handlers[name]=fn};
const caches={open:async()=>cache,delete:async()=>{deleted++;}};
class Request {constructor(url,options){this.url=url;this.options=options;}}
class URL {constructor(url){this.origin=/^https?:\/\/[^/]+/.exec(url)[0];this.href=url;}}
const Response={error:()=>({error:true})};
new Function('self','caches','Request','URL','Response','fetch',source)(self,caches,Request,URL,Response,async()=>{throw Error('offline');});
const event={waitUntil:p=>lastPromise=p};handlers.install(event);await lastPromise;
if(assets.size!==12 || skips!==0)throw Error('Install failed');
handlers.activate(event);await lastPromise;if(deleted)throw Error('Deleted shared caches');
const fetchEvent=request=>{let response;handlers.fetch({request,respondWith:p=>response=p});return response;};
const nav=await fetchEvent({url:'https://example.test/shop188-app/?offline=1',method:'GET',mode:'navigate'});
if(nav.asset!=='./index.html')throw Error('Offline page fallback failed');
const missing=await fetchEvent({url:'https://example.test/shop188-app/missing.js',method:'GET',mode:'cors'});
if(!missing.error)throw Error('Missing JavaScript returned HTML');
if(fetchEvent({url:'https://script.google.com/exec',method:'POST'})!==undefined)throw Error('Intercepted sync POST');
if(fetchEvent({url:'https://example.test/duty-2/',method:'GET'})!==undefined)throw Error('Intercepted another application');
let reply;tabs=[{url:self.registration.scope},{url:self.registration.scope+'index.html'}];
handlers.message({data:{type:'APPLY_UPDATE'},ports:[{postMessage:m=>reply=m}],waitUntil:p=>lastPromise=p});await lastPromise;
if(reply!=='BUSY'||skips)throw Error('Updated with two tabs');
tabs=[tabs[0]];handlers.message({data:{type:'APPLY_UPDATE'},ports:[{postMessage:m=>reply=m}],waitUntil:p=>lastPromise=p});await lastPromise;
if(reply!=='OK'||skips!==1)throw Error('Explicit update failed');
return ['all offline assets cached','no automatic skipWaiting','other caches retained','offline navigation','missing JS fails explicitly','POST and other apps untouched','multiple tabs block update','explicit update accepted'];
})().then(results=>console.log('PASS',results.join(', '))).catch(e=>{console.error(e);process.exitCode=1;});
