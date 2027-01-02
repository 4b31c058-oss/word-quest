// 自己架的遊戲＋統計伺服器，不需要任何第三方平台，也不用安裝套件。
// 用法：node server.js  （要換連接埠：PORT=9000 node server.js）
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {clean} from './report.js';

const DIR=path.dirname(fileURLToPath(import.meta.url));
const DATA=path.join(DIR,'progress.json');
const PORT=Number(process.env.PORT)||8000;
// 只開放遊戲需要的檔案
const FILES=['index.html','stats.html','game.js','scene.js','content.js','audio.js','report.js','vendor/peerjs.min.js','ranking.json','vendor/qrcode.js'];

const db=new Map();
if(fs.existsSync(DATA)){
  try{for(const v of Object.values(JSON.parse(fs.readFileSync(DATA,'utf8')))){const r=clean(v);if(r)db.set(r.id,r)}}
  catch(e){console.error('progress.json 讀不出來，先改名備份再啟動：',e.message);process.exit(1)}
}
function saveData(){const tmp=DATA+'.tmp';fs.writeFileSync(tmp,JSON.stringify(Object.fromEntries(db),null,1));fs.renameSync(tmp,DATA)}

const send=(res,code,body,type='application/json')=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body)};

http.createServer((req,res)=>{
  const url=new URL(req.url,'http://x').pathname;
  const put=url.match(/^\/scores\/([a-z0-9_-]{4,40})\.json$/i);
  if(req.method==='PUT'&&put){
    let body='';
    req.on('data',c=>{body+=c;if(body.length>4096)req.destroy()});
    req.on('end',()=>{
      let r=null;try{r=clean({...JSON.parse(body),id:put[1]})}catch(e){}
      if(!r)return send(res,400,'{"error":"bad data"}');
      if(!db.has(r.id)&&db.size>=5000)return send(res,507,'{"error":"full"}');
      r.t=Date.now();db.set(r.id,r);saveData();send(res,200,'{"ok":true}');
    });
    return;
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return send(res,405,'{"error":"method"}');
  if(url==='/scores.json')return send(res,200,JSON.stringify(Object.fromEntries(db)));
  // 在自己的伺服器上，排行榜和進度回報直接送回這台電腦
  if(url==='/config.js')return send(res,200,'export const BOARD_URL=location.origin;\n','text/javascript');
  const file=url==='/'?'index.html':url.slice(1);
  if(!FILES.includes(file))return send(res,404,'not found','text/plain');
  fs.readFile(path.join(DIR,file),(err,data)=>err?send(res,404,'not found','text/plain'):send(res,200,data,file.endsWith('.html')?'text/html':'text/javascript'));
}).listen(PORT,()=>{
  console.log('伺服器已啟動。同一個 Wi-Fi 的同學用下面的網址玩，進度會自動記錄：');
  const ips=Object.values(os.networkInterfaces()).flat().filter(i=>i&&i.family==='IPv4'&&!i.internal).map(i=>i.address);
  for(const ip of ips)console.log(`  遊戲  http://${ip}:${PORT}/`);
  console.log(`  統計  http://localhost:${PORT}/stats.html （在這台電腦上開）`);
  console.log('按 Ctrl+C 停止。資料存在 progress.json。');
});
