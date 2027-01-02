// 遊戲邏輯：出題、判定、道具、關卡流程、證書、排行榜、線上 PK。畫面效果交給 scene.js。
import {S3} from './scene.js';
import {GRAMMAR,CLOZE,ORDER,BEGGAR_FUN} from './content.js';
import {BOARD_URL} from './config.js';
import {audio,Music,Sfx,setMusic,setSfx} from './audio.js';
import {encode,clean,published,rank} from './report.js';
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=(a,R=Math.random)=>a[Math.floor(R()*a.length)];
const shuffle=(a,R=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// 可重現的亂數：線上 PK 兩邊用同一個種子，出一樣的題目
const seeded=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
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
 rules:['列印機會一層一層把單字「印」出來，你要在印完前打出它。','印到一半前就打出來，造成 1.5 倍「搶先」傷害。','他用鎖鏈牽著兩個人類攻擊你：「人質突襲」題時間更短、打錯更痛。','打爆機器之後……面具男出「克漏字」，口罩女出「重組字母」。']},
{id:'fish',name:'生魚片怪人',hp:140,tier:3,time:16,dmg:10,
 rules:['他不停餵你生魚片，每一盤是一題「英文文法選擇題」，時間比較長。','選對 = 吃下去，他很開心，割下自己的肉（他扣血）。','沒作答 = 他以為你不愛吃，抓狂砍你（重傷）。選錯 = 吃壞肚子（輕傷），還會看到文法解說。','他越瘦餵得越快。綠色「芥末盤」傷害 x2。身體割光、只剩魚頭時他就死了。']},
{id:'santa',name:'垃圾桶聖誕老怪人',hp:160,tier:4,time:15,dmg:12,
 rules:['他手上抱著的禮物就是他的血量。題目輪流出：英翻中、中翻英。','答對：他手上的禮物爆炸。答錯或超時：他從垃圾桶丟禮物炸你。','禮物全炸光後進入「第二型態」：他把禮物全丟進垃圾桶，舉起垃圾桶砸你！','第二型態出「句子重組」：上面是中文，點下面的英文單字排出句子。']},
{id:'beggar',name:'落魄乞丐',hp:140,tier:4,time:12,dmg:12,
 rules:['最終關！橋下的乞丐錢包空空，開打前會先跟你借 200 金幣。','借他：他心情大好，關卡變成輕鬆有趣的「仁慈模式」，題目簡單、時間長，答對還會丟零錢給你。','不借或沒錢：他惱羞成怒，進入「困難模式」，六種題型輪流出現，時間更短、傷害更重。','打倒他之後，你會拿到「漁光島大學」入學邀請書，並開啟線上 PK。']}
];
const ROMAN=['I','II','III','IV','V','VI'];

/* ---------- 存檔 ---------- */
const KEY='wordquest-v1';
const fresh=()=>({cleared:0,coins:0,inv:{potion:1,shield:0,glass:0,lens:1,scroll:0,feather:0},tut:false,name:'',pid:'',skin:'meteor',music:true,sfx:true,best:[],stats:{right:0,wrong:0,maxCombo:0,wins:0,pvpW:0,pvpL:0},cert:null});
let save=fresh();
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s.cleared==='number')save=Object.assign(save,s)}catch(e){}
function fix(){const f=fresh();save.inv=Object.assign(f.inv,save.inv||{});save.stats=Object.assign(f.stats,save.stats||{});if(!Array.isArray(save.best))save.best=[];if(!save.pid)save.pid=Math.random().toString(36).slice(2,10)+Date.now().toString(36);if(!STAGES.some(s=>s.id===save.skin))save.skin='meteor';if(typeof save.music!=='boolean')save.music=true;if(typeof save.sfx!=='boolean')save.sfx=true}
fix();
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
window.claude?.hot?.snapshot?.(()=>({save}));
const total=()=>save.best.reduce((a,b)=>a+(b||0),0)+(save.cert?500:0)+save.stats.pvpW*80;
const accu=()=>{const n=save.stats.right+save.stats.wrong;return n?Math.round(save.stats.right/n*100):0};

/* ---------- 音樂與音效（audio.js） ---------- */
const A=()=>audio();
const sfx=Sfx;
// 瀏覽器要等玩家第一次點擊或按鍵後才能出聲
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>A(),{passive:true}));
const TRACK={meteor:'meteor',rider:'rider',printer:'printer',fish:'fish',santa:'santa',beggar:'beggar'};
function drawSnd(){[['mBtn',save.music,'背景音樂'],['sBtn',save.sfx,'音效']].forEach(([id,on,n])=>{const b=$(id);b.classList.toggle('off',!on);b.setAttribute('aria-pressed',String(on));b.title=b.ariaLabel=`${n}：${on?'開':'關'}（點一下${on?'關掉':'打開'}）`})}
$('mBtn').onclick=()=>{save.music=!save.music;setMusic(save.music);persist();drawSnd();A()};
$('sBtn').onclick=()=>{save.sfx=!save.sfx;setSfx(save.sfx);persist();drawSnd();A();sfx.click()};

/* ---------- 畫面 ---------- */
const views=['menu','hud','shop','result','cert','board','pvp','namebox','report'];
const show=id=>{views.forEach(v=>$(v).classList.toggle('hide',v!==id));requestAnimationFrame(measure)};
function measure(){const h=$('ui').clientHeight||innerHeight;let t=0,b=0;if(!$('hud').classList.contains('hide')){t=$('hud').querySelector('.top').getBoundingClientRect().bottom/h;b=1-$('hud').querySelector('.dock').getBoundingClientRect().top/h}else if(!$('menu').classList.contains('hide')){t=$('menu').querySelector('.logo').getBoundingClientRect().bottom/h;b=innerWidth>=900?0:1-$('menu').querySelector('.mbot').getBoundingClientRect().top/h}S3.inset(Math.max(0,t),Math.max(0,b))}
addEventListener('resize',()=>requestAnimationFrame(measure));
let sel=0;
function drawMenu(i=Math.min(save.cleared,STAGES.length-1)){
  sel=i;S3.stage(STAGES[i].id,'menu');show('menu');Music.tension(false);Music.play('lobby');
  $('rail').innerHTML=STAGES.map((s,k)=>{const lock=k>save.cleared;return `<button class="sc fr ${k===i?'sel':''} ${lock?'lock':''} ${k<save.cleared?'done':''}" data-k="${k}"><small>${k===5?'FINAL':'CHAPTER '+ROMAN[k]}</small><b>${lock?'？？？':s.name}</b></button>`}).join('');
  const s=STAGES[i],lock=i>save.cleared;
  $('info').innerHTML=`<p class="who">冒險者 <b>${esc(save.name||'無名氏')}</b>　總分 <b>${total()}</b>${save.cert?'　<span class="cap">漁光島大學錄取</span>':''}</p><h2>${lock?'尚未解鎖':s.name}</h2>${lock?'<p style="margin:0;color:var(--parch)">先打倒前一關的怪人才能挑戰。</p>':`<details ${innerWidth>=900?'open':''}><summary>破關方法</summary><ul>${s.rules.map(r=>`<li>${r}</li>`).join('')}</ul></details>`}<div class="irow">${lock?'':'<button class="btn" id="start">進入戰鬥</button>'}<span class="coin">${save.coins}</span><button class="btn dk" id="toShop">商人</button></div><div class="irow sm"><button class="btn dk" id="toBoard">排行榜</button><button class="btn dk" id="toReport">回報進度</button><button class="btn dk" id="toPk" ${save.cert?'':'disabled'}>線上 PK${save.cert?'':' 🔒'}</button>${save.cert?'<button class="btn dk" id="toCert">證書</button>':''}<button class="btn dk" id="rename">改名</button><button class="btn dk" id="reset">重置</button></div>${save.cert?'':'<p class="lockt">打完全部六關、拿到證書後，才會開啟線上 PK。</p>'}`;
}
$('rail').onclick=e=>{const b=e.target.closest('.sc');if(b){A();drawMenu(+b.dataset.k)}};
$('info').addEventListener('toggle',()=>requestAnimationFrame(measure),true);
$('info').onclick=async e=>{
  const id=e.target.id;
  if(id==='start'){A();startBattle(sel)}
  if(id==='toShop'){openShop(sel,true)}
  if(id==='toBoard'){openBoard()}
  if(id==='toReport'){openReport()}
  if(id==='toPk'){A();openPvp()}
  if(id==='toCert'){openCert()}
  if(id==='rename'){await askName();drawMenu(sel)}
  if(id==='reset'){const r=await dialog('系統','確定要清除所有進度、金幣、道具和證書嗎？（名字會保留）',[['確定重置'],['取消',1]]);if(r==='確定重置'){const {name,pid}=save;save=fresh();Object.assign(save,{name,pid});fix();persist();pushScore();drawMenu(0)}}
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
const newB=(s,i)=>({s,i,hp:100,max:100,bhp:s.hp,bmax:s.hp,combo:0,maxCombo:0,right:0,wrong:0,miss:[],q:null,dbl:0,shield:false,busy:true,n:0,ahead:true,phase:1,used:new Set(),practice:false,earned:0,duo:null,target:0,over:false,nm:'',mode:'',pvp:null});
function clearScroll(){$('tag').textContent='';$('q').textContent='';$('hint').textContent='';$('mode').textContent='';$('qn').textContent='';$('ch').innerHTML='';$('ch').className='ch';$('scroll').className='scroll';$('tb').style.width='100%'}
function startBattle(i){
  const s=STAGES[i];
  B=newB(s,i);
  // 統計用：記錄玩到第幾關、每關挑戰幾次
  save.reached=Math.max(save.reached||0,i+1);save.tries=save.tries||[];save.tries[i]=(save.tries[i]||0)+1;persist();pushScore();
  S3.stage(s.id,'battle');show('hud');clearScroll();Music.tension(false);Music.play(TRACK[s.id]);
  drawItems();hud();
  if(s.id==='santa')S3.W.setGifts(12);
  const open=['凡人，在流星法庭上，唯有「字」能成為武器。接受審判吧！','嘿……來比比看誰比較快？別盯著我的後腦勺看喔。','滋……滋……開始……列印……你的……墓碑……','來來來！剛切好的生魚片！配上一題文法，你一定很愛吧？不吃的話……','呵呵呵……今年你的禮物，是我從垃圾桶挑的喔！'][i];
  setTimeout(()=>{if(i===0&&!save.tut)tutorial();else if(s.id==='beggar')beggarIntro();else say(open).then(nextQ)},700);
}

function hud(){
  let bh=B.bhp,bm=B.bmax,nm=B.nm||B.s.name;
  if(B.duo){const d=B.duo[B.target];bh=d.hp;bm=d.max;nm=d.name;const o=B.duo[1-B.target];if(o.hp>0)nm+=`（${o.name} ${o.hp}）`}
  $('bname').textContent=nm;const w=Math.max(0,bh/bm*100)+'%';$('bbar').style.width=w;$('blag').style.width=w;$('bhp').textContent=`${Math.max(0,Math.ceil(bh))} / ${bm}`;
  $('orb').style.height=Math.max(0,B.hp/B.max*100)+'%';$('mhp').textContent=Math.max(0,B.hp);
  $('combo').textContent=B.combo;$('coin').textContent=save.coins;
  const st=[];if(B.shield)st.push('魔法護盾生效中');if(B.dbl)st.push(`狂暴卷軸剩 ${B.dbl} 次`);$('st').textContent=st.join(' · ');
}
function drawItems(){$('slots').innerHTML=ITEMS.map((t,k)=>`<button class="it ${t.id==='shield'&&B?.shield?'act':''}" data-id="${t.id}" ${save.inv[t.id]?'':'disabled'} title="${t.n}：${t.d}" aria-label="${t.n}">${IC[t.id]}<kbd>${k+1}</kbd><em>${save.inv[t.id]||0}</em></button>`).join('')}

function pop(text,color,at='boss',dy=0,zh=false,long=false){const p=at==='boss'?S3.bossScreen():S3.playerScreen();const e=document.createElement('div');e.className='pop'+(zh?' zh':'')+(long?' long':'');e.textContent=text;e.style.color=color;e.style.left=(long?innerWidth/2:Math.min(innerWidth-60,Math.max(60,p.x+(Math.random()*60-30))))+'px';e.style.top=Math.max(80,p.y+dy)+'px';$('pops').appendChild(e);setTimeout(()=>e.remove(),long?2800:1100)}
let bt=null;function banner(t){$('banner').textContent=t;$('banner').classList.add('on');clearTimeout(bt);bt=setTimeout(()=>$('banner').classList.remove('on'),1700)}

/* ---------- 出題 ---------- */
const pickW=(tier,max=99,R=Math.random)=>{const all=BANK[tier].filter(w=>w.en.length<=max);const pool=all.filter(w=>!B.used.has(w.en));const w=rnd(pool.length?pool:all,R);B.used.add(w.en);return w};
const pickL=(list,R=Math.random,ok=()=>true)=>{const all=list.filter(ok);const pool=all.filter(x=>!B.used.has(x));const x=rnd(pool.length?pool:all,R);B.used.add(x);return x};
const scramble=(w,R=Math.random)=>{let s,n=0;do{s=shuffle([...w],R).join('')}while(s===w&&w.length>2&&++n<20);return s.toUpperCase()};
const LABEL={zh2en:'中翻英',en2zh:'英翻中',scramble:'重組字母',mcq:'文法選擇',cloze:'克漏字',order:'句子重組'};
// 依題型填好題目內容（q.w 一定有 en / zh，錯題本會用到）
function build(q,{tier=0,max=99,list=null,R=Math.random}={}){
  const k=q.kind;
  if(k==='mcq'){const m=pickL(list||GRAMMAR,R);q.m=m;q.choices=shuffle(m.o,R);q.w={en:m.zh?m.s.replace('___',m.o[m.a]):m.o[m.a],zh:[m.zh||m.s]};return q}
  if(k==='cloze'){const c=pickL(CLOZE,R);q.c=c;q.w={en:c.a,zh:[c.zh]};return q}
  if(k==='order'){const o=pickL(ORDER,R,x=>x.en.split(' ').length<=max);const t=o.en.split(' ');let s,n=0;do{s=shuffle(t,R)}while(s.join(' ')===o.en&&++n<20);q.words=s;q.w={en:o.en,zh:[o.zh]};return q}
  const w=pickW(tier,max,R);q.w=w;
  if(k==='scramble')q.scr=scramble(w.en,R);
  if(k==='en2zh'){const others=shuffle(BANK.flat().filter(x=>x.en!==w.en&&!x.zh.some(z=>w.zh.includes(z))),R).slice(0,3).map(x=>x.zh[0]);q.choices=shuffle([w.zh[0],...others],R)}
  return q;
}
function qTime(q,base){const n=q.w.en.length;let x=n*.45;
  if(q.kind==='en2zh')x=2;if(q.kind==='scramble')x=4+n*.8;if(q.kind==='mcq')x=0;if(q.kind==='cloze')x=3+n*.45;if(q.kind==='order')x=4+q.words.length*1.3;
  return (base+x)*1000}

function nextQ(){
  if(!B||B.over)return;
  B.n++;
  const s=B.s;let tier=s.tier,time=s.time,max=99,list=null;
  const q={kind:'zh2en',tag:'',mult:1,penalty:s.dmg,trap:false,print:false,choices:null,lens:false,cls:''};
  const W=S3.W;
  if(s.id==='meteor'){if(!B.practice&&B.n%4===0){q.tag='判決字！雙方傷害 x2';q.cls='gold';q.mult=2;q.penalty*=2;time-=3;q.judge=true;W.judge(true)}else W.judge(false)}
  if(s.id==='rider'){
    if(B.n>2&&Math.random()<.38)B.ahead=!B.ahead;else if(!B.ahead&&Math.random()<.6)B.ahead=true;
    const was=W._ahead!==false;W._ahead=B.ahead;W.setAhead(B.ahead);Music.tension(!B.ahead);if(!B.ahead&&was)sfx.ghost();
    if(!B.ahead){q.trap=true;q.tag='他超車了！女鬼在盯著你……別出手！';q.cls='warn'}else q.tag='你領先中，回頭施咒！';
  }
  if(s.id==='printer'){
    if(B.phase===1){q.print=true;q.tag='列印中……';if(B.n%3===0){q.tag='人質突襲！時間較短';q.cls='warn';time-=3;q.penalty+=6;q.hostage=true}}
    else{if(B.duo[B.target].hp<=0)B.target=1-B.target;W.target(B.target);const enr=B.duo[1-B.target].hp<=0;
      if(B.target===1){q.kind='scramble';max=6;q.tag='口罩女：重組字母（可點字母）'}else{q.kind='cloze';q.tag='面具男：克漏字（看中文，填入空格的字）'}
      if(enr){time-=2;q.tag+='（暴怒）';q.cls='warn';q.penalty+=4}}
  }
  if(s.id==='fish'){q.kind='mcq';time=Math.max(11,s.time-Math.round((1-B.bhp/B.bmax)*5));q.tag='生魚片來了！選出正確的文法';q.penalty=8;if(B.n%5===0){q.wasabi=true;q.mult=2;q.tag='芥末盤！傷害 x2';q.cls='gold'}W.serve(!!q.wasabi)}
  if(s.id==='santa'){
    if(B.phase===1){q.kind=B.n%2?'en2zh':'zh2en';q.tag=q.kind==='en2zh'?'英翻中：輸入中文':'中翻英：輸入英文'}
    else{q.kind='order';max=7;q.penalty=14;q.tag='狂暴型態：句子重組（點單字排出句子）';q.cls='warn'}
  }
  if(s.id==='beggar'){
    if(B.mode==='fun'){const k=['mcq','zh2en','scramble','order'][(B.n-1)%4];q.kind=k;tier=0;time=s.time+6;q.penalty=6;
      if(k==='mcq'){list=BEGGAR_FUN;q.label='趣味選擇'}if(k==='scramble'||k==='order')max=5;
      q.tag={mcq:'乞丐的購物清單：他想買什麼？',zh2en:'乞丐考考你：中翻英',scramble:'乞丐把字弄亂了，幫他排回來',order:'乞丐的心裡話：排出句子'}[k]}
    else{const k=rnd(['zh2en','en2zh','scramble','cloze','mcq','order']);q.kind=k;tier=rnd([3,4]);time=s.time-3;q.penalty=18;if(k==='scramble')max=8;q.tag='困難模式：'+LABEL[k];q.cls='warn'}
  }
  build(q,{tier,max,list});
  q.time=q.trap?5000:qTime(q,time);q.left=q.time;
  present(q);
}
function present(q){
  B.q=q;B.busy=false;
  $('ans').value='';renderQ();hud();
  $('ans').placeholder={en2zh:'輸入中文意思',cloze:'輸入空格裡的英文單字',order:'點單字，或自己打出句子'}[q.kind]||'輸入英文咒文';
  if(q.kind!=='mcq'&&(!matchMedia('(pointer:coarse)').matches||document.activeElement===$('ans')))$('ans').focus();
  if(q.print)S3.W.print(q.w.en,0);
  requestAnimationFrame(measure);
  startTimer();
}
const blank=s=>esc(s).replace('___','<u>　　　</u>');
function renderQ(){
  const q=B.q,w=q.w,k=q.kind;
  $('scroll').className='scroll'+(q.trap?' trap':'')+(q.judge||q.wasabi?' judge':'')+(k==='mcq'?' noform':'');
  $('tag').textContent=q.tag;$('tag').className='tag '+q.cls;
  $('mode').textContent=q.label||LABEL[k];
  $('qn').textContent=B.practice?'練習中・不會扣血':B.pvp?`第 ${B.r} 局`:`第 ${B.n} 題`;
  const qq=$('q');
  if(k==='en2zh'){qq.className='q en';qq.textContent=w.en}
  else if(k==='scramble'){qq.className='q en';qq.innerHTML=`${esc(q.scr.split('').join(' '))}<small>提示：${esc(w.zh.join('、'))}</small>`}
  else if(k==='mcq'){qq.className='q sm';qq.innerHTML=blank(q.m.s)+(q.m.zh?`<small>${esc(q.m.zh)}</small>`:'')}
  else if(k==='cloze'){qq.className='q sm';qq.innerHTML=blank(q.c.s)+`<small>${esc(q.c.zh)}</small>`}
  else if(k==='order'){qq.className='q';qq.innerHTML=`${esc(w.zh[0])}<small>點下面的英文單字，排出這句話</small>`}
  else{qq.className='q';qq.textContent=w.zh.join('、')}
  const tiles=k==='scramble',words=k==='order';
  $('ch').className='ch'+(q.choices||tiles||words?' on':'')+(tiles?' tiles':'')+(words||k==='mcq'?' words':'');
  const del='<button type="button" data-del="1" aria-label="刪除一個">⌫</button>';
  $('ch').innerHTML=tiles?[...q.scr].map(c=>`<button type="button" data-l="${esc(c.toLowerCase())}">${esc(c)}</button>`).join('')+del
    :words?q.words.map((x,i)=>`<button type="button" data-w="${i}">${esc(x)}</button>`).join('')+del
    :q.choices?q.choices.map(c=>`<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join(''):'';
  drawHint();
}
function drawHint(){
  const q=B?.q;if(!q)return;const w=q.w;const h=$('hint');h.className='hint'+(q.kind==='order'||q.kind==='mcq'?' wd':'');
  if(q.kind==='en2zh'){h.innerHTML=q.lens?`首字：${esc(w.zh[0][0])}`:'';return}
  if(q.kind==='mcq'){h.innerHTML=q.lens?'真視之眼：刪掉了兩個錯的選項':'';if(q.lens){let n=0;$('ch').querySelectorAll('[data-c]').forEach(b=>{if(b.dataset.c!==q.m.o[q.m.a]&&n<2){b.disabled=true;n++}})}return}
  if(q.kind==='order'){const ans=w.en.split(' '),typed=$('ans').value.trim().split(/\s+/).filter(Boolean);
    h.innerHTML=ans.map((c,i)=>{const t=typed[i];if(t!==undefined)return `<span class="${t.toLowerCase()===c.toLowerCase()?'g':'r'}">${esc(t)}</span>`;return (i===0||(q.lens&&i%2===0))?esc(c):'＿＿'}).join(' ');return}
  const typed=$('ans').value.trim().toLowerCase(),en=w.en;
  const shown=q.print?Math.floor(en.length*(1-q.left/q.time)*1.25)+1:0;
  h.innerHTML=[...en].map((c,i)=>{const t=typed[i];if(t!==undefined)return `<span class="${t===c?'g':'r'}">${esc(t)}</span>`;const rev=(q.lens&&i%2===0)||(q.print&&i<shown)||(i===0&&(B.s.tier===0||q.kind==='scramble'||q.kind==='cloze'||B.mode==='fun'));return rev?esc(c):'_'}).join('');
}
function startTimer(){
  clearInterval(timer);let last=performance.now();
  timer=setInterval(()=>{
    if(!B||B.busy||(!B.pvp&&dlgOpen())){last=performance.now();return}
    const now=performance.now();B.q.left-=now-last;last=now;const r=Math.max(0,B.q.left/B.q.time);
    $('tb').style.width=r*100+'%';$('tb').classList.toggle('low',B.q.left<3000);
    const sec=Math.ceil(B.q.left/1000);if(sec<=3&&sec>0&&sec!==B.q.tk&&!B.q.trap){B.q.tk=sec;sfx.tick()}
    if(B.q.print){drawHint();S3.W.print(B.q.w.en,Math.min(1,(1-r)*1.25))}
    if(B.q.left<=0){clearInterval(timer);timeout()}
  },100);
}

const norm=s=>s.replace(/[的地\s，。、,.!！]/g,'');
const normS=s=>s.toLowerCase().replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim();
function isRight(q,a){
  if(q.kind==='en2zh'){const x=norm(a);if(!x)return false;return q.w.zh.some(m=>{const y=norm(m);return x===y||(x.length>=2&&(y.includes(x)||x.includes(y)))||(y.length===1&&x.includes(y))})}
  if(q.kind==='mcq')return a===q.m.o[q.m.a];
  if(q.kind==='order')return normS(a)===normS(q.w.en);
  return a.trim().toLowerCase()===q.w.en.toLowerCase();
}
const ansText=q=>q.kind==='mcq'?q.m.o[q.m.a]:q.kind==='en2zh'?q.w.en+'＝'+q.w.zh[0]:q.w.en;
$('form').onsubmit=e=>{e.preventDefault();submit($('ans').value,false)};
$('ans').addEventListener('input',()=>{if(B?.q){drawHint();syncTiles()}});
function syncTiles(){const q=B?.q;if(!q)return;
  if(q.kind==='scramble'){const left=[...$('ans').value.trim().toLowerCase()];$('ch').querySelectorAll('[data-l]').forEach(b=>{const k=left.indexOf(b.dataset.l);b.disabled=k>=0;if(k>=0)left.splice(k,1)})}
  if(q.kind==='order'){// 先比對大小寫完全相同的字，再比對忽略大小寫的字
    const left=$('ans').value.trim().split(/\s+/).filter(Boolean),bs=[...$('ch').querySelectorAll('[data-w]')],used=new Set();
    for(const pass of [x=>x,x=>x.toLowerCase()])bs.forEach(b=>{if(used.has(b))return;const w=pass(q.words[+b.dataset.w]);const k=left.findIndex(t=>pass(t)===w);if(k>=0){used.add(b);left.splice(k,1)}});
    bs.forEach(b=>b.disabled=used.has(b))}}
$('ch').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled||!B?.q||B.busy)return;const a=$('ans'),q=B.q;
  if(b.dataset.del){a.value=q.kind==='order'?a.value.trim().split(/\s+/).slice(0,-1).join(' '):a.value.slice(0,-1)}
  else if(b.dataset.l){a.value+=b.dataset.l;sfx.click()}
  else if(b.dataset.w!==undefined){a.value=(a.value.trim()+' '+q.words[+b.dataset.w]).trim();sfx.click()}
  else return submit(b.dataset.c,true);
  drawHint();syncTiles();
  if(b.dataset.l&&a.value.length>=q.w.en.length)submit(a.value,false);
  if(b.dataset.w!==undefined&&a.value.trim().split(/\s+/).length>=q.words.length)submit(a.value,false)};
$('ans').addEventListener('keydown',e=>{if(e.isComposing||!B||B.over)return;const k='123456'.indexOf(e.key);if(k>=0){e.preventDefault();useItem(ITEMS[k].id)}});

async function submit(a,choice){
  if(!B||B.busy||!B.q||B.over||(!B.pvp&&dlgOpen()))return;
  if(!a.trim()){if(B.q.kind!=='mcq')$('ans').focus();return}
  B.busy=true;clearInterval(timer);
  const q=B.q,ok=isRight(q,a);
  if(B.pvp)return pvpAnswer(ok,q);
  if(B.practice){
    if(ok){sfx.cast();await S3.cast(0x66d9ff,1);sfx.hit();S3.bossHit();pop('命中！','#4fe39a')}else{sfx.wrong();pop('再看一次：'+ansText(q),'#ffb0b0','boss',0,true);B.miss.push(q.w)}
    B.practiceLeft--;await wait(500);return B.practiceLeft>0?nextQ():B.afterPractice();
  }
  if(ok&&q.trap){B.combo=0;sfx.cast();const d=calc(q)*2;setTimeout(sfx.reflect,300);await S3.reflect();banner('女鬼把傷害加倍反彈回來！');hurt(d);return after()}
  if(ok){
    let d=calc(q);const early=q.print&&q.left/q.time>.5;if(early)d=Math.round(d*1.5);if(choice&&q.kind==='en2zh')d=Math.round(d*.6);
    B.right++;B.combo++;B.maxCombo=Math.max(B.maxCombo,B.combo);const c=5+Math.min(B.combo,10);save.coins+=c;B.earned+=c;
    if(B.s.id==='fish')S3.W.eat();
    if(B.s.id==='beggar'&&B.mode==='fun'){S3.W.coin();setTimeout(sfx.coin,500);save.coins+=10;B.earned+=10;setTimeout(()=>pop('乞丐丟來 +10 金幣','#ffd86a','player',-40,true),550)}
    sfx.cast(B.crit||q.mult>1||B.dblNow?2:1);if(c>=10)setTimeout(sfx.coin,250);await S3.cast(B.crit?0xffffff:B.dblNow?0xffb030:q.mult>1?0xffd060:0x66d9ff,B.crit?2:1);
    if(early)pop('搶先列印','#ffd86a','boss',-50,true);
    deal(d);
  }else{
    B.combo=0;B.wrong++;B.miss.push(q.w);sfx.wrong();$('ans').classList.add('bad');setTimeout(()=>$('ans').classList.remove('bad'),350);
    pop('正解 '+ansText(q),'#9ad8ff','boss',40,true,q.kind==='order');
    const msg={fish:'你吃錯了，肚子痛！',santa:B.phase===2?'他舉起垃圾桶狠狠砸下來！':'他從垃圾桶丟出一個爆炸禮物！',printer:q.hostage?'鎖鏈上的人質撲向你！':B.duo?B.duo[B.target].name+'衝過來給你一擊！':'噴出的熔融塑料砸中你！',rider:'他甩尾濺了你一身水！',meteor:q.judge?'判決之槌重重落下！':'法槌重重落下！',beggar:B.mode==='fun'?'他用破碗輕輕敲了你的頭。':'他抓起燒紅的木柴砸你！'}[B.s.id];
    if(B.s.id==='fish')S3.W.eat();
    await enemyAttack(q,false);banner(msg);hurt(q.penalty);
    if(q.m?.why)setTimeout(()=>pop('文法：'+q.m.why,'#ffe6a0','player',-80,true,true),300);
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
  if(B.pvp)return S3.attack();
  sfx.attack(id==='printer'&&q.hostage?'hostage':id==='santa'&&B.phase===2?'santa2':id==='beggar'&&B.mode==='hard'?'beggar_hard':id,id==='meteor'?!!q.judge:slash);
  if(id==='meteor')return S3.attack(!!q.judge);
  if(id==='printer')return S3.attack(!!q.hostage);
  if(id==='fish')return S3.attack(slash);
  return S3.attack();
}
async function timeout(){
  if(!B||B.over)return;B.busy=true;const q=B.q;
  if(B.pvp)return pvpAnswer(false,q);
  if(B.practice){pop('時間到！','#ffb0b0','boss',0,true);B.practiceLeft--;await wait(600);return B.practiceLeft>0?nextQ():B.afterPractice()}
  if(q.trap){const c=8;save.coins+=c;B.earned+=c;sfx.ok();setTimeout(sfx.coin,200);banner('你忍住了！+'+c+' 金幣');B.ahead=true;hud();await wait(700);return nextQ()}
  B.combo=0;B.wrong++;B.miss.push(q.w);
  pop('正解 '+ansText(q),'#9ad8ff','boss',40,true,q.kind==='order');
  if(B.s.id==='fish'){S3.W.dropPlate();sfx.attack('fish',true);await S3.attack(true);banner('「你不愛吃我的生魚片？！」');hurt(22)}
  else{await enemyAttack(q,false);banner(B.s.id==='santa'&&B.phase===2?'時間到！垃圾桶砸下來了！':'時間到！');hurt(q.penalty)}
  after();
}
function after(){hud();drawItems();persist();setTimeout(()=>{if(B&&!B.over)checkEnd()},700)}

function deal(d){
  sfx.hit(B.crit||d>=30);
  if(B.duo){B.duo[B.target].hp-=d;S3.W.hitDuo(B.target)}else{B.bhp-=d;S3.bossHit()}
  pop('-'+d,B.crit?'#ffffff':'#ffd86a');if(B.crit)pop('爆擊！','#fff','boss',-60,true);
  const W=S3.W;
  if(B.s.id==='fish'){W.selfCut();setTimeout(()=>W.setHP(Math.max(0,B.bhp/B.bmax)),250);pop('割下一塊肉……','#ffb0b0','boss',60,true)}
  if(B.s.id==='santa'&&B.phase===1){W.setGifts(Math.ceil(Math.max(0,B.bhp)/B.bmax*12));sfx.boom();
    if(Math.random()<.18){const t=rnd(ITEMS);save.inv[t.id]=(save.inv[t.id]||0)+1;setTimeout(()=>{pop('掉出 '+t.n+'！','#4fe39a','boss',-40,true);sfx.gift();drawItems()},400)}}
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
  if(B.bhp<=0){if(B.s.id==='printer'&&B.phase===1)return twist();if(B.s.id==='santa'&&B.phase===1)return santaRage();B.over=true;return win()}
  nextQ();
}
async function twist(){
  B.busy=true;sfx.boom();setTimeout(sfx.boom,500);setTimeout(sfx.boom,900);
  await S3.W.explode();
  await say('滋……錯……誤……我……只是……被……控制……的……機器……','3D 列印機怪人');
  S3.W.rise();await wait(1300);
  Music.play('duo');
  await say('哈哈哈哈！謝謝你幫我們拆掉這台破機器！','面具男');
  await say('那台機器是被我們用鎖鏈「牽著走」的。真正下命令的，一直都是我們。現在輪到你了！','口罩女');
  B.phase=2;B.duo=[{name:'面具男',hp:60,max:60},{name:'口罩女',hp:60,max:60}];B.target=0;S3.W.target(0);
  B.hp=Math.min(B.max,B.hp+20);S3.heal();pop('+20','#4fe39a','player');hud();
  await say('第二階段：面具男出「克漏字」，看中文意思，把句子空格的英文單字打出來（會給第一個字母）。\n口罩女出亂序字母要你重組（有中文提示，也可以直接點字母）。\n兩人輪流上陣，打倒一人後另一人會暴怒。','提示');
  nextQ();
}
async function santaRage(){
  B.busy=true;sfx.boom();
  await say('我的禮物……全……炸光了？！好啊……既然你不要禮物，那就通通丟進垃圾桶！');
  Music.stop();sfx.rage();await S3.W.rage();sfx.boom();S3.shake(.8);Music.play('santa2');
  B.phase=2;B.bhp=B.bmax=110;B.nm='狂暴聖誕老怪人';B.hp=Math.min(B.max,B.hp+20);S3.heal();pop('+20','#4fe39a','player');hud();
  await say('呵呵呵……這個垃圾桶，現在裝滿了「禮物」。嚐嚐看吧！','狂暴聖誕老怪人');
  await say('第二型態：上面是中文，點下面的英文單字，照順序排出正確的句子（第一個字會先告訴你）。\n答錯或時間到，他會舉起垃圾桶砸你！','提示');
  nextQ();
}
async function beggarIntro(){
  const n=B.s.name;
  await say('年輕人……行行好……你看，我的錢包一毛都沒有了……',n);
  const can=save.coins>=200;
  const r=await dialog(n,can?`可以借我 200 金幣嗎？我發誓打完這場就還你！\n（你現在有 ${save.coins} 金幣）`:`可以借我 200 金幣嗎？……什麼？你只有 ${save.coins} 金幣？`,can?[['借他 200 金幣'],['不借',1]]:[['我真的沒錢……',1]]);
  if(r==='借他 200 金幣'){
    save.coins-=200;B.loan=true;B.mode='fun';persist();hud();S3.W.happy();sfx.coin();sfx.happy();Music.play('beggar_fun');
    await say('哇！你真是好人！走走走，我們來玩點輕鬆的！\n猜猜我要用這些錢買什麼？',n);
    await say('仁慈模式：題目簡單、時間比較長，答對他還會丟零錢給你。','提示');
  }else{
    B.mode='hard';B.bhp=B.bmax=220;S3.W.angry();hud();sfx.rage();Music.play('beggar_hard');
    await say(can?'連 200 都不肯借……好，我就讓你見識什麼叫「人窮志不窮」！':'沒錢？……那就用你的英文來付！',n);
    await say('困難模式：中翻英、英翻中、重組字母、克漏字、文法選擇、句子重組輪流出現。時間更短，答錯傷害更重！','提示');
  }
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
    if(B.pvp){save.inv[id]--;sfx.use(id);persist();drawItems();banner('疾風羽毛：跳過這題');return pvpAnswer(true,q)}
    if(B.s.id==='rider'&&!B.ahead){B.ahead=true;banner('疾風超車！')}else banner('跳過這題');
    if(B.s.id==='fish')S3.W.eat();
    save.inv[id]--;sfx.use(id);persist();drawItems();hud();setTimeout(nextQ,700);return}
  save.inv[id]--;sfx.use(id);persist();drawItems();hud();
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
function record(won){
  const st=save.stats;st.right+=B.right;st.wrong+=B.wrong;st.maxCombo=Math.max(st.maxCombo,B.maxCombo);if(won)st.wins++;
  B.score=B.right*10+B.maxCombo*5+(won?100+B.i*30+Math.max(0,B.hp)+(B.mode==='hard'?150:0):0);
  if(B.score>(save.best[B.i]||0))save.best[B.i]=B.score;
  save.miss=save.miss||{};for(const w of B.miss){const k=w.en.slice(0,24);save.miss[k]=(save.miss[k]||0)+1}
  persist();pushScore();
}
async function win(){
  clearInterval(timer);sfx.boom();Music.tension(false);Music.jingle(B.s.id==='beggar'?'big':'win',B.s.id==='beggar'?'cert':null);
  const beg=B.s.id==='beggar';
  if(B.s.id!=='printer'&&!beg)S3.bossDie();
  const bonus=50+B.i*20;save.coins+=bonus;B.earned+=bonus;if(save.cleared<=B.i)save.cleared=B.i+1;
  if(beg){S3.W.happy();if(B.loan){save.coins+=400;B.earned+=400}save.cert={date:new Date().toLocaleDateString('zh-TW'),mode:B.mode}}
  record(true);
  await wait(beg?900:1900);
  if(beg){
    const n=B.s.name;
    await say(B.loan?'哈哈哈！好久沒玩得這麼開心了！借你的 200，我還你 400！':'……你很強。不借錢給我，卻用實力說服了我。',n);
    await say('其實……我不是乞丐。我是「漁光島大學」的校長。\n我一直扮成乞丐，在橋下尋找真正會用英文戰鬥的學生。',n);
    await say(`${save.name||'冒險者'}，恭喜你通過所有考驗。這是給你的入學邀請書！`,'漁光島大學校長');
    return result(true,true);
  }
  const line=['……你通過了審判。去吧，下一個對手可不會這麼講道理。','不……我的速度……居然輸了……她……會一直看著你的……','（兩人倒地，工廠恢復了寂靜。）','只……只剩……魚頭了……你……真的……很愛吃……生魚片……','我的……垃圾桶……也……壞了……明年……我還會……回來的……'][B.i];
  await say(line,B.s.id==='printer'?'旁白':B.nm||B.s.name);result(true,false);
}
async function lose(){record(false);S3.playerDie();sfx.hurt();Music.tension(false);Music.jingle('lose');persist();await wait(1200);await say(['凡人，你的審判結束了。回去好好讀書再來。','她在後照鏡裡對你笑了……','滋滋……列印完成：你的墓碑。','你不愛吃生魚片……那就變成生魚片吧。','你的禮物，就是一張回家的車票！','你的錢包……現在跟我一樣空了。'][B.i],B.nm||B.s.name);result(false)}
function missHTML(){const seen=new Set();return B.miss.filter(w=>!seen.has(w.en)&&seen.add(w.en)).map(w=>`<span><b>${esc(w.en)}</b>${esc(w.zh.join('、'))}</span>`).join('')||'<span>沒有錯題，太強了！</span>'}
function resultBtns(btns){$('rb').innerHTML='';btns.forEach(([t,fn,g])=>{const b=document.createElement('button');b.className='btn'+(g?' dk':'');b.textContent=t;b.onclick=fn;$('rb').appendChild(b)})}
function result(won,last){
  show('result');
  $('rt').textContent=won?(last?'六魔盡滅！':`擊敗 ${B.nm||B.s.name}`):'你倒下了';
  $('rp').textContent=won?(last?`你打倒了全部六個怪人，還拿到漁光島大學的入學邀請書！線上 PK 已經開啟。${B.loan?'（乞丐還你 400 金幣）':''}`:`獲得金幣 ${B.earned}（含過關獎勵）。`):'別灰心，錯題本裡的字複習一下再挑戰。道具與金幣都會保留。';
  const acc=B.right+B.wrong?Math.round(B.right/(B.right+B.wrong)*100):0;
  $('rs').innerHTML=[['本場得分',B.score||0],['最高連擊',B.maxCombo],['正確率',acc+'%']].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('');
  $('rm').innerHTML=missHTML();
  const btns=[];
  if(won&&last)btns.push(['領取證書',openCert]);
  if(won&&!last)btns.push(['商人 / 下一關',()=>openShop(B.i+1)]);
  if(!won)btns.push(['再挑戰一次',()=>startBattle(B.i)],['找商人補貨',()=>openShop(B.i)]);
  btns.push(['回到地圖',()=>drawMenu(Math.min(save.cleared,STAGES.length-1)),1]);
  resultBtns(btns);
}

/* ---------- 名字 ---------- */
function askName(){return new Promise(res=>{
  show('namebox');$('nm').value=save.name||'';setTimeout(()=>$('nm').focus(),60);
  const go=()=>{const v=$('nm').value.replace(/\s+/g,' ').trim().slice(0,12);if(!v){$('nm').focus();return}save.name=v;persist();pushScore();res()};
  $('nmok').onclick=go;$('nm').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go()}};
})}

/* ---------- 證書 ---------- */
let certBack=null;
async function openCert(){
  if(!save.cert)return;show('cert');Music.play('cert');
  try{await Promise.race([Promise.all(['900 60px "Noto Serif TC"','700 28px "Noto Serif TC"','900 40px "Cinzel"'].map(f=>document.fonts.load(f,'漁光島大學ABC'))),wait(2500)])}catch(e){}
  drawCert();
}
function drawCert(){
  const c=$('cv'),x=c.getContext('2d'),W=c.width,H=c.height,st=save.stats;
  const F=(w,s,f='"Noto Serif TC","Songti TC","PMingLiU",serif')=>`${w} ${s}px ${f}`;
  const g=x.createRadialGradient(W/2,H/2,80,W/2,H/2,W*.72);g.addColorStop(0,'#fbf1d8');g.addColorStop(.7,'#ecd9a8');g.addColorStop(1,'#c9a86a');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let i=0;i<1400;i++){x.fillStyle=`rgba(120,80,20,${Math.random()*.05})`;x.fillRect(Math.random()*W,Math.random()*H,2,2)}
  x.strokeStyle='#7a5214';x.lineWidth=16;x.strokeRect(30,30,W-60,H-60);x.strokeStyle='#c9a24a';x.lineWidth=3;x.strokeRect(56,56,W-112,H-112);x.strokeRect(64,64,W-128,H-128);
  [[64,64],[W-64,64],[64,H-64],[W-64,H-64]].forEach(([a,b])=>{x.save();x.translate(a,b);x.rotate(Math.PI/4);x.fillStyle='#8a5e1a';x.fillRect(-14,-14,28,28);x.fillStyle='#f2cf7a';x.fillRect(-7,-7,14,14);x.restore()});
  x.textAlign='center';x.textBaseline='alphabetic';
  x.fillStyle='#5a3a10';x.font=F(900,66);x.fillText('漁 光 島 大 學',W/2,165);
  x.fillStyle='#8a5e1a';x.font=F(900,22,'"Cinzel",serif');x.fillText('YUGUANG  ISLAND  UNIVERSITY',W/2,202);
  x.strokeStyle='#8a5e1a';x.lineWidth=2;x.beginPath();x.moveTo(W/2-260,222);x.lineTo(W/2+260,222);x.stroke();
  x.fillStyle='#3a2208';x.font=F(900,46);x.fillText('入 學 邀 請 書',W/2,290);
  x.font=F(700,28);x.fillText('茲 證 明',W/2,355);
  const nm=save.name||'冒險者';let fs=64;x.font=F(900,fs);while(x.measureText(nm).width>620&&fs>30){fs-=4;x.font=F(900,fs)}
  x.fillStyle='#a01820';x.fillText(nm,W/2,432);const nw=Math.max(240,x.measureText(nm).width+60);x.strokeStyle='#a01820';x.lineWidth=2;x.beginPath();x.moveTo(W/2-nw/2,450);x.lineTo(W/2+nw/2,450);x.stroke();
  x.fillStyle='#3a2208';x.font=F(700,27);
  ['以英文為咒，通過流星審判、機車追逐、列印工廠、','生魚片市場、垃圾桶聖誕夜與橋下乞丐的六重考驗，','展現卓越的英文能力。本校特此邀請您入學就讀。'].forEach((l,i)=>x.fillText(l,W/2,505+i*42));
  x.fillStyle='#6a4a20';x.font=F(700,22);
  x.fillText(`總分 ${total()}　·　累積答對 ${st.right} 題　·　正確率 ${accu()}%　·　最高連擊 ${st.maxCombo}`,W/2,650);
  x.fillStyle='#8a1a1a';x.fillText(save.cert.mode==='hard'?'★ 困難模式通關：不借錢，硬是用實力打倒了校長 ★':'★ 仁慈模式通關：願意借錢給落魄的陌生人 ★',W/2,688);
  x.textAlign='left';x.fillStyle='#3a2208';x.font=F(700,22);x.fillText('發證日期　'+save.cert.date,110,H-105);
  x.textAlign='right';x.fillText('校長　落魄乞丐（本人）',W-300,H-105);x.strokeStyle='#3a2208';x.lineWidth=1.5;x.beginPath();x.moveTo(W-560,H-95);x.lineTo(W-300,H-95);x.stroke();
  // 紅色印章
  x.save();x.translate(W-190,H-150);x.rotate(-.18);x.strokeStyle='#c0202a';x.fillStyle='rgba(192,32,42,.12)';x.lineWidth=6;x.beginPath();x.arc(0,0,78,0,Math.PI*2);x.fill();x.stroke();x.lineWidth=2;x.beginPath();x.arc(0,0,66,0,Math.PI*2);x.stroke();
  x.fillStyle='#c0202a';x.textAlign='center';x.font=F(900,26);x.fillText('漁光島',0,-12);x.fillText('大學',0,20);x.font=F(900,16);x.fillText('★ 錄取 ★',0,48);x.restore();
}
$('cdl').onclick=()=>{const a=document.createElement('a');a.href=$('cv').toDataURL('image/png');a.download='漁光島大學入學邀請書.png';document.body.appendChild(a);a.click();a.remove()};
$('cpk').onclick=()=>{A();openPvp()};$('cbd').onclick=()=>openBoard();$('cmenu').onclick=()=>drawMenu(Math.min(save.cleared,STAGES.length-1));

/* ---------- 排行榜 ---------- */
const BURL=(BOARD_URL||'').replace(/\/+$/,'');
const myData=()=>({name:save.name.slice(0,12),score:total(),cleared:save.cleared,reached:Math.max(save.reached||0,save.cleared),tries:STAGES.map((_,i)=>(save.tries||[])[i]||0),right:save.stats.right,wrong:save.stats.wrong,acc:accu(),combo:save.stats.maxCombo,cert:!!save.cert,pvp:save.stats.pvpW,t:Date.now(),best:STAGES.map((_,i)=>save.best[i]||0),miss:Object.entries(save.miss||{}).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0])});
async function pushScore(){if(!BURL||!save.name)return;try{await fetch(`${BURL}/scores/${save.pid}.json`,{method:'PUT',body:JSON.stringify(myData())})}catch(e){}}

/* ---------- 回報進度（不經過任何伺服器：給老師掃 QR Code 或傳回報碼） ---------- */
let repCode='',repUrl='';
const loadQR=()=>window.qrcode?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/qrcode.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
async function openReport(){
  show('report');repCode=encode({id:save.pid,...myData()});repUrl=new URL('stats.html',location.href).href+'#'+repCode;
  $('repcode').value=repCode;$('repmsg').textContent='';$('repqr').innerHTML='';
  try{await loadQR();const q=window.qrcode(0,'L');q.addData(repUrl);q.make();$('repqr').innerHTML=q.createSvgTag({cellSize:4,margin:16,scalable:true})}catch(e){$('repmsg').textContent='QR Code 產生失敗，請改用下面的回報碼。'}
}
$('repcopy').onclick=async()=>{
  try{await navigator.clipboard.writeText(repCode)}catch(e){$('repcode').select();if(!document.execCommand('copy')){$('repmsg').textContent='請長按上面的文字，手動複製。';return}}
  $('repmsg').textContent='已複製，貼給老師就可以了。';
};
$('repback').onclick=()=>drawMenu(sel);
function openBoard(){show('board');drawBoard('on')}
async function drawBoard(t){
  $('btabs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const L=$('blist');
  if(t==='me'){const st=save.stats;
    L.innerHTML=`<table><tr><th>冒險者</th><td>${esc(save.name||'無名氏')}</td></tr><tr><th>總分</th><td><b>${total()}</b></td></tr><tr><th>通關進度</th><td>${Math.min(save.cleared,6)} / 6${save.cert?'（已取得證書）':''}</td></tr><tr><th>累積答對 / 答錯</th><td>${st.right} / ${st.wrong}</td></tr><tr><th>正確率</th><td>${accu()}%</td></tr><tr><th>最高連擊</th><td>${st.maxCombo}</td></tr><tr><th>線上 PK</th><td>${st.pvpW} 勝 ${st.pvpL} 敗</td></tr>${STAGES.map((s,i)=>`<tr><th>${s.name} 最佳</th><td>${save.best[i]||'—'}</td></tr>`).join('')}</table><p class="note">總分 = 每一關的最佳成績加總 + 證書 500 分 + 每場 PK 勝利 80 分。</p>`;return}
  L.innerHTML='<p class="note">讀取中……</p>';
  try{
    let list=[],note='';
    if(BURL){await pushScore();const r=await fetch(`${BURL}/scores.json`);if(!r.ok)throw new Error(r.status);list=Object.entries(await r.json()||{}).map(([id,v])=>clean({...v,id})).filter(Boolean)}
    else{const pub=await published();list=pub.players;note=pub.updated?`排行榜發布於 ${new Date(pub.updated).toLocaleString('zh-TW',{hour12:false})}。你自己的成績是即時的。`:'主辦人還沒發布排行榜，目前只有你自己。按「回報進度」把成績交出去就能上榜。'}
    const me=save.name&&clean({id:save.pid,...myData()});
    const rows=rank(list.filter(v=>v.id!==save.pid),me?[me]:[]);
    const top=rows.slice(0,50),mine=rows.findIndex(v=>v.id===save.pid);
    const row=(v,i)=>`<tr class="${v.id===save.pid?'me':''}" data-i="${i}"><td>${i+1}</td><td>${esc(v.name)}${v.cert?' 🎓':''}</td><td><b>${v.score}</b></td><td>${v.cleared}/6</td><td>${v.right}/${v.wrong}</td></tr><tr class="more hide"><td colspan="5">正確率 ${v.acc}%　最高連擊 ${v.combo}　PK 勝 ${v.pvp}<br>各關最佳：${STAGES.map((s,k)=>`${s.name} ${v.best[k]||'—'}`).join('、')}<br>常錯：${esc(v.miss.join('、'))||'沒有紀錄'}</td></tr>`;
    L.innerHTML=(note?`<p class="note">${note}</p>`:'')+(mine>=0?`<p class="note">你目前第 <b>${mine+1}</b> 名（共 ${rows.length} 人）</p>`:'')+`<table class="rank"><tr><th>名次</th><th>名字</th><th>總分</th><th>進度</th><th>對/錯</th></tr>${top.map(row).join('')}</table><p class="note">點一下名字看他的答題結果。<a href="stats.html" target="_blank" rel="noopener">開啟完整統計表</a></p>`;
  }catch(e){L.innerHTML='<p class="note">連不上排行榜，請檢查網路後再試一次。</p>'}
}
$('blist').onclick=e=>{const r=e.target.closest('tr[data-i]');if(r)r.nextElementSibling.classList.toggle('hide')};
$('btabs').onclick=e=>{const b=e.target.closest('button');if(b)drawBoard(b.dataset.t)};
$('bback').onclick=()=>drawMenu(sel);

/* ---------- 線上 PK ---------- */
let peer=null,conn=null,started=false;
const pst=t=>{$('pst').textContent=t};
function loadPeer(){return window.Peer?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/peerjs.min.js';s.onload=res;s.onerror=()=>rej(new Error('load'));document.head.appendChild(s)})}
function closeNet(){const c=conn,p=peer;conn=peer=null;try{c?.close()}catch(e){}try{p?.destroy()}catch(e){}}
function openPvp(){if(!save.cert)return;closeNet();B=null;show('pvp');Music.tension(false);Music.play('lobby');S3.stage(save.skin,'menu');drawSkins();pst('');$('pcode').value=''}
function drawSkins(){$('skins').innerHTML=STAGES.map(s=>`<button type="button" class="sk ${s.id===save.skin?'sel':''}" data-id="${s.id}">${s.name}</button>`).join('')}
$('skins').onclick=e=>{const b=e.target.closest('.sk');if(!b)return;save.skin=b.dataset.id;persist();drawSkins();S3.stage(save.skin,'menu')};
$('pmake').onclick=async()=>{
  closeNet();started=false;pst('連線中……');
  try{await loadPeer()}catch(e){return pst('載入連線元件失敗，請檢查網路。')}
  const code=String(Math.floor(10000+Math.random()*90000));
  const p=peer=new Peer('wqpk-'+code);
  p.on('open',()=>{if(peer===p)pst(`房號：${code}\n把房號告訴朋友，等待對手加入……`)});
  p.on('connection',c=>{if(conn||peer!==p){c.close();return}conn=c;c.on('open',()=>hook(c,true))});
  p.on('error',e=>{if(peer!==p)return;if(e.type==='unavailable-id')return $('pmake').onclick();pst('連線錯誤：'+(e.type||e.message))});
};
$('pjoin').onclick=async()=>{
  const code=$('pcode').value.replace(/\D/g,'');if(code.length!==5)return pst('請輸入 5 位數房號');
  closeNet();started=false;pst('連線中……');
  try{await loadPeer()}catch(e){return pst('載入連線元件失敗，請檢查網路。')}
  const p=peer=new Peer();
  p.on('open',()=>{if(peer!==p)return;const c=p.connect('wqpk-'+code,{reliable:true});conn=c;c.on('open',()=>hook(c,false))});
  p.on('error',e=>{if(peer!==p)return;pst(e.type==='peer-unavailable'?'找不到這個房號，請確認後再試。':'連線錯誤：'+(e.type||e.message))});
};
$('pcode').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('pjoin').onclick()}};
$('pback').onclick=()=>{closeNet();drawMenu(sel)};
function hook(c,host){
  pst('已連線，準備開始……');
  let opp=null,seed=null;
  const go=()=>{if(opp&&seed!==null&&!started){started=true;startPvp(c,opp,seed)}};
  c.on('data',d=>{
    if(!d||typeof d!=='object')return;
    if(d.t==='hi'){opp={name:String(d.name||'對手').slice(0,12),skin:STAGES.some(s=>s.id===d.skin)?d.skin:'meteor'};if(host){seed=Math.floor(Math.random()*2147483647);c.send({t:'go',seed})}go()}
    else if(d.t==='go'&&!host){seed=d.seed|0;go()}
    else if(d.t==='ans')pvpOpp(d);
  });
  const gone=()=>{if(conn!==c)return;if(B?.pvp&&!B.over){banner('對手離線了');pvpEnd('left')}else if(!started)pst('對手離開了。')};
  c.on('close',gone);c.on('error',gone);
  c.send({t:'hi',name:save.name||'無名氏',skin:save.skin});
}
function startPvp(c,opp,seed){
  const s={id:opp.skin,name:opp.name,hp:100,tier:2,time:12,dmg:15,rules:[]};
  B=newB(s,-1);B.pvp={c,opp,mine:{},them:{},R:seeded(seed)};B.r=0;B.nm=opp.name+'（對手）';
  S3.stage(opp.skin,'battle');show('hud');clearScroll();
  if(opp.skin==='santa')S3.W.setGifts(12);
  drawItems();hud();banner('對戰開始！對手：'+opp.name);sfx.boom();Music.play('pvp');
  setTimeout(pvpNext,1500);
}
function pvpNext(){
  if(!B?.pvp||B.over)return;B.r++;B.n=B.r;
  const R=B.pvp.R,kind=rnd(['zh2en','en2zh','scramble','mcq','cloze','order'],R),tier=Math.min(4,Math.floor((B.r-1)/3));
  const q={kind,tag:`線上 PK：${LABEL[kind]}　答錯扣 ${B.r>9?20:15} 血`,mult:1,penalty:0,trap:false,print:false,choices:null,lens:false,cls:''};
  build(q,{tier,max:kind==='scramble'||kind==='order'?7:99,R});
  q.time=qTime(q,12);q.left=q.time;present(q);
}
async function pvpAnswer(ok,q){
  const P=B.pvp,r=B.r;
  if(ok){B.right++;B.combo++;B.maxCombo=Math.max(B.maxCombo,B.combo);sfx.cast();await S3.cast(0x66d9ff,1);sfx.ok();pop('答對！不扣血','#4fe39a','player',-20,true)}
  else{B.combo=0;B.wrong++;B.miss.push(q.w);sfx.wrong();pop('正解 '+ansText(q),'#9ad8ff','boss',40,true,q.kind==='order');sfx.attack(B.s.id==='santa'?'santa':B.s.id);await S3.attack();hurt(r>9?20:15)}
  if(B.over||B.pvp!==P)return;
  P.mine[r]={ok};try{P.c.send({t:'ans',r,ok,hp:Math.max(0,B.hp)})}catch(e){}
  hud();drawItems();persist();
  if(!P.them[r]){$('tag').textContent='等待對手作答……';$('tag').className='tag'}
  pvpCheck(r);
}
function pvpOpp(d){
  const P=B?.pvp;if(!P||B.over)return;const r=d.r|0;if(P.them[r])return;P.them[r]={ok:!!d.ok};
  const hp=Math.max(0,Math.min(100,+d.hp||0));
  if(hp<B.bhp){S3.bossHit();S3.burstAtBoss([0xff4040,0xffd060]);pop('對手答錯 -'+(B.bhp-hp),'#ffd86a','boss',-40,true)}else pop('對手答對了','#c8b48a','boss',-40,true);
  B.bhp=hp;hud();pvpCheck(r);
}
function pvpCheck(r){
  const P=B?.pvp;if(!P||B.over||r!==B.r||!P.mine[r]||!P.them[r])return;
  if(B.hp<=0||B.bhp<=0)return pvpEnd(B.hp<=0&&B.bhp<=0?'draw':B.hp<=0?'lose':'win');
  if(r%3===0){const t=rnd(ITEMS.filter(x=>x.id!=='scroll'));save.inv[t.id]=(save.inv[t.id]||0)+1;persist();drawItems();sfx.gift();banner(`第 ${r} 局獎勵：${t.n}！`)}
  setTimeout(pvpNext,1100);
}
function pvpEnd(res){
  if(!B?.pvp||B.over)return;B.over=true;B.busy=true;clearInterval(timer);const P=B.pvp;
  if(res==='win'){save.stats.pvpW++;S3.bossDie();sfx.boom();Music.jingle('win')}else if(res==='lose'){save.stats.pvpL++;S3.playerDie();sfx.hurt();Music.jingle('lose')}else Music.stop();
  persist();pushScore();
  setTimeout(()=>{
    if(conn===P.c)closeNet();
    show('result');
    $('rt').textContent={win:'PK 勝利！',lose:'PK 落敗……',draw:'平手！',left:'對手離線了'}[res];
    $('rp').textContent=`對手：${P.opp.name}　共打了 ${B.r} 局。`+(res==='win'?'總分 +80！':res==='left'?'這場不計勝負。':res==='lose'?'看看錯題本，下次再贏回來！':'');
    $('rs').innerHTML=[['答對',B.right],['答錯',B.wrong],['剩餘血量',Math.max(0,B.hp)]].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('');
    $('rm').innerHTML=missHTML();
    resultBtns([['再開一場',()=>{A();openPvp()}],['回到地圖',()=>drawMenu(sel),1]]);
  },res==='left'?400:1800);
}

let shopNext=0;
function openShop(n,fromMenu){shopNext=n;Music.tension(false);Music.play('lobby');if(!fromMenu)S3.stage(STAGES[n].id,'menu');drawShop();show('shop')}
function drawShop(){
  $('scoin').textContent=save.coins;
  $('goods').innerHTML=ITEMS.map(t=>`<div class="good">${IC[t.id]}<div><b>${t.n}</b>（持有 ${save.inv[t.id]||0}）<small>${t.d}</small></div><button class="btn" data-id="${t.id}" ${save.coins<t.p?'disabled':''}>${t.p}</button></div>`).join('');
  const lock=shopNext>save.cleared;$('snext').textContent=lock?'回到地圖':`挑戰 ${ROMAN[shopNext]}：${STAGES[shopNext].name}`;
}
$('goods').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=ITEMS.find(x=>x.id===b.dataset.id);if(save.coins<t.p)return;save.coins-=t.p;save.inv[t.id]=(save.inv[t.id]||0)+1;sfx.coin();persist();drawShop()};
$('snext').onclick=()=>shopNext>save.cleared?drawMenu():startBattle(shopNext);
$('sback').onclick=()=>drawMenu(Math.min(shopNext,save.cleared));

/* ---------- 手機鍵盤：讓介面跟著可視區域縮放 ---------- */
const vv=window.visualViewport;if(vv){const fit=()=>{$('ui').style.height=vv.height+'px';$('ui').style.top=vv.offsetTop+'px'};vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);fit()}

/* ---------- 啟動 ---------- */
async function boot(d){
  setMusic(save.music);setSfx(save.sfx);drawSnd();
  if(d&&d.save&&typeof d.save.cleared==='number'){save=Object.assign(save,d.save);fix()}
  try{await Promise.race([document.fonts.ready,wait(2500)])}catch(e){}
  try{await S3.init($('c'))}catch(e){$('lmsg').textContent='你的裝置無法啟動 3D 畫面（WebGL）。請換用較新的瀏覽器。';return}
  drawMenu();$('load').remove();
  if(!save.name){await askName();drawMenu()}else pushScore();
}
if(location.hostname==='localhost'){window.__S3=S3;window.__wq={get B(){return B},Music}}// 只在本機測試時開放
if(BURL)$('nmnote').textContent='名字會寫在你的證書上。名字和闖關進度會傳給主辦人做統計，也會出現在排行榜，建議用暱稱。';
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
