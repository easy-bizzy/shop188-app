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
return tests;

})();
for(const name of results) console.log('PASS',name);
console.log(results.length+' tests passed');
