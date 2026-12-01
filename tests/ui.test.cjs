const fs=require('node:fs');
const core=require('../daily-core.js'),storage=require('../daily-storage.js');
const html=fs.readFileSync(__dirname+'/../index.html','utf8'),app=fs.readFileSync(__dirname+'/../daily-app.js','utf8');
const results=(function(){
function fakeEnvironment(raw){
 class Element {
  constructor(tag='div'){this.tagName=tag;this.children=[];this.value='';this.hidden=false;this.disabled=false;this.textContent='';this.innerHTML='';}
  append(...nodes){this.children.push(...nodes);}
  set textContent(value){this._text=String(value);this.children=[];}
  get textContent(){return this._text;}
  setAttribute(k,v){this[k]=v;}
  get childElementCount(){return this.children.length;}
  remove(){}
  click(){this.onclick?.();}
 }
 const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
 const elements=Object.fromEntries(ids.map(id=>[id,new Element()]));
 const doc={getElementById:id=>elements[id],createElement:tag=>new Element(tag),body:new Element('body')};
 const map=new Map(raw?[['shop188_data',raw]]:[]);
 const local={get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const window={addEventListener(){},print(){}};const navigator={onLine:false};
 new Function('ShopDaily','ShopStorage','document','localStorage','window','navigator','confirm','location',app)(core,storage,doc,local,window,navigator,()=>true,{reload(){}});
 return {elements,map,doc};
}
function check(value,message){if(!value)throw Error(message);}
const env=fakeEnvironment(JSON.stringify([{id:1,name:'Штабелер',time:0.28,values:[5],syncedLength:1}]));
check(env.elements.status.textContent.includes('Без интернета'),'offline status');
check(env.elements.undated.textContent.includes('1'),'legacy bucket');
env.elements['work-date'].value='2026-12-03';env.elements['work-date'].onchange();
const group=env.elements.cards.children[0].children[0];
group.children[0].value='12';group.children[1].onclick();
const saved=JSON.parse(env.map.get('shop188_data'));
check(saved[0].values[0]===5 && saved[0].dates[0]===null,'legacy stays undated');
check(env.elements.cards.children.length===1,'rerender clears cards without replaceChildren');
check(saved[0].values[1]===12 && saved[0].dates[1]==='2026-12-03','selected date persists');
env.elements['report-day'].onclick();
check(env.elements['report-output'].innerHTML.includes('12'),'daily report UI');
env.elements['report-week'].onclick();
check(env.elements['report-from'].value==='2026-11-30' && env.elements['report-to'].value==='2026-12-06','week selection');
const reloaded=fakeEnvironment(env.map.get('shop188_data'));
check(reloaded.map.get('shop188_data')===env.map.get('shop188_data'),'reload leaves stored history');
const invalid=fakeEnvironment('{broken');
check(!invalid.elements.failure.hidden && invalid.elements.workspace.hidden,'corrupt state blocks input');

const boxes=fakeEnvironment(JSON.stringify([{id:23,name:'10-300 Укладка БПЛА',time:0.25,values:[10],dates:['2026-12-03'],syncedLength:1}]));
boxes.elements['work-date'].value='2026-12-03';boxes.elements['work-date'].onchange();boxes.elements['report-day'].onclick();
check(boxes.elements.cards.children[0].children.some(e=>e.textContent.includes('13 ед.')),'box card accounted units');
check(boxes.elements['report-output'].innerHTML.includes('3,75'),'report actual tonnes');
check(boxes.elements['report-output'].innerHTML.includes('10 ящ.'),'report preserves actual entered count');

return ['box quantities and tonnes','offline UI initialization','legacy bucket shown','selected day add/save','daily report controls','weekly range controls','reload persistence','corrupt data blocking'];
})();
console.log('PASS',results.join(', '));
