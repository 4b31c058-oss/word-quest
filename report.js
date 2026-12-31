// 進度回報的資料格式：遊戲、統計頁、自架伺服器共用。
export const STAGE_NAMES=['流星審判者','夜騎幽靈','3D 列印機怪人','生魚片怪人','垃圾桶聖誕老怪人','落魄乞丐'];
const num=(v,max=1e7)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
// 外面來的資料一律整理過再用
export function clean(o){
  if(!o||typeof o!=='object')return null;
  const id=String(o.id||''),name=String(o.name||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,12);
  if(!/^[a-z0-9_-]{4,40}$/i.test(id)||!name)return null;
  return{id,name,score:num(o.score),cleared:num(o.cleared,6),reached:num(o.reached,6),tries:STAGE_NAMES.map((_,i)=>num(o.tries?.[i])),right:num(o.right),wrong:num(o.wrong),acc:num(o.acc,100),combo:num(o.combo),cert:!!o.cert,pvp:num(o.pvp),t:num(o.t,1e14)};
}
export function encode(o){
  const bytes=new TextEncoder().encode(JSON.stringify(o));let s='';bytes.forEach(b=>s+=String.fromCharCode(b));
  return'WQ1.'+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
// 從一段文字（可以貼很多筆、可以是網址）找出所有回報碼
export function decodeAll(text){
  const out=[];
  for(const m of String(text).matchAll(/WQ1\.([A-Za-z0-9_-]{20,2000})/g)){
    try{const s=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));const r=clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0)))));if(r)out.push(r)}catch(e){}
  }
  return out;
}
