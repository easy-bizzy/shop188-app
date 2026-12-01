const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),legacy='f5d310aa8601c96049d5747ac4379f6ef9902088';
const old={};for(const file of ['index.html','service-worker.js'])old[file]=execFileSync('git',['show',legacy+':'+file]);
let version=1;
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 const file=path.resolve(root,name);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{
  let body=version===1&&old[name]?old[name]:fs.readFileSync(file);
  if(version===3&&name==='service-worker.js')body=String(body).replace("shop188-daily-v3-3","shop188-upgrade-test");
  if(version===3&&name==='index.html')body=String(body).replace('Версия 3.3','Версия 4 — проверка');
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
  res.setHeader('Cache-Control','no-store');res.end(body);
 }catch(e){res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch();
 try{
  const context=await browser.newContext({acceptDownloads:true}),url='http://127.0.0.1:'+server.address().port;
  let page=await context.newPage();await page.goto(url);await page.evaluate(async()=>{await navigator.serviceWorker.register('service-worker.js');await navigator.serviceWorker.ready;});await page.reload();
  const raw=JSON.stringify([{id:1,name:'Укладка штабелером',time:0.28,values:[7,11],syncedLength:1,needsFullUpdate:false}]);
  await page.evaluate(raw=>localStorage.setItem('shop188_data',raw),raw);
  version=2;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shop188_data')),raw);
  await page.close();
  await new Promise(resolve=>setTimeout(resolve,1500));
  page=await context.newPage();await page.goto(url);
  await page.getByText('Версия 3.3 · Данные сохраняются на этом устройстве').waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('shop188_data:before-daily-v3')),raw);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shop188_data')),raw);
  await page.locator('#work-date').fill('2026-12-03');await page.locator('#work-date').dispatchEvent('change');
  await page.locator('.input-group input').first().fill('4');await page.locator('.input-group button').first().click();
  const after=await page.evaluate(()=>localStorage.getItem('shop188_data'));
  assert.deepEqual(JSON.parse(after)[0].values,[7,11,4]);
  assert.deepEqual(JSON.parse(after)[0].dates,[null,null,'2026-12-03']);
  version=3;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  await page.locator('#update').waitFor({state:'visible'});
  page.on('dialog',dialog=>dialog.accept());
  const download=page.waitForEvent('download');
  await page.locator('#apply-update').click();
  const backup=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
  assert.deepEqual(backup.data,JSON.parse(after));
  await page.getByText('Версия 4 — проверка · Данные сохраняются на этом устройстве').waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('shop188_data')),after);
  await context.setOffline(true);await page.reload();
  assert.equal(await page.evaluate(()=>localStorage.getItem('shop188_data')),after);
  await page.locator('#work-date').fill('2026-12-03');await page.locator('#report-day').click();
  assert.match(await page.locator('#report-output').innerText(),/4/);
  console.log('PASS real legacy worker to daily upgrade; exact history and backup; next update with downloaded JSON; offline reload');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
