/* All accounting and report generation run on this device. */
(function(){
'use strict';
const core=ShopDaily,store=ShopStorage.create(localStorage,core),$=id=>document.getElementById(id);
const GOOGLE_SCRIPT_URL="https://script.google.com/macros/s/AKfycbz5pGuK0zexI_H5tKwAd3LrYE5udPGTmWrATZCqOW212sBrCCs74VhvZ4haBjeBVJWA/exec";
let data=[],undatedMode=false,report=null,busy=false;
const format=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:4});
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const displayDate=d=>d?d.split('-').reverse().join('.'):'Без даты';
function notice(message){$('notice').textContent=message;$('notice').hidden=!message;}
function fail(error){$('failure-text').textContent=error.message;$('failure').hidden=false;$('workspace').hidden=true;}
function save(next){try{data=store.write(next);}catch(e){fail(e);throw e;}}
function download(text,name,type='application/json'){
 if(window.AndroidFiles){
  return new Promise((resolve,reject)=>{
   if(window.onAndroidFileSaved)return reject(Error('Сначала завершите сохранение предыдущего файла'));
   window.onAndroidFileSaved=ok=>{delete window.onAndroidFileSaved;ok?resolve():reject(Error('Сохранение файла отменено или не удалось'));};
   try{window.AndroidFiles.saveText(text,name,type);}catch(e){delete window.onAndroidFileSaved;reject(e);}
  });
 }
 const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function backup(){return download(JSON.stringify({format:'shop188-daily',version:3,exportedAt:new Date().toISOString(),data},null,2),'norms188-backup-'+core.today()+'.json');}
function matching(item){return item.values.map((value,index)=>({value,index,date:item.dates[index]})).filter(e=>undatedMode?e.date===null:e.date===$('work-date').value);}
function render(){
 const unknown=data.reduce((n,t)=>n+t.dates.filter(d=>d===null).length,0);
 $('undated').hidden=!unknown;$('undated').textContent=undatedMode?'Вернуться к выбранному дню':'Старые записи без даты: '+unknown;
 $('legacy-note').hidden=!undatedMode;
 $('day-heading').textContent=undatedMode?'Старые записи без даты':'Записи за '+displayDate($('work-date').value);
 const entries=data.flatMap(matching);
 const dayVolume=core.volumeTotals(data.map(item=>{const selected=matching(item);return {...core.volume(item,selected.map(e=>e.value)),entries:selected.length};}));
 $('day-summary').textContent='Записей: '+entries.length+' · Общий объём работ: ≈ '+format(dayVolume.tonnes)+' т'+(dayVolume.unweighed?' · Без веса: '+dayVolume.unweighed+' записей':'');
 const search=$('search').value.toLocaleLowerCase().trim(),cards=$('cards');cards.textContent='';
 for(const item of data){
  if(search && !(item.id+' '+item.name).toLocaleLowerCase().includes(search))continue;
  const values=matching(item);if(undatedMode && !values.length)continue;
  const card=document.createElement('article');card.className='card';
  card.innerHTML='<h3>№'+item.id+' · '+esc(item.name)+'</h3><p class="muted">Норма времени: '+format(item.time)+'</p>';
  if(!undatedMode){
   const group=document.createElement('div');group.className='input-group';
   const input=document.createElement('input');input.type='number';input.min='0';input.step='any';input.inputMode='decimal';input.placeholder=core.isBoxTask(item)?'Ящиков, шт.':'Количество';input.setAttribute('aria-label',(core.isBoxTask(item)?'Количество ящиков: ':'Количество: ')+item.name);
   const add=document.createElement('button');add.className='primary';add.textContent='Добавить';
   const submit=()=>{if(busy)return;try{save(core.change(data,item.id,null,input.value,$('work-date').value));notice('Сохранено за '+displayDate($('work-date').value));render();renderReport();}catch(e){notice(e.message);}};
   add.onclick=submit;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit();}};group.append(input,add);card.append(group);
  }
  const total=document.createElement('p');total.className='total';const measured=core.volume(item,values.map(v=>v.value));total.textContent=measured.boxes?'Введено: '+format(measured.quantity)+' ящ. · Учёт: '+format(measured.units)+' ед.':'Количество: '+format(measured.quantity);card.append(total);
  const mass=document.createElement('p');mass.className='mass-note';mass.textContent=measured.tonnes===null?'Вес не указан — тоннаж не рассчитывается.':'Объём: '+(measured.boxes?'':'≈ ')+format(measured.tonnes)+' т · '+format(measured.unitKg)+' кг/'+(measured.boxes?'ящик':'ед. в среднем');card.append(mass);
  if(measured.boxes){const hint=document.createElement('p');hint.className='box-rule';hint.textContent='Каждая запись: ящики × 375 ÷ 300, округляем вверх. Например, 10 ящиков → 13 учётных ед.; масса 3,75 т.';card.append(hint);}
  if(values.length){
   const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Записи ('+values.length+') · изменить / указать дату';details.append(summary);
   for(const entry of values){
    const row=document.createElement('div');row.className='entry';
    const qLabel=document.createElement('label');qLabel.textContent=core.isBoxTask(item)?'Ящиков, шт.':'Количество';
    const q=document.createElement('input');q.type='number';q.step='any';q.value=entry.value;qLabel.append(q);
    const dLabel=document.createElement('label');dLabel.textContent='Дата';
    const d=document.createElement('input');d.type='date';d.value=entry.date||'';dLabel.append(d);
    const apply=document.createElement('button');apply.textContent='Сохранить';
    apply.onclick=()=>{if(busy)return;try{save(core.change(data,item.id,entry.index,q.value,d.value||null));render();renderReport();notice('Запись сохранена');}catch(e){notice(e.message);}};
    const remove=document.createElement('button');remove.className='danger';remove.textContent='Удалить';
    remove.onclick=()=>{if(busy || !confirm('Удалить '+entry.value+' — '+item.name+' ('+displayDate(entry.date)+')?'))return;try{save(core.remove(data,item.id,entry.index));render();renderReport();}catch(e){notice(e.message);}};
    row.append(qLabel,dLabel,apply,remove);details.append(row);
   }
   card.append(details);
  }
  cards.append(card);
 }
 if(!cards.childElementCount)cards.textContent='Нет подходящих записей или видов работ.';
 const pending=core.syncRows(data).length;$('sync-count').textContent='Работ с изменениями для отправки: '+pending;
}
function table(rows,details=false){
 return '<div class="table-wrap"><table><thead><tr><th>Работа</th><th class="num">Учёт, ед.</th><th class="num">Объём, т</th><th class="num">По норме</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>№'+r.id+' · '+esc(r.name)+'<div class="muted">Норма: '+format(r.time)+(r.unitKg===null?'':'; '+(r.boxes?'':'≈ ')+format(r.unitKg)+' кг/'+(r.boxes?'ящ.':'ед.'))+'</div>'+(details?'<div class="muted">Записей: '+r.entries+'</div>':'')+'</td><td class="num">'+format(r.units)+(r.boxes?'<div class="muted">'+format(r.quantity)+' ящ.</div>':'')+'</td><td class="num">'+(r.tonnes===null?'—':(r.boxes?'':'≈ ')+format(r.tonnes))+'</td><td class="num">'+format(r.norm)+'</td></tr>').join('')+'</tbody></table></div>';
}
function renderReport(){
 try{
  report=core.report(data,$('report-from').value,$('report-to').value);
  $('report-range').textContent=displayDate(report.from)+' — '+displayDate(report.to)+' (включительно)';
  $('report-warning').textContent=(report.undated?'Вне отчёта: '+report.undated+' старых записей без даты. Укажите им даты в разделе «Без даты». ':'')+(report.unweighed?'Без расчёта тоннажа: '+report.unweighed+' записей с неуказанным весом.':'');
  $('report-output').innerHTML=report.rows.length?table(report.rows,true)+'<p><b>Всего записей: '+report.entries+' · Итог по нормам: '+format(report.norm)+'</b></p><p class="volume-total">Общий объём работ: ≈ '+format(report.tonnes)+' т</p><p class="muted">Вес обычной единицы — среднее границ диапазона. №22/23: 375 кг на ящик; учёт каждой записи округляется вверх после деления массы на 300. По норме = учётные единицы × норма времени. Один груз учитывается отдельно в каждой операции.</p><h3>По дням</h3>'+report.daily.map(day=>'<h3>'+displayDate(day.date)+'</h3><p class="muted">Объём работ: ≈ '+format(day.tonnes)+' т'+(day.unweighed?'; без веса: '+day.unweighed+' записей':'')+'</p>'+table(day.rows)).join(''):'За этот период записей нет.';
  $('csv').disabled=false;$('print-report').disabled=false;
 }catch(e){report=null;$('report-output').textContent=e.message;$('report-range').textContent='';$('report-warning').textContent='';$('csv').disabled=true;$('print-report').disabled=true;}
}
function selectedDate(){const date=$('work-date').value;if(!core.validDate(date))throw Error('Выберите дату');return date;}
function setDay(date){$('work-date').value=date;undatedMode=false;render();}
function status(){$('status').textContent=navigator.onLine?'Онлайн · учёт работает на устройстве':'Без интернета · учёт и отчёты доступны';}
function lock(value){busy=value;$('workspace').inert=value;$('workspace').setAttribute('aria-busy',String(value));}
async function sync(){
 if(busy)return;
 const rows=core.syncRows(data);if(!rows.length)return notice('Нет изменений для отправки.');
 if(!navigator.onLine)return notice('Для Google нужен интернет. Дневной учёт и отчёты работают без него.');
 if(!confirm('Отправить общие суммы по '+rows.length+' видам работ в прежнюю Google Таблицу? №22/23 отправляются в учётных единицах по 300 кг. Даты в неё не передаются.'))return;
 const snapshot=JSON.stringify(data);lock(true);
 try{
  await fetch(GOOGLE_SCRIPT_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:rows})});
  // no-cors cannot verify the server response. Ask before advancing the local cursor.
  if(confirm('Запрос отправлен. Браузер не может подтвердить запись на стороне Google. Проверьте таблицу. Данные появились и можно отметить их отправленными?')){
   if(JSON.stringify(data)!==snapshot)throw Error('Данные изменились во время отправки');
   const ids=new Set(rows.map(r=>r.id));
   save(data.map(item=>ids.has(item.id)?{...item,syncedLength:item.values.length,needsFullUpdate:false}:item));
   notice('Отмечено отправленным по вашему подтверждению.');
  }else notice('Статус отправки не изменён. Перед повторной отправкой проверьте таблицу, чтобы не продублировать данные.');
 }catch(e){notice('Отправка не подтверждена: '+e.message);}
 finally{lock(false);render();}
}
async function restore(file){
 if(!file)return;
 try{
  const parsed=JSON.parse(await file.text());const next=core.normalize(Array.isArray(parsed)?parsed:parsed.data);
  if(!confirm('Заменить текущую историю содержимым файла? Сначала будет скачана резервная копия текущих записей.'))return;
  await backup();save(next);render();renderReport();notice('История восстановлена из файла.');
 }catch(e){notice('Восстановление не выполнено: '+e.message);}
 finally{$('restore').value='';}
}
async function updates(){
 if(window.AndroidFiles || !('serviceWorker' in navigator))return;
 let registration,applying=false;
 const controlledAtStart=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{$('update').hidden=true;if(applying)location.reload();else if(controlledAtStart)notice('Доступна новая версия. Закройте все окна приложения и откройте снова.');});
 try{
  registration=await navigator.serviceWorker.register('service-worker.js',{updateViaCache:'none'});
  const offer=()=>{$('update').hidden=!registration.waiting;};
  const watch=worker=>worker?.addEventListener('statechange',()=>{if(worker.state==='installed'||worker.state==='activated')offer();});
  offer();watch(registration.installing);registration.addEventListener('updatefound',()=>watch(registration.installing));
  $('apply-update').onclick=()=>{
   try{
    save(data);backup();
    if(!confirm('Резервный файл сохранён? Закройте другие окна приложения перед обновлением.'))return;
    if(!registration.waiting)return notice('Обновление уже установлено. Закройте и откройте приложение.');
    applying=true;
    const channel=new MessageChannel();channel.port1.onmessage=e=>{if(e.data!=='OK'){applying=false;notice('Закройте другие окна приложения и повторите обновление.');}channel.port1.close();};
    registration.waiting.postMessage({type:'APPLY_UPDATE'},[channel.port2]);
   }catch(e){notice(e.message);}
  };
  const check=()=>{if(navigator.onLine)registration.update().catch(()=>{});};window.addEventListener('online',check);check();
 }catch(e){notice('Пока не удалось загрузить офлайн-копию приложения: '+e.message);}
}
$('recovery').onclick=async()=>{try{await download(JSON.stringify(store.recovery(),null,2),'norms188-recovery.json');}catch(e){$('failure-text').textContent=e.message;}};
try{data=store.open();}catch(e){fail(e);return;}
$('work-date').value=core.today();const week=core.week(core.today());$('report-from').value=week.from;$('report-to').value=week.to;
$('work-date').onchange=()=>{if(core.validDate($('work-date').value)){undatedMode=false;render();}else notice('Укажите корректную дату');};
$('previous-day').onclick=()=>{try{setDay(core.offset(selectedDate(),-1));}catch(e){notice(e.message);}};
$('next-day').onclick=()=>{try{setDay(core.offset(selectedDate(),1));}catch(e){notice(e.message);}};
$('today').onclick=()=>setDay(core.today());
$('undated').onclick=()=>{undatedMode=!undatedMode;render();};
$('search').oninput=render;
$('report-build').onclick=renderReport;
$('report-from').onchange=renderReport;$('report-to').onchange=renderReport;
$('report-day').onclick=()=>{try{const date=selectedDate();$('report-from').value=date;$('report-to').value=date;renderReport();}catch(e){notice(e.message);}};
$('report-week').onclick=()=>{try{const w=core.week(selectedDate());$('report-from').value=w.from;$('report-to').value=w.to;renderReport();}catch(e){notice(e.message);}};
$('csv').onclick=async()=>{renderReport();if(report)try{await download(core.csv(report),'norms188-'+report.from+'_'+report.to+'.csv','text/csv;charset=utf-8');}catch(e){notice(e.message);}};
$('print-report').onclick=()=>{renderReport();if(report){if(window.AndroidFiles)window.AndroidFiles.printReport();else window.print();}};
$('backup').onclick=async()=>{try{await backup();}catch(e){notice(e.message);}};$('restore').onchange=e=>restore(e.target.files[0]);$('sync').onclick=sync;
window.addEventListener('online',status);window.addEventListener('offline',status);
render();renderReport();status();updates();
})();
