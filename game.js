// 遊戲邏輯：出題、判定、道具、關卡流程。畫面效果交給 scene.js。
import {S3} from './scene.js';
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- 單字庫（國中～高中） ---------- */
const RAW=[
`apple 蘋果|book 書|cat 貓|dog 狗|red 紅色|sun 太陽|moon 月亮|star 星星|fish 魚|bird 鳥|milk 牛奶|egg 蛋|cake 蛋糕|rain 雨|snow 雪|tree 樹|door 門|desk 書桌|pen 筆|hand 手|head 頭|eye 眼睛|nose 鼻子|bag 袋子/包包|hat 帽子|cup 杯子|bus 公車|car 汽車|ship 船|king 國王|game 遊戲|rock 岩石/石頭|fire 火|hot 熱|cold 冷|big 大|old 老/舊|new 新|fast 快|sky 天空|sea 海|run 跑|jump 跳|read 讀/閱讀|sing 唱歌/唱|home 家|room 房間|time 時間|word 單字/字|rule 規則|law 法律|judge 法官/審判|stone 石頭|world 世界|learn 學習/學|teach 教|class 班級/課|test 考試/測驗|pass 通過|start 開始`,
`road 道路/路|night 夜晚/晚上|ghost 鬼/幽靈|speed 速度|light 光/燈|dark 黑暗/暗|wheel 輪子/車輪|helmet 安全帽/頭盔|street 街道/街|mirror 鏡子|chase 追逐/追|fear 恐懼/害怕|wet 濕|turn 轉彎/轉|stop 停止/停|engine 引擎|face 臉|behind 在後面/後面|ahead 在前面/前面|danger 危險|scream 尖叫|shadow 影子|quick 快速/快|slow 慢|angry 生氣|brave 勇敢|lucky 幸運|ticket 票/罰單|garage 車庫|driver 駕駛/司機|traffic 交通|signal 信號/訊號|corner 角落/轉角|crash 撞擊/撞|escape 逃跑/逃脫|follow 跟隨/跟著|careful 小心|accident 意外/事故|police 警察|storm 暴風雨|lane 車道|ride 騎/搭乘|horn 喇叭/角|smoke 煙|scary 可怕/恐怖`,
`machine 機器|printer 印表機|robot 機器人|chain 鏈子/鎖鏈|metal 金屬|plastic 塑膠|factory 工廠|power 力量/電力|energy 能量|layer 層|model 模型|design 設計|color 顏色|button 按鈕|screen 螢幕|prisoner 囚犯|secret 秘密|truth 真相/事實|enemy 敵人|villain 壞人/反派|trick 詭計/把戲|lie 謊言/說謊|trust 信任/相信|broken 壞掉/破碎|explode 爆炸|control 控制|freedom 自由|repair 修理|science 科學|computer 電腦|battery 電池|invent 發明|create 創造|mask 面具|human 人類|slave 奴隸|master 主人|wire 電線|noise 噪音|dirty 髒|hidden 隱藏`,
`market 市場|knife 刀/刀子|fresh 新鮮|ocean 海洋|salmon 鮭魚|tuna 鮪魚|shrimp 蝦子/蝦|octopus 章魚|delicious 美味/好吃|hungry 飢餓/餓|kitchen 廚房|dinner 晚餐|lunch 午餐|rice 米飯/飯/米|chef 廚師|sharp 鋒利/尖銳|bone 骨頭|meat 肉|plate 盤子|raw 生|taste 味道/品嚐|sweet 甜|salty 鹹|spicy 辣|eat 吃|bite 咬|smell 氣味/聞|ice 冰|scale 鱗片|customer 顧客/客人|cheap 便宜|expensive 昂貴/貴|polite 有禮貌/禮貌|refuse 拒絕|accept 接受|enjoy 享受/喜歡|favorite 最喜歡|crab 螃蟹|shell 貝殼/殼|cut 切/割|slice 片/切片|full 飽/滿|blood 血|vegetable 蔬菜|soup 湯`,
`gift 禮物|present 禮物/現在|winter 冬天|holiday 假日/假期|wish 願望/希望|candle 蠟燭|bell 鈴/鐘|trash 垃圾|garbage 垃圾|midnight 午夜/半夜|surprise 驚喜/驚訝|happy 快樂/開心/高興|celebrate 慶祝|family 家人/家庭|friend 朋友|angel 天使|cookie 餅乾|ribbon 緞帶/絲帶|wrap 包裝/包|deliver 遞送/送|greedy 貪婪/貪心|steal 偷|generous 慷慨/大方|freeze 結冰/冷凍|beard 鬍子|laugh 笑/大笑|neighbor 鄰居|decorate 裝飾|tradition 傳統|merry 歡樂/快樂|chimney 煙囪|reindeer 馴鹿|sock 襪子|box 盒子/箱子|card 卡片|party 派對|song 歌/歌曲|dream 夢/夢想|warm 溫暖/暖|toy 玩具|child 小孩/孩子|kind 善良/種類|evil 邪惡|cheer 歡呼/加油`
];
const BANK=RAW.map(t=>t.split('|').map(s=>{const[en,zh]=s.trim().split(' ');return{en,zh:zh.split('/')}}));

/* ---------- 道具 ---------- */
const IC={
potion:'<svg viewBox="0 0 24 24"><path d="M9 2h6v2h-1v4.5l5 8.5a3 3 0 0 1-2.6 4.5H7.6A3 3 0 0 1 5 17l5-8.5V4H9z" fill="#c42330"/><path d="M7 15h10l1.5 2.5a1.5 1.5 0 0 1-1.3 2.3H6.8a1.5 1.5 0 0 1-1.3-2.3z" fill="#ff7a7a"/></svg>',
shield:'<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z" fill="#66b8ff"/><path d="M12 5v14c3-1.4 5-4.6 5-8V7z" fill="#2d6fb1"/><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z" fill="none" stroke="#d8ab4e" stroke-width="1.2"/></svg>',
glass:'<svg viewBox="0 0 24 24"><path d="M6 2h12v2l-5 8 5 8v2H6v-2l5-8-5-8z" fill="#ffd25a"/><path d="M8 20h8l-4-6z" fill="#a8761b"/></svg>',
lens:'<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="#4fe39a33" stroke="#4fe39a" stroke-width="3"/><path d="m15 15 6 6" stroke="#d8ab4e" stroke-width="3.5" stroke-linecap="round"/></svg>',
scroll:'<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2" fill="#e6d3a6"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#8a5e1a" stroke-width="2"/><text x="16" y="22" font-size="9" font-weight="900" fill="#c42330">x2</text></svg>',
feather:'<svg viewBox="0 0 24 24"><path d="M20 3C11 4 6 10 5 19l2 1c1-3 3-6 6-8-2 3-3 5-3.5 7C17 18 21 11 20 3z" fill="#d7c4ff"/><path d="M4 21 13 9" stroke="#8a6fd1" stroke-width="1.5"/></svg>'
};
const ITEMS=[
{id:'potion',n:'回復藥水',d:'立刻回復 35 HP',p:30},
{id:'shield',n:'魔法護盾',d:'擋下下一次傷害（含反彈傷害）',p:40},
{id:'glass',n:'時光沙漏',d:'這一題多 6 秒',p:25},
{id:'lens',n:'真視之眼',d:'揭露一半字母／中文首字',p:20},
{id:'scroll',n:'狂暴卷軸',d:'接下來 3 次咒文傷害 x2',p:45},
{id:'feather',n:'疾風羽毛',d:'跳過這題不受罰；機車戰中可強制超車',p:30}
];

/* ---------- 關卡 ---------- */
const STAGES=[
{id:'meteor',name:'流星審判者',hp:110,tier:0,time:13,dmg:10,
 rules:['新手教學關：審判者會先教你怎麼戰鬥。','看中文提示，輸入英文單字施咒。答對扣怪物血，答錯或超時扣自己血。','法槌燃起烈焰時是「判決字」：時間較短，但雙方傷害都 x2。','連續答對累積連擊，傷害越打越高，每 5 連擊必定爆擊。']},
{id:'rider',name:'夜騎幽靈',hp:120,tier:1,time:11,dmg:12,
 rules:['地下停車場機車追逐戰！前後順序隨機變化。','你領先時：鏡頭回頭看他追你，正常施咒攻擊。','他超車時：他後腦的女鬼臉盯著你。這時別出手！打中會以「雙倍傷害」反彈回你身上。','女鬼出現時等計時結束就安全，還有忍耐獎金；疾風羽毛可以強行超車。']},
{id:'printer',name:'3D 列印機怪人',hp:100,tier:2,time:11,dmg:12,
 rules:['列印機會一層一層把單字「印」出來，你要在印完前打出它。','印到一半前就打出來，造成 1.5 倍「搶先」傷害。','他用鎖鏈牽著兩個人類攻擊你：「人質突襲」題時間更短、打錯更痛。','打爆機器之後……事情似乎沒有那麼簡單。']},
{id:'fish',name:'生魚片怪人',hp:140,tier:3,time:10,dmg:10,
 rules:['他不停餵你生魚片，每一盤就是一個單字。','輸入正確 = 吃下去，他很開心，割下自己的肉（他扣血）。','沒輸入 = 他以為你不愛吃，抓狂砍你（重傷）。輸入錯 = 吃壞肚子（輕傷）。','他越瘦餵得越快。綠色「芥末盤」字比較長，傷害 x2。身體割光、只剩魚頭時他就死了。']},
{id:'santa',name:'垃圾桶聖誕老怪人',hp:160,tier:4,time:15,dmg:12,
 rules:['他手上抱著的禮物就是他的血量。','題目輪流出：先給英文要你回中文，再給中文要你回英文。','答對：他手上的禮物爆炸。答錯或超時：他從垃圾桶丟禮物炸你。','英翻中可點選項作答（60% 傷害），自己打中文是全額傷害。爆炸的禮物有機會掉出道具。']}
];
const ROMAN=['I','II','III','IV','V'];

/* ---------- 存檔 ---------- */
const KEY='wordquest-v1';
const fresh=()=>({cleared:0,coins:0,inv:{potion:1,shield:0,glass:0,lens:1,scroll:0,feather:0},tut:false});
let save=fresh();
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s.cleared==='number')save=Object.assign(save,s)}catch(e){}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
window.claude?.hot?.snapshot?.(()=>({save}));

/* ---------- 音效 ---------- */
let ac=null;
const A=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}return ac};
function tone(f,dur,type='square',vol=.05,slide=0){const a=A();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(slide,a.currentTime+dur);g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,a.currentTime+dur);o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+dur)}
function noise(dur,vol=.2,freq=800){const a=A();if(!a)return;const b=a.createBuffer(1,a.sampleRate*dur,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2;const s=a.createBufferSource();s.buffer=b;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;const g=a.createGain();g.gain.value=vol;s.connect(f).connect(g).connect(a.destination);s.start()}
const sfx={cast:()=>{tone(300,.35,'sawtooth',.03,1200);tone(600,.3,'sine',.04,1800)},hit:()=>{noise(.3,.25,1600);tone(180,.2,'triangle',.08,60)},hurt:()=>{noise(.5,.35,500);tone(120,.4,'sawtooth',.06,40)},boom:()=>noise(.9,.4,400),item:()=>tone(880,.2,'triangle',.06,1600),ok:()=>tone(660,.1,'sine',.05,990)};

/* ---------- 畫面 ---------- */
const views=['menu','hud','shop','result'];
const show=id=>{views.forEach(v=>$(v).classList.toggle('hide',v!==id));requestAnimationFrame(measure)};
function measure(){const h=$('ui').clientHeight||innerHeight;let t=0,b=0;if(!$('hud').classList.contains('hide')){t=$('hud').querySelector('.top').getBoundingClientRect().bottom/h;b=1-$('hud').querySelector('.dock').getBoundingClientRect().top/h}else if(!$('menu').classList.contains('hide')){t=$('menu').querySelector('.logo').getBoundingClientRect().bottom/h;b=innerWidth>=900?0:1-$('menu').querySelector('.mbot').getBoundingClientRect().top/h}S3.inset(Math.max(0,t),Math.max(0,b))}
addEventListener('resize',()=>requestAnimationFrame(measure));
let sel=0;
function drawMenu(i=Math.min(save.cleared,STAGES.length-1)){
  sel=i;S3.stage(STAGES[i].id,'menu');show('menu');
  $('rail').innerHTML=STAGES.map((s,k)=>{const lock=k>save.cleared;return `<button class="sc fr ${k===i?'sel':''} ${lock?'lock':''} ${k<save.cleared?'done':''}" data-k="${k}"><small>CHAPTER ${ROMAN[k]}</small><b>${lock?'？？？':s.name}</b></button>`}).join('');
  const s=STAGES[i],lock=i>save.cleared;
  $('info').innerHTML=`<h2>${lock?'尚未解鎖':s.name}</h2>${lock?'<p style="margin:0;color:var(--parch)">先打倒前一關的怪人才能挑戰。</p>':`<details ${innerWidth>=900?'open':''}><summary>破關方法</summary><ul>${s.rules.map(r=>`<li>${r}</li>`).join('')}</ul></details>`}<div class="irow">${lock?'':'<button class="btn" id="start">進入戰鬥</button>'}<span class="coin">${save.coins}</span><button class="btn dk" id="toShop">商人</button><button class="btn dk" id="reset">重置</button></div>`;
}
$('rail').onclick=e=>{const b=e.target.closest('.sc');if(b){A();drawMenu(+b.dataset.k)}};
$('info').addEventListener('toggle',()=>requestAnimationFrame(measure),true);
$('info').onclick=async e=>{
  const id=e.target.id;
  if(id==='start'){A();startBattle(sel)}
  if(id==='toShop'){openShop(sel,true)}
  if(id==='reset'){const r=await dialog('系統','確定要清除所有進度、金幣與道具嗎？',[['確定重置'],['取消',1]]);if(r==='確定重置'){save=fresh();persist();drawMenu(0)}}
};

/* ---------- 對話框（逐字顯示） ---------- */
let typing=null;
function dialog(name,text,btns=[['繼續']]){
  return new Promise(res=>{
    $('dlg').classList.remove('hide');$('dn').textContent=name;const dt=$('dt');dt.textContent='';let i=0;clearInterval(typing);
    typing=setInterval(()=>{dt.textContent=text.slice(0,++i);if(i>=text.length)clearInterval(typing)},22);
    $('db').innerHTML='';
    btns.forEach(([t,g])=>{const b=document.createElement('button');b.className='btn'+(g?' dk':'');b.textContent=t;b.onclick=()=>{if(dt.textContent.length<text.length){clearInterval(typing);dt.textContent=text;return}$('dlg').classList.add('hide');res(t)};$('db').appendChild(b)});
    setTimeout(()=>$('db').firstChild?.focus(),30);
  });
}
const dlgOpen=()=>!$('dlg').classList.contains('hide');
const say=(t,who)=>dialog(who||B.s.name,t);

/* ---------- 戰鬥 ---------- */
let B=null,timer=null;
function startBattle(i){
  const s=STAGES[i];
  B={s,i,hp:100,max:100,bhp:s.hp,bmax:s.hp,combo:0,maxCombo:0,right:0,wrong:0,miss:[],q:null,dbl:0,shield:false,busy:true,n:0,ahead:true,phase:1,used:new Set(),practice:false,earned:0,duo:null,target:0,over:false};
  S3.stage(s.id,'battle');show('hud');
  $('tag').textContent='';$('q').textContent='';$('hint').textContent='';$('mode').textContent='';$('qn').textContent='';
  drawItems();hud();
  if(s.id==='santa')S3.W.setGifts(12);
  const open=['凡人，在流星法庭上，唯有「字」能成為武器。接受審判吧！','嘿……來比比看誰比較快？別盯著我的後腦勺看喔。','滋……滋……開始……列印……你的……墓碑……','來來來！剛切好的生魚片！你一定很愛吃吧？不吃的話……','呵呵呵……今年你的禮物，是我從垃圾桶挑的喔！'][i];
  setTimeout(()=>{if(i===0&&!save.tut)tutorial();else say(open).then(nextQ)},700);
}

function hud(){
  let bh=B.bhp,bm=B.bmax,nm=B.s.name;
  if(B.duo){const d=B.duo[B.target];bh=d.hp;bm=d.max;nm=d.name;const o=B.duo[1-B.target];if(o.hp>0)nm+=`（${o.name} ${o.hp}）`}
  $('bname').textContent=nm;const w=Math.max(0,bh/bm*100)+'%';$('bbar').style.width=w;$('blag').style.width=w;$('bhp').textContent=`${Math.max(0,Math.ceil(bh))} / ${bm}`;
  $('orb').style.height=Math.max(0,B.hp/B.max*100)+'%';$('mhp').textContent=Math.max(0,B.hp);
  $('combo').textContent=B.combo;$('coin').textContent=save.coins;
  const st=[];if(B.shield)st.push('魔法護盾生效中');if(B.dbl)st.push(`狂暴卷軸剩 ${B.dbl} 次`);$('st').textContent=st.join(' · ');
}
function drawItems(){$('slots').innerHTML=ITEMS.map((t,k)=>`<button class="it ${t.id==='shield'&&B?.shield?'act':''}" data-id="${t.id}" ${save.inv[t.id]?'':'disabled'} title="${t.n}：${t.d}" aria-label="${t.n}">${IC[t.id]}<kbd>${k+1}</kbd><em>${save.inv[t.id]||0}</em></button>`).join('')}

function pop(text,color,at='boss',dy=0,zh=false){const p=at==='boss'?S3.bossScreen():S3.playerScreen();const e=document.createElement('div');e.className='pop'+(zh?' zh':'');e.textContent=text;e.style.color=color;e.style.left=Math.min(innerWidth-60,Math.max(60,p.x+(Math.random()*60-30)))+'px';e.style.top=Math.max(80,p.y+dy)+'px';$('pops').appendChild(e);setTimeout(()=>e.remove(),1100)}
let bt=null;function banner(t){$('banner').textContent=t;$('banner').classList.add('on');clearTimeout(bt);bt=setTimeout(()=>$('banner').classList.remove('on'),1700)}

const pick=(tier,max=99)=>{const all=BANK[tier].filter(w=>w.en.length<=max);const pool=all.filter(w=>!B.used.has(w.en));const w=rnd(pool.length?pool:all);B.used.add(w.en);return w};
const scramble=w=>{let s;do{s=shuffle([...w]).join('')}while(s===w&&w.length>2);return s.toUpperCase()};

function nextQ(){
  if(!B||B.over)return;
  B.n++;
  const s=B.s;let tier=s.tier,time=s.time;
  const q={kind:'zh2en',tag:'',mult:1,penalty:s.dmg,trap:false,print:false,choices:null,lens:false,cls:''};
  const W=S3.W;
  if(s.id==='meteor'){if(!B.practice&&B.n%4===0){q.tag='判決字！雙方傷害 x2';q.cls='gold';q.mult=2;q.penalty*=2;time-=3;q.judge=true;W.judge(true)}else W.judge(false)}
  if(s.id==='rider'){
    if(B.n>2&&Math.random()<.38)B.ahead=!B.ahead;else if(!B.ahead&&Math.random()<.6)B.ahead=true;
    W.setAhead(B.ahead);
    if(!B.ahead){q.trap=true;q.tag='他超車了！女鬼在盯著你……別出手！';q.cls='warn'}else q.tag='你領先中，回頭施咒！';
  }
  if(s.id==='printer'){
    if(B.phase===1){q.print=true;q.tag='列印中……';if(B.n%3===0){q.tag='人質突襲！時間較短';q.cls='warn';time-=3;q.penalty+=6;q.hostage=true}}
    else{if(B.duo[B.target].hp<=0)B.target=1-B.target;W.target(B.target);const enr=B.duo[1-B.target].hp<=0;
      if(B.target===1){q.kind='scramble';q.tag='口罩女：重組字母（可點字母）'}else q.tag='面具男：中翻英';
      if(enr){time-=2;q.tag+='（暴怒）';q.cls='warn';q.penalty+=4}}
  }
  if(s.id==='fish'){time=Math.max(5,s.time-Math.round((1-B.bhp/B.bmax)*4));q.tag='生魚片來了！快吃（輸入英文）';q.penalty=8;if(B.n%5===0){q.wasabi=true;q.mult=2;q.tag='芥末盤！長字，傷害 x2';q.cls='gold'}W.serve(!!q.wasabi)}
  if(s.id==='santa'){q.kind=B.n%2?'en2zh':'zh2en';q.tag=q.kind==='en2zh'?'英翻中：輸入中文':'中翻英：輸入英文'}
  let w=pick(tier,q.kind==='scramble'?6:99);
  if(q.wasabi){const long=BANK[3].filter(x=>x.en.length>=6&&!B.used.has(x.en));if(long.length){w=rnd(long);B.used.add(w.en)}}
  q.w=w;
  q.time=q.trap?5000:(time+(q.kind==='en2zh'?2:q.kind==='scramble'?4+w.en.length*.8:w.en.length*.45))*1000;q.left=q.time;
  if(q.kind==='en2zh'){const others=shuffle(BANK.flat().filter(x=>x.en!==w.en&&!x.zh.some(z=>w.zh.includes(z)))).slice(0,3).map(x=>x.zh[0]);q.choices=shuffle([w.zh[0],...others])}
  B.q=q;B.busy=false;
  $('ans').value='';renderQ();hud();$('ans').placeholder=q.kind==='en2zh'?'輸入中文意思':'輸入英文咒文';
  if(!matchMedia('(pointer:coarse)').matches||document.activeElement===$('ans'))$('ans').focus();
  if(q.print)S3.W.print(w.en,0);
  requestAnimationFrame(measure);
  startTimer();
}
function renderQ(){
  const q=B.q,w=q.w;
  $('scroll').className='scroll'+(q.trap?' trap':'')+(q.judge||q.wasabi?' judge':'');
  $('tag').textContent=q.tag;$('tag').className='tag '+q.cls;
  $('mode').textContent={zh2en:'中翻英',en2zh:'英翻中',scramble:'重組字母'}[q.kind];
  $('qn').textContent=B.practice?'練習中・不會扣血':`第 ${B.n} 題`;
  const qq=$('q');
  if(q.kind==='en2zh'){qq.className='q en';qq.textContent=w.en}
  else if(q.kind==='scramble'){q.scr=q.scr||scramble(w.en);qq.className='q en';qq.innerHTML=`${esc(q.scr.split('').join(' '))}<small>提示：${esc(w.zh.join('、'))}</small>`}
  else{qq.className='q';qq.textContent=w.zh.join('、')}
  const tiles=q.kind==='scramble';
  $('ch').classList.toggle('on',!!q.choices||tiles);$('ch').classList.toggle('tiles',tiles);
  $('ch').innerHTML=tiles?[...q.scr].map((c,i)=>`<button type="button" data-l="${esc(c.toLowerCase())}" data-i="${i}">${esc(c)}</button>`).join('')+'<button type="button" data-del="1" aria-label="刪除一個字母">⌫</button>':q.choices?q.choices.map(c=>`<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join(''):'';
  drawHint();
}
function drawHint(){
  const q=B?.q;if(!q)return;const w=q.w;
  if(q.kind==='en2zh'){$('hint').innerHTML=q.lens?`首字：${esc(w.zh[0][0])}`:'';return}
  const typed=$('ans').value.trim().toLowerCase(),en=w.en;
  const shown=q.print?Math.floor(en.length*(1-q.left/q.time)*1.25)+1:0;
  $('hint').innerHTML=[...en].map((c,i)=>{const t=typed[i];if(t!==undefined)return `<span class="${t===c?'g':'r'}">${esc(t)}</span>`;const rev=(q.lens&&i%2===0)||(q.print&&i<shown)||(i===0&&(B.s.tier===0||q.kind==='scramble'));return rev?esc(c):'_'}).join('');
}
function startTimer(){
  clearInterval(timer);let last=performance.now();
  timer=setInterval(()=>{
    if(!B||B.busy||dlgOpen()){last=performance.now();return}
    const now=performance.now();B.q.left-=now-last;last=now;const r=Math.max(0,B.q.left/B.q.time);
    $('tb').style.width=r*100+'%';$('tb').classList.toggle('low',B.q.left<3000);
    if(B.q.print){drawHint();S3.W.print(B.q.w.en,Math.min(1,(1-r)*1.25))}
    if(B.q.left<=0){clearInterval(timer);timeout()}
  },100);
}

const norm=s=>s.replace(/[的地\s，。、,.!！]/g,'');
function isRight(q,a){
  if(q.kind==='en2zh'){const x=norm(a);if(!x)return false;return q.w.zh.some(m=>{const y=norm(m);return x===y||(x.length>=2&&(y.includes(x)||x.includes(y)))||(y.length===1&&x.includes(y))})}
  return a.trim().toLowerCase()===q.w.en.toLowerCase();
}
$('form').onsubmit=e=>{e.preventDefault();submit($('ans').value,false)};
$('ans').addEventListener('input',()=>{if(B?.q){drawHint();syncTiles()}});
function syncTiles(){if(B?.q?.kind!=='scramble')return;const left=[...$('ans').value.trim().toLowerCase()];$('ch').querySelectorAll('[data-l]').forEach(b=>{const k=left.indexOf(b.dataset.l);b.disabled=k>=0;if(k>=0)left.splice(k,1)})}
$('ch').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled||!B?.q||B.busy)return;const a=$('ans');
  if(b.dataset.del){a.value=a.value.slice(0,-1)}else if(b.dataset.l){a.value+=b.dataset.l}else return submit(b.dataset.c,true);
  drawHint();syncTiles();if(b.dataset.l&&a.value.length>=B.q.w.en.length)submit(a.value,false)};
$('ans').addEventListener('keydown',e=>{if(e.isComposing||!B||B.over)return;const k='123456'.indexOf(e.key);if(k>=0){e.preventDefault();useItem(ITEMS[k].id)}});

async function submit(a,choice){
  if(!B||B.busy||!B.q||B.over||dlgOpen())return;
  if(!a.trim()){$('ans').focus();return}
  B.busy=true;clearInterval(timer);
  const q=B.q,ok=isRight(q,a);
  if(B.practice){
    if(ok){sfx.cast();await S3.cast(0x66d9ff,1);sfx.hit();S3.bossHit();pop('命中！','#4fe39a')}else{sfx.hurt();pop('再看一次：'+q.w.en,'#ffb0b0','boss',0,true);B.miss.push(q.w)}
    B.practiceLeft--;await wait(500);return B.practiceLeft>0?nextQ():B.afterPractice();
  }
  if(ok&&q.trap){B.combo=0;sfx.cast();const d=calc(q)*2;await S3.reflect();banner('女鬼把傷害加倍反彈回來！');hurt(d);return after()}
  if(ok){
    let d=calc(q);const early=q.print&&q.left/q.time>.5;if(early)d=Math.round(d*1.5);if(choice)d=Math.round(d*.6);
    B.right++;B.combo++;B.maxCombo=Math.max(B.maxCombo,B.combo);const c=5+Math.min(B.combo,10);save.coins+=c;B.earned+=c;
    if(B.s.id==='fish')S3.W.eat();
    sfx.cast();await S3.cast(B.crit?0xffffff:B.dblNow?0xffb030:q.mult>1?0xffd060:0x66d9ff,B.crit?2:1);
    if(early)pop('搶先列印','#ffd86a','boss',-50,true);
    deal(d);
  }else{
    B.combo=0;B.wrong++;B.miss.push(q.w);$('ans').classList.add('bad');setTimeout(()=>$('ans').classList.remove('bad'),350);
    pop('正解 '+q.w.en+(q.kind==='en2zh'?'＝'+q.w.zh[0]:''),'#9ad8ff','boss',40,true);
    const msg={fish:'你吃錯了，肚子痛！',santa:'他從垃圾桶丟出一個爆炸禮物！',printer:q.hostage?'鎖鏈上的人質撲向你！':B.phase===2?B.duo[B.target].name+'衝過來給你一擊！':'噴出的熔融塑料砸中你！',rider:'他甩尾濺了你一身水！',meteor:q.judge?'判決之槌重重落下！':'法槌重重落下！'}[B.s.id];
    if(B.s.id==='fish')S3.W.eat();
    await enemyAttack(q,false);banner(msg);hurt(q.penalty);
  }
  after();
}
function calc(q){
  let d=B.s.dmg+Math.min(B.combo,10)*1.5;B.crit=(B.combo+1)%5===0;if(B.crit){d*=2}
  d*=q.mult;B.dblNow=B.dbl>0;if(B.dbl>0){d*=2;B.dbl--}
  return Math.round(d);
}
function enemyAttack(q,slash){
  const id=B.s.id;
  if(id==='meteor')return S3.attack(!!q.judge);
  if(id==='printer')return S3.attack(!!q.hostage);
  if(id==='fish')return S3.attack(slash);
  return S3.attack();
}
async function timeout(){
  if(!B||B.over)return;B.busy=true;const q=B.q;
  if(B.practice){pop('時間到！','#ffb0b0','boss',0,true);B.practiceLeft--;await wait(600);return B.practiceLeft>0?nextQ():B.afterPractice()}
  if(q.trap){const c=8;save.coins+=c;B.earned+=c;sfx.ok();banner('你忍住了！+'+c+' 金幣');B.ahead=true;hud();await wait(700);return nextQ()}
  B.combo=0;B.wrong++;B.miss.push(q.w);
  pop('正解 '+q.w.en,'#9ad8ff','boss',40,true);
  if(B.s.id==='fish'){S3.W.dropPlate();await S3.attack(true);banner('「你不愛吃我的生魚片？！」');hurt(22)}
  else{await enemyAttack(q,false);banner('時間到！');hurt(q.penalty)}
  after();
}
function after(){hud();drawItems();persist();setTimeout(()=>{if(B&&!B.over)checkEnd()},700)}

function deal(d){
  sfx.hit();
  if(B.duo){B.duo[B.target].hp-=d;S3.W.hitDuo(B.target)}else{B.bhp-=d;S3.bossHit()}
  pop('-'+d,B.crit?'#ffffff':'#ffd86a');if(B.crit)pop('爆擊！','#fff','boss',-60,true);
  const W=S3.W;
  if(B.s.id==='fish'){W.selfCut();setTimeout(()=>W.setHP(Math.max(0,B.bhp/B.bmax)),250);pop('割下一塊肉……','#ffb0b0','boss',60,true)}
  if(B.s.id==='santa'){W.setGifts(Math.ceil(Math.max(0,B.bhp)/B.bmax*12));sfx.boom();
    if(Math.random()<.18){const t=rnd(ITEMS);save.inv[t.id]=(save.inv[t.id]||0)+1;setTimeout(()=>{pop('掉出 '+t.n+'！','#4fe39a','boss',-40,true);sfx.item();drawItems()},400)}}
  if(B.s.id==='meteor')W.shower();
}
function hurt(d){
  if(B.shield){B.shield=false;S3.shield(false);pop('護盾擋下！','#66d9ff','player',0,true);return}
  B.hp-=d;sfx.hurt();pop('-'+d,'#ff4a4a','player');
  $('hurt').classList.add('on');setTimeout(()=>$('hurt').classList.remove('on'),120);
}
async function checkEnd(){
  hud();
  if(B.hp<=0){B.over=true;clearInterval(timer);return lose()}
  if(B.duo){
    if(B.duo[0].hp<=0&&B.duo[1].hp<=0){S3.W.dieDuo(B.target);B.over=true;return win()}
    if(B.duo[B.target].hp<=0){const dd=B.duo[B.target];S3.W.dieDuo(B.target);await wait(900);await say(dd.name==='面具男'?'呃啊……妹妹……替我……報仇……':'哥！不……你給我記住！',dd.name);B.target=1-B.target;S3.W.target(B.target);await say('你竟敢……！我要讓你嚐嚐真正的地獄！',B.duo[B.target].name)}
    return nextQ();
  }
  if(B.bhp<=0){if(B.s.id==='printer'&&B.phase===1)return twist();B.over=true;return win()}
  nextQ();
}
async function twist(){
  B.busy=true;sfx.boom();setTimeout(sfx.boom,500);setTimeout(sfx.boom,900);
  await S3.W.explode();
  await say('滋……錯……誤……我……只是……被……控制……的……機器……','3D 列印機怪人');
  S3.W.rise();await wait(1300);
  await say('哈哈哈哈！謝謝你幫我們拆掉這台破機器！','面具男');
  await say('那台機器是被我們用鎖鏈「牽著走」的。真正下命令的，一直都是我們。現在輪到你了！','口罩女');
  B.phase=2;B.duo=[{name:'面具男',hp:60,max:60},{name:'口罩女',hp:60,max:60}];B.target=0;S3.W.target(0);
  B.hp=Math.min(B.max,B.hp+20);S3.heal();pop('+20','#4fe39a','player');hud();
  await say('第二階段：面具男出中翻英，口罩女出亂序字母要你重組（會給中文提示和第一個字母，也可以直接點字母）。兩人輪流上陣，打倒一人後另一人會暴怒。','提示');
  nextQ();
}

/* ---------- 道具 ---------- */
$('slots').onclick=e=>{const b=e.target.closest('.it');if(b&&!b.disabled)useItem(b.dataset.id)};
function useItem(id){
  if(!B||B.over||!save.inv[id])return;const q=B.q;
  if(id==='potion'){if(B.hp>=B.max)return pop('血量已滿','#a8977a','player',0,true);B.hp=Math.min(B.max,B.hp+35);S3.heal();pop('+35','#4fe39a','player')}
  if(id==='shield'){if(B.shield)return;B.shield=true;S3.shield(true);pop('護盾展開','#66d9ff','player',0,true)}
  if(id==='glass'){if(!q||B.busy)return;q.left+=6000;q.time+=6000;pop('+6 秒','#ffd86a','player',0,true)}
  if(id==='lens'){if(!q||B.busy||q.lens)return;q.lens=true;drawHint();pop('真視之眼','#4fe39a','player',0,true)}
  if(id==='scroll'){B.dbl+=3;pop('狂暴！','#ffb030','player',0,true)}
  if(id==='feather'){if(!q||B.busy)return;B.busy=true;clearInterval(timer);
    if(B.s.id==='rider'&&!B.ahead){B.ahead=true;banner('疾風超車！')}else banner('跳過這題');
    if(B.s.id==='fish')S3.W.eat();
    save.inv[id]--;sfx.item();persist();drawItems();hud();setTimeout(nextQ,700);return}
  save.inv[id]--;sfx.item();persist();drawItems();hud();
  if(!matchMedia('(pointer:coarse)').matches)$('ans').focus();
}

/* ---------- 新手教學 ---------- */
async function tutorial(){
  const n='流星審判者';
  await say('哦？又一個迷路的凡人。在我的流星法庭裡，刀劍沒有用——唯有「字」能成為武器。',n);
  await say('看清楚：下方羊皮紙上會出現中文提示和底線，底線的數量就是字母數。\n在輸入框打出英文單字，按 Enter 或「施咒」，你的法杖就會射出咒文。',n);
  await say('先讓你練三題，這三題不會扣血。打字時，對的字母會變綠，錯的變紅。',n);
  B.practice=true;B.practiceLeft=3;
  B.afterPractice=async()=>{
    B.practice=false;B.n=0;B.combo=0;B.miss=[];
    await say('不錯。但真正的審判中，答錯或時間到，我的法槌就會砸在你身上。',n);
    await say('下方是你的道具欄。我送你一瓶回復藥水、一面魔法護盾、一隻真視之眼。\n點一下就能用（電腦可按數字鍵 1～6）：藥水回血、護盾擋一次傷害、真視之眼揭露一半字母。',n);
    save.inv.potion++;save.inv.shield++;save.inv.lens++;save.tut=true;persist();drawItems();
    await say('連續答對會累積「連擊」，傷害越打越高，每 5 連擊必定爆擊。\n當我的法槌燃起烈焰，就是「判決字」——時間短，雙方傷害都翻倍。\n其他道具，打贏後可以向商人購買。',n);
    await say('課上完了。現在——接受審判吧！',n);
    nextQ();
  };
  nextQ();
}

/* ---------- 結算 ---------- */
async function win(){
  clearInterval(timer);sfx.boom();
  if(B.s.id!=='printer')S3.bossDie();
  const bonus=50+B.i*20;save.coins+=bonus;B.earned+=bonus;if(save.cleared<=B.i)save.cleared=B.i+1;persist();
  await wait(1900);
  const line=['……你通過了審判。去吧，下一個對手可不會這麼講道理。','不……我的速度……居然輸了……她……會一直看著你的……','（兩人倒地，工廠恢復了寂靜。）','只……只剩……魚頭了……你……真的……很愛吃……生魚片……','我的……禮物……全……炸光了……明年……我還會從垃圾桶……回來的……'][B.i];
  await say(line,B.s.id==='printer'?'旁白':B.s.name);result(true,B.i===STAGES.length-1);
}
async function lose(){S3.playerDie();sfx.hurt();persist();await wait(1200);await say(['凡人，你的審判結束了。回去好好讀書再來。','她在後照鏡裡對你笑了……','滋滋……列印完成：你的墓碑。','你不愛吃生魚片……那就變成生魚片吧。','你的禮物，就是一張回家的車票！'][B.i]);result(false)}
function result(won,last){
  show('result');
  $('rt').textContent=won?(last?'五魔盡滅！':`擊敗 ${B.s.name}`):'你倒下了';
  $('rp').textContent=won?(last?'五個怪人都被你的咒文打倒了。把錯題本裡的字再複習一次，才是真正的勝利。':`獲得金幣 ${B.earned}（含過關獎勵）。`):'別灰心，錯題本裡的字複習一下再挑戰。道具與金幣都會保留。';
  const acc=B.right+B.wrong?Math.round(B.right/(B.right+B.wrong)*100):0;
  $('rs').innerHTML=[['答對',B.right],['最高連擊',B.maxCombo],['正確率',acc+'%']].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('');
  const seen=new Set();
  $('rm').innerHTML=B.miss.filter(w=>!seen.has(w.en)&&seen.add(w.en)).map(w=>`<span><b>${esc(w.en)}</b>${esc(w.zh.join('、'))}</span>`).join('')||'<span>沒有錯字，太強了！</span>';
  const btns=[];
  if(won&&!last)btns.push(['商人 / 下一關',()=>openShop(B.i+1)]);
  if(!won)btns.push(['再挑戰一次',()=>startBattle(B.i)],['找商人補貨',()=>openShop(B.i)]);
  btns.push(['回到地圖',()=>drawMenu(Math.min(save.cleared,STAGES.length-1)),1]);
  $('rb').innerHTML='';btns.forEach(([t,fn,g])=>{const b=document.createElement('button');b.className='btn'+(g?' dk':'');b.textContent=t;b.onclick=fn;$('rb').appendChild(b)});
}
let shopNext=0;
function openShop(n,fromMenu){shopNext=n;if(!fromMenu)S3.stage(STAGES[n].id,'menu');drawShop();show('shop')}
function drawShop(){
  $('scoin').textContent=save.coins;
  $('goods').innerHTML=ITEMS.map(t=>`<div class="good">${IC[t.id]}<div><b>${t.n}</b>（持有 ${save.inv[t.id]||0}）<small>${t.d}</small></div><button class="btn" data-id="${t.id}" ${save.coins<t.p?'disabled':''}>${t.p}</button></div>`).join('');
  const lock=shopNext>save.cleared;$('snext').textContent=lock?'回到地圖':`挑戰 ${ROMAN[shopNext]}：${STAGES[shopNext].name}`;
}
$('goods').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=ITEMS.find(x=>x.id===b.dataset.id);if(save.coins<t.p)return;save.coins-=t.p;save.inv[t.id]=(save.inv[t.id]||0)+1;sfx.item();persist();drawShop()};
$('snext').onclick=()=>shopNext>save.cleared?drawMenu():startBattle(shopNext);
$('sback').onclick=()=>drawMenu(Math.min(shopNext,save.cleared));

/* ---------- 手機鍵盤：讓介面跟著可視區域縮放 ---------- */
const vv=window.visualViewport;if(vv){const fit=()=>{$('ui').style.height=vv.height+'px';$('ui').style.top=vv.offsetTop+'px'};vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);fit()}

/* ---------- 啟動 ---------- */
async function boot(d){
  if(d&&d.save&&typeof d.save.cleared==='number')save=Object.assign(save,d.save);
  try{await Promise.race([document.fonts.ready,wait(2500)])}catch(e){}
  try{await S3.init($('c'))}catch(e){$('lmsg').textContent='你的裝置無法啟動 3D 畫面（WebGL）。請換用較新的瀏覽器。';return}
  drawMenu();$('load').remove();
}
window.__S3=S3;
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
