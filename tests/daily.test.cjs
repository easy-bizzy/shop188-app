const core=require('../daily-core.js');
const storage=require('../daily-storage.js');
const results=(function(){

const assert=(v,message='assertion failed')=>{if(!v)throw Error(message);};
const eq=(a,b)=>assert(JSON.stringify(a)===JSON.stringify(b),'Expected '+JSON.stringify(b)+'; got '+JSON.stringify(a));
const throws=fn=>{let ok=false;try{fn();}catch(e){ok=true;}assert(ok,'Expected rejection');};
const tests=[];
function test(name,fn){fn();tests.push(name);}
function memory(initial={}){const map=new Map(Object.entries(initial));let fail=false;return {map,deny:()=>fail=true,get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>{if(fail)throw Error('QuotaExceededError');map.set(k,v);},removeItem:k=>map.delete(k)};}
const legacy=[{id:1,name:'Штабелер',time:0.28,values:[10,20],syncedLength:1,custom:'preserve'}];
test('migration preserves values, sync cursor and extra fields without inventing dates',()=>{
 const n=core.normalize(legacy);eq(n[0].dates,[null,null]);eq(n[0].values,[10,20]);eq(n[0].syncedLength,1);eq(n[0].custom,'preserve');assert(!('dates' in legacy[0]));
});
test('selected dates survive adding, editing, deleting and reloading',()=>{
 let n=core.change(core.fresh(),1,null,12,'2026-11-30');n=core.change(n,1,null,8,'2026-12-01');n=core.change(n,2,null,7,'2026-12-01');
 n=core.change(n,1,0,15,'2026-11-29');n=core.remove(n,1,1);
 const db=memory(),store=storage.create(db,core);store.open();store.write(n);
 const loaded=storage.create(db,core).open();eq(loaded.find(i=>i.id===1).values,[15]);eq(loaded.find(i=>i.id===1).dates,['2026-11-29']);eq(loaded.find(i=>i.id===2).dates,['2026-12-01']);
});
test('period is inclusive and excludes undated and out-of-period entries',()=>{
 let n=core.normalize(legacy);for(const [q,d] of [[3,'2026-11-29'],[5,'2026-11-30'],[7,'2026-12-01'],[11,'2026-12-02']])n=core.change(n,1,null,q,d);
 const r=core.report(n,'2026-11-30','2026-12-01');eq(r.rows[0].quantity,12);eq(r.entries,2);eq(r.undated,2);eq(r.daily.map(d=>d.date),['2026-11-30','2026-12-01']);
});
test('assigning a date to an old entry preserves quantity and sync state',()=>{
 let n=core.normalize(legacy);n=core.change(n,1,0,10,'2026-11-30');eq(n[0].syncedLength,1);eq(n[0].needsFullUpdate,false);eq(core.report(n,'2026-11-30','2026-11-30').rows[0].quantity,10);
});
test('weekly range crosses month and year boundaries correctly',()=>{
 eq(core.week('2027-01-01'),{from:'2026-12-28',to:'2027-01-03'});eq(core.week('2026-11-30'),{from:'2026-11-30',to:'2026-12-06'});
 assert(core.validDate('2028-02-29'));assert(!core.validDate('2026-02-29'));throws(()=>core.report(core.fresh(),'2026-12-01','2026-11-30'));
});
test('empty day and empty period have zero records',()=>{
 const r=core.report(core.fresh(),'2026-11-30','2026-11-30');eq(r.rows,[]);eq(r.entries,0);eq(r.norm,0);
});
test('CSV contains inclusive range, task totals and daily details',()=>{
 const n=core.change(core.fresh(),1,null,2.5,'2026-11-30');const csv=core.csv(core.report(n,'2026-11-30','2026-12-01'));
 assert(csv.startsWith('\uFEFF'));assert(csv.includes('"2,5"'));assert(csv.includes('По дням'));assert(csv.includes('2026-12-01'));assert(csv.includes('"0,7"'));
});
test('invalid quantities, dates, misaligned imports and duplicate task IDs are rejected',()=>{
 for(const q of ['',0,-1,'abc',Infinity])throws(()=>core.change(core.fresh(),1,null,q,'2026-11-30'));
 throws(()=>core.change(core.fresh(),1,null,1,'2026-02-30'));
 throws(()=>core.normalize([{...legacy[0],dates:['2026-11-30']}]));
 throws(()=>core.normalize([legacy[0],legacy[0]]));
});
test('first read backs up original bytes before normalization',()=>{
 const raw=JSON.stringify(legacy),db=memory({shop188_data:raw});storage.create(db,core).open();
 eq(db.getItem('shop188_data'),raw);eq(db.getItem('shop188_data:before-daily-v3'),raw);
});
test('corrupt original is retained and exported for recovery',()=>{
 const db=memory({shop188_data:'{broken'}),store=storage.create(db,core);throws(()=>store.open());eq(db.getItem('shop188_data'),'{broken');eq(store.recovery()['shop188_data:before-daily-v3'],'{broken');
});
test('quota failure never replaces persisted history',()=>{
 const raw=JSON.stringify(legacy),db=memory({shop188_data:raw}),store=storage.create(db,core);const n=store.open();db.deny();throws(()=>store.write(core.change(n,1,null,9,'2026-11-30')));eq(db.getItem('shop188_data'),raw);
});
test('stale tabs cannot replace newer history',()=>{
 const db=memory({shop188_data:JSON.stringify(legacy)}),a=storage.create(db,core),b=storage.create(db,core);const first=a.open(),second=b.open();a.write(core.change(first,1,null,1,'2026-11-30'));
 const raw=db.getItem('shop188_data');throws(()=>b.write(core.change(second,1,null,2,'2026-11-30')));eq(db.getItem('shop188_data'),raw);
});
test('quantity corrections and deletions send full totals to legacy sync, dates do not',()=>{
 let n=core.normalize([{...legacy[0],syncedLength:2}]);n=core.change(n,1,0,5,null);eq(core.syncRows(n)[0].quantity,25);eq(core.syncRows(n)[0].isFullUpdate,true);
 n=core.remove(n,1,1);n=core.remove(n,1,0);eq(core.syncRows(n)[0].quantity,0);eq(core.syncRows(n)[0].isFullUpdate,true);
});

test('range midpoint gives tonnes and unknown weights stay explicit',()=>{
 let n=core.change(core.fresh(),1,null,10,'2026-12-01');n=core.change(n,24,null,4,'2026-12-01');
 const r=core.report(n,'2026-12-01','2026-12-01');eq(r.tonnes,1.55);eq(r.unweighed,1);eq(r.rows[0].unitKg,155);eq(r.rows[1].tonnes,null);eq(r.daily[0].tonnes,1.55);
});
test('both box tasks use exact 375 kg and ceil norm units without inflating tonnes',()=>{
 for(const id of [22,23]){const n=core.change(core.fresh(),id,null,10,'2026-12-01');const r=core.report(n,'2026-12-01','2026-12-01');
  eq(r.rows[0].quantity,10);eq(r.rows[0].units,13);eq(r.rows[0].tonnes,3.75);eq(r.rows[0].norm,13*n.find(t=>t.id===id).time);eq(n.find(t=>t.id===id).values,[10]);
 }
});
test('rounding is per saved operation, never repeated on daily or period totals',()=>{
 let n=core.change(core.fresh(),23,null,1,'2026-12-01');n=core.change(n,23,null,1,'2026-12-01');n=core.change(n,23,null,4,'2026-12-02');
 const r=core.report(n,'2026-12-01','2026-12-02');eq(r.rows[0].quantity,6);eq(r.rows[0].units,9);eq(r.tonnes,2.25);eq(r.daily.map(d=>d.rows[0].units),[4,5]);
});
test('old actual box quantities survive migration, export and reload without double conversion',()=>{
 const raw=[{id:23,name:'10-300 Укладка',time:0.25,values:[10],dates:['2026-12-01'],syncedLength:1}];
 const n=core.normalize(raw);eq(n[0].values,[10]);eq(n[0].needsFullUpdate,true);eq(core.syncRows(n)[0].quantity,13);eq(core.syncRows(n)[0].isFullUpdate,true);
 const synced=core.normalize([{...n[0],needsFullUpdate:false}]);eq(core.syncRows(synced),[]);eq(core.report(core.normalize(JSON.parse(JSON.stringify(synced))),'2026-12-01','2026-12-01').rows[0].units,13);
 eq(raw[0].values,[10]);assert(!('countingRule' in raw[0]));
});
test('box edit/delete adjusts tonnes, units and Google replacement consistently',()=>{
 let n=core.change(core.fresh(),22,null,10,'2026-12-01');n=core.change(n,22,0,4,'2026-12-01');
 eq(core.report(n,'2026-12-01','2026-12-01').rows[0].units,5);eq(core.report(n,'2026-12-01','2026-12-01').tonnes,1.5);eq(core.syncRows(n)[0].price,'5');
 n=core.remove(n,22,0);eq(core.syncRows(n)[0].quantity,0);eq(core.report(n,'2026-12-01','2026-12-01').tonnes,0);
});
test('box tonnes exclude undated and out-of-period records and CSV keeps entered and accounted counts',()=>{
 const n=core.normalize([{id:23,name:'10-300 Укладка',time:0.25,values:[10,20,30],dates:['2026-12-01',null,'2026-12-02']}]);
 const r=core.report(n,'2026-12-01','2026-12-01');eq(r.tonnes,3.75);eq(r.undated,1);eq(r.entries,1);
 const csv=core.csv(r);assert(csv.includes('"10";"13";"375";"3,75"'));assert(csv.includes('Общий объём работ'));assert(csv.includes('Старых записей без даты'));
});

return tests;

})();
for(const name of results) console.log('PASS',name);
console.log(results.length+' tests passed');
