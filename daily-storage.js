(function(root){
'use strict';
const KEY='shop188_data',BACKUP='shop188_data:before-daily-v3';
function create(storage,core){
 let expected,loaded=false;
 function backup(raw,key){if(raw===null)return;storage.setItem(key,raw);if(storage.getItem(key)!==raw)throw Error('Не удалось проверить резервную копию');}
 function open(){
  expected=storage.getItem(KEY);
  if(expected!==null && storage.getItem(BACKUP)===null)backup(expected,BACKUP);
  const data=expected===null?core.fresh():core.normalize(JSON.parse(expected));
  loaded=true;return data;
 }
 function write(data){
  if(!loaded)throw Error('Данные ещё не прочитаны');
  if(storage.getItem(KEY)!==expected)throw Error('Данные изменены в другом окне. Закройте это окно и откройте приложение снова.');
  const valid=core.normalize(data),raw=JSON.stringify(valid);
  if(raw!==expected){backup(expected,KEY+':previous');storage.setItem(KEY,raw);if(storage.getItem(KEY)!==raw)throw Error('Ошибка проверки сохранения');expected=raw;}
  return valid;
 }
 function recovery(){const out={};for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key===KEY || key.startsWith(KEY+':'))out[key]=storage.getItem(key);}return out;}
 return {open,write,recovery};
}
root.ShopStorage={create};if(typeof module!=='undefined' && module.exports)module.exports=root.ShopStorage;
})(typeof globalThis!=='undefined'?globalThis:this);
