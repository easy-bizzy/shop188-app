const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 let name=pathname==='/'?'index.html':pathname.slice(1);
 const file=path.resolve(root,name);
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','no-cache');res.end(fs.readFileSync(file));}catch(e){res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.waitForFunction(()=>document.getElementById('update').hidden);
  assert.doesNotMatch(await page.locator('#notice').innerText(),/Доступна новая версия/);
  const legacy=JSON.stringify([{id:1,name:'Укладка штабелером',time:0.28,values:[5],syncedLength:1}]);
  await page.evaluate(raw=>localStorage.setItem('shop188_data',raw),legacy);
  await page.reload();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.reload(); // Ensure this document is controlled before switching network off.
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload({waitUntil:'load'});
  await page.locator('#status').filter({hasText:'Без интернета'}).waitFor();
  await page.locator('#work-date').fill('2026-12-03');
  await page.locator('#work-date').dispatchEvent('change');
  await page.locator('.card .input-group input').first().fill('12');
  await page.locator('.card .input-group button').first().click();
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('shop188_data')));
  assert.deepEqual(stored[0].values,[5,12]);assert.deepEqual(stored[0].dates,[null,'2026-12-03']);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shop188_data:before-daily-v3')),legacy);
  await page.locator('#report-day').click();
  assert.match(await page.locator('#report-output').innerText(),/12/);
  const downloaded=page.waitForEvent('download');
  await page.locator('#csv').click();const csv=await downloaded;
  const content=fs.readFileSync(await csv.path(),'utf8');
  assert.match(content,/2026-12-03/);assert.match(content,/"12"/);
  await page.locator('#undated').click();
  await page.locator('.card details summary').click();
  await page.locator('.entry input[type=date]').fill('2026-12-02');
  await page.locator('.entry button').filter({hasText:'Сохранить'}).click();
  await page.locator('#report-from').fill('2026-12-02');await page.locator('#report-to').fill('2026-12-03');await page.locator('#report-build').click();
  assert.match(await page.locator('#report-output').innerText(),/17/);
  await page.reload({waitUntil:'load'});
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('shop188_data'))[0].dates),['2026-12-02','2026-12-03']);
  assert.deepEqual(errors,[]);
  await page.screenshot({path:path.join(root,'offline-mobile.png'),fullPage:true});

  await page.evaluate(()=>localStorage.setItem('shop188_data',JSON.stringify(ShopDaily.fresh())));
  await page.reload();await page.locator('#work-date').fill('2026-12-03');await page.locator('#work-date').dispatchEvent('change');
  await page.locator('#search').fill('БПЛА');
  for(const i of [0,1]){await page.locator('.card .input-group input').nth(i).fill('10');await page.locator('.card .input-group button').nth(i).click();}
  await page.locator('#report-day').click();
  assert.equal(await page.locator('.card .total').filter({hasText:'13 ед.'}).count(),2);
  assert.match(await page.locator('.volume-total').innerText(),/7,5/);
  const boxRaw=await page.evaluate(()=>JSON.parse(localStorage.getItem('shop188_data')).filter(t=>t.id===22||t.id===23).map(t=>t.values));
  assert.deepEqual(boxRaw,[[10],[10]]);
  await page.screenshot({path:path.join(root,'volume-mobile.png'),fullPage:true});
  console.log('PASS offline box input 10 to 13, raw values unchanged, both operations total 7.5 tonnes');

  console.log('PASS Chromium offline reload, selected-day entry, legacy preservation, CSV download, date assignment, report and persistence');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
