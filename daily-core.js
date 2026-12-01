/* Offline daily ledger. Retains the original shop188_data array and values. */
(function(root) {
'use strict';
const defaults = [
  {
    "id": 1,
    "name": "10-300 Перемещение, укладка тары эл штабелером",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 2,
    "name": "50-300 Перемещение по скл кран-балкой",
    "time": 0.34,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 3,
    "name": "50-450 Погрузка, выгрузка кран-балкой",
    "time": 0.34,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 4,
    "name": "10-300 Погрузка, выгрузка пленки вручную",
    "time": 0.56,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 5,
    "name": "50-300 Перемещение по скл рохлей",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 6,
    "name": "50-500 Подъем, перемещение, укладка ПКИ эл штабелером",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 7,
    "name": "10-300 Подъем, перемещение, укладка ПКИ тележкой",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 8,
    "name": "50-300 Выгрузка ПКИ из машины эл. штабелером",
    "time": 0.36,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 9,
    "name": "10-50 Погрузка, выгрузка материалов вручную",
    "time": 0.58,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 10,
    "name": "10-50 Погрузка, выгрузка материалов эл штабелером",
    "time": 0.3,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 11,
    "name": "10-50 Погрузка, выгрузка материалов тележкой",
    "time": 0.36,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 12,
    "name": "50-250 Перемещение материалов тележкой",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 13,
    "name": "50-250 Перемещение материалов эл штабелером",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 14,
    "name": "10-50 Перемещение материалов вручную",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 15,
    "name": "10-200 Выгрузка-погрузка ТМЦ вручную",
    "time": 0.51,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 16,
    "name": "10-100 Укладка ТМЦ вручную",
    "time": 0.42,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 17,
    "name": "10-50 Погрузка выгрузка бочек",
    "time": 0.53,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 18,
    "name": "30-300 Выдача ТМЦ в цех рохлей",
    "time": 0.51,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 19,
    "name": "250-500 Выдача ТМЦ в цех с помощью электроштабелера",
    "time": 0.36,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 20,
    "name": "100-500 Выгрузка-погрузка препрега с помощью рохли",
    "time": 0.3,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 21,
    "name": "100-500 Перемещение и укладка препрега с помощью рохли",
    "time": 0.28,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 22,
    "name": "100-300 Погрузка-выгрузка ящиков БПЛА с помощью крана",
    "time": 0.26,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 23,
    "name": "10-300 Укладка, сортировка и перемещение ящиков БПЛА вручную",
    "time": 0.25,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 24,
    "name": "пленка машиной",
    "time": 0,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 25,
    "name": "Стружка машиной",
    "time": 0,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  },
  {
    "id": 26,
    "name": "картон машиной",
    "time": 0,
    "values": [],
    "syncedLength": 0,
    "needsFullUpdate": false
  }
];
function validDate(date) {
 if(typeof date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
 const d=new Date(date+'T12:00:00Z');
 return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===date;
}
function dateRequired(date) {if(!validDate(date)) throw Error('Укажите корректную дату');}
function today(now=new Date()) {return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');}
function offset(date,days) {dateRequired(date);const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function week(date) {dateRequired(date);const day=new Date(date+'T12:00:00Z').getUTCDay();const from=offset(date,-((day+6)%7));return {from,to:offset(from,6)};}
function normalize(input) {
 if(!Array.isArray(input)) throw Error('Неверный формат данных. Исходное сохранение оставлено на месте.');
 const seen=new Set();
 return input.map(item=>{
  if(!item || !Number.isInteger(item.id) || seen.has(item.id) || typeof item.name!=='string' || !Number.isFinite(item.time) || !Array.isArray(item.values)) throw Error('Повреждён список работ');
  seen.add(item.id);
  if(item.values.some(v=>(typeof v!=='number' && typeof v!=='string') || String(v).trim()==='' || !Number.isFinite(Number(v)))) throw Error('Повреждены количества');
  const dates=item.dates===undefined ? item.values.map(()=>null) : item.dates;
  if(!Array.isArray(dates) || dates.length!==item.values.length || dates.some(d=>d!==null && !validDate(d))) throw Error('Даты записей не соответствуют количествам');
  const length=Number.isInteger(item.syncedLength) && item.syncedLength>=0 ? item.syncedLength : 0;
  const boxes=item.id===22 || item.id===23;
  const recalculate=boxes && item.countingRule!=='boxes375-ceil300-v1' && item.values.length>0;
  return {...item,...(boxes?{countingRule:'boxes375-ceil300-v1'}:{}),values:[...item.values],dates:[...dates],syncedLength:Math.min(length,item.values.length),needsFullUpdate:!!item.needsFullUpdate || length>item.values.length || recalculate};
 });
}
function fresh() {return normalize(defaults);}
function quantity(value) {const n=Number(value);if(String(value).trim()==='' || !Number.isFinite(n) || n<=0) throw Error('Введите число больше нуля');return n;}
function change(data,taskId,index,value,date) {
 const next=normalize(data); const item=next.find(i=>i.id===taskId);
 if(!item) throw Error('Работа не найдена');
 if(date!==null) dateRequired(date);
 if(index===null) {dateRequired(date);item.values.push(quantity(value));item.dates.push(date);}
 else {
  if(!Number.isInteger(index) || index<0 || index>=item.values.length) throw Error('Запись не найдена');
  if(Number(item.values[index])!==quantity(value)) item.needsFullUpdate=true;
  item.values[index]=quantity(value);item.dates[index]=date;
 }
 return next;
}
function remove(data,taskId,index) {
 const next=normalize(data);const item=next.find(i=>i.id===taskId);
 if(!item || !Number.isInteger(index) || index<0 || index>=item.values.length) throw Error('Запись не найдена');
 item.values.splice(index,1);item.dates.splice(index,1);item.syncedLength=0;item.needsFullUpdate=true;return next;
}
function sum(values) {return values.reduce((s,v)=>s+Number(v),0);}
// Weight estimates are derived; entered values and historical dates are never rewritten.
function averageWeightKg(task) {
 const match=/^\s*(\d+(?:[.,]\d+)?)\s*[-–—]\s*(\d+(?:[.,]\d+)?)(?:\s|$)/.exec(task.name);
 if(!match)return null;
 const low=Number(match[1].replace(',','.')),high=Number(match[2].replace(',','.'));
 return low>=0 && high>=low ? (low+high)/2 : null;
}
function isBoxTask(task) {return task.id===22 || task.id===23;}
function accounted(task,value) {return isBoxTask(task)?Math.ceil(Number(value)*375/300):Number(value);}
function volume(task,values=task.values) {
 const boxes=isBoxTask(task),unitKg=boxes?375:averageWeightKg(task),count=sum(values);
 return {unitKg,quantity:count,units:sum(values.map(v=>accounted(task,v))),tonnes:unitKg===null?null:count*unitKg/1000,boxes};
}
function volumeTotals(rows) {
 return {tonnes:rows.reduce((n,r)=>n+(r.tonnes===null?0:r.tonnes),0),unweighed:rows.filter(r=>r.tonnes===null).reduce((n,r)=>n+r.entries,0)};
}
function report(data,from,to) {
 dateRequired(from);dateRequired(to);if(from>to) throw Error('Дата начала должна быть не позже даты окончания');
 const rows=[],days=new Map();let undated=0;
 for(const task of normalize(data)) {
  const selected=[];
  task.values.forEach((value,i)=>{
   const date=task.dates[i];if(date===null){undated++;return;}
   if(date<from || date>to) return;
   const q=Number(value);selected.push(q);
   if(!days.has(date)) days.set(date,[]);
   days.get(date).push({id:task.id,name:task.name,...volume(task,[q]),time:task.time,norm:accounted(task,q)*task.time});
  });
  if(selected.length) {const v=volume(task,selected);rows.push({id:task.id,name:task.name,values:selected,entries:selected.length,...v,time:task.time,norm:v.units*task.time});}
 }
 const daily=[...days.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([date,entries])=>{
  const grouped=new Map();for(const e of entries){if(!grouped.has(e.id))grouped.set(e.id,{...e,quantity:0,units:0,tonnes:e.tonnes===null?null:0,norm:0,entries:0});const row=grouped.get(e.id);row.quantity+=e.quantity;row.units+=e.units;if(row.tonnes!==null)row.tonnes+=e.tonnes;row.norm+=e.norm;row.entries++;}
  const dayRows=[...grouped.values()];return {date,rows:dayRows,...volumeTotals(dayRows)};
 });
 return {from,to,rows,daily,undated,...volumeTotals(rows),entries:rows.reduce((n,r)=>n+r.entries,0),norm:rows.reduce((n,r)=>n+r.norm,0)};
}
function csv(report) {
 const cell=x=>{
  let value=typeof x==='number'?String(Math.round(x*1e8)/1e8).replace('.',','):String(x??'');
  if(typeof x==='string' && /^[=+@\-]/.test(value))value="'"+value;
  return '"'+value.replace(/"/g,'""')+'"';
 };
 const rows=[['Период',report.from,report.to],['Итог по видам работ'],['№','Работа','Записей','Введено','Учёт, ед.','Вес единицы, кг','Объём, т','Норма','Учёт × норма']];
 for(const r of report.rows)rows.push([r.id,r.name,r.entries,r.quantity,r.units,r.unitKg,r.tonnes,r.time,r.norm]);
 rows.push(['Всего записей',report.entries],['Итого по нормам',report.norm],['Общий объём работ, т (оценка)',report.tonnes],['Записей без указанного веса',report.unweighed],['Старых записей без даты, вне периода',report.undated],['Правило №22/23','Каждая запись: округлить вверх (ящики × 375 / 300). Тоннаж без округления: ящики × 375 / 1000.'],['Примечание','Средний вес диапазона; один груз учитывается отдельно в каждой операции.'],[],['По дням'],['Дата','№','Работа','Введено','Учёт, ед.','Вес единицы, кг','Объём, т','Норма','Учёт × норма']);
 for(const day of report.daily)for(const r of day.rows)rows.push([day.date,r.id,r.name,r.quantity,r.units,r.unitKg,r.tonnes,r.time,r.norm]);
 return '\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n');
}
function syncRows(data) {
 return normalize(data).filter(i=>i.needsFullUpdate || i.values.length>i.syncedLength).map(i=>{
  const raw=i.needsFullUpdate ? i.values : i.values.slice(i.syncedLength);
  const values=raw.map(v=>accounted(i,v));
  return {id:i.id,name:i.name,time:i.time,price:values.join('+'),quantity:sum(values),isFullUpdate:i.needsFullUpdate};
 });
}
const api={validDate,today,offset,week,normalize,fresh,quantity,change,remove,sum,averageWeightKg,isBoxTask,accounted,volume,volumeTotals,report,csv,syncRows};
root.ShopDaily=api;if(typeof module!=='undefined' && module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
